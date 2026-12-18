# Audit: แก้ 🟡 6 ข้อของ audit ชั้น 2 frontend (รอบ 4)

- วันที่: 2026-12-18
- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เห็นบทสนทนาและไม่เห็นรอบก่อน ใช้ prompt กลางของ `../CLAUDE.md`
- ขอบเขต: `git diff HEAD -- frontend ':!frontend/README.md' ':!frontend/audits'` (HEAD `3bcf998`) หลังแก้ 🟡 ของรอบ 3 (`audit-2026-12-18-layer2-fixes-r3.md`) · SPEC 2, 4 ข้อกำหนดร่วม, 4.2, 4.3, 4.4, 4.6, 4.8, 5, 8 GET /meetings และ GET /interviewers, 10
- เหตุที่มีรอบนี้: ไม่เหลือ 🔴 ตั้งแต่รอบ 2 แต่โค้ดที่แก้หลังรอบ 3 ยังไม่มีคนนอกเห็น

## ผลของผู้ตรวจ (คำต่อคำ)

## สรุปผล
ไม่พบ 🔴 พบ 🟡 5 ข้อ ทุกข้อเป็นกรณีขอบหรือเรื่องคุณภาพของ test ไม่มีข้อไหนผิด SPEC ตรง ๆ

## คำสั่งที่รันจริง (ใน `D:\Code\egg-meeting-manager\frontend`)
- ตรวจแล้วว่า diff ที่ได้รับตรงกับ `git diff HEAD -- frontend ':!frontend/README.md' ':!frontend/audits'` ณ ตอนตรวจ (`diff -q` ได้ SAME)
- `npm run typecheck` → EXIT 0
- `npm run lint` → EXIT 0
- `npm test` รอบ 1 → **ล้ม 1 / ผ่าน 671** ข้อที่ล้มคือ `tests/pages/DashboardPage.test.tsx > dashboard (SPEC 4.2) > shows the next meetings first` ใช้เวลา 1971ms แล้วแจ้ง `TestingLibraryElementError: Unable to find role="heading"` (ผ่าน `firstCard` ที่ใช้ `waitFor` ค่าเริ่มต้น 1 วินาที บรรทัด 15)
- รันไฟล์นั้นแยก (`npx vitest run tests/pages/DashboardPage.test.tsx`) → ผ่าน 46/46
- `npm test` รอบ 2 → ผ่าน 672/672 (EXIT 0)
- อ่าน regex อีเมลของ zod 4.6.7 ใน backend (`backend/node_modules/zod/v4/core/regexes.js:34`) แล้ว**ตรงทุกตัวอักษร**กับ `EMAIL` ใน `src/features/auth/rules.ts:8` และ backend ตัดช่องว่างกับเปลี่ยนเป็นตัวเล็กก่อนตรวจ (`backend/src/lib/fields.ts:24-28`)

## ไล่ SPEC ทีละข้อ

**SPEC 2: ไม่กรอก Title แล้วได้ "ชื่อ – ตำแหน่ง"**: ตรง
- ฟอร์มส่ง title ว่างไปและให้ backend เติมให้ ช่องมี placeholder "Auto-filled if left blank" (`MeetingForm.tsx:258`)
- เพราะหลายนัดอาจได้ title เดียวกัน `tellApart` (`features/meetings/labels.ts:20-21`) จึงต่อเวลาเริ่ม และคำว่า ", Cancelled" ถ้านัดถูกยกเลิก ท้ายชื่อปุ่มสำหรับโปรแกรมอ่านหน้าจอ

**SPEC 4 ข้อร่วม: เตือนก่อนออกจากหน้า**: ตรง
- dialog มีหัวข้อ "Leave without saving?" ข้อความ "What you entered will be lost." และปุ่ม Stay / Leave (`LeaveGuard.tsx:48-60`) ส่วนการปิดแท็บหรือ refresh ใช้ `beforeunload` (`LeaveGuard.tsx:20-36`)
- prop `onAsk` ที่เพิ่มมาเป็น optional หน้า Sign Up (`SignUpPage.tsx:171`) และ Candidate (`CandidatePage.tsx:126`) จึงทำงานเหมือนเดิม
- กรณี session หมดอายุ: `RequireAuth` ถอดฟอร์มออกก่อนสั่ง `Navigate` จึงไม่มีอะไรกันไว้ ยกเว้นกรณีใน 🟡1

