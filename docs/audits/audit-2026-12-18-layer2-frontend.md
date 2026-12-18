# Audit ชั้น 2: Frontend ทั้งระบบเทียบ SPEC และ SPEC เทียบโจทย์ (ล่วงหน้า)

- วันที่: 18 ธ.ค. 2026 · ผู้เปิดผู้ตรวจ: Lead · ผู้ตรวจ: subagent ใหม่ ไม่เคยเห็นบทสนทนา
- สิ่งที่ตรวจ: สำเนาของ HEAD `2f54aa2` + งานที่รอ commit (หัวเว็บแท็บเล็ต, console error ใน E2E, ภาพใน Excel, type ใหม่, backend body) + เอกสารปัจจุบัน (tree `29fe3cd1`) ที่ `D:\tmp\mm-lead\audit-l2fe\`
- ขอบเขต: `frontend/src/` และ `frontend/tests/` ไม่รวม `frontend/e2e/` และ `frontend/tests/e2e/` · โจทย์: `assignment.txt` (ดึงจาก `20251009_Software Engineer_WebApp_Interview.docx`) และ `docs/wireframes/`
- prompt: ตามแม่แบบใน `CLAUDE.md` เพิ่มส่วนเทียบ SPEC กับโจทย์ของชั้น 2

## ผลของผู้ตรวจ (คำต่อคำ)

# รายงาน Audit ชั้น 2: Frontend เทียบ SPEC และ SPEC เทียบโจทย์

## สรุป
- **ไม่พบข้อ 🔴** ตรวจทั้ง `frontend/src` และ `frontend/tests` (ไม่รวม e2e) เทียบ SPEC §1–5, §8 (ฝั่งหน้าจอ), §9 และ §10 ข้อ waking server กับ `openapi.yaml` แล้ว พฤติกรรมที่ต้องเห็นบนหน้าจอตรงกับ spec เกือบทุกข้อ
- **พบ 🟡 6 ข้อ** ข้อที่ควรแก้ก่อนคือข้อ 1: ชื่อปุ่มสำหรับโปรแกรมอ่านหน้าจอซ้ำกันได้บน Candidate Summary (SPEC บรรทัด 267)
- **โจทย์เทียบ SPEC:** ทุกข้อในโจทย์และ wireframe 1–4 มีใน SPEC และ frontend ทำแล้ว ข้อที่ทำต่างจากโจทย์มีเหตุผลเขียนไว้ใน SPEC ทุกข้อ ไม่พบข้อที่ "ทำต่างโดยไม่มีเหตุผล"

## สิ่งที่รันจริง (ใน `D:\tmp\mm-lead\audit-l2fe\frontend`)
| คำสั่ง | ผล |
|---|---|
| `npm run typecheck` | ผ่าน (exit 0) |
| `npm run lint` | ผ่าน (exit 0, max-warnings 0) |
| `npm test` | 38 ไฟล์ 619 test ผ่านทั้งหมด (exit 0) stderr มีเพียง jsdom "Not implemented: navigation to another Document" |
| สร้าง type ใหม่ด้วย `npx openapi-typescript ../docs/openapi.yaml` ลง scratchpad แล้ว diff | ตรงกับ `src/api/schema.d.ts` ทุกบรรทัด |
| grep ใน src (ไม่รวม mocks) | ไม่มี `any`, ไม่มี `console.*`, ไม่มีข้อความไทยบนหน้าจอ, ไม่มี `dangerouslySetInnerHTML`/`innerHTML`/`eval`, ไม่มีการเช็กชื่อ role (ใช้ permission เท่านั้น) |

ไม่ได้รัน E2E, ไม่ได้เปิด server หรือ Docker และไม่ได้เปิดเว็บที่ deploy แล้ว ตามที่สั่ง

---

## ส่วนที่ 1: Frontend เทียบ SPEC ทีละข้อ

| SPEC | ข้อกำหนด | ผล | หลักฐาน |
|---|---|---|---|
| §4.1 Login | โลโก้ + "Candidate Meeting Scheduler", Email/Password, ปุ่ม Login | ตรง | `src/pages/LoginPage.tsx:56` |
| §4.1 / R10 | แจ้งสถานะบัญชี (PENDING/DISABLED) และ "Your session has expired" เมื่อ session หมด | ตรง | `LoginPage.tsx:64`, `src/api/errors.ts:8`, `src/api/queryClient.ts` (QueryCache/MutationCache onError → `endExpiredSession`) |
| §4.1 | ปุ่ม Show/Hide password | ตรง | `src/components/PasswordInput.tsx` (aria-label "Show password"/"Hide password") |
| §4.6 Sign Up | ข้อความ error ทุกช่อง, กฎรหัสผ่าน D12 (Met/Not met), "Meet every rule below" แสดงเฉพาะตอนกดส่ง, "Passwords do not match", ส่งแค่ {name,email,password}, หน้ารออนุมัติพร้อม "Back to Login" | ตรง | `src/pages/SignUpPage.tsx:21,133,190`, `src/features/auth/rules.ts`, `PasswordRules.tsx` |
| §4.2 Dashboard | หัว "Upcoming Meetings"/"Meeting History", มี `mine` ใน URL เสมอ, view/q/status/page อยู่ใน URL, หน้าละ 10, ถ้าเลขหน้าเกินจำนวนหน้าให้ไปหน้าสุดท้าย | ตรง | `src/pages/DashboardPage.tsx:21,29,43-44`, `features/meetings/filters.ts`, `Pager.tsx` |
| §4.2 บรรทัด 140 | หัวการ์ด "ชื่อ – ตำแหน่ง" และแสดง title เป็นบรรทัดรองถ้าต่างกัน | ตรง | `features/meetings/MeetingCard.tsx` |
| §4.2 บรรทัด 147 | การ์ด History พื้นเทา + ป้าย "Ended" ยกเว้นนัดที่ Cancelled | ตรง | `MeetingCard.tsx` |
| §4.2 บรรทัด 149–150 | "No meetings match your search" + "Clear filters" (คืนค่า mine ตาม role) | ตรง | `features/meetings/NoMeetings.tsx:21,23` |
| §4.2 บรรทัด 152 | ระหว่างรอผลค้นหาให้คงรายการเดิมและแสดง spinner ในช่องค้นหา | ตรงบางส่วน | ดู 🟡 ข้อ 4 (`features/meetings/queries.ts:16-17`) |
| §4.2 | โหลดไม่สำเร็จ: "Couldn't load meetings" + "Try again" โดยคงรายการเดิม | ตรง | `DashboardPage.tsx:25,121` |
| §4.3 Booking | หัว "Schedule a New Meeting", ปุ่ม "Book Meeting"/"Save Changes" | ตรง | `pages/NewMeetingPage.tsx:30`, `features/meetings/MeetingForm.tsx:156` |
| §4.3 บรรทัด 161 | Candidate Name ค้นจากชื่อหรืออีเมล แสดงชื่อ·อีเมล·ตำแหน่ง เลือกแล้วล็อก Email/Position, แก้ชื่อแล้วยกเลิกการเลือก | ตรง | `features/candidates/CandidateNameInput.tsx`, test "starts over with a new candidate…" |
| §4.3 บรรทัด 164 / R12 | ผู้สมัครที่ปิดผลแล้วมีป้าย outcome + "Reopen to schedule" เลือกแล้วไป Candidate Summary พร้อม "Reopen this candidate to schedule a meeting" และ LeaveGuard ไม่นับช่องของผู้สมัคร | ตรง | `CandidateNameInput.tsx:22`, `NewMeetingPage.tsx:21`, tests R12 ใน `tests/pages/NewMeetingPage.test.tsx:281-335` |
| §4.3 บรรทัด 164 (ท้าย) | ถ้าผู้สมัครถูกเปิดผลกลับก่อนผู้ใช้เลือก ให้เลือกในฟอร์ม "ตามปกติ" | ตรงบางส่วน | ดู 🟡 ข้อ 3 (`MeetingForm.tsx:45,98`, `NewMeetingPage.tsx:13`) |
| §4.3 / R14 | อีเมลซ้ำ: บอกว่าเป็นอีเมลของใคร + "Use this candidate" หรือแจ้ง outcome + "View candidate" | ตรง | `MeetingForm.tsx:203-219` |
| §4.3 / R1, R2 | ตรวจวันก่อนวันนี้, เวลาเริ่มเลยไปแล้ว, เวลาสิ้นสุด ≤ เวลาเริ่ม โดยไม่ตรวจซ้ำกับค่าเดิมที่บันทึกไว้ | ตรง | `features/meetings/WhenFields.tsx`, `form.ts` |
| §4.3 บรรทัด 169–170 / R8 | ผู้สัมภาษณ์ทุกคนที่ ACTIVE, ค้นได้ทั้งชื่อและอีเมล, Available/Busy, Busy เลือกไม่ได้, คนที่เลือกไว้แล้วไม่ว่างมีคำเตือน "· Busy", คนที่ถูกปิดบัญชีแสดง "Disabled", เลือกได้สูงสุด 10 คน | ตรงบางส่วน | `features/meetings/InterviewersField.tsx:25-46,68` ดู 🟡 ข้อ 6 |
| §4.3 / R3, R8 | error 409 overlap แสดงที่ช่อง start (มี details) | ตรง | `MeetingForm.tsx` (map details), mock `src/mocks/meetings.ts` |
| §4.3 | Edit: Save Changes กดไม่ได้จนกว่าจะแก้, ส่งเฉพาะ field ที่เปลี่ยน, Status ให้เลือกแค่ Pending/Confirmed, เปิด Edit ของนัดที่ยกเลิกแล้วต้องเด้งไปพร้อม "Cancelled meetings can't be edited" | ตรง | `MeetingForm.tsx:40,250`, `form.ts` (`toUpdateInput`), `pages/EditMeetingPage.tsx` |
| §4.4 Candidate Summary | แท็บ "Meeting Info (n)"/"History (n)", เปิดแท็บ upcoming ถ้ามีนัด, Interview Notes อยู่ใต้แท็บเสมอ | ตรง | `pages/CandidatePage.tsx:105-106` |
| §4.4 ปุ่มตามสิทธิ์และสถานะ | Edit (ไม่ cancelled + meeting:update), Cancel (ไม่ cancelled ไม่ ended + meeting:cancel), Add to Calendar (ไม่ cancelled ไม่ ended), Add Feedback (เริ่มแล้ว + เป็นผู้สัมภาษณ์หรือมี create-any), Activity (แสดงเสมอ), Delete (meeting:delete) | ตรง | `features/meetings/MeetingDetails.tsx:100-115` |
| §4.4 Notes / Feedback | "My notes", "Last saved …", โน้ตของคนอื่นเรียงใหม่สุดก่อน, ส่งข้อความว่าง = ลบ ("Notes deleted"), feedback "4 / 5" | ตรง | `features/candidates/InterviewNotes.tsx:50-70`, `MeetingDetails.tsx:92` |
| §4.4 / R13 | Outcome Passed/Rejected กดไม่ได้เมื่อยังมีนัดที่ยังไม่จบ พร้อมคำอธิบาย | ตรง | `features/candidates/OutcomeSelect.tsx` |
| §4.4 Activity / D11 | ข้อความ activity (updated the meeting notes, none, แสดงเฉพาะเวลาเริ่มเมื่อเลื่อนทั้งช่วง) | ตรง | `features/meetings/activity.ts`, `ActivityList.tsx` |
| §4.5 Dialog | ข้อความ confirm/cancel/delete/feedback ตาม wireframe, mask กดปิดไม่ได้, error ของ field มาจาก details | ตรง | `features/meetings/MeetingDialogs.tsx`, `components/ConfirmDialog.tsx`, `FormDialog.tsx` |
| §4.7 Team | "Waiting for approval (n)", "No one is waiting for approval", "(you)" แสดงแค่ role ไม่มีปุ่ม (R11), Role select + Approve/Reject/Disable/Enable, ข้อความแจ้งผลตาม spec, ตัวเลข Team (n) บนเมนู | ตรง | `pages/TeamPage.tsx:65,68,110,187`, `features/team/*`, `components/AppHeader.tsx` |
| ข้อกำหนดร่วม: เตือนก่อนออก | "Leave without saving?" / Stay / Leave และ beforeunload (ยกเว้นคลิก mailto) | ตรง | `components/LeaveGuard.tsx:23,38` |
| ข้อกำหนดร่วม บรรทัด 267 (WCAG 2.5.3) | ปุ่มที่ซ้ำกันในแต่ละการ์ดต้องมีชื่อที่บอกว่าเป็นของรายการใด | **ไม่ตรงในบางกรณี** | ดู 🟡 ข้อ 1 (`MeetingDetails.tsx:60`) |
| ข้อกำหนดร่วม บรรทัด 268 | contrast ≥ 4.5:1 ทั้งสองธีม | ตรง (ระดับ token) | test ของ tokens (`tests/theme/*`) ตรวจอัตราส่วนจากค่า token แต่หน้าจอจริงตรวจไม่ได้ |
| ธีม | สว่าง/มืดตาม localStorage หรือ prefers-color-scheme ไม่กะพริบตอนโหลด | ตรง (โค้ด) | `index.html:19-20` (boot script), `theme/ThemeProvider.tsx:22,31,39` |
| §4.8 Responsive | มือถือ <768: เมนู ☰ Drawer, ปุ่มเต็มความกว้าง, controlHeight 44; tablet 768–991 | ตรง (โค้ด) | `theme/tokens.ts:124-125`, `theme/useMediaQuery.ts`, `components/AppHeader.tsx` |
| §4.9 My Calendar | หัว/บรรทัดรอง/timezone, จำนวนนัดต่อวัน, aria-label "Dec 17, 2026, 2 meetings", "No meetings on this day", `?date=` (push/replace), "Couldn't load your calendar" | ตรง | `pages/CalendarPage.tsx:19-64`, `features/calendar/DayMeetings.tsx:49` |
| §5 สิทธิ์ (บรรทัด 365) | ใช้ permission จาก `/auth/me` เพื่อซ่อนปุ่ม ไม่เช็กชื่อ role | ตรงเกือบหมด | `features/auth/Can.tsx`, `RequirePermission`, `routes.tsx` มีข้อยกเว้นที่ 🟡 ข้อ 5 |
| §8 Error | ข้อความตาม code (NOT_FOUND, MEETING_CANCELLED, SERVICE_UNAVAILABLE …) | ตรง | `src/api/errors.ts:8-26` |
| §10 บรรทัด 754 waking | เกิน 5 วินาทีหรือได้ 502/503/504: แสดง "Waking up the server…" และลองใหม่อัตโนมัติเฉพาะ GET (20 ครั้ง ห่างกัน 5 วินาที) ส่วน mutation ไม่ retry | ตรง | `api/errors.ts:3`, `api/queryClient.ts:9-11` |
| 404 / crash | "Page not found" + "Back to Dashboard", errorElement เป็น CrashPage | ตรง | `pages/NotFoundPage.tsx:10`, `routes.tsx` |
| openapi | type ของ client ตรงกับ contract | ตรง | สร้าง type ใหม่แล้ว diff ไม่ต่าง |

---

## ส่วนที่ 2: ข้อค้นพบ

### 🔴 ต้องแก้
ไม่พบ

### 🟡 ควรปรับ

**1. ชื่อปุ่มสำหรับโปรแกรมอ่านหน้าจอซ้ำกันได้ (SPEC บรรทัด 267, WCAG 2.5.3)**
- `features/meetings/MeetingDetails.tsx:60` ใช้ `aria-label: \`${text}: ${title}\``
- ถ้าเว้น Title ว่างไว้ ระบบจะตั้งชื่อนัดเป็น "ชื่อ – ตำแหน่ง" ให้อัตโนมัติ (SPEC §2 บรรทัด 48) ดังนั้นทุกนัดของผู้สมัครคนเดียวกันที่ไม่มี title จะได้ชื่อเดียวกัน
- **กรณีที่พัง:** Recruiter จองนัด Alice สองนัดในอนาคตโดยไม่กรอก Title ทั้งคู่ บนแท็บ Meeting Info ผู้ใช้โปรแกรมอ่านหน้าจอจะได้ยินปุ่มชื่อเดียวกันสองชุด ได้แก่ "Edit Meeting: Alice – Software Engineer", "Cancel Meeting: …", "Delete: …" จึงแยกไม่ได้ว่าปุ่มไหนเป็นของนัดไหน และอาจยกเลิกหรือลบผิดนัด กรณีนี้เกิดได้กับนัดที่ใช้ title ซ้ำกันเองด้วย เช่น backend `src/sample-data.ts` ของ Frank มี "Round 2 – Incident exercise" สองนัด (อยู่คนละแท็บ จึงยังไม่ซ้ำกันในข้อมูลตัวอย่าง)
- `MeetingCard.tsx:50` ("View Details: …") ก็ซ้ำได้เหมือนกัน แต่ทุกปุ่มไปหน้าเดียวกัน ผลกระทบจึงต่ำกว่า
- test `tests/features/meetings/MeetingCard.test.tsx` ชื่อ "links to the candidate, by a name that tells the cards apart" render แค่การ์ดเดียว จึงไม่ได้พิสูจน์ว่าแยกการ์ดได้จริงตามที่ชื่อบอก
- **แนะนำ:** ใส่วันและเวลาใน label ด้วย เช่น "Edit Meeting: Alice – Software Engineer, Dec 18, 10:00 AM"

**2. ช่องอีเมลผู้สมัครใช้ตัวตรวจคนละตัวกับ backend**
- `MeetingForm.tsx:203` และ `features/candidates/EditCandidateDialog.tsx:65` ใช้ `type: 'email'` ของ antd (async-validator) ซึ่งหลวมกว่า `z.email` ของ backend (`backend/src/lib/fields.ts:29`)
- หน้า Login และ Sign Up ใช้ `EMAIL` ใน `features/auth/rules.ts` ที่เขียนให้ตรงกับ zod อยู่แล้ว
- **กรณีที่พัง:** กรอก `a!b@example.com` หรือ `ä@example.com` แล้ว frontend ปล่อยผ่าน backend ตอบ 400 กลับมา ข้อความขึ้นที่ช่องได้ (map จาก details) แต่ใช้คำของ server ("Enter a valid email.") ไม่ใช่ "Enter a valid email address" และผู้ใช้ต้องรอ round-trip
- mock ใช้ regex หลวมกว่านี้อีก (`src/mocks/meetings.ts` `checkPerson`: `^\S+@\S+\.\S+$`) test จึงจับความต่างนี้ไม่ได้

**3. เลือกผู้สมัครที่ "เพิ่งถูกเปิดผลกลับ" แล้วฟอร์มเริ่มใหม่ ข้อมูลนัดที่กรอกไว้หาย (SPEC บรรทัด 164 ท้ายย่อหน้า)**
- spec ให้ "เลือกผู้สมัครคนนั้นในฟอร์มตามปกติ" แต่โค้ดพาไปที่ `/meetings/new?candidateId=` (`MeetingForm.tsx:45,98`) ซึ่ง `NewMeetingPage.tsx:13` mount ฟอร์ม `NextRound` ใหม่ด้วย key ใหม่
- **กรณีที่พัง:** ผู้ใช้กรอก Title, วัน, เวลา และผู้สัมภาษณ์ไว้ก่อน แล้วพิมพ์ชื่อผู้สมัครที่รายการค้นหายังแสดงเป็น Passed ระหว่างนั้นมีคนกด Reopen ให้ เมื่อผู้ใช้เลือกชื่อนั้น ระบบจะถาม Leave ก่อน (`tests/pages/NewMeetingPage.test.tsx:301-316`) แต่ถ้ากด Leave ข้อมูลนัดทั้งหมดหายและต้องกรอกใหม่
- เกิดเฉพาะเมื่อมีคนเปิดผลกลับพร้อมกันพอดี (race) จึงเป็น 🟡

**4. รายการที่ค้นแล้วว่างจะไม่ถูกคงไว้ระหว่างรอผลค้นหาครั้งถัดไป (SPEC บรรทัด 152)**
- `features/meetings/queries.ts:16-17` คงข้อมูลเดิมไว้เฉพาะเมื่อ `previous?.data.length` มากกว่า 0
- **กรณีที่พัง:** พิมพ์ "zz" แล้วขึ้น "No meetings match your search" จากนั้นพิมพ์ต่อเป็น "zzz" ระหว่างรอผล พื้นที่รายการจะกลายเป็น skeleton และช่องค้นหาไม่มี spinner (`DashboardPage.tsx:111` ใช้ `isLoading={isPlaceholderData}`)
- ผลกระทบด้านการใช้งานน้อย แต่ไม่ตรงตัวอักษรของ spec ที่ว่า "แสดงสัญลักษณ์กำลังโหลดในช่องค้นหา"

**5. ปุ่ม Save Notes ไม่ได้ซ่อนตาม permission (SPEC §5 บรรทัด 358, 365)**
- `features/candidates/InterviewNotes.tsx:61-63` ไม่ได้ครอบด้วย `Can permission="candidate:update-notes"`
- ตอนนี้ไม่มีผลที่มองเห็น เพราะทั้งสอง role มีสิทธิ์นี้
- **กรณีที่พัง:** ถ้าเพิ่ม role ที่ไม่มีสิทธิ์นี้ในอนาคต ซึ่ง spec บอกว่าควรแก้แค่ตารางสิทธิ์ ปุ่มจะยังแสดงอยู่และกดแล้วได้ 403

**6. สถานะ Busy หายชั่วคราวเมื่อเปลี่ยนเวลา (SPEC บรรทัด 170)**
- `features/meetings/queries.ts:41-47` (`useAvailability`) ไม่มี placeholderData และ query key เปลี่ยนตามช่วงเวลา
- ระหว่างโหลด `InterviewersField.tsx:31-38` ได้ `status: null` และ `isBusy: false` คนที่ไม่ว่างในช่วงเวลาใหม่จึงเลือกได้ชั่วครู่
- backend ตรวจ R8 ซ้ำและตอบ `INTERVIEWER_OVERLAP` ที่ช่อง start ข้อมูลจึงไม่เสียหาย เป็นแค่เรื่องประสบการณ์ใช้งาน

---

## ส่วนที่ 3: คุณภาพของ test

- **โดยรวมดี:** ส่วนใหญ่ render ทั้งแอปผ่าน router และ MSW แล้วตรวจสิ่งที่ผู้ใช้เห็น (role/name/text) ไม่ได้ตรวจว่า mock ถูกเรียก ใช้นาฬิกาคงที่ (2026-12-16T03:00Z) และ TZ Asia/Bangkok ชื่อ test มีรหัส R ตามกติกา และข้อความสำคัญใน spec ทุกข้อมีใน test อย่างน้อยหนึ่งไฟล์
- **ข้อจำกัดที่ควรรู้:**
  - test ทุกตัววิ่งกับ mock ที่เขียนแยกจาก backend (`src/mocks/*`) จึงพิสูจน์ได้แค่ว่าตรงกับ mock ไม่ใช่ backend จริง ตัวอย่างที่ต่างกันจริงคือ regex อีเมลใน 🟡 ข้อ 2 ส่วน type ตรงกับ openapi (ตรวจแล้ว)
  - test ของ MeetingCard ที่ชื่อบอกว่า "tells the cards apart" ไม่ได้พิสูจน์สิ่งนั้น (🟡 ข้อ 1)
  - `tests/features/auth/rules.test.ts` และ `Can.test.tsx` สั้นมาก แต่สิ่งที่ตรวจยังถูกต้อง
- ไม่พบ test ที่ skip, test ที่ไม่มี assertion หรือ test ที่ assert ค่าที่โค้ดคืนมาแทนค่าจาก spec

## ส่วนที่ 4: ตรวจไม่ได้ในรอบนี้ (ห้ามเปิด browser/server)
- contrast และการจัดวางจริงที่ 360/768/1280px เทียบกับ `docs/design/` (ตรวจได้แค่ระดับ token และโค้ด)
- ธีมไม่กะพริบตอนโหลดใน browser จริง
- ดาวน์โหลดไฟล์ .ics ใน browser จริง
- พฤติกรรมเมื่อต่อกับ backend จริง รวมถึง waking server บน Render

---

## ส่วนที่ 5 (ชั้น 2): SPEC เทียบโจทย์ต้นฉบับ (`assignment.txt` ตรงกับ .docx และ .docx ไม่มีรูป)

| ข้อในโจทย์ | ใน SPEC | ผล | Frontend ทำแล้วหรือยัง |
|---|---|---|---|
| Add meeting (title, description, due date, status) | §2 บรรทัด 45–50, §4.3 (due date = วัน + เวลาเริ่ม + เวลาสิ้นสุด, description = Notes) | ทำต่างโดยมีเหตุผล (แยก due date เป็นช่วงเวลาเพราะเป็นนัดสัมภาษณ์) | ✓ `NewMeetingPage`/`MeetingForm` |
| List + pagination | §2 บรรทัด 46, §4.2 | ครบ | ✓ หน้าละ 10, `Pager.tsx` |
| Edit (title, description, due date, status) | §4.3, §3 "สถานะของนัดหมาย" (บรรทัด 107), D3 | ทำต่างโดยมีเหตุผล: ฟอร์ม Edit เลือกได้แค่ Pending/Confirmed ส่วน Cancelled ทำผ่านปุ่ม Cancel Meeting และแก้กลับไม่ได้ | ✓ `MeetingForm.tsx:40` |
| Delete | §2 บรรทัด 45, §4.4 | ครบ (ปุ่มอยู่ที่ Candidate Summary) | ✓ `MeetingDetails.tsx:114-115` |
| Persist | §2 (PostgreSQL) | ครบ | ฝั่ง backend |
| React/Vue | §2, §6 (React) | ครบ | ✓ |
| Node Express/FastAPI, REST CRUD | §2, §8 | ครบ | ฝั่ง backend |
| README | §12 บรรทัด 793, §13 | ครบ | มี `frontend/README.md` และ README หลักอยู่นอกขอบเขตนี้ |
| Container 3 ส่วน | §2 บรรทัด 53 | ครบ | มี `frontend/Dockerfile` + nginx template (ดูแล้วไม่มีปัญหา) และ `tests/docker-build.test.ts` |
| Deploy | D1, §10 | ครบ | waking-server UX ทำแล้ว (`queryClient.ts`) |
| Bonus: auth | §4.1, §4.6, §9 | ครบ | ✓ |
| Bonus: UI design | §2 บรรทัด 55, `docs/design/*.svg` | ครบ (ใช้ SVG แทน Figma) | ข้อความใน SVG ตรงกับที่ implement |
| Bonus: tests | §10 | ครบ | ✓ 619 test |
| Bonus: CI/CD | §10 บรรทัด 742 | ครบ | นอกขอบเขต frontend |
| WF1 Company logo + title | D14 | ทำต่างโดยมีเหตุผล (โจทย์ไม่ได้ให้ไฟล์โลโก้มา จึงใช้โลโก้ของแอป) | ✓ `LoginPage.tsx`, `Logo.tsx` |
| WF1 Email/Password/Login | §4.1 | ครบ | ✓ |
| WF1 Continue as Guest (optional) | D2 | ทำต่างโดยมีเหตุผล (ไม่รองรับ เพราะคนนอกจะเห็นข้อมูลผู้สมัคร) | ไม่มีปุ่ม (ตรง spec) |
| WF1 Logout | §4 header | ครบ | ✓ `AppHeader.tsx` |
| WF2 "Upcoming Meetings", การ์ด "Alice – Software Engineer", วันเวลาแบบ "Oct 12, 2025 · 10:00 AM – 11:00 AM", Confirmed/Pending, "View Details" | §4.2 | ครบ | ✓ |
| WF3 "Schedule a New Meeting", Candidate Name (autocomplete/free text), Position dropdown, Date, Start/End, Meeting type (Onsite / Zoom / Google Meet), Notes, "Book Meeting" | §4.3, §2 บรรทัด 54 | ครบ | ✓ `NewMeetingPage.tsx:30`, `MeetingForm.tsx:156` |
| WF4 Header ชื่อ + ตำแหน่งที่สมัคร | §4.4 | ครบ | ✓ |
| WF4 Meeting Info / History | §4.4 | ทำต่างโดยมีเหตุผล (เป็นแท็บ "Meeting Info (n)"/"History (n)" แทนการเรียงต่อกันใน design SVG) | ✓ `CandidatePage.tsx:105-106` |
| WF4 Interview Notes (text area ของ recruiter/engineer) | §4.4 บรรทัด 214 | ทำต่างโดยมีเหตุผล (แยกโน้ตตามผู้เขียน คนละ 1 รายการต่อผู้สมัคร) | ✓ `InterviewNotes.tsx` |
| WF4 Edit Meeting / Cancel Meeting / Add Feedback | §4.4 | ครบ (แสดงตามสิทธิ์และสถานะ) | ✓ `MeetingDetails.tsx:100-103` |

ไม่พบข้อที่ "ขาด" หรือ "ทำต่างโดยไม่มีเหตุผล" ส่วนฟีเจอร์ที่เพิ่มเกินโจทย์ (Team, Sign Up, My Calendar, Outcome, Activity, ธีม) ระบุไว้ใน SPEC §2 บรรทัด 57 "ส่วนที่เพิ่มเติมจากโจทย์"

---

## ไฟล์ที่อ้างถึง (path เต็ม)
- `D:\tmp\mm-lead\audit-l2fe\frontend\src\features\meetings\MeetingDetails.tsx` (🟡 1)
- `D:\tmp\mm-lead\audit-l2fe\frontend\src\features\meetings\MeetingCard.tsx` (🟡 1)
- `D:\tmp\mm-lead\audit-l2fe\frontend\tests\features\meetings\MeetingCard.test.tsx` (🟡 1, test)
- `D:\tmp\mm-lead\audit-l2fe\frontend\src\features\meetings\MeetingForm.tsx` (🟡 2, 3)
- `D:\tmp\mm-lead\audit-l2fe\frontend\src\features\candidates\EditCandidateDialog.tsx` (🟡 2)
- `D:\tmp\mm-lead\audit-l2fe\frontend\src\mocks\meetings.ts` (🟡 2, regex ของ mock)
- `D:\tmp\mm-lead\audit-l2fe\frontend\src\pages\NewMeetingPage.tsx` (🟡 3)
- `D:\tmp\mm-lead\audit-l2fe\frontend\src\features\meetings\queries.ts` (🟡 4, 6)
- `D:\tmp\mm-lead\audit-l2fe\frontend\src\features\candidates\InterviewNotes.tsx` (🟡 5)
- `D:\tmp\mm-lead\audit-l2fe\frontend\src\features\meetings\InterviewersField.tsx` (🟡 6)

ระหว่างตรวจไม่ได้แก้ไฟล์ใดเลย ไฟล์เดียวที่สร้างคือไฟล์ชั่วคราวใน scratchpad (type ที่สร้างจาก openapi และ PNG ที่ render จาก design SVG)

## การจัดการของ Lead

ผู้ใช้สั่งแก้ทั้ง 6 ข้อ (18 ธ.ค.) Agent Frontend แก้โดยเขียน test ก่อน และตรวจ 5 รอบด้วยผู้ตรวจคนนอก รอบสุดท้ายไม่เหลือ 🔴 (`frontend/audits/audit-2026-12-18-layer2-fixes*.md`)

| ข้อ | ผล | แก้อย่างไร |
|---|---|---|
| 🔴 | ไม่มี | |
| 🟡1 ชื่อปุ่มซ้ำกันได้ | แก้แล้ว | ชื่อปุ่มของนัดบอกเวลาเริ่มด้วย test ของ MeetingCard render 2 การ์ดชื่อเดียวกันจริง |
| 🟡2 ตัวตรวจอีเมล | แก้แล้ว | ช่องอีเมลผู้สมัครใช้ตัวตรวจเดียวกับหน้า Login และ Sign Up และ mock ตรวจแบบเดียวกัน |
| 🟡3 เลือกผู้สมัครที่เพิ่งเปิดผลกลับ | แก้แล้ว | โหลดผู้สมัครใหม่ก่อน ถ้าเปิดผลกลับแล้วให้เลือกในฟอร์มเดิม ข้อมูลที่กรอกไม่หาย |
| 🟡4 รายการว่างระหว่างค้นหา | แก้แล้ว | คงผลว่างไว้และหมุนในช่องค้นหาระหว่างรอผล |
| 🟡5 Save Notes ไม่ครอบ permission | แก้แล้ว | ซ่อนเมื่อไม่มี `candidate:update-notes` |
| 🟡6 Busy หายชั่วคราว | แก้แล้ว | ระหว่างตรวจว่าใครว่าง แสดง Checking และเลือกคนใหม่ไม่ได้ ผู้ใช้รับสถานะ Checking และ Lead เติมใน SPEC 4.3 แล้ว |
