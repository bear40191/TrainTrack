/**
 * ช่วงอายุของ Session: หมดอายุทุกๆ 1 ชั่วโมง (3,600 วินาที) นับจากเวลาที่เข้าสู่ระบบ
 */

export const SESSION_DURATION_SECONDS = 60 * 60; // 1 ชั่วโมง
export const SESSION_DURATION_MS = SESSION_DURATION_SECONDS * 1000;

/** จำนวนมิลลิวินาทีของอายุเซสชัน (1 ชั่วโมง) */
export function getSessionDurationMs(): number {
  return SESSION_DURATION_MS;
}

/** เวลาหมดอายุของ session (epoch ms) = เวลาปัจจุบัน + 1 ชั่วโมง */
export function getSessionExpiryMs(now: number = Date.now()): number {
  return now + SESSION_DURATION_MS;
}

/** เวลาหมดอายุของ session (epoch วินาที) สำหรับ `exp` ใน token */
export function getSessionExpirySeconds(now: number = Date.now()): number {
  return Math.ceil(getSessionExpiryMs(now) / 1000);
}