**SPEC 4 ข้อร่วม: ชื่อปุ่มสำหรับโปรแกรมอ่านหน้าจอขึ้นต้นด้วยข้อความที่มองเห็น**: ตรง
- `MeetingCard.tsx:52` ใช้ "View Details: <หัวการ์ด>, <เวลาเริ่ม>[, Cancelled]"
- `MeetingDetails.tsx:61-62` ใช้กับปุ่ม Edit Meeting, Cancel Meeting, Add to Calendar, Add Feedback, Activity และ Delete (บรรทัด 102-117) และรายการ "Feedback: …" (บรรทัด 94)
- ยังมีกรณีหายากที่ชื่อซ้ำกันได้ ดู 🟡3

**SPEC 4.2 Dashboard**: ตรง
- **เลขหน้า:** ไม่ส่ง `pageSize` จึงได้ค่าเริ่มต้น 10 ตาม API และแสดง Pager เมื่อ `totalPages>1` (`DashboardPage.tsx:93`)
- **เลขหน้าเกินจำนวนจริง:** ไปหน้าสุดท้ายแบบ replace (`DashboardPage.tsx:48-50`) และ `placeholderData` ไม่เก็บหน้าว่างที่ `totalPages>0` ไว้ (`meetings/queries.ts:17-20`) จึงไม่ขึ้น "No upcoming meetings" แวบมา มี test ที่ `DashboardPage.test.tsx:217-229`
- **คงรายการเดิมระหว่างโหลด:** ตอนนี้คงไว้ทั้งรายการที่มีข้อมูลและผลว่างที่ `totalPages===0` เฉพาะในแท็บเดิม (`meetings/queries.ts:17-20`)
  - ผลว่างที่คงไว้ยังแสดงข้อความเดิม เพราะใช้ `isShownFiltered` (`DashboardPage.tsx:45-46`, `66-71`) และใส่ `aria-busy`
  - ช่องค้นหาแสดงไอคอนหมุน (`MeetingFilterBar.tsx:34`, `DashboardPage.tsx:121`)
- **โหลดรายการซ้ำไม่สำเร็จ:** คงรายการไว้พร้อม "Couldn't load meetings" และปุ่ม "Try again" (`DashboardPage.tsx:125-134`, ไม่ได้แก้ใน diff นี้)

**SPEC 4.3 Booking Form**: ตรง
- **ผู้สมัครที่ปิดผลแล้ว:** เลือกจากรายการแล้วโหลดผู้สมัครคนนั้นใหม่ก่อน (`MeetingForm.tsx:109-114`, `candidates/queries.ts:21-27`)
  - ถ้าถูกเปิดผลกลับแล้ว เลือกเข้าฟอร์มตามปกติ ถ้ายังปิดอยู่ ไปหน้าของผู้สมัคร
  - เมื่อจะออกจากหน้า ไม่นับช่องของผู้สมัคร (`isFreeTo` บรรทัด 187)
  - เปลี่ยนชื่อ (บรรทัด 130) หรือกด "Use this candidate" (บรรทัด 118) ระหว่างโหลด จะยกเลิกการโหลดนั้น
  - กด Book ไม่ได้ระหว่างโหลด (บรรทัด 159, 176)
- **ผู้สัมภาษณ์:**
  - แสดงทั้งชื่อและอีเมล และค้นหาได้จากทั้งสองอย่าง (`InterviewersField.tsx:62-63`)
  - แสดงสถานะ Available / Busy และเลือกคนที่ Busy ไม่ได้ (บรรทัด 42, 65)
  - คนที่เลือกไว้แล้วกลายเป็น Busy มีคำเตือนที่ชื่อ (บรรทัด 95-100)
  - ระหว่างตรวจเวลาว่างแสดง "Checking" และเลือกคนใหม่ไม่ได้ แต่ยังเอาคนที่เลือกไว้ออกได้ (บรรทัด 28, 42, 65, 72) ถือเป็นสถานะกำลังโหลดตามข้อร่วมของ SPEC 4
  - สีไม่ใช่ตัวบอกอย่างเดียว เพราะมีข้อความกำกับ (บรรทัด 85)
- **อีเมลผู้สมัคร:** ตรวจรูปแบบเดียวกับ API ที่ `MeetingForm.tsx:225` และ `EditCandidateDialog.tsx:66` และ mock ใช้ตัวเดียวกัน (`mocks/meetings.ts:68`)
- **error ที่ไม่ได้เกิดจากช่องใดช่องหนึ่ง:** แสดงเหนือปุ่มบันทึก (`MeetingForm.tsx:283-285`, ไม่ได้แก้)

