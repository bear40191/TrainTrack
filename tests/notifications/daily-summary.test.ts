import { describe, it, expect } from 'vitest';
import {
  isDeliverableEmail,
  buildDailySummaryBatches,
  buildDailySummaryEmail,
  DailySummaryRecipient,
  PendingWorkLogItem,
} from '@/lib/dailySummary';

describe('dailySummary', () => {
  describe('isDeliverableEmail', () => {
    it('อนุญาตอีเมลจริงที่รูปแบบถูกต้อง', () => {
      expect(isDeliverableEmail('mentor@example.com')).toBe(true);
      expect(isDeliverableEmail('  Lead.User@gmail.com  ')).toBe(true);
    });

    it('ปฏิเสธอีเมลจำลองโดเมน @traintrack.app และอีเมลไม่ถูกต้อง', () => {
      expect(isDeliverableEmail('somchai.frontend@traintrack.app')).toBe(false);
      expect(isDeliverableEmail('LEAD@TRAINTRACK.APP')).toBe(false);
      expect(isDeliverableEmail('not-an-email')).toBe(false);
      expect(isDeliverableEmail('')).toBe(false);
      expect(isDeliverableEmail(null)).toBe(false);
    });
  });

  describe('buildDailySummaryBatches', () => {
    const profiles: DailySummaryRecipient[] = [
      { id: 'm1', full_name: 'พี่เลี้ยง A', email: 'mentorA@gmail.com', role: 'mentor' },
      { id: 'm2', full_name: 'พี่เลี้ยง B (ไม่มีงาน)', email: 'mentorB@gmail.com', role: 'mentor' },
      { id: 'm3', full_name: 'พี่เลี้ยงเดโม', email: 'demo@traintrack.app', role: 'mentor' },
      { id: 'l1', full_name: 'หัวหน้าทีม', email: 'lead@gmail.com', role: 'lead' },
    ];

    const pendingLogs: PendingWorkLogItem[] = [
      {
        id: 'w1',
        title: 'สร้างหน้า Login',
        work_date: '2026-12-04',
        status: 'pending_mentor',
        assigned_mentor_id: 'm1',
        trainee_name: 'น้องเอ',
      },
      {
        id: 'w2',
        title: 'แก้บัค API',
        work_date: '2026-12-04',
        status: 'pending_mentor',
        assigned_mentor_id: 'm3',
        trainee_name: 'น้องบี',
      },
      {
        id: 'w3',
        title: 'เชื่อมต่อ Database',
        work_date: '2026-12-03',
        status: 'pending_lead',
        assigned_mentor_id: 'm1',
        trainee_name: 'น้องเอ',
      },
    ];

    it('จับคู่งานค้างให้พี่เลี้ยงและหัวหน้าถูกต้อง ข้ามคนค้าง 0 และข้าม @traintrack.app', () => {
      const result = buildDailySummaryBatches(profiles, pendingLogs);

      expect(result.skippedInvalidEmail).toBe(1);
      expect(result.batches).toHaveLength(2);

      const mentorBatch = result.batches.find((b) => b.recipient.id === 'm1');
      expect(mentorBatch?.items.map((i) => i.id)).toEqual(['w1']);

      const leadBatch = result.batches.find((b) => b.recipient.id === 'l1');
      expect(leadBatch?.items.map((i) => i.id)).toEqual(['w3']);
    });

    it('คืนรายการว่างเมื่อไม่มีงานค้างในระบบเลย', () => {
      const result = buildDailySummaryBatches(profiles, []);
      expect(result.batches).toHaveLength(0);
      expect(result.skippedInvalidEmail).toBe(0);
    });
  });

  describe('buildDailySummaryEmail', () => {
    it('สร้างอีเมลสรุปโดยไม่มีปุ่มอนุมัติหรือลิงก์ และ sanitize XSS', () => {
      const { subject, html } = buildDailySummaryEmail(
        {
          recipient: {
            id: 'm1',
            full_name: 'พี่เลี้ยง <script>alert(1)</script>',
            email: 'mentor@gmail.com',
            role: 'mentor',
          },
          items: [
            {
              id: 'w1',
              title: 'งาน <b>ทดสอบ</b>',
              work_date: '2026-12-04',
              status: 'pending_mentor',
              assigned_mentor_id: 'm1',
              trainee_name: 'น้องซี',
            },
          ],
        },
        '4 ธ.ค. 2569'
      );

      expect(subject).toContain('1 รายการ');
      expect(subject).toContain('รอพี่เลี้ยงตรวจสอบ');
      expect(html).not.toContain('<script>');
      expect(html).not.toContain('<button');
      expect(html).not.toContain('<a ');
      expect(html).toContain('น้องซี');
      expect(html).toContain('4 ธ.ค. 2569');
    });

    it('จำกัดรายการแสดงผลสูงสุด 20 รายการและระบุจำนวนที่เหลือ', () => {
      const items: PendingWorkLogItem[] = Array.from({ length: 23 }, (_, i) => ({
        id: `w-${i}`,
        title: `งานที่ ${i + 1}`,
        work_date: '2026-12-04',
        status: 'pending_lead',
        trainee_name: 'น้องดี',
      }));

      const { subject, html } = buildDailySummaryEmail(
        {
          recipient: {
            id: 'l1',
            full_name: 'หัวหน้า',
            email: 'lead@gmail.com',
            role: 'lead',
          },
          items,
        },
        '4 ธ.ค. 2569'
      );

      expect(subject).toContain('23 รายการ');
      expect(subject).toContain('รอหัวหน้าอนุมัติ');
      expect(html).toContain('และอีก <strong>3</strong> รายการในระบบ');
    });
  });
});
