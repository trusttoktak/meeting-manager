# Audit: แก้ 🟡 6 ข้อของ audit ชั้น 2 frontend (รอบ 5)

- วันที่: 2026-12-18
- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เห็นบทสนทนาและไม่เห็นรอบก่อน ใช้ prompt กลางของ `../CLAUDE.md`
- ขอบเขต: ส่วนที่แก้หลังรอบ 4 (`audit-2026-12-18-layer2-fixes-r4.md` 🟡1) 2 ไฟล์ คือ `src/features/meetings/MeetingForm.tsx` (ข้าม `UNAUTHENTICATED` เมื่อโหลดผู้สมัครซ้ำ) และ `tests/pages/NewMeetingPage.test.tsx` (test ใหม่) โดยมี diff ทั้งหมดเทียบ HEAD `3bcf998` เป็นบริบท · SPEC 4 ข้อกำหนดร่วม, 4.3, 8, 10

## ผลของผู้ตรวจ (คำต่อคำ)

ผลตรวจรอบ r5: ไม่พบ 🔴 และไม่พบ 🟡 ในส่วนที่เปลี่ยน 2 ไฟล์ มีข้อเดียวที่ตรวจไม่ได้ คือ test กรณี "with" จับบั๊กเดิมได้จริงหรือไม่ เพราะต้องย้อนโค้ดถึงจะรู้ ซึ่งรอบนี้ห้ามแก้ไฟล์

## คำสั่งที่รันจริง
- `npm run typecheck` exit 0
- `npm run lint` exit 0
- `npx vitest run tests/pages/NewMeetingPage.test.tsx` ผ่าน 80/80
- `npm test` ทั้งชุด ผ่าน 40 ไฟล์ 674 test (มีบรรทัด jsdom "Not implemented: navigation to another Document" ไม่เกี่ยวกับ diff นี้)
- รันเฉพาะ test ใหม่ซ้ำ 3 รอบด้วย `-t "goes to Login without asking"` ผ่านทุกรอบ จึงไม่น่าจะ flaky

## ไล่ spec ทีละข้อ

**SPEC 4 ข้อกำหนดร่วม**
1. **dialog เตือนก่อนออกจากหน้า:** ตรง หัวข้อ "Leave without saving?" ข้อความ "What you entered will be lost." และปุ่ม Stay/Leave อยู่ที่ `src/components/LeaveGuard.tsx:48-60` ส่วน blocker อยู่ที่ `:16`
2. **session หมดอายุให้ไป Login โดยไม่เตือน (เส้นทางเลือกผู้สมัครที่ปิดผลแล้วแล้วโหลดซ้ำ):** ตรง
   - `MeetingForm.tsx:114` ได้ UNAUTHENTICATED แล้ว return ไม่สั่ง navigate
   - ตัวจัดการกลาง `api/queryClient.ts:15-18` ส่งต่อให้ `features/auth/session.ts:62-64` ตั้งค่า `{session:null, expired:true}`
   - `RequireAuth.tsx:22` จึงแสดง `<Navigate to="/login" replace />`
   - `Outlet` และ LeaveGuard ถูกถอดออกไปพร้อมกัน เลยไม่มี dialog
   - ครอบด้วย test `tests/pages/NewMeetingPage.test.tsx:450-472` ทั้งกรณีมีและไม่มีข้อมูลของนัดหมาย
3. **Login แสดง "Your session has expired":** ตรง ผ่านกลไกกลาง (`session.ts:58` และ `pages/LoginPage.tsx:64`) test ใหม่ไม่ได้ตรวจข้อความนี้ แต่มี test กลางครอบไว้แล้วที่ `tests/features/auth/session.test.tsx:65,75,87,100,153`

**SPEC 4.3 Booking Form**
4. **เลือกผู้สมัครที่ปิดผลแล้ว:** ตรง ระบบไปหน้า Candidate Summary พร้อม "Reopen this candidate to schedule a meeting" และไม่เลือกคนนั้นในฟอร์ม
   - `CandidateNameInput.tsx:78-82` ไม่ใส่ชื่อลงฟอร์ม
   - `MeetingForm.tsx:103,111,116` ส่งไปหน้าของผู้สมัคร
   - `pages/NewMeetingPage.tsx:20-21` แสดงข้อความแล้ว redirect
5. **ผู้สมัครถูกเปิดผลกลับก่อนผู้ใช้เลือก:** ตรง ระบบเลือกคนนั้นในฟอร์มตามปกติ (`MeetingForm.tsx:111`)
6. **การเตือนไม่นับช่องของผู้สมัคร:** ตรง `MeetingForm.tsx:188-192` ใช้ `hasMeetingChanges` และ `features/meetings/form.ts:47-53` ไม่นับ name, email, position
7. **โหลดผู้สมัครไม่ได้ด้วย error อื่นที่ไม่ใช่ 401:** ตรง ระบบยังไปหน้าของผู้สมัคร (`MeetingForm.tsx:116`) แล้ว `NewMeetingPage.tsx:19` แสดงหน้า error ที่กดลองใหม่ได้ เหมือนก่อนแก้ ครอบด้วย test `NewMeetingPage.test.tsx:362-370` (กรณี 500)

