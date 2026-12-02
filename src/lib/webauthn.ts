/**
 * TrainTrack WebAuthn / Passkey Helper
 * รองรับ Google Password Manager, iCloud Keychain และ Windows Hello
 * ใช้ Signed HttpOnly Cookie เก็บ Challenge เพื่อทำงานบน Vercel Serverless ได้สมบูรณ์
 */
import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';

const CHALLENGE_COOKIE = 'traintrack_webauthn_challenge';
const CHALLENGE_TTL_SECONDS = 300; // 5 นาที

function getChallengeSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    'traintrack-dev-session-secret-change-in-prod'
  );
}

/**
 * คำนวณ rpID และ expectedOrigin จาก Request URL (รองรับทั้ง localhost และ Vercel HTTPS)
 */
export function getRpConfig(request: NextRequest): {
  rpName: string;
  rpID: string;
  origin: string;
} {
  const hostHeader = request.headers.get('x-forwarded-host') || request.headers.get('host') || 'localhost:3000';
  const proto = request.headers.get('x-forwarded-proto') || (hostHeader.startsWith('localhost') ? 'http' : 'https');
  const rpID = hostHeader.split(':')[0];
  return {
    rpName: 'TrainTrack',
    rpID,
    origin: `${proto}://${hostHeader}`,
  };
}

export function signChallengeToken(challenge: string, nowSec = Math.floor(Date.now() / 1000)): string {
  const payload = Buffer.from(JSON.stringify({ c: challenge, exp: nowSec + CHALLENGE_TTL_SECONDS }), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getChallengeSecret()).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifyChallengeToken(token: string | undefined | null, nowSec = Math.floor(Date.now() / 1000)): string | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', getChallengeSecret()).update(payload).digest('hex');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { c?: string; exp?: number };
    if (!parsed.c || !parsed.exp || parsed.exp < nowSec) return null;
    return parsed.c;
  } catch {
    return null;
  }
}

export function attachChallengeCookie(response: NextResponse, challenge: string): void {
  response.cookies.set(CHALLENGE_COOKIE, signChallengeToken(challenge), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: CHALLENGE_TTL_SECONDS,
  });
}

export function readChallengeCookie(request: NextRequest): string | null {
  return verifyChallengeToken(request.cookies.get(CHALLENGE_COOKIE)?.value);
}

export function clearChallengeCookie(response: NextResponse): void {
  response.cookies.set(CHALLENGE_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}
