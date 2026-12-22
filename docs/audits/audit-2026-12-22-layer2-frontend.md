# Audit ชั้น 2 ส่วน frontend: 2026-12-22

- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เคยเห็นบทสนทนาและไม่ได้รับผล audit รอบก่อน
- สำเนาที่ตรวจ: สำเนาของ commit `259f011` (โค้ดชุดที่ส่ง) ทำเมื่อ 09:20 ไม่มี `.git` และโฟลเดอร์ `audits/` มีไฟล์โจทย์ต้นฉบับ (.docx และฉบับข้อความ) และ `review.diff` คือส่วนที่ `frontend/` เปลี่ยนตั้งแต่ `e6e3fc2` ไม่รวม audits
- ขอบเขต: `frontend/` ทั้งโฟลเดอร์เทียบ `docs/SPEC.md` และ `docs/openapi.yaml` และ SPEC เทียบโจทย์ ผู้ตรวจรัน typecheck, lint และ test ได้ ส่วน build และ E2E ไม่ได้รัน
- ไม่ได้แก้รายงาน เพราะไม่มี path เต็มของเครื่อง

## ผลของผู้ตรวจ (คำต่อคำ)

# ผลตรวจ frontend เทียบ SPEC (สำเนา audit-2026-12-22-fe)

**สรุป:** ไม่พบ 🔴 พบ 🟡 2 ข้อ ข้อแรกเป็นจุดที่ไม่ตรง SPEC 4 (ข้อกำหนดร่วม, `docs/SPEC.md:272`) แต่เกิดเฉพาะบางกรณี

## สิ่งที่รันจริง (ใน `frontend/`)
- `npm run typecheck` ผ่าน (exit 0)
- `npm run lint` ผ่าน (exit 0, `--max-warnings 0`)
- `npm test` ผ่าน 41 ไฟล์ 748 test (exit 0, ใช้เวลาประมาณ 136 วินาที)
- ไม่ได้รัน `build`, e2e หรือเปิดแอปจริง เพราะคำสั่งที่ให้รันมีแค่สามอย่างข้างบน (ส่วน e2e ถูกบล็อกอยู่แล้ว)

## ไล่ SPEC ทีละข้อ

### หัวข้อ 3: เส้นทางและสิทธิ์
- **ตรง:** ยังไม่ login ถูกส่งไป `/login` (`frontend/src/features/auth/RequireAuth.tsx:22`)
- **ตรง:** login แล้วไป `/` เสมอโดยไม่จำหน้าเดิม (`frontend/src/pages/LoginPage.tsx:34`)
- **ตรง:** คนที่ login อยู่แล้วเปิด `/login` หรือ `/signup` ถูกส่งไป `/` (`LoginPage.tsx:34`, `SignUpPage.tsx:47`)
- **ตรง:** `/team`, `/meetings/new` และ `/meetings/:id/edit` ส่งคนที่ไม่มี permission ไป `/` (`frontend/src/routes.tsx:31-42`, `RequirePermission.tsx`)
- **ตรง:** ตัดสินจาก permission ไม่ใช่ชื่อ role ไม่พบ `role ===` ใน `src/` ยกเว้นใน mocks
- **ตรง:** Sign Up สำเร็จแล้วแสดง "Waiting for approval" ที่ path เดิม (`SignUpPage.tsx:176-195`)

### 4.1 Login
- **ตรง:** INVALID_CREDENTIALS แสดง "Incorrect email or password" (`frontend/src/api/errors.ts:10`)
- **ตรง:** บัญชีที่ยังไม่อนุมัติหรือถูกปิดใช้งาน แสดงสถานะตามจริงเป็นแบบ warning (`LoginPage.tsx:48,61`)
- **ตรง:** ไม่มี Guest (D2)

