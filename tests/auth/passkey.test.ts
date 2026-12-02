import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { signChallengeToken, verifyChallengeToken } from '@/lib/webauthn';
import { GET as getRegisterOptions } from '@/app/api/auth/passkey/register/route';

describe('WebAuthn / Passkey Security', () => {
  it('signs and verifies challenge token and rejects tampered or expired tokens', () => {
    const now = 1_700_000_000;
    const token = signChallengeToken('test-challenge-123', now);

    expect(verifyChallengeToken(token, now + 10)).toBe('test-challenge-123');
    expect(verifyChallengeToken(token + 'x', now + 10)).toBeNull();
    expect(verifyChallengeToken(token, now + 400)).toBeNull();
  });

  it('rejects unauthenticated passkey registration with 401', async () => {
    const req = new NextRequest('http://localhost:3000/api/auth/passkey/register');
    const res = await getRegisterOptions(req);
    expect(res.status).toBe(401);
  });
});
