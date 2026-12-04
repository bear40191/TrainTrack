import { isValidEmail, sanitizeHtml, sanitizeText } from '@/lib/security';

export interface DailySummaryRecipient {
  id: string;
  full_name: string;
  email: string;
  role: 'mentor' | 'lead';
}

export interface PendingWorkLogItem {
  id: string;
  title: string;
  work_date: string;
  status: 'pending_mentor' | 'pending_lead';
  assigned_mentor_id?: string | null;
  trainee_name?: string | null;
}

export interface DailySummaryBatch {
  recipient: DailySummaryRecipient;
  items: PendingWorkLogItem[];
}

export interface DailySummaryBuildResult {
  batches: DailySummaryBatch[];
  skippedInvalidEmail: number;
}

// โดเมนจำลองที่ใช้สำหรับบัญชีทดสอบในระบบ ซึ่งไม่สามารถรับอีเมลจริงได้
const NON_DELIVERABLE_DOMAINS = ['traintrack.app'];
const MAX_ITEMS_IN_EMAIL = 20;

/**
 * ตรวจสอบว่าอีเมลปลายทางอยู่ในรูปแบบที่ถูกต้องและไม่ใช่อีเมลจำลองของระบบ
 */
export function isDeliverableEmail(email: string | null | undefined): boolean {
  if (!email || typeof email !== 'string') return false;
  const normalized = email.trim().toLowerCase();
  if (!isValidEmail(normalized)) return false;

  const domain = normalized.split('@')[1];
  if (!domain) return false;
  return !NON_DELIVERABLE_DOMAINS.includes(domain);
}

/**
 * จับคู่รายการงานที่ค้างอนุมัติให้พี่เลี้ยง (pending_mentor) และหัวหน้า (pending_lead)
 * ข้ามผู้ที่ไม่มีงานค้าง (0 รายการ) และข้ามอีเมลจำลองที่ส่งไม่ถึง
 */
export function buildDailySummaryBatches(
  profiles: DailySummaryRecipient[],
  pendingLogs: PendingWorkLogItem[]
): DailySummaryBuildResult {
  const batches: DailySummaryBatch[] = [];
  let skippedInvalidEmail = 0;

  const pendingLeadLogs = pendingLogs.filter((log) => log.status === 'pending_lead');

  for (const profile of profiles) {
    const matchedItems =
      profile.role === 'mentor'
        ? pendingLogs.filter(
            (log) =>
              log.status === 'pending_mentor' &&
              log.assigned_mentor_id === profile.id
          )
        : profile.role === 'lead'
        ? pendingLeadLogs
        : [];

    if (matchedItems.length === 0) continue;

    if (!isDeliverableEmail(profile.email)) {
      skippedInvalidEmail += 1;
      continue;
    }

    batches.push({
      recipient: profile,
      items: matchedItems,
    });
  }

  return { batches, skippedInvalidEmail };
}

/**
 * สร้างหัวข้อและเนื้อหา HTML อีเมลสรุปงานรออนุมัติรายวัน
 * (เน้นแจ้งสรุปรายการอย่างเดียว ไม่มีปุ่มอนุมัติในอีเมล)
 */
export function buildDailySummaryEmail(
  batch: DailySummaryBatch,
  dateLabel?: string
): { subject: string; html: string } {
  const { recipient, items } = batch;
  const count = items.length;
  const isLead = recipient.role === 'lead';
  const roleLabel = isLead ? 'รอหัวหน้าอนุมัติ' : 'รอพี่เลี้ยงตรวจสอบ';

  const safeName = sanitizeHtml(sanitizeText(recipient.full_name, 100));
  const safeDateLabel = sanitizeHtml(
    sanitizeText(
      dateLabel ||
        new Intl.DateTimeFormat('th-TH', {
          timeZone: 'Asia/Bangkok',
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }).format(new Date()),
      60
    )
  );

  const visibleItems = items.slice(0, MAX_ITEMS_IN_EMAIL);
  const remainingCount = count - visibleItems.length;

  const rowsHtml = visibleItems
    .map((item, idx) => {
      const safeTitle = sanitizeHtml(sanitizeText(item.title, 180));
      const safeTrainee = sanitizeHtml(sanitizeText(item.trainee_name || 'ไม่ระบุชื่อ', 100));
      const safeWorkDate = sanitizeHtml(sanitizeText(item.work_date || '-', 40));
      const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
      return `
        <tr style="background:${bg};">
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:600;">${safeTitle}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#334155;">${safeTrainee}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;white-space:nowrap;">${safeWorkDate}</td>
        </tr>`;
    })
    .join('');

  const remainingHtml =
    remainingCount > 0
      ? `<p style="margin:12px 0 0;color:#475569;font-size:13px;">และอีก <strong>${remainingCount}</strong> รายการในระบบ</p>`
      : '';

  const subject = `📋 สรุปงานรออนุมัติรายวัน (${count} รายการ) — ${roleLabel}`;

  const html = `
    <div style="font-family:'Sarabun','Noto Sans Thai',sans-serif;max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#19705F;color:#ffffff;padding:20px 24px;">
        <h2 style="margin:0;font-size:18px;">📋 สรุปงานรออนุมัติประจำวัน</h2>
        <p style="margin:6px 0 0;font-size:13px;opacity:0.9;">TrainTrack • ข้อมูล ณ วันที่ ${safeDateLabel}</p>
      </div>
      <div style="padding:24px;">
        <p style="margin:0 0 12px;color:#0f172a;font-size:15px;">สวัสดีคุณ <strong>${safeName}</strong></p>
        <p style="margin:0 0 16px;color:#334155;font-size:14px;">
          ขณะนี้มีบันทึกการทำงานสถานะ <strong>${roleLabel}</strong> ค้างอยู่ในระบบทั้งหมด
          <strong style="color:#19705F;">${count} รายการ</strong> ดังนี้ครับ:
        </p>
        <table style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
          <thead>
            <tr style="background:#f1f5f9;text-align:left;">
              <th style="padding:10px 12px;border-bottom:1px solid #cbd5e1;color:#334155;">หัวข้องาน</th>
              <th style="padding:10px 12px;border-bottom:1px solid #cbd5e1;color:#334155;">นักศึกษา</th>
              <th style="padding:10px 12px;border-bottom:1px solid #cbd5e1;color:#334155;">วันที่</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
        ${remainingHtml}
        <p style="margin:20px 0 0;color:#475569;font-size:13px;">
          กรุณาเข้าสู่ระบบ TrainTrack เพื่อตรวจสอบและดำเนินการอนุมัติรายการดังกล่าว
        </p>
      </div>
      <div style="background:#f8fafc;padding:12px 24px;border-top:1px solid #e2e8f0;color:#94a3b8;font-size:12px;">
        อีเมลนี้ส่งโดยอัตโนมัติทุกวันจันทร์–ศุกร์ เวลา 16:30 น. เฉพาะวันที่มีงานค้างอนุมัติ
      </div>
    </div>`;

  return { subject, html };
}