**SPEC 4.4 Candidate Summary**: ตรง
- เงื่อนไขการแสดงปุ่มไม่เปลี่ยน (`MeetingDetails.tsx:102-117`)
- Save Notes ซ่อนด้วย `<Can permission="candidate:update-notes">` (`InterviewNotes.tsx:67-71`) ทั้งสอง role มีสิทธิ์นี้ตาม SPEC 5 จึงยังแสดงเสมอ ส่วนผู้ไม่มีสิทธิ์จะเห็นช่องแบบอ่านอย่างเดียว (บรรทัด 55)

**SPEC 4.6 Sign Up (ใช้ตัวเตือนก่อนออกร่วมกัน)**: ตรง (`SignUpPage.tsx:171`)

**SPEC 4.8 Responsive**: ตรวจไม่ได้ เพราะรันได้แค่ typecheck, lint, test และคำสั่งอ่าน จึงไม่ได้เปิด browser
- จากโค้ด diff นี้เปลี่ยนแค่ไอคอน, aria และข้อความ ไม่แตะ layout ปุ่มเต็มความกว้างบนมือถือยังเหมือนเดิม (`MeetingForm.tsx:173-179`)

**SPEC 5 สิทธิ์ของแต่ละ role**: ตรง
- ตรวจจาก permission ไม่ใช่ชื่อ role: `InterviewNotes.tsx:26` และ `MeetingDetails.tsx:57`, `102-117`

**SPEC 8**: ตรง
- **GET /meetings:** ส่ง `view`, `status`, `q`, `mine` และ `page` (`meetings/queries.ts:11`)
- **GET /interviewers:** ส่ง `startAt` กับ `endAt` คู่กัน พร้อม `excludeMeetingId` (`meetings/queries.ts:44-50`) ถ้าไม่มีเวลา `available` เป็น null หน้าจอจึงไม่แสดงสถานะ (`InterviewersField.tsx:42`)
- typecheck ผ่านกับ type ที่สร้างจาก openapi

**SPEC 10: server ที่กำลังตื่น**: ตรง
- การโหลดผู้สมัครซ้ำเป็น GET ที่ลองใหม่เองเมื่อ server ยังไม่ตื่น (`candidates/queries.ts:23-24`)
- ข้อความ "Waking up the server…" แสดงผ่าน `useWaking` (`MeetingForm.tsx:80-81`, `286-288`) มี test "is mentioned while one picked as closed loads again"

**Timezone**: ตรง
- `tellApart` ใช้ `formatDateTime` จาก `src/lib/dates.ts` ซึ่งใช้ timezone ของ browser และ test กำหนด timezone ไว้ตายตัว

## 🔴 ต้องแก้
ไม่พบ

## 🟡 ควรปรับ

**1. session หมดอายุระหว่างโหลดผู้สมัครซ้ำ แล้วหน้ายังพาไปหน้าของผู้สมัคร** (`MeetingForm.tsx:113`)
- `onError: () => showCandidate(found)` ทำงานกับทุก error รวม 401
- **กรณีที่พัง:** session หมดอายุ แล้วผู้ใช้เลือกผู้สมัครที่ปิดผลแล้วจากรายการ
  - `MutationCache.onError` ล้าง session ซึ่งไปถึงหน้าจอหลัง `setTimeout(0)` แต่ callback ของ `mutate` เรียก `navigate` ทันที
  - ผล: push `/meetings/new?candidateId=…` เข้าประวัติก่อนถูกส่งไป `/login`
  - ถ้ามีการแก้ช่องของนัดหมายไว้ dialog "Leave without saving?" อาจโผล่แวบหนึ่ง ขัดกับ SPEC 4 ที่ว่า session หมดอายุให้ไปหน้า Login โดยไม่เตือน
- `useCalendarFile` ข้ามกรณี `UNAUTHENTICATED` ไว้แล้ว (`meetings/queries.ts:110`) แต่ทางนี้ไม่ได้ข้าม และไม่มี test ครอบ

**2. กด Stay ใน dialog แล้วการเลือกผู้สมัครที่ค้างอยู่หายไปเงียบ ๆ** (`MeetingForm.tsx:186`, `LeaveGuard.tsx:38-40`)
- **กรณีที่พัง:** เลือก Ivy (ปิดผลแล้ว) ซึ่งกำลังโหลดซ้ำ และอาจรอ server ตื่นนานถึงหนึ่งนาที แล้วกดลิงก์บนแถบเมนู → dialog ถาม → กด Stay
  - ไอคอนหมุนหายไป ฟอร์มไม่ได้เลือก Ivy และไม่ได้พาไปหน้าของเธอ ไม่มีข้อความบอก ผู้ใช้ต้องเลือกใหม่เอง
