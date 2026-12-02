/**
 * API Route: GET & POST /api/auth/passkey/login
 * เข้าสู่ระบบด้วย Passkey (ไม่ต้องกรอกอีเมลหรือรหัสผ่าน — รองรับ Google Password Manager / Touch ID / Face ID)
 */
import { NextRequest, NextResponse } from 'next/server';
import {
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
  type AuthenticatorTransport,
} from '@simplewebauthn/server';
import { attachSessionCookie, getClientIp } from '@/lib/session';
import { checkLoginRateLimit } from '@/lib/rate-limit';
import {
  getRpConfig,
  attachChallengeCookie,
  readChallengeCookie,
  clearChallengeCookie,
} from '@/lib/webauthn';
import { supabase } from '@/services/supabase';
import { isSupabaseConfigured } from '@/services/db';

export async function GET(request: NextRequest) {
  const { rpID } = getRpConfig(request);
  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: 'preferred',
  });

  const response = NextResponse.json({ success: true, options });
  attachChallengeCookie(response, options.challenge);
  return response;
}

export async function POST(request: NextRequest) {
  const rate = checkLoginRateLimit('passkey-login', getClientIp(request));
  if (!rate.allowed) {
    return NextResponse.json({ success: false, message: 'พยายามเข้าสู่ระบบบ่อยเกินไป กรุณารอสักครู่' }, { status: 429 });
  }

  const expectedChallenge = readChallengeCookie(request);
  if (!expectedChallenge) {
    return NextResponse.json({ success: false, message: 'Challenge หมดอายุ กรุณากดลองใหม่อีกครั้ง' }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const credentialId = typeof body?.response?.id === 'string' ? body.response.id : '';
  if (!credentialId || !isSupabaseConfigured()) {
    return NextResponse.json({ success: false, message: 'ไม่พบข้อมูล Passkey ในระบบ' }, { status: 400 });
  }

  const { data: passkey, error: pkError } = await supabase
    .from('user_passkeys')
    .select('id, user_id, public_key, counter, transports')
    .eq('id', credentialId)
    .maybeSingle();

  if (pkError || !passkey) {
    return NextResponse.json({ success: false, message: 'ไม่พบ Passkey นี้ในระบบ กรุณาลงทะเบียนใหม่ในหน้าโปรไฟล์' }, { status: 401 });
  }

  const { rpID, origin } = getRpConfig(request);

  try {
    const verification = await verifyAuthenticationResponse({
      response: body.response,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      credential: {
        id: passkey.id,
        publicKey: new Uint8Array(Buffer.from(passkey.public_key, 'base64url')),
        counter: Number(passkey.counter) || 0,
        transports: (passkey.transports as AuthenticatorTransport[] | null) || undefined,
      },
    });

    if (!verification.verified) {
      return NextResponse.json({ success: false, message: 'ยืนยันลายนิ้วมือ / Passkey ไม่ผ่าน' }, { status: 401 });
    }

    // อัปเดต counter ป้องกัน replay attack
    await supabase
      .from('user_passkeys')
      .update({ counter: verification.authenticationInfo.newCounter })
      .eq('id', passkey.id);

    const { data: profile, error: profError } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, team_id, mentor_id, avatar_url, position, must_change_password, password_changed_at, created_at')
      .eq('id', passkey.user_id)
      .maybeSingle();

    if (profError || !profile) {
      return NextResponse.json({ success: false, message: 'ไม่พบบัญชีผู้ใช้ที่ผูกกับ Passkey นี้' }, { status: 404 });
    }

    const response = NextResponse.json({ success: true, profile });
    clearChallengeCookie(response);
    attachSessionCookie(response, {
      id: profile.id,
      email: profile.email,
      role: profile.role,
    });
    return response;
  } catch (err) {
    console.warn('[WebAuthn] Login verify error:', err instanceof Error ? err.message : 'Unknown');
    return NextResponse.json({ success: false, message: 'ยืนยัน Passkey ไม่สำเร็จ' }, { status: 401 });
  }
}