### 4.2 Dashboard
- **ตรง:** หัวการ์ด, บรรทัด title, "No interviewer yet", ป้าย Ended, พื้นการ์ดเทาในแท็บ History และ aria-label ของ View Details (`MeetingCard.tsx:25,31,46,52`)
- **ตรง:** `mine` อยู่ใน URL เสมอและใช้ replace (`DashboardPage.tsx:31`, `filters.ts:20,26`)
- **ตรง:** เปลี่ยนตัวกรองแล้วกลับหน้า 1, เลขหน้าเกินจำนวนจริงไปหน้าสุดท้าย, การพิมพ์คำค้นใช้ replace (`filters.ts:47`, `DashboardPage.tsx:39,50-52`)
- **ตรง:** Clear filters คืนค่าเริ่มต้นของ role (`filters.ts:53`)
- **ตรง:** ข้อความเมื่อไม่มีนัดหมายตาม role และแท็บ (`NoMeetings.tsx:21,29,36`)
- **ตรง:** ระหว่างรอผลใหม่ คงรายการเดิมและแสดงไอคอนโหลดในช่องค้นหา (`queries.ts:17-20`, `DashboardPage.tsx:124`)
- **ตรง:** โหลดซ้ำไม่สำเร็จแล้วคงรายการเดิมพร้อมข้อความ "Couldn't load meetings" ส่วนเงื่อนไขใหม่ที่โหลดไม่สำเร็จแสดงข้อความแทนรายการ (`DashboardPage.tsx:77-79,128-137`)

### 4.3 Booking / Edit
- **ตรง:** ข้อความใต้ช่อง Candidate Name, ล็อก Email/Position เมื่อเลือกผู้สมัคร, ปุ่ม "Use this candidate" และ "View candidate" (`MeetingForm.tsx:277,300-316`)
- **ตรง:** ผู้สมัครที่ปิดผลแล้วแสดง "Reopen to schedule" (`CandidateNameInput.tsx:47,86-91`) และ redirect พร้อมข้อความ (`NewMeetingPage.tsx:20-22`)
- **ตรง:** ช่อง Interviewers: Available/Busy/Checking, Disabled และ Busy เลือกไม่ได้ (`InterviewersField.tsx:44-50,68-73`)
- **ตรง:** ห้ามเลือกเวลาที่ผ่านแล้ว และหน้า Edit ไม่บังคับเปลี่ยนเวลาเดิม (`form.ts:66-83`)
- **ตรง:** ส่งเฉพาะช่องที่เปลี่ยน และปุ่มกดไม่ได้เมื่อไม่มีการเปลี่ยนแปลง (`form.ts:95-108`, `MeetingForm.tsx:244`)
- **ตรง:** บันทึกสำเร็จแล้วไปหน้าผู้สมัครด้วย replace (`MeetingForm.tsx:153`)
- **ตรง:** ปุ่ม Back (`MeetingForm.tsx:238`)
- **ตรง:** error ที่ไม่ใช่ของช่องใดแสดงเหนือปุ่มบันทึก (`MeetingForm.tsx:351-353`)
- **ตรง:** นัดที่ยกเลิกแล้ว redirect พร้อมข้อความ (`EditMeetingPage.tsx:20`)

### 4.4 Candidate Summary
- **ตรง:** ปุ่มทุกตัวตามตารางสิทธิ์และเงื่อนไข (`MeetingDetails.tsx:57,102-117`, `CandidatePage.tsx:148-160`)
- **ตรง:** ป้ายแท็บ "(n)", เลือกแท็บเริ่มต้นใหม่ทุกครั้งที่เข้าหน้า (key ตาม `location.key`) และไม่เก็บใน URL (`CandidatePage.tsx:34,72,107-108`)
- **ตรง:** Notes: "Last saved …", "Notes deleted" และโน้ตของคนอื่นอ่านอย่างเดียว (`InterviewNotes.tsx:44,63,74-85`, `candidates/queries.ts:58`)
- **ตรง:** Activity: ข้อความ "updated the meeting notes" และ "none" (`activity.ts`)
- **ตรง:** Add to Calendar แจ้งตาม error code และกดซ้ำไม่ได้ (`meetings/queries.ts:99-116`, `MeetingDetails.tsx:46-51`)

### 4.5 Dialog
- **ตรง:** ข้อความ Reject และ Disable ตรงตาราง (`TeamPage.tsx:231-244`)
- **ตรง:** dialog Cancel/Delete แสดง offset ของวันนัด (`MeetingDialogs.tsx:20`, `dates.ts:60`)

### 4.6 Sign Up
- **ตรง:** ข้อความของกติกาและ error ทุกข้อ (`SignUpPage.tsx:117-155`)
- **ตรง:** ไม่ส่ง Confirm Password ไป API (`SignUpPage.tsx:77`)
- **ตรง:** Met / Not met (`PasswordRules.tsx:17,19`)
- **ตรง:** ปุ่ม Show/Hide (`PasswordInput.tsx`)

