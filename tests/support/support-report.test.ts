import { describe, it, expect, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/support/report/route';
import { SESSION_COOKIE_NAME, signSessionToken } from '@/lib/session';
import { resetRateLimits } from '@/lib/rate-limit';

describe('POST /api/support/report', () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it('rejects unauthenticated requests with 401', async () => {
    const req = new NextRequest('http://localhost/api/support/report', {
      method: 'POST',
      body: JSON.stringify({ type: 'bug_report', message: 'พบปัญหาระบบ' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('validates newEmail format for email_change requests', async () => {
    const token = signSessionToken({ id: 'user-trainee-1', email: 'a@b.com', role: 'trainee' });
    const req = new NextRequest('http://localhost/api/support/report', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: `${SESSION_COOKIE_NAME}=${token}`,
      },
      body: JSON.stringify({ type: 'email_change', newEmail: 'bad-email', message: 'ขอเปลี่ยนอีเมลครับ' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});
