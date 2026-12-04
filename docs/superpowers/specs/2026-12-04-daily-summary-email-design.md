# ออกแบบระบบอีเมลสรุปงานรออนุมัติรายวัน (Daily Pending Summary Email)

**วันที่:** 2026-12-04  
**เป้าหมาย:** ลดปัญหาอีเมลแจ้งเตือนรายชิ้นล้นกล่องขาเข้า และกัน Gmail ตีกลับจากอีเมลจำลอง โดยเปลี่ยนมาส่งอีเมลสรุปงานรออนุมัติวันละ 1 ครั้ง (จันทร์–ศุกร์ 16:30 น. เวลาไทย) สำหรับทั้งพี่เลี้ยง (`mentor`) และหัวหน้า (`lead`) แบบไม่มีปุ่มอนุมัติในอีเมล

---

## 1. ขอบเขตการเปลี่ยนแปลง

### สิ่งที่จะเพิ่ม/แก้ไข
1. **เพิ่ม `vercel.json`** ตั้งเวลา Vercel Cron ยิง `GET /api/cron/daily-summary` ทุกวันจันทร์–ศุกร์ เวลา 16:30 น. ไทย (`30 9 * * 1-5` UTC)
2. **เพิ่ม `src/lib/dailySummary.ts`** โมดูล pure functions สำหรับ:
   - `isDeliverableEmail(email)` — ตรวจรูปแบบอีเมลและกรองโดเมนจำลอง `@traintrack.app` ออก
   - `buildDailySummaryBatches(profiles, pendingLogs)` — จับคู่งานค้างให้ผู้รับแต่ละคน:
     - **พี่เลี้ยง (`mentor`)**: รับเฉพาะงานที่ `status === 'pending_mentor'` และ `assigned_mentor_id === mentor.id`
     - **หัวหน้า (`lead`)**: รับงานที่ `status === 'pending_lead'` ทั้งหมด (ตรงกับสิทธิ์ในหน้า `ReviewListView` และ `MentorLeadDashboard`)
     - ข้ามผู้รับที่ไม่มีงานค้าง (`0` รายการ) และข้ามอีเมลที่ไม่ผ่าน `isDeliverableEmail`
   - `buildDailySummaryEmail(batch)` — สร้าง `subject` และ `html` ที่ sanitize ทุกฟิลด์ (กัน XSS) แสดงจำนวนงานค้าง + ตารางรายการ (ชื่องาน, ชื่อนักศึกษา, วันที่ทำงาน สูงสุด 20 รายการ พร้อมสรุป `+ อีก X รายการ` หากเกิน) โดย **ไม่มีปุ่มกดอนุมัติหรือปุ่มลิงก์ใดๆ ในอีเมล**
3. **เพิ่ม `src/app/api/cron/daily-summary/route.ts`** (`GET` handler):
   - ตรวจ `Authorization: Bearer <CRON_SECRET>` (ตามมาตรฐาน Vercel Cron; หากไม่ได้ตั้ง `CRON_SECRET` ให้ปฏิเสธด้วย 500/401)
   - ดึง `profiles` (`role IN ('mentor', 'lead')`) และ `work_logs` (`status IN ('pending_mentor', 'pending_lead')` พร้อมชื่อนักศึกษา) จาก Supabase
   - ส่งอีเมลทีละคนผ่าน `sendEmail` ใน `src/services/emailService.ts` และคืน JSON สรุปผล (`sent`, `skipped`, `failed`, `timestamp`)
4. **แก้ไข `src/store/appStore.ts`**:
   - ถอดการเรียก `notifyMentorPendingReview(...)` 2 จุด (ตอนสร้างงานใหม่ และตอนส่งงานแก้ไขใหม่)
   - คงการแจ้งเตือนในแอป (กระดิ่ง) + Web Push ไว้ตามเดิม
5. **เพิ่ม `src/lib/__tests__/dailySummary.test.ts`**:
   - ทดสอบการกรอง `@traintrack.app`, การจับคู่งานให้ `mentor` และ `lead`, การข้ามคนที่ค้าง 0 รายการ, การตัดรายการเมื่อเกิน 20 ชิ้น, การ sanitize HTML และยืนยันว่าไม่มีปุ่มอนุมัติในอีเมล

### สิ่งที่คงไว้เหมือนเดิม
- การแจ้งเตือนในแอป (กระดิ่ง) และ Web Push สำหรับทุกเหตุการณ์
- อีเมลรีเซ็ตรหัสผ่าน / แจ้งเปลี่ยนรหัสผ่าน (`src/services/emailService.ts`)
- อีเมลแจ้งปัญหาถึงผู้ดูแลระบบ (`src/app/api/support/report/route.ts`)

---

## 2. การตั้งค่าที่ต้องเพิ่มบน Vercel (Environment Variables)

- **`CRON_SECRET`**: ตั้งค่าคีย์สุ่มใน Vercel Project Settings → Environment Variables (Production) เพื่อให้ Vercel Cron แนบ `Authorization: Bearer <CRON_SECRET>` มาอัตโนมัติ และป้องกันบุคคลภายนอกเรียก endpoint นี้

---

## 3. การจัดการ Error และ Edge Cases

- **ส่งอีเมลไม่สำเร็จบางราย**: จับ error แยกรายคน (ไม่ให้ล้มทั้ง batch) แล้วรายงานจำนวน `failed` ใน JSON response
- **Supabase ยังไม่ตั้งค่า**: คืน HTTP 503 พร้อมข้อความแจ้งเตือนชัดเจน
- **อีเมลซ้ำ/โดเมนจำลอง**: ข้ามอีเมลที่ลงท้ายด้วย `@traintrack.app` หรือรูปแบบไม่ถูกต้อง
- **ไม่มีงานค้างในระบบเลย**: ไม่ส่งอีเมลใดๆ และคืน `sent: 0`