### 4.7 Team
- **ตรง:** "Team (n)", "Waiting for approval (n)" และ "No one is waiting for approval" (`AppHeader.tsx:59-67`, `TeamPage.tsx:87-91`)
- **ตรง:** โหลดซ้ำไม่สำเร็จแล้วคงรายชื่อเดิมพร้อม "Couldn't load the team" และ "Try again" (`TeamPage.tsx:65-76`)
- **ตรง:** ข้อความเมื่อสำเร็จ (`team/labels.ts`)

### ข้อกำหนดร่วมของทุกหน้า
- **ตรง:** ธีม: ตั้งค่าก่อน paint (`frontend/index.html:16-24`), จำค่าที่เลือก (`ThemeProvider.tsx`) และตำแหน่งปุ่มสลับธีม
- **ตรง:** ชื่อปุ่มที่ซ้ำในแต่ละการ์ดหรือแถวขึ้นต้นด้วยข้อความที่มองเห็น รวมถึง "Try again: …" ของ Activity ที่เพิ่มใหม่ (`RetryNote.tsx:16`, `MeetingDetails.tsx:61-62`)
- **ตรง:** dialog Leave without saving (`LeaveGuard.tsx:50-59`)
- **ตรง:** Not Found (`NotFoundPage.tsx:10,14`)
- **ตรง:** Session expired (`LoginPage.tsx:64`)
- **ไม่ตรงบางกรณี:** ตำแหน่ง focus หลัง "Try again" ดู 🟡 ข้อ 1 นอกนั้นตรง (`useTryAgain.ts`; test ใน `frontend/tests/components/useTryAgain.test.tsx` ครอบคลุมทุกหน้า รวมถึงช่องกรอกและ Activity)
- **ตรวจไม่ได้:** contrast 4.5:1

### 4.8 Responsive
- **ตรวจไม่ได้:** ต้องใช้ Playwright ซึ่งไม่ได้รัน
- **ตรง (อ่านจากโค้ด):** ขนาด 44px/16px บนมือถือ (`theme/tokens.ts:123-126`) และเมนูบนแท็บเล็ตแสดงเฉพาะโลโก้ (`AppHeader.tsx:130-136`)

### 4.9 My Calendar
- **ตรง:** ช่วงวันที่ขอข้อมูล 6 สัปดาห์ (`dates.ts` `monthGrid`)
- **ตรง:** URL: เปลี่ยนเดือนเพิ่มประวัติ, เปลี่ยนวันใช้ replace, ค่าไม่ถูกต้องใช้วันนี้แบบ replace (`CalendarPage.tsx:24-26,50-51`)
- **ตรง:** aria-label ของแต่ละวัน (`MonthCalendar.tsx:89`)
- **ตรง:** จำนวนนัดของวัน, ข้อความเมื่อไม่มีนัด และป้าย Ended (`DayMeetings.tsx:42,49,76`)
- **ตรง:** ระหว่างโหลดเดือนใหม่ไม่แสดงจำนวนของเดือนเดิม (`CalendarPage.tsx:37`) และโหลดไม่สำเร็จแสดงแทนทั้งปฏิทินและรายการ (`CalendarPage.tsx:66-67`)

### หัวข้อ 5: ตารางสิทธิ์
- **ตรง:** frontend ใช้ permission เพื่อซ่อนปุ่มอย่างเดียว (`Can.tsx`, `MeetingDetails.tsx:57`)

### หัวข้อ 10: การรอ server (ส่วนที่ diff นี้เปลี่ยน)
- **ตรง:** ลองใหม่เองเฉพาะ GET (`api/queryClient.ts:9-12,26`; ไฟล์ปฏิทินและการโหลดผู้สมัครซ้ำเป็น GET)
- **ตรง:** รอเกิน 5 วินาที หรือได้ 502/503/504 ถือว่ากำลังรอ server ตื่น (`errors.ts:62-67`, `client.ts:95-102`)
- **ตรง:** เมื่อเลิกลองแล้ว หรือการบันทึกล้มเหลวด้วยสาเหตุนี้ แสดง "We couldn't reach the server. Please try again." (`errors.ts:83-87`, `PageStatus.tsx:52`)
- **ตรง:** ข้อความ waking แสดงเฉพาะระหว่างที่ยังรออยู่ ทุกจุดผ่าน `useWaking(pending, …)` (`useWaking.ts`)
- **ตรง:** Logout บอกว่ากำลังรอ server ทันทีเมื่อได้ 502 (`session.ts:114-140`, `AppHeader.tsx:26`)
- **ตรง:** ช่อง Interviewers แยกเหตุผลของแต่ละ query (`InterviewersField.tsx:30-32`)
- **ตรง:** รายชื่อในหน้า Team และแต่ละแถวแสดงข้อความรอ (`TeamPage.tsx:33,64,135,223-225`)
- **ตรง:** ส่วนย่อยของหน้า (Interviewers, Candidate Name, Activity) แสดงเพียง "Couldn't load …" (`RetryNote.tsx`)
- **ตรวจไม่ได้:** E2E และรายงาน Excel มีไฟล์อยู่ใน `frontend/e2e/` แต่ไม่ได้รัน

