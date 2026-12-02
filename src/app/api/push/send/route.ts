/**
 * API Route: POST /api/push/send
 * ส่ง Web Push Notification ขึ้นหน้าจอมือถือของ userId เป้าหมายผ่าน VAPID
 */
import { NextRequest, NextResponse } from 'next/server';
import * as webpush from 'web-push';
import { getSessionFromRequest, getClientIp } from '@/lib/session';
import { checkNotificationRateLimit } from '@/lib/rate-limit';
import { sanitizeText } from '@/lib/security';
import { supabase } from '@/services/supabase';
import { isSupabaseConfigured } from '@/services/db';

export async function POST(request: NextRequest) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const rate = checkNotificationRateLimit(session.email, getClientIp(request));
  if (!rate.allowed) {
    return NextResponse.json({ success: false, message: 'Rate limit exceeded' }, { status: 429 });
  }

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  if (!publicKey || !privateKey || !isSupabaseConfigured()) {
    return NextResponse.json({ success: false, skipped: true });
  }

  const body = await request.json().catch(() => null);
  const userId = typeof body?.userId === 'string' ? body.userId.trim() : '';
  const title = sanitizeText(body?.title, 120);
  const message = sanitizeText(body?.body, 300);
  if (!userId || !title) {
    return NextResponse.json({ success: false, message: 'Missing userId or title' }, { status: 400 });
  }

  const { data: subs, error } = await supabase
    .from('push_subscriptions')
    .select('endpoint, p256dh, auth')
    .eq('user_id', userId);

  if (error || !subs || subs.length === 0) {
    return NextResponse.json({ success: true, sent: 0 });
  }

  const subject = process.env.GMAIL_USER ? `mailto:${process.env.GMAIL_USER}` : 'mailto:admin@traintrack.app';
  webpush.setVapidDetails(subject, publicKey, privateKey);

  const payload = JSON.stringify({ title, body: message, url: '/' });
  let sent = 0;

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload
        );
        sent++;
      } catch (err: unknown) {
        const statusCode = (err as { statusCode?: number })?.statusCode;
        // ลบ subscription ที่หมดอายุหรือผู้ใช้ถอนสิทธิ์แล้ว
        if (statusCode === 404 || statusCode === 410) {
          await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
        }
      }
    })
  );

  return NextResponse.json({ success: true, sent });
}
