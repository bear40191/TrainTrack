/**
 * API Route: GET & POST /api/auth/passkey/register
 * ลงทะเบียน Passkey (Google Password Manager / Touch ID / Face ID / Windows Hello)
 */
import { NextRequest, NextResponse } from 'next/server';
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  type AuthenticatorTransport,
} from '@simplewebauthn/server';
import { getSessionFromRequest } from '@/lib/session';
import {
  getRpConfig,
  attachChallengeCookie,
  readChallengeCookie,
  clearChallengeCookie,
} from '@/lib/webauthn';
import { supabase } from '@/services/supabase';
import { isSupabaseConfigured } from '@/services/db';

export async function GET(request: NextRequest) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ success: false, message: 'กรุณาเข้าสู่ระบบก่อนลงทะเบียน Passkey' }, { status: 401 });
  }

  const { rpName, rpID } = getRpConfig(request);
  let excludeCredentials: { id: string; transports?: AuthenticatorTransport[] }[] = [];

  if (isSupabaseConfigured()) {
    const { data } = await supabase
      .from('user_passkeys')
      .select('id, transports')
      .eq('user_id', session.id);
    if (data) {
      excludeCredentials = data.map((row) => ({
        id: row.id,
        transports: (row.transports as AuthenticatorTransport[] | null) || undefined,
      }));
    }
  }

  const options = await generateRegistrationOptions({
    rpName,
    rpID,
    userName: session.email,
    userDisplayName: session.email,
    userID: new TextEncoder().encode(session.id),
    attestationType: 'none',
    excludeCredentials,
    authenticatorSelection: {
      residentKey: 'required',
      userVerification: 'preferred',
    },
  });

  const response = NextResponse.json({ success: true, options });
  attachChallengeCookie(response, options.challenge);
  return response;
}

export async function POST(request: NextRequest) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const expectedChallenge = readChallengeCookie(request);
  if (!expectedChallenge) {
    return NextResponse.json({ success: false, message: 'Challenge หมดอายุ กรุณาลองใหม่' }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  if (!body?.response) {
    return NextResponse.json({ success: false, message: 'ข้อมูล Passkey ไม่ครบถ้วน' }, { status: 400 });
  }

  const { rpID, origin } = getRpConfig(request);

  try {
    const verification = await verifyRegistrationResponse({
      response: body.response,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
    });

    if (!verification.verified || !verification.registrationInfo) {
      return NextResponse.json({ success: false, message: 'ยืนยัน Passkey ไม่สำเร็จ' }, { status: 400 });
    }

    const { credential } = verification.registrationInfo;
    const publicKeyBase64Url = Buffer.from(credential.publicKey).toString('base64url');

    if (isSupabaseConfigured()) {
      const { error } = await supabase.from('user_passkeys').upsert([
        {
          id: credential.id,
          user_id: session.id,
          public_key: publicKeyBase64Url,
          counter: credential.counter,
          transports: credential.transports || [],
          device_name: typeof body.deviceName === 'string' ? body.deviceName.slice(0, 80) : 'Passkey Device',
        },
      ]);
      if (error) {
        console.warn('[WebAuthn] Save passkey error:', error.message);
        return NextResponse.json({ success: false, message: 'บันทึก Passkey ลงฐานข้อมูลไม่สำเร็จ' }, { status: 500 });
      }
    }

    const response = NextResponse.json({
      success: true,
      message: 'เปิดใช้งาน Passkey (สแกนนิ้ว / Google Passkey) เรียบร้อยแล้ว!',
    });
    clearChallengeCookie(response);
    return response;
  } catch (err) {
    console.warn('[WebAuthn] Register verify error:', err instanceof Error ? err.message : 'Unknown');
    return NextResponse.json({ success: false, message: 'ไม่สามารถยืนยัน Passkey ได้' }, { status: 400 });
  }
}