### SPEC เทียบโจทย์ต้นฉบับ (`assignment.txt`)
- **ตรง:** CRUD, pagination, title/description/due date/status, การเก็บข้อมูลถาวร, React + Express, REST, README และ deploy (SPEC หัวข้อ 2)
- **ตรง:** wireframe ทั้ง 4 หน้า ทั้งชื่อหัวข้อ ปุ่ม และช่องกรอก
- **ตรง:** ส่วนที่เลือกต่างจาก wireframe มีเหตุผลกำกับ ได้แก่ แท็บแทนสองส่วน, โน้ตแยกตามผู้เขียน และไม่มี Guest
- **ข้อสังเกต (ไม่จัดเป็นปัญหา):** ข้อ "Containerized … for deployment" ทำครบสามส่วนใน Compose แต่เว็บที่ deploy ใช้ container เฉพาะ backend ซึ่ง SPEC อธิบายเหตุผลไว้แล้ว (D1 และหัวข้อ 2 แถว "Container ครบ 3 ส่วน")

## ปัญหาที่พบ

### 🟡 1. คลิกบนหน้าระหว่างรอผลของ "Try again" ไม่ถูกนับว่าเป็นการ "คลิกที่อื่นบนหน้า"
**ไม่ตรง `docs/SPEC.md:272`**

**สาเหตุ:**
- `frontend/src/components/useTryAgain.ts:72` ไม่ยอมเลิกติดตาม focus เมื่อ `pointerdown` เกิดบนสิ่งที่ focus อยู่ ตั้งใจไว้สำหรับปุ่มที่กำลังโหลด
- แต่ระหว่างรอ focus อาจอยู่ที่หัวข้อของหน้า หรือที่ `<main>` ทั้งก้อน (`useTryAgain.ts:12`) และ `moveTo` ตั้ง `tabindex=-1` ให้ element นั้น (`useTryAgain.ts:14-17`)
- ผลคือคลิกบนข้อความใดก็ได้ใน `<main>` (หรือบนหัวข้อ) focus จะยังอยู่ที่เดิม และ `follow` ถือว่าผู้ใช้ยังไม่ได้ย้ายไปไหน (`useTryAgain.ts:34`)

**กรณีที่พัง:**
- กด "Try again" ด้วยคีย์บอร์ดในหน้าที่ยังไม่มีข้อมูล ซึ่ง focus จะรอที่ `<main>` ได้แก่ Candidate Summary, Edit Meeting, `/meetings/new?candidateId=` และตอนโหลด session ในหน้า Login/Sign Up หรือหน้าในแอป
- หรือในหน้าที่ focus รอที่หัวข้อ ได้แก่ Dashboard, Team และ Calendar เมื่อยังไม่มีข้อมูล
- ระหว่างรอ ผู้ใช้คลิกบนเนื้อหาของหน้า (หรือบนหัวข้อ)
- ถ้าโหลดล้มเหลวอีก focus จะเด้งกลับไปที่ปุ่ม "Try again" ถ้าสำเร็จจะย้ายไปที่หัวข้อ ทั้งที่ SPEC ห้ามย้ายกลับเมื่อผู้ใช้ "คลิกที่อื่นบนหน้า"
- ไม่มี test สำหรับกรณีนี้: test "lets go … clicks elsewhere" คลิกหลังล้มเหลวแล้ว ตอนที่ focus อยู่บนปุ่ม ไม่ใช่ระหว่างรอ
- ผลกระทบต่ำ: ข้อมูลไม่หาย มีแค่ focus ย้ายผิดที่

