/**
 * API Route: GET /api/cron/daily-summary
 * ส่งอีเมลสรุปงานรออนุมัติรายวันให้พี่เลี้ยง (pending_mentor) และหัวหน้า (pending_lead)
 * - ตั้งเวลาเรียกผ่าน Vercel Cron ทุกวันจันทร์–ศุกร์ 16:30 น. ไทย (09:30 UTC)
 * - ป้องกันด้วย Authorization: Bearer <CRON_SECRET>
 * - ข้ามผู้ที่ไม่มีงานค้าง และข้ามอีเมลจำลอง (@traintrack.app)
 */
import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { supabase } from '@/services/supabase';
import { isSupabaseConfigured } from '@/services/db';
import { sendEmail } from '@/services/emailService';
import {
  buildDailySummaryBatches,
  buildDailySummaryEmail,
  DailySummaryRecipient,
  PendingWorkLogItem,
} from '@/lib/dailySummary';

export const dynamic = 'force-dynamic';

interface WorkLogRow {
  id: string;
  title: string;
  work_date: string;
  status: 'pending_mentor' | 'pending_lead';
  assigned_mentor_id: string | null;
  trainee?: { full_name: string } | { full_name: string }[] | null;
}

function isAuthorizedCron(request: NextRequest, secret: string): boolean {
  const authHeader = request.headers.get('authorization') || '';
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(authHeader);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    console.error('[DailySummary] CRON_SECRET is not configured');
    return NextResponse.json(
      { success: false, message: 'CRON_SECRET is not configured' },
      { status: 500 }
    );
  }

  if (!isAuthorizedCron(request, cronSecret)) {
    return NextResponse.json(
      { success: false, message: 'Unauthorized' },
      { status: 401 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { success: false, message: 'Supabase is not configured' },
      { status: 503 }
    );
  }

  const [profilesRes, logsRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, email, role')
      .in('role', ['mentor', 'lead']),
    supabase
      .from('work_logs')
      .select(
        'id, title, work_date, status, assigned_mentor_id, trainee:profiles!work_logs_trainee_id_fkey(full_name)'
      )
      .in('status', ['pending_mentor', 'pending_lead'])
      .order('work_date', { ascending: true }),
  ]);

  if (profilesRes.error || logsRes.error) {
    const errMsg = profilesRes.error?.message || logsRes.error?.message || 'Database query failed';
    console.error('[DailySummary] Query error:', errMsg);
    return NextResponse.json(
      { success: false, message: 'ไม่สามารถดึงข้อมูลงานค้างจากฐานข้อมูลได้' },
      { status: 500 }
    );
  }

  const recipients = (profilesRes.data || []) as DailySummaryRecipient[];
  const rawLogs = (logsRes.data || []) as unknown as WorkLogRow[];

  const pendingLogs: PendingWorkLogItem[] = rawLogs.map((row) => {
    const traineeObj = Array.isArray(row.trainee) ? row.trainee[0] : row.trainee;
    return {
      id: row.id,
      title: row.title,
      work_date: row.work_date,
      status: row.status,
      assigned_mentor_id: row.assigned_mentor_id,
      trainee_name: traineeObj?.full_name ?? null,
    };
  });

  const { batches, skippedInvalidEmail } = buildDailySummaryBatches(recipients, pendingLogs);

  let sent = 0;
  let failed = 0;

  // ส่งทีละคนเพื่อลดความเสี่ยงโดนจำกัดอัตราของ Gmail SMTP
  for (const batch of batches) {
    const { subject, html } = buildDailySummaryEmail(batch);
    try {
      const result = await sendEmail(batch.recipient.email, subject, html);
      if (result.success) {
        sent += 1;
      } else {
        failed += 1;
        console.warn(`[DailySummary] Failed to send to ${batch.recipient.email}:`, result.error);
      }
    } catch (err) {
      failed += 1;
      console.error(`[DailySummary] Exception sending to ${batch.recipient.email}:`, err);
    }
  }

  return NextResponse.json({
    success: true,
    sent,
    failed,
    skippedInvalidEmail,
    totalPendingLogs: pendingLogs.length,
    timestamp: new Date().toISOString(),
  });
}
