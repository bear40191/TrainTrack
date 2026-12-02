/**
 * TrainTrack Web Push Notification Client Helper
 * ลงทะเบียน Service Worker + Web Push Subscription และสั่งยิงแจ้งเตือนขึ้นหน้าจอมือถือ
 */

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export async function subscribeWebPush(): Promise<{ success: boolean; message: string }> {
  if (!isWebPushSupported()) {
    return { success: false, message: 'เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน Push (บน iOS ให้ Add to Home Screen ก่อน)' };
  }

  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!vapidPublicKey) {
    return { success: false, message: 'ยังไม่ได้ตั้งค่า NEXT_PUBLIC_VAPID_PUBLIC_KEY' };
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return { success: false, message: 'กรุณาอนุญาตการแจ้งเตือนในการตั้งค่าเบราว์เซอร์' };
  }

  const reg = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;

  const existing = await reg.pushManager.getSubscription();
  const sub =
    existing ||
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as BufferSource,
    }));

  const res = await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sub.toJSON()),
  });

  if (!res.ok) {
    return { success: false, message: 'บันทึกการแจ้งเตือนไม่สำเร็จ กรุณาล็อกอินใหม่แล้วลองอีกครั้ง' };
  }
  return { success: true, message: 'เปิดรับแจ้งเตือนบนอุปกรณ์นี้เรียบร้อยแล้ว' };
}

/** ส่ง Web Push ถึงผู้ใช้เป้าหมายแบบ fire-and-forget (ไม่บล็อก UI) */
export function sendWebPushToUser(userId: string, title: string, body: string): void {
  if (typeof window === 'undefined' || !userId) return;
  void fetch('/api/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, title, body }),
  }).catch(() => {});
}
