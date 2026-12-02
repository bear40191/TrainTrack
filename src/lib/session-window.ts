/**
 * ช่วงอายุของ Session: หมดอายุทุกเที่ยงคืนตรงตามเวลาไทย
 * ไทยใช้ UTC+7 คงที่ (ไม่มี daylight saving) จึงคำนวณด้วยเลขจำนวนเต็มได้ตรงเสมอ
 */

export const SESSION_TIMEZONE = 'Asia/Bangkok';

const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** จำนวนมิลลิวินาทีจาก `now` จนถึงเที่ยงคืนตรงถัดไป (เวลาไทย) */
export function msUntilNextMidnight(now: number = Date.now()): number {
  const shifted = now + BANGKOK_OFFSET_MS;
  const nextMidnight = Math.floor(shifted / DAY_MS) * DAY_MS + DAY_MS;
  return nextMidnight - shifted;
}

/** เวลาหมดอายุของ session (epoch ms) = เที่ยงคืนตรงถัดไป (เวลาไทย) */
export function getSessionExpiryMs(now: number = Date.now()): number {
  return now + msUntilNextMidnight(now);
}

/** เวลาหมดอายุของ session (epoch วินาที) สำหรับ `exp` ใน token */
export function getSessionExpirySeconds(now: number = Date.now()): number {
  return Math.ceil(getSessionExpiryMs(now) / 1000);
}