- ไม่ผิด SPEC แต่เป็นจุดที่ผู้ใช้อาจสับสน

**3. ชื่อปุ่มยังซ้ำกันได้ในกรณีหายาก** (`labels.ts:20-21`)
- นัดที่ถูกยกเลิก 2 นัดของผู้สมัครคนเดียว ที่เวลาเริ่มเดียวกันและ title อัตโนมัติเหมือนกัน (จอง 10:00 → ยกเลิก → จองใหม่ 10:00 → ยกเลิก) จะได้ชื่อ "Delete: Alice – Software Engineer, Dec 18, 2026 · 10:00 AM, Cancelled" ซ้ำกัน
- ใน Dashboard ผู้สมัครต่างคนที่ชื่อและตำแหน่งเหมือนกันและนัดเวลาเดียวกัน จะได้ "View Details: …" ซ้ำกัน ทั้งที่ลิงก์ไปคนละหน้า
- การ์ดสองใบนี้ก็ดูเหมือนกันด้วยตา จึงจัดเป็นข้อเล็ก

**4. test ที่พิสูจน์ได้ไม่เต็ม**
- `turning()` ใน `DashboardPage.test.tsx` (helper ใหม่) และ `screen.getByLabelText('loading')` ใน `NewMeetingPage.test.tsx` ("shows that one picked as closed is loaded again…") หา aria-label "loading" ของไอคอนที่ซ่อนจากโปรแกรมอ่านหน้าจอได้จากทั้งหน้า
  - จึงพิสูจน์ไม่ได้ว่าไอคอนอยู่ "ในช่องค้นหา" ตาม SPEC 4.2 ถ้าไอคอนหมุนไปโผล่ที่อื่นแทน test ก็ยังผ่าน
  - ฝั่ง NewMeetingPage มีการตรวจ `aria-busy` ของช่อง Candidate Name ช่วยไว้ แต่ฝั่ง Dashboard ไม่มี
- ใน test เดียวกันของ NewMeetingPage ส่วนที่ตรวจว่า "stays where the user went" จะผ่านแม้ไม่มี `onAsk` เพราะหลังกด Leave ฟอร์มถูกถอดออกไปแล้ว
  - พฤติกรรมของ `onAsk` ถูกพิสูจน์จริงใน test "leaves for where the user chose, with/without…" แทน

**5. test Dashboard ล้มเป็นบางครั้ง**
- `DashboardPage.test.tsx > shows the next meetings first` ล้มในการรันทั้งชุดรอบแรก แต่ผ่านเมื่อรันแยกและในรอบที่สอง
- test นี้ไม่ได้แก้ใน diff แต่ใช้ `waitFor` 1 วินาทีกับการเปิดแอปครั้งแรกของไฟล์
- **กรณีที่พัง:** CI ที่เครื่องโหลดหนักจะแดงแบบสุ่ม

## test ใหม่ที่พิสูจน์ได้จริง
ถ้าลบโค้ดที่เพิ่ม test เหล่านี้จะ fail
- "picks one who was reopened after the list was loaded…"
- "does not pick one who was reopened when the name was changed…": ต้องอาศัย reset ที่ `MeetingForm.tsx:130`
- "leaves for where the user chose, with/without…": ต้องอาศัย `onAsk`
- "cannot book while one picked as closed loads again…"
- "R14: keeps the candidate of Use this candidate…": ต้องอาศัย reset ที่บรรทัด 118
- "R8: says that it checks who is free…"
- test ชื่อปุ่มสองนัดที่ title ซ้ำ ทั้งใน `MeetingCard.test.tsx` และ `CandidatePage.test.tsx`
- test ผลว่างที่คงไว้ใน Dashboard
- test ผู้ไม่มี `candidate:update-notes`
- test รูปแบบอีเมลทั้งในฟอร์มจองนัดและ dialog แก้ผู้สมัคร

