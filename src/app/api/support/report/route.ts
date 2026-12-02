/**
 * API Route: POST /api/support/report
 * รับคำร้องติดต่อผู้ดูแลระบบ (ขอเปลี่ยนอีเมล / รายงานบัค / อื่นๆ)
 * - ตรวจ Session Cookie + Rate Limit
 * - บันทึก Log คำร้องลงตาราง notifications ของ Admin ใน Supabase
 * - ส่งอีเมลแจ้ง Admin ผ่าน EmailService
 */
import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromRequest, getClientIp } from '@/lib/session';
import { checkNotificationRateLimit } from '@/lib/rate-limit';
import { isValidEmail, sanitizeHtml, sanitizeText } from '@/lib/security';
import { sendEmail } from '@/services/emailService';
import { supabase } from '@/services/supabase';
import { isSupabaseConfigured } from '@/services/db';

const ALLOWED_TYPES = ['email_change', 'bug_report', 'other'] as const;
type SupportType = (typeof ALLOWED_TYPES)[number];

const TYPE_LABELS: Record<SupportType, string> = {
  email_change: 'ขอเปลี่ยนอีเมล',
  bug_report: 'รายงานบัค/ปัญหาการใช้งาน',
  other: 'ติดต่อผู้ดูแลระบบ',
};

export async function POST(request: NextRequest) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const rate = checkNotificationRateLimit(session.email, getClientIp(request));
  if (!rate.allowed) {
    return NextResponse.json({ success: false, message: 'ส่งคำร้องบ่อยเกินไป กรุณารอสักครู่' }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const type = body?.type as SupportType;
  const message = sanitizeText(body?.message, 1500);
  const newEmail = typeof body?.newEmail === 'string' ? body.newEmail.trim().toLowerCase() : '';

  if (!ALLOWED_TYPES.includes(type)) {
    return NextResponse.json({ success: false, message: 'ประเภทคำร้องไม่ถูกต้อง' }, { status: 400 });
  }
  if (!message || message.length < 5) {
    return NextResponse.json({ success: false, message: 'กรุณาระบุรายละเอียดอย่างน้อย 5 ตัวอักษร' }, { status: 400 });
  }
  if (type === 'email_change' && !isValidEmail(newEmail)) {
    return NextResponse.json({ success: false, message: 'รูปแบบอีเมลใหม่ไม่ถูกต้อง' }, { status: 400 });
  }

  const title = `[${TYPE_LABELS[type]}] จาก ${session.email}`;
  const logBody =
    type === 'email_change'
      ? `ผู้ใช้ ${session.email} (ID: ${session.id}) ขอเปลี่ยนอีเมลเป็น: ${newEmail} | เหตุผล: ${message}`
      : `ผู้ใช้ ${session.email} (ID: ${session.id}) แจ้งเรื่อง: ${message}`;

  let adminRecipients: { id: string; email: string }[] = [];
  if (isSupabaseConfigured()) {
    const { data: admins } = await supabase
      .from('profiles')
      .select('id, email')
      .eq('role', 'admin');
    adminRecipients = (admins as { id: string; email: string }[]) || [];

    // บันทึก Log คำร้องลงตาราง notifications ของ Admin ทุกคน
    if (adminRecipients.length > 0) {
      const now = new Date().toISOString();
      await supabase.from('notifications').insert(
        adminRecipients.map((admin, idx) => ({
          id: `support-${Date.now()}-${idx}`,
          user_id: admin.id,
          title,
          body: logBody,
          type: `support_${type}`,
          reference_id: session.id,
          is_read: false,
          created_at: now,
        }))
      );
    }
  }

  // ส่งอีเมลแจ้ง Admin
  const html = `
    <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">
      <h2 style="color:#19705F;margin-top:0;">${sanitizeHtml(title)}</h2>
      <p><strong>บัญชีผู้แจ้ง:</strong> ${sanitizeHtml(session.email)} (${sanitizeHtml(session.role)})</p>
      ${type === 'email_change' ? `<p><strong>อีเมลใหม่ที่ขอเปลี่ยน:</strong> ${sanitizeHtml(newEmail)}</p>` : ''}
      <p><strong>รายละเอียด:</strong></p>
      <div style="background:#f8fafc;padding:12px;border-radius:8px;white-space:pre-wrap;">${sanitizeHtml(message)}</div>
    </div>`;

  await Promise.all(
    adminRecipients.map((admin) => sendEmail(admin.email, `📩 ${title}`, html).catch(() => null))
  );

  return NextResponse.json({
    success: true,
    message: 'ส่งคำร้องและบันทึก Log ถึงผู้ดูแลระบบเรียบร้อยแล้ว',
    adminIds: adminRecipients.map((a) => a.id),
  });
}
