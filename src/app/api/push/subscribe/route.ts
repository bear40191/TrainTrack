/**
 * API Route: POST /api/push/subscribe
 * บันทึก Web Push Subscription ของผู้ใช้ที่ล็อกอินอยู่ลง Supabase
 */
import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/session';
import { supabase } from '@/services/supabase';
import { isSupabaseConfigured } from '@/services/db';

export async function POST(request: NextRequest) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const endpoint = typeof body?.endpoint === 'string' ? body.endpoint.trim() : '';
  const p256dh = typeof body?.keys?.p256dh === 'string' ? body.keys.p256dh.trim() : '';
  const auth = typeof body?.keys?.auth === 'string' ? body.keys.auth.trim() : '';

  if (!endpoint.startsWith('https://') || !p256dh || !auth) {
    return NextResponse.json({ success: false, message: 'Invalid push subscription' }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ success: true, mode: 'local' });
  }

  const { error } = await supabase
    .from('push_subscriptions')
    .upsert(
      [{ user_id: session.id, endpoint, p256dh, auth }],
      { onConflict: 'endpoint' }
    );

  if (error) {
    console.warn('[WebPush] Subscribe error:', error.message);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