## หมายเหตุ
- e2e ที่ใช้ชื่อปุ่มแบบ string โดยไม่มี `exact` เช่น `candidate.spec.ts:170` `Feedback: ${title}` และ `new-meeting.spec.ts:100/110/162` `'Edit Meeting'` ยังตรงกับชื่อใหม่ เพราะ Playwright จับคู่แบบ substring ไม่ได้รัน e2e เพราะอยู่นอกคำสั่งที่อนุญาต
- ไม่ได้แก้ไฟล์ใด ๆ และไม่ได้เปิด `audits/`, `sessions/` หรือ `STATUS.md`
- ผล test เก็บไว้ที่ `C:\Users\User\AppData\Local\Temp\claude\s\828033113696\scratchpad\l2\r4-test.txt` (รอบแรกที่ล้ม 1 ข้อ) และ `C:\Users\User\AppData\Local\Temp\claude\s\828033113696\scratchpad\l2\r4-test-2.txt` (รอบที่สองผ่านครบ)

## การจัดการ

| ข้อ | ผล | วิธีแก้ / เหตุผล | test (เห็น fail ก่อนแก้) |
|---|---|---|---|
| 🟡1 session หมดอายุระหว่างโหลดผู้สมัครซ้ำ | แก้แล้ว | `onError` ของการโหลดซ้ำข้าม `UNAUTHENTICATED` เหมือน `useCalendarFile` ให้ไปหน้า Login อย่างเดียว | "R12: goes to Login without asking or a detour, with/without something about the meeting…" กรณี without ล้ม (push `/meetings/new?candidateId=…`) กรณี with ผ่านอยู่แล้ว (dialog กันการเปลี่ยนหน้าไว้ และหายไปเมื่อฟอร์มถูกถอด ตัวจับ dialog ด้วย MutationObserver ไม่เห็น dialog) |
| 🟡2 กด Stay แล้วการเลือกที่ค้างหายเงียบ ๆ | ไม่แก้ | ผู้ใช้เลือกจะไปที่อื่นแล้ว การโหลดจึงหยุด (กันไม่ให้คำตอบมาเปลี่ยนปลายทางของ dialog ตาม r2 🟡1) กด Stay กลับมาชื่อที่พิมพ์ยังอยู่ เลือกใหม่ได้ในคลิกเดียว ถ้าจะโหลดต่อหลัง Stay ต้องจำการเลือกไว้ข้ามการถาม ซึ่งซับซ้อนเกินกรณีที่เกิด | – |
| 🟡3 ชื่อปุ่มซ้ำในกรณีหายาก | ไม่แก้ | ทั้งสองกรณีการ์ดดูเหมือนกันด้วยตาตามที่ผู้ตรวจบอก จะให้ชื่อไม่ซ้ำต้องใส่สิ่งที่ผู้ใช้มองไม่เห็น ซึ่งขัดกับข้อกำหนดที่ให้ชื่อตามข้อความที่เห็น (เหตุผลเดียวกับ r1 🟡1 และ r3 🟡4) | – |
| 🟡4 test หาไอคอนหมุนจากทั้งหน้า | ไม่แก้ | ไอคอนเป็น `aria-hidden` ไม่มีความสัมพันธ์ที่เข้าถึงได้กับช่องค้นหา การจำกัดให้อยู่ในช่องต้องใช้โครงสร้าง DOM หรือ class ซึ่ง `frontend/CLAUDE.md` ห้าม ตำแหน่งไอคอนดูจากภาพใน smoke แล้ว ส่วน `onAsk` พิสูจน์ใน test "leaves for where the user chose…" ตามที่ผู้ตรวจบอก | – |
| 🟡5 test "shows the next meetings first" ล้มบางครั้ง | ไม่แก้ในชุดนี้ แจ้ง Lead | test มีก่อนงานนี้ (`53e668d`) ล้มเมื่อเปิดแอปครั้งแรกของไฟล์เกิน `waitFor` 1 วินาที ตอน `npm test` ใช้ worker เต็มเครื่อง (28 core) ที่นี่รันด้วย `--maxWorkers=2` ผ่านทุกครั้ง แก้เป็นเรื่องแยก (commit ของตัวเอง) ถ้า Lead เห็นว่าควรทำ | – |

ผลหลังแก้: typecheck, lint, vitest 40 ไฟล์ 674 test, build (ไม่มี mock), `--list` 17

รอบถัดไป: `audit-2026-12-18-layer2-fixes-r5.md` ตรวจเฉพาะส่วนที่แก้หลังรอบนี้ (`l2/layer2-fixes-r5-delta.diff`) เพราะส่วนอื่นผ่านคนนอกมาแล้ว
