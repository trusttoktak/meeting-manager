# Audit รอบ 2: แท็บหน้า Candidate, Last saved และผู้สมัครที่ปิดผลในฟอร์ม (17 ธ.ค. 2026)

ผลของผู้ตรวจคนนอกตัวใหม่ คำต่อคำ

---

## ผลตรวจ: `git diff -- frontend` เทียบ SPEC 3, 4.3, 4.4, ข้อกำหนดร่วม, 4.8, R12, R14, 10 และ frontend/CLAUDE.md

**ไม่พบ 🔴** พบ 🟡 4 ข้อ (อยู่ท้ายรายงาน)

### คำสั่งที่รันจริง (ที่ `frontend/`)
- `npm run typecheck`: exit 0
- `npm run lint`: exit 0 ไม่มี warning
- `npx vitest run --maxWorkers=2` กับ 3 ไฟล์ test ที่แก้ (CandidatePage, CandidatePage.dialogs, NewMeetingPage): ผ่าน 148/148
- ไฟล์ test ที่เหลืออีก 16 ไฟล์ (EditMeeting, Dashboard, Login, NotFound, features/*, components/*, lib/*): ผ่าน 192/192
- ไม่ได้รัน: `build`, การเปิด browser และ e2e เพราะคำสั่งตรวจห้ามไว้

### ไล่ spec ทีละข้อ

**หัวข้อ 3 การสัมภาษณ์หลายรอบ**
- Schedule Next Round เปิดฟอร์มพร้อมผู้สมัครคนเดิม: **ตรง** (CandidatePage.tsx:148-154 ไม่ได้เปลี่ยน) หลังจองแล้วกลับมาที่แท็บ Meeting Info (CandidatePage.test.tsx:187)
- Interviewer เห็นโน้ตและ feedback ของรอบก่อน: **ตรง** feedback อยู่ในแท็บ History ซึ่งมีจำนวนบอกที่ชื่อแท็บ ส่วน Interview Notes แสดงตลอด (CandidatePage.tsx:167-169)

**4.3 Booking Form**
- ผู้สมัครที่ปิดผลแล้วยังอยู่ในรายการพร้อม Passed/Rejected และ "Reopen to schedule": **ตรง** (CandidateNameInput.tsx:22, 45-49, 84-89) และ accessible name ของตัวเลือกมีทั้งผลและข้อความนี้ test: NewMeetingPage.test.tsx:266
- เลือกคนที่ปิดผลแล้ว: ไปหน้า Candidate Summary พร้อม "Reopen this candidate to schedule a meeting" โดยไม่เลือกในฟอร์ม: **ตรง ยกเว้นกรณีแข่งเวลาใน 🟡1** (MeetingForm.tsx:45-48, 98; CandidateNameInput.tsx:73-78; NewMeetingPage.tsx:20-21; RedirectWithMessage ใช้ `replace` จึงกด Back แล้วกลับมาที่ฟอร์ม) test: :266, :281
- เตือนก่อนออกโดยไม่นับช่องของผู้สมัคร: **ตรง** (form.ts:47-58 `hasMeetingChanges`; MeetingForm.tsx:163-166) ปล่อยผ่านเฉพาะ PUSH ที่มี state `toClosedCandidate` ส่วน Back/Forward ยังเตือน test: :281, :291, :301, :318, :735
- R14 กรณีเจ้าของอีเมลปิดผลแล้ว: แสดง "Outcome: …" พร้อมปุ่ม "View candidate" ซึ่งไปหน้า Summary แบบเดียวกับการเลือกจากรายการ: **ตรง** (MeetingForm.tsx:207-221) test: :371, :387 ส่วน "Use this candidate" ของคนที่ยัง In progress ไม่เปลี่ยน

**4.4 Candidate Summary**
- แท็บ "Meeting Info (n)" / "History (n)" ต่อจากส่วนหัว และ n เท่ากับจำนวนนัดในแท็บ: **ตรง** (CandidatePage.tsx:100-103, 159-166) test: CandidatePage.test.tsx:120
- เลือกแท็บเมื่อเปิดหน้า: Meeting Info ถ้ามีนัดที่ยังไม่สิ้นสุด มิฉะนั้น History: **ตรง** (CandidatePage.tsx:70) test: :120, :128
- ไม่สลับแท็บเอง: **ตรง** เพราะ state ตั้งครั้งเดียว test: :157 (ยกเลิกนัดสุดท้าย) และ :166 (มีนัดใหม่เข้ามา)
- แท็บไม่อยู่ใน URL และไม่เพิ่มประวัติ browser: **ตรง** test: :136 ตรวจทั้ง path และ `location.key`
- เลือกแท็บใหม่ทุกครั้งที่เข้าหน้า รวม refresh, Back และ Forward: **ตรง** ทำด้วย key ตาม `location.key` (CandidatePage.tsx:32-33) และรอข้อมูลใหม่ก่อนเลือกแท็บ (:41-42) test: :147, :176, :201
- ข้อความเมื่อว่าง "No upcoming meetings" / "No past meetings": **ตรง** (:101-102)
- Interview Notes อยู่ต่อจากแท็บและแสดงทุกแท็บ: **ตรง** (:167-169) test: :211
- "Last saved <วัน · เวลา>" ข้างปุ่ม Save Notes เมื่อมีโน้ตของตนเอง และไม่แสดงซ้ำในรายการของคนอื่น: **ตรง** (InterviewNotes.tsx:24-26, 57; dates.ts:18 รูปแบบ `MMM D, YYYY · h:mm A` ใช้ timezone ของ browser) test: :423, :431 และ test ลบโน้ตตรวจว่า "Last saved" หายไป
- ปุ่มตามสิทธิ์และสถานะ: **ตรง** logic ไม่เปลี่ยน test "who may do what" ปรับให้กดไปแท็บ History ก่อนตรวจนัดที่ผ่านแล้ว

**ข้อกำหนดร่วม "Leave without saving?"**: **ตรง** หัวข้อ ข้อความ และปุ่ม Stay/Leave ไม่เปลี่ยน (LeaveGuard.tsx:35-48) และหน้าที่ไม่ส่ง `isFreeTo` ทำงานเหมือนเดิม (:9)

**4.8 Responsive**: ระดับโค้ด**ตรง** ใช้ antd `Tabs` ชุดเดียวทุกขนาดจอ ไม่มีสีหรือ CSS ทับ `.ant-*` และตัวเลือกผู้สมัครตัดบรรทัดได้ (CandidateNameInput.tsx:80) ส่วนหน้าตาจริงที่ 360/768/1280px ทั้งธีมสว่างและมืด**ตรวจไม่ได้** เพราะไม่ได้เปิด browser

**R12**: **ตรง** เลือกคนที่ปิดผลแล้วในฟอร์มไม่ได้ และซ่อน Schedule Next Round (CandidatePage.tsx:148)
**R14**: **ตรง** ตามที่ไล่ใน 4.3

**หัวข้อ 10 (server กำลังตื่น)**: **ตรง** ตอนตรวจผู้สมัครที่ปิดผลแล้วและตอนโหลดหน้า Candidate ใช้ `PageStatus` ซึ่งแสดงข้อความ waking และลองใหม่เฉพาะ GET (queryClient.ts:18-22) ส่วน waking ในช่องค้นหาและ Notes ไม่เปลี่ยน ดูข้อสังเกตใน 🟡3

**frontend/CLAUDE.md**
- แปลงวันเวลาผ่าน `src/lib`: ตรง
- ย้าย `FeedbackValues` ไป `features/meetings/types.ts`: ตรง
- ไม่มี `any`
- กติกา "แท็บอยู่ใน URL" ขัดกับ SPEC 4.4 ที่ยกเว้นหน้านี้ไว้ชัด จึงยึด SPEC และถือว่า**ตรง**

**Accessibility**
- แท็บใช้คีย์บอร์ดได้ (rc-tabs: Arrow, Home/End, Enter/Space ที่ `@rc-component/tabs/es/TabNavList/index.js:289-358`)
- ปิด dialog แล้วปุ่มที่เปิดหายไป: focus ย้ายไปที่แท็บที่เลือกอยู่ (CandidatePage.tsx:79-98) test ใน dialogs ส่วน cancel
- label ครบ
- ลำดับ heading ดู 🟡2

### test พิสูจน์ได้จริงไหม
ไล่ดูทีละตัวว่าถ้าเอาโค้ดที่เพิ่มออก test จะ fail หรือไม่:
- :176 และ :187 fail ถ้าไม่มี gate `isFetchedAfterMount`
- :201 fail ถ้า key ไม่รวม `location.key`
- :281 fail ถ้าไม่มี `isFreeTo`
- :301 fail ถ้าไม่ตรวจว่าเป็น PUSH

สรุปว่า test ชุดใหม่ตรวจพฤติกรรมจริง

### 🟡 ควรปรับ
1. **ผู้สมัครถูกเปิดผลกลับระหว่างค้นหากับกดเลือก จะไม่ไปหน้า Summary ตาม spec** (MeetingForm.tsx:45, 98 + NewMeetingPage.tsx:20-23) โค้ดไม่ได้ไป `/candidates/:id` ตรง ๆ แต่ไป `/meetings/new?candidateId=…` แล้วโหลดผู้สมัครใหม่อีกครั้ง
   - กรณีที่พัง: Recruiter A ค้นเจอ Ivy (Passed) แล้ว B เปิดผล Ivy กลับ จากนั้น A กดตัวเลือก Ivy ที่ยังขึ้นว่า "Reopen to schedule"
   - ถ้า A กรอกข้อมูลนัดไว้ จะเจอ "Leave without saving?" กด Leave แล้วข้อมูลนัดหาย และได้ฟอร์มจองใหม่ที่เลือก Ivy ไว้ ไม่ใช่หน้า Summary
   - spec ไม่ได้พูดถึงกรณีนี้ แต่ test :301 ล็อกพฤติกรรมนี้ไว้แล้ว ควรให้ Lead หรือผู้ใช้ตัดสิน
   - ผลข้างเคียง: เส้นทางนี้ยิง GET ผู้สมัครคนเดิมสองครั้ง
2. **ลำดับ heading ข้ามระดับ** เมื่อลบ h2 "Meeting Info"/"History" ออก ลำดับกลายเป็น h1 (ชื่อผู้สมัคร) → h3 (ชื่อการ์ด MeetingDetails.tsx:45) → h2 "Interview Notes"
   - กรณีที่พัง: คนใช้ screen reader ที่ข้ามไปตาม heading จะเจอการ์ดนัดโดยไม่มีหัวข้อแม่ และ axe จะแจ้ง `heading-order`
   - ทางแก้: ปรับระดับ heading ของการ์ดในหน้านี้ หรือใส่ heading ให้ panel
3. **กลับมาหน้าเดิมแล้วเห็น skeleton แทนข้อมูลใน cache** (CandidatePage.tsx:41-42) ทุกครั้งที่กด Back/Forward หรือเปิดผู้สมัครเดิมซ้ำ จะไม่เห็นข้อมูลจนกว่า GET จะจบ
   - กรณีที่พัง: server กำลังตื่น (SPEC 10) ผู้ใช้จะเห็น skeleton พร้อมข้อความ waking ได้นานราว 1 นาที ทั้งที่ก่อนแก้เห็นข้อมูลผู้สมัครทันที
   - ไม่ผิด spec และเป็นราคาของการเลือกแท็บจากข้อมูลล่าสุด แต่ควรยืนยันว่ายอมรับได้
4. **ชื่อ test เกินสิ่งที่ตรวจ** NewMeetingPage.test.tsx:735 ชื่อบอก "…unless a closed one was picked" แต่ตรวจแค่กรณีที่เตือน ส่วนกรณีไม่เตือนมีอยู่แล้วที่ :281 จึงควรตัดท้ายชื่อออก

### ยังไม่ได้ตรวจ
หน้าตาจริงและพื้นที่กดสูง 44px ของแท็บบนมือถือ, contrast ของ "Reopen to schedule" และ "Last saved" ในธีมมืด, console error ใน browser และ `npm run build`

---

## การจัดการ (Agent Frontend)

| ข้อ | ผล | เหตุผล / หลักฐาน |
|---|---|---|
| 🟡 1 | ไม่แก้ Lead ตัดสินให้คงไว้และเพิ่มใน SPEC 4.3 แล้ว | SPEC 4.3 ไม่ได้พูดถึงกรณีที่ผู้สมัครถูกเปิดผลกลับระหว่างค้นหากับกดเลือก ตอนกดคนนั้นไม่ได้ปิดผลแล้ว การได้ฟอร์มจองที่เลือกคนนั้นไว้จึงตรงกับสิ่งที่ผู้ใช้อยากทำ และถ้ามีข้อมูลนัดอยู่ก็ถามก่อนเสมอ ทางเลือกคือไป `/candidates/:id` ตรง ๆ ซึ่งจะขึ้น "Reopen this candidate…" ทั้งที่เปิดผลแล้ว ส่วน GET สองครั้ง ครั้งที่สองตั้งใจให้เป็นข้อมูลล่าสุด |
| 🟡 2 | แก้แล้ว | test `keeps the headings in order with either tab, so that a screen reader skips no level` เห็น fail ก่อนแก้ (`expected 3 to be less than or equal to 2`) · ชื่อการ์ดใน `MeetingDetails.tsx` (ใช้เฉพาะหน้านี้) เป็น h2 เหมือนการ์ดของ Dashboard ซึ่งอยู่ใต้แท็บเช่นกัน ลำดับจึงเป็น h1 → h2 การ์ด → h2 Interview Notes · test helper `cardIn`/`titles` ใช้ level 2 ตาม · ลองใน Chrome แล้วหน้าตาไม่เปลี่ยน เพราะขนาดตัวอักษรกำหนดไว้เอง |
| 🟡 3 | ไม่แก้ Lead ยืนยันว่ารับได้ | เป็นราคาของ SPEC 4.4 ที่ให้เลือกแท็บตามข้อมูลตอนเข้าหน้าและห้ามสลับเองภายหลัง ถ้าแสดงข้อมูลเก่าก่อนแล้วค่อยเลือกแท็บ จะเกิดการสลับแท็บเองหลังผู้ใช้เห็นหน้าแล้ว ระหว่าง server ตื่น ผู้ใช้เห็นข้อความ waking ตาม SPEC 10 |
| 🟡 4 | แก้แล้ว | เปลี่ยนชื่อ test เป็น `asks also when only the candidate was entered` |