**SPEC 8 API**
8. **GET /candidates/{id} และ 401 UNAUTHENTICATED:** ตรง
   - เรียกผ่าน client ที่มี type จาก contract (`features/candidates/queries.ts:25`)
   - `openapi.yaml:497` กำหนดว่า endpoint นี้ตอบ 401 และ `:725-731` บอกว่ารวมกรณีบัญชีที่ไม่ active แล้ว จึงครอบกรณีถูก Disable ด้วย
   - ตัดสินจาก `error.code` ไม่ใช่ status ตามกติกาของฝั่ง frontend
   - เป็นรูปแบบเดียวกับไฟล์ปฏิทินที่ `features/meetings/queries.ts:108-110` ดังนั้น comment "like everywhere else" ถูกต้อง

**SPEC 10 server ที่กำลังตื่น**
9. **ลองใหม่อัตโนมัติเฉพาะ GET:** ตรง และ diff นี้ไม่ได้เปลี่ยนส่วนนี้
   - การโหลดผู้สมัครซ้ำใช้ `retryWhileWaking` (`candidates/queries.ts:24`) และแสดง WAKING_MESSAGE ที่ `MeetingForm.tsx:80-81,290-292`
   - `ApiError` ไม่นับเป็น waking error (`api/errors.ts:179-181`) จึงไม่ลองซ้ำ ถ้าได้ 401 หลังรอ server ตื่น ก็ยังไป Login

## test ใหม่พิสูจน์อะไรได้จริง (วิเคราะห์จากโค้ดของ library ที่ติดตั้งไว้)

**ลำดับการทำงานใน TanStack Query 5.108.7**
- onError ของ MutationCache (ตัวจัดการกลาง) ทำงานก่อน (`node_modules/@tanstack/query-core/build/modern/mutation.js:206`)
- onError ที่ส่งให้ `mutate` ทำงานแบบ synchronous ตอน dispatch error (`mutationObserver.js:155-179`)
- การแจ้ง React ว่า session เปลี่ยนต้องรอ `setTimeout(0)` (`notifyManager.js` ที่ใช้ defaultScheduler)
- ผลคือในโค้ดเดิม navigate ไปหน้าของผู้สมัครเกิดก่อนที่ RequireAuth จะรู้ว่า session หมด

**กรณี "without" (ไม่มีข้อมูลของนัดหมาย)**
- ถ้าเป็นโค้ดเดิม `isFreeTo` จะเป็น true ระบบจึง push `/meetings/new?candidateId=…` จริง
- `went` จะมี candidateId แล้ว test fail
- กรณีนี้จึงพิสูจน์การแก้ได้ (จากการวิเคราะห์ ไม่ได้ย้อนโค้ดแล้วรันจริง)

**กรณี "with" (กรอก Title)** ตรวจไม่ได้
- ถ้าเป็นโค้ดเดิม navigation จะถูก block ดังนั้น `went` ไม่มี candidateId ไม่ว่าจะแก้หรือไม่
- เหลือแค่ `asked` ที่จะจับบั๊กได้ ซึ่งขึ้นกับว่า React commit สถานะ blocked ก่อน session render หรือไม่
- router ของ react-router 8.5.4 ส่งการอัปเดตผ่าน `startTransition` (`node_modules/react-router/dist/development/lib/components.js:157-161`)
- จากการวิเคราะห์ dialog น่าจะโผล่ขึ้นมาสั้น ๆ และ MutationObserver ในบรรทัด 457-460 จับได้ แต่ยืนยันไม่ได้หากไม่ย้อนโค้ด
- ถ้าอยากยืนยัน ให้ผู้เขียนย้อนบรรทัด 112-117 ชั่วคราวแล้วดูว่ากรณี "with" fail จริง

## 🔴 ต้องแก้
ไม่พบ

## 🟡 ควรปรับ
ไม่พบในส่วนที่เปลี่ยนรอบนี้

## ไฟล์ที่เกี่ยวข้อง
- `D:\Code\egg-meeting-manager\frontend\src\features\meetings\MeetingForm.tsx` (บรรทัด 109-118)
- `D:\Code\egg-meeting-manager\frontend\tests\pages\NewMeetingPage.test.tsx` (บรรทัด 450-472)
- `D:\Code\egg-meeting-manager\frontend\src\features\auth\session.ts`
- `D:\Code\egg-meeting-manager\frontend\src\api\queryClient.ts`
- `D:\Code\egg-meeting-manager\frontend\src\features\auth\RequireAuth.tsx`
- `D:\Code\egg-meeting-manager\frontend\src\components\LeaveGuard.tsx`
- ผลรัน test ทั้งชุด: `C:\Users\User\AppData\Local\Temp\claude\s\828033113696\scratchpad\l2\r5-audit-fulltest.txt`

## การจัดการ

| ข้อ | ผล | หมายเหตุ |
|---|---|---|
| test กรณี "with" พิสูจน์การแก้ได้หรือไม่ | ยืนยันแล้ว: ไม่ได้พิสูจน์ | ก่อนแก้ได้รันกับโค้ดเดิมแล้ว กรณี "without" ล้ม ส่วนกรณี "with" ผ่าน (ตัวจับ dialog ไม่เห็น dialog โผล่ขึ้นมา) จึงพิสูจน์การแก้ได้เฉพาะกรณี "without" ส่วนกรณี "with" มีไว้กันไม่ให้ dialog ขึ้นในอนาคต บันทึกไว้แล้วในตารางของ r4 |

ไม่เหลือ 🔴 และ 🟡 ในส่วนที่แก้ จบการตรวจของงานนี้