### 🟡 2. ฟอร์มนัดหมายอาจมีปุ่ม "Try again" สองปุ่มที่ชื่อเหมือนกันแต่ทำคนละอย่าง
- `CandidateNameInput.tsx:95` และ `InterviewersField.tsx:61` ไม่ส่ง `of` ให้ `RetryNote` ชื่อของทั้งสองปุ่มจึงเป็น "Try again" เหมือนกัน (`RetryNote.tsx:16`)
- **กรณีที่พัง:** backend ล่ม `/interviewers` ล้มตั้งแต่เปิดหน้า ผู้ใช้คลิกช่อง Candidate Name แล้ว `/candidates` ล้มอีก ผู้ใช้ screen reader จะเจอปุ่ม "Try again" สองปุ่มโดยไม่รู้ว่าปุ่มไหนของช่องใด
- SPEC 4 ข้อชื่อปุ่ม (`SPEC.md:269`) เขียนเฉพาะปุ่มที่ซ้ำในแถวหรือการ์ด ข้อนี้จึงเป็น "ควรปรับ" ตาม WCAG 2.4.6 ไม่ใช่การผิด SPEC โดยตรง

## สิ่งที่ไม่พบปัญหา
- **`useTryAgain`:** ตรวจกรณีอื่นแล้วไม่พบปัญหา ได้แก่ ย้าย focus ไปที่ตำแหน่งแทนปุ่ม, กลับมาที่ปุ่มเมื่อล้มเหลวอีก, ไม่ย้ายเมื่อหน้าโหลดซ้ำเองโดยไม่ได้กดปุ่ม, การพิมพ์หรือคลิกในช่องกรอก, การสลับหน้าต่าง และการไปหน้าถัดไปหลังโหลด session สำเร็จ
- **test ใน diff:** test ที่ดูไว้ (useTryAgain, waking ของ Logout, client) ถ้าย้อนโค้ดกลับจะ fail จริง เช่น test 502 ตอน Logout รอแค่ 1 วินาทีซึ่งโค้ดเดิมไม่ผ่าน
  - test "goes along to %s" ยอมให้ focus อยู่ที่หัวข้อหรือ `<main>` อย่างใดก็ได้ ถือว่าหลวมแต่ยังสอดคล้องกับ SPEC ("หากหน้ายังไม่มีหัวข้อ")
- **ไฟล์ใหม่:** `frontend/tests/components/useTryAgain.test.tsx` วาง path ตรงกับ source ไม่มี `any` และไม่มี test ที่ถูก skip

## ตรวจไม่ได้
- layout/responsive ที่ 360/768/1280, contrast และการเทียบภาพกับ `docs/design/`
- การรัน E2E และรายงาน Excel
- build และการเปิดแอปจริง
- ข้อความ "This password is too easy to guess" ซึ่งมาจาก backend (frontend แสดงข้อความจาก `details` ของช่อง password)

## การดำเนินการ (Lead)

| ข้อ | ผล | เหตุผล |
|---|---|---|
| 🟡1 คลิกบนเนื้อหาของหน้าระหว่างรอไม่ถูกนับว่าคลิกที่อื่น | แก้ที่ SPEC | ผู้ใช้ตัดสินให้เขียน SPEC ตามโค้ด: SPEC 4 บอกว่าการคลิกนอกตำแหน่งที่ focus รออยู่ทำให้เลิกตาม ส่วนการคลิกหรือแตะบนตำแหน่งนั้น ซึ่งอาจเป็นเนื้อหาหลักทั้งหน้า ไม่นับ เพื่อให้แตะเลื่อนหน้าระหว่างรอได้ ถ้าแก้โค้ดแทน การแตะเพื่อเลื่อนหน้าจะทำให้เลิกตาม focus |
| 🟡2 ฟอร์มนัดหมายอาจมีปุ่ม "Try again" ชื่อซ้ำกันสองปุ่ม | ไม่แก้ | ผู้ใช้ตัดสิน: ไม่ผิด SPEC 4 ซึ่งกำหนดชื่อเฉพาะปุ่มที่ซ้ำในแต่ละแถวหรือการ์ด และเกิดเฉพาะเมื่อโหลดทั้งรายชื่อผู้สัมภาษณ์และผู้สมัครไม่สำเร็จพร้อมกัน แต่ละปุ่มอยู่ถัดจากข้อความ "Couldn't load …" ของช่องตัวเอง |
| ตรวจไม่ได้: build, E2E, layout และ contrast | ตรวจแล้วโดย Lead | Lead รัน E2E แบบ CI จาก clone ของ `259f011` ผ่าน 17 path, 37 step และตรวจ layout 66 จุด ซึ่งรวมการตรวจ contrast และหน้าที่เลื่อนออกข้าง ในสำเนานั้น build ผ่าน รายงานอยู่ที่ `docs/e2e/e2e-report-2026-12-22-0916.xlsx` |
