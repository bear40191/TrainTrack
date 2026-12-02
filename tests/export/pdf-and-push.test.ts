import { describe, it, expect } from 'vitest';
import { buildWorkLogsReportHtml } from '@/lib/utils';
import { WorkLog } from '@/lib/types';

describe('PDF Report HTML Builder', () => {
  it('escapes HTML/XSS payloads and renders summary counts correctly', () => {
    const logs: WorkLog[] = [
      {
        id: 'log-1',
        trainee_id: 'u1',
        assigned_mentor_id: 'm1',
        work_date: '2026-12-02',
        title: '<script>alert(1)</script> งานระบบ',
        description: 'รายละเอียด <b>ทดสอบ</b>',
        hours_spent: 8,
        status: 'approved',
        category: 'พัฒนาระบบ',
        revision_count: 0,
        submitted_at: null,
        approved_at: null,
        created_at: '2026-12-02T00:00:00Z',
        updated_at: '2026-12-02T00:00:00Z',
      },
    ];

    const html = buildWorkLogsReportHtml(logs, {
      full_name: 'นายทดสอบ',
      email: 'test@example.com',
      position: 'IT Support',
    });

    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('02/12/2026');
    expect(html).toContain('อนุมัติแล้ว<br><strong>1 รายการ</strong>');
  });
});
