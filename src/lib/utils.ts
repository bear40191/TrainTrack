import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, parseISO } from 'date-fns';
import { th } from 'date-fns/locale';
import { Profile, WorkLog, WorkLogStatus } from './types';
import { sanitizeCsvCell, sanitizeHtml } from './security';
import { STATUS_LABELS } from './constants';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString: string): string {
  try {
    const date = dateString.includes('T') ? parseISO(dateString) : new Date(dateString);
    return format(date, 'd MMMM yyyy', { locale: th });
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString: string): string {
  try {
    const date = dateString.includes('T') ? parseISO(dateString) : new Date(dateString);
    return format(date, 'd MMM yyyy HH:mm น.', { locale: th });
  } catch {
    return dateString;
  }
}

/** แปลงวันที่ ISO หรือ YYYY-MM-DD เป็น วัน/เดือน/ปี (DD/MM/YYYY) */
export function formatToDMY(dateString: string): string {
  if (!dateString) return '';
  const clean = dateString.split('T')[0];
  const parts = clean.split(/[-/]/);
  if (parts.length === 3) {
    if (parts[0].length === 4) {
      // YYYY-MM-DD -> DD/MM/YYYY
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    // DD-MM-YYYY or DD/MM/YYYY
    return `${parts[0]}/${parts[1]}/${parts[2]}`;
  }
  return dateString;
}

// โทนสีสถานะแบบ Clean Professional (พื้นขาว/เทาอ่อน สบายตา)
export function getStatusBadgeStyle(status: WorkLogStatus): {
  badgeClass: string;
  dotColor: string;
} {
  switch (status) {
    case 'draft':
      return {
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
        dotColor: 'bg-slate-400',
      };
    case 'pending_mentor':
      return {
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
        dotColor: 'bg-amber-500',
      };
    case 'pending_lead':
      return {
        badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
        dotColor: 'bg-blue-500',
      };
    case 'revision_required':
      return {
        badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
        dotColor: 'bg-rose-500',
      };
    case 'approved':
      return {
        badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        dotColor: 'bg-emerald-500',
      };
  }
}

/**
 * ส่งออกรายการบันทึกงานเป็นไฟล์ CSV (ป้องกัน CSV / Formula Injection และรองรับภาษาไทยใน Excel ด้วย UTF-8 BOM)
 */
export function exportWorkLogsToCsv(logs: WorkLog[], filenamePrefix = 'traintrack_export'): void {
  const csvContent = [
    ['ID', 'Date', 'Trainee', 'Mentor', 'Title', 'Hours', 'Status', 'Category'].map(sanitizeCsvCell),
    ...logs.map((l) => [
      sanitizeCsvCell(l.id),
      sanitizeCsvCell(l.work_date),
      sanitizeCsvCell(l.trainee?.full_name || 'Trainee'),
      sanitizeCsvCell(l.assigned_mentor?.full_name || 'Mentor'),
      sanitizeCsvCell(l.title),
      sanitizeCsvCell(l.hours_spent),
      sanitizeCsvCell(l.status),
      sanitizeCsvCell(l.category),
    ]),
  ]
    .map((e) => e.join(','))
    .join('\r\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filenamePrefix}_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** สร้าง HTML รายงานสรุปผลฝึกงานขนาด A4 สำหรับพิมพ์/บันทึกเป็น PDF */
export function buildWorkLogsReportHtml(logs: WorkLog[], owner?: Pick<Profile, 'full_name' | 'email' | 'position'>): string {
  const approvedCount = logs.filter((l) => l.status === 'approved').length;
  const pendingCount = logs.filter((l) => l.status === 'pending_mentor' || l.status === 'pending_lead').length;
  const printedAt = new Date().toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' });
  const rows = logs.map((l, i) => `
    <tr>
      <td style="text-align:center">${i + 1}</td>
      <td>${sanitizeHtml(formatToDMY(l.work_date))}</td>
      <td><strong>${sanitizeHtml(l.title)}</strong><div style="color:#475569;font-size:11px;margin-top:2px">${sanitizeHtml(l.description)}</div></td>
      <td>${sanitizeHtml(l.category)}</td>
      <td>${sanitizeHtml(l.assigned_mentor?.full_name || '-')}</td>
      <td style="text-align:center">${sanitizeHtml(STATUS_LABELS[l.status] || l.status)}</td>
    </tr>`).join('');

  return `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>รายงานสรุปผลการฝึกงาน TrainTrack</title>
<style>
  @page { size: A4; margin: 14mm; }
  body { font-family: 'Sarabun','Leelawadee UI',sans-serif; color:#0f172a; font-size:12px; margin:0; }
  h1 { font-size:18px; margin:0 0 4px; color:#19705F; }
  .meta { display:flex; justify-content:space-between; border-bottom:2px solid #19705F; padding-bottom:8px; margin-bottom:12px; font-size:12px; }
  .stats { display:flex; gap:12px; margin-bottom:12px; }
  .stat { flex:1; border:1px solid #cbd5e1; border-radius:6px; padding:6px 10px; text-align:center; }
  table { width:100%; border-collapse:collapse; font-size:11.5px; }
  th, td { border:1px solid #cbd5e1; padding:6px; vertical-align:top; }
  th { background:#e2f4eb; color:#0e3e35; }
  .signs { display:flex; justify-content:space-between; margin-top:28px; page-break-inside:avoid; text-align:center; }
  .sign { width:30%; }
  .line { border-bottom:1px solid #334155; height:36px; margin-bottom:6px; }
</style></head><body>
  <h1>รายงานสรุปผลการปฏิบัติงานฝึกงาน (TrainTrack)</h1>
  <div class="meta">
    <div><strong>ผู้บันทึก:</strong> ${sanitizeHtml(owner?.full_name || 'รายงานภาพรวมระบบ')} ${owner?.position ? `(${sanitizeHtml(owner.position)})` : ''}</div>
    <div><strong>วันที่ออกรายงาน:</strong> ${sanitizeHtml(printedAt)}</div>
  </div>
  <div class="stats">
    <div class="stat">บันทึกทั้งหมด<br><strong>${logs.length} รายการ</strong></div>
    <div class="stat">อนุมัติแล้ว<br><strong>${approvedCount} รายการ</strong></div>
    <div class="stat">รอตรวจสอบ<br><strong>${pendingCount} รายการ</strong></div>
  </div>
  <table><thead><tr>
    <th style="width:32px">#</th><th style="width:78px">วันที่</th><th>หัวข้อและรายละเอียดงาน</th>
    <th style="width:110px">หมวดหมู่</th><th style="width:110px">พี่เลี้ยง</th><th style="width:88px">สถานะ</th>
  </tr></thead><tbody>${rows || '<tr><td colspan="6" style="text-align:center">ไม่มีรายการบันทึกงาน</td></tr>'}</tbody></table>
  <div class="signs">
    <div class="sign"><div class="line"></div>นักศึกษาฝึกงาน<br>(${sanitizeHtml(owner?.full_name || '................................')})</div>
    <div class="sign"><div class="line"></div>พี่เลี้ยงผู้ดูแล<br>(........................................)</div>
    <div class="sign"><div class="line"></div>หัวหน้าพี่เลี้ยง / ผู้ควบคุม<br>(........................................)</div>
  </div>
</body></html>`;
}

/** เปิดหน้าต่างพิมพ์ A4 เพื่อบันทึกเป็น PDF ทันที (รองรับภาษาไทย 100% โดยไม่เพิ่ม dependency) */
export function exportWorkLogsToPdf(logs: WorkLog[], owner?: Pick<Profile, 'full_name' | 'email' | 'position'>): void {
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) {
    alert('กรุณาอนุญาตป๊อปอัป (Pop-up) เพื่อออกรายงาน PDF');
    return;
  }
  win.document.open();
  win.document.write(buildWorkLogsReportHtml(logs, owner));
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 250);
}
