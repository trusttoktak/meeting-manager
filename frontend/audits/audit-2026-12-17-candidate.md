# Audit รอบ 1: งานที่ 6 Candidate Summary และกลุ่ม ก (17 ธ.ค. 2026)

ผลของผู้ตรวจคนนอก คำต่อคำ

---

# ผลตรวจ: หน้า Candidate Summary, dialog และฟอร์มจอง (frontend)

**สรุป:** 🔴 1 ข้อ, 🟡 7 ข้อ ปุ่มตามสิทธิ์และสถานะ ข้อความ error และรูปแบบเวลาตรงกับ SPEC

**สิ่งที่รันจริง**
- `npm run typecheck` ผ่าน
- `npm run lint` ผ่าน
- `npx vitest run --maxWorkers=2` ผ่าน 24 ไฟล์ 379 test

**นอกเหนือจากคำสั่งที่ให้ไว้**
- เขียน test ชั่วคราว 4 ข้อใน scratchpad นอก repo แล้วรันด้วย vitest กับโค้ดชุดนี้ เพื่อยืนยัน 🔴1, 🟡1 และกรณี session หมดอายุ ลบทิ้งแล้ว ไม่ได้แก้ไฟล์ในโปรเจกต์
- `sed` เพื่ออ่าน `docs/openapi.yaml` ถูกกฎห้ามแก้ `docs/` บล็อก จึงอ่านด้วยเครื่องมือ Read แทน

**ยังไม่ได้ทำ:** ไม่ได้เปิด browser จริง ข้อที่ขึ้นกับการแสดงผลจริงจึงระบุเป็น "ตรวจไม่ได้"

---

## ก. ไล่ SPEC ทีละข้อ

### หัวข้อ 3: ขั้นตอนการใช้งาน

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| `/candidates/:id` เข้าได้ทั้งสอง role, `/meetings/new` และ `/edit` กันด้วย permission | ตรง | `src/routes.tsx:25-33` |
| View Details → Candidate → Schedule Next Round / Edit | ตรง | `MeetingCard.tsx:50`, `CandidatePage.tsx:120`, `MeetingDetails.tsx:78` |
| Upcoming / History แบ่งตาม API | ตรง | `CandidatePage.tsx:131,135` |
| Session หมดอายุขณะมีโน้ตค้าง: ไป `/login` พร้อม "Your session has expired" โดยไม่ถาม | ตรง | ยืนยันด้วย test ชั่วคราว (ไม่มี test นี้ใน repo) |

### หัวข้อ 4.2: การ์ดและแท็บ History

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| หัวการ์ด "ชื่อ – ตำแหน่ง" และ title บรรทัดรองเมื่อต่างกัน | ตรง | `MeetingCard.tsx:21,35,40` |
| ชื่อผู้สัมภาษณ์ไม่มีอีเมล, "No interviewer yet" | ตรง | `MeetingCard.tsx:45` |
| History พื้นเทา, "Ended" คู่สถานะเดิม, Cancelled ไม่มี Ended | ตรง | `MeetingCard.tsx:24,30`, `DashboardPage.tsx:79` |
| ตัวอักษรบนพื้นเทา contrast ≥ 4.5:1 | ตรง | `tokens.test.ts` (`pastText`, `pastSecondary`) |

### หัวข้อ 4.3: Booking Form

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ค้นชื่อหรืออีเมล, แสดงชื่อ อีเมล ตำแหน่ง, เลือกแล้วล็อก Email และ Position | ตรง | `CandidateNameInput.tsx:37-42`, `MeetingForm.tsx:209,214` |
| ข้อความใต้ Candidate Name | ตรง | `MeetingForm.tsx:174` (หน้า Edit ไม่แสดง เพราะเปลี่ยนผู้สมัครไม่ได้) |
| อีเมลซ้ำ: บอกชื่อ, "Use this candidate", ถ้าปิดผลแล้วแสดงผลแทนปุ่ม | ตรง | `MeetingForm.tsx:193-206` |
| ผู้สมัครที่ปิดผลแล้วอยู่ในรายการพร้อมผล แต่เลือกไม่ได้ | ตรง | `CandidateNameInput.tsx:39-41` |
| `?candidateId=` เลือกไว้ให้ และ redirect เมื่อปิดผลแล้ว | ตรง | `NewMeetingPage.tsx:20-23` |
| Interviewers: ชื่อและอีเมล, Available/Busy, Busy เลือกไม่ได้, เตือนที่ชื่อ, Disabled คงไว้หรือนำออกได้ | ตรง | `InterviewersField.tsx:30-40,62,89-114` |
| Date / Start / End ไม่ให้เลือกอดีต และ End ต้องหลัง Start | ตรง | `form.ts:60-77`, `WhenFields.tsx:44,56-63` |
| พิมพ์เองหรือเวลาผ่านไประหว่างกรอก แจ้งที่ช่อง | ตรง | `WhenFields.tsx:32-35,94-99` |
| Edit นัดที่เริ่มแล้ว แก้ช่องอื่นได้โดยไม่ต้องเปลี่ยนเวลา | ตรง | `form.ts:65,68,70` |
| เวลาทับซ้อน (409) แจ้งที่ช่องเวลา รวมกรณีไม่มี `details` | ตรง | `MeetingForm.tsx:50-57,114-125` |
| ส่งเฉพาะช่องที่เปลี่ยน, ไม่เปลี่ยนแล้วกดไม่ได้ | ตรง | `form.ts:89-102`, `MeetingForm.tsx:146` |
| เปิด Edit ของนัดที่ยกเลิกแล้ว | ตรง | `EditMeetingPage.tsx:20` |
| แก้ชื่อหลังเลือก = ล้าง Email กับ Position | ตรง | `MeetingForm.tsx:102-106` |
| "Meeting booked" / "Changes saved", ปุ่ม Back ไม่กลับมาฟอร์ม | ตรง | `queries.ts:90`, `MeetingForm.tsx:78` |
| ปุ่ม Back ในฟอร์ม | ตรง | `MeetingForm.tsx:140` |
| Error ที่ไม่ใช่ของช่องใด แสดงเหนือปุ่มบันทึก | ตรง | `MeetingForm.tsx:244-246` |

### หัวข้อ 4.4: Candidate Summary

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| Schedule Next Round: Recruiter และ In progress | ตรง | `CandidatePage.tsx:120-126` |
| Edit Candidate: Recruiter เสมอ | ตรง | `CandidatePage.tsx:117-119` |
| เปลี่ยนผล: แสดงเสมอ, Passed/Rejected เลือกไม่ได้เมื่อมีนัดยังไม่สิ้นสุด | ตรง (ดู 🟡1) | `OutcomeSelect.tsx:23`, `CandidatePage.tsx:115` |
| Add to Calendar: ยังไม่ยกเลิกและยังไม่สิ้นสุด | ตรง (ดู 🟡2) | `MeetingDetails.tsx:80` |
| Activity: ทุกนัด, โหลดเมื่อกด, "updated the meeting notes", ไม่แสดง null | ตรง | `MeetingDetails.tsx:82-103`, `activity.ts:38-39` |
| Edit / Cancel / Delete ตามตาราง | ตรง | `MeetingDetails.tsx:78,79,92` |
| Add Feedback: สิทธิ์ตาม R9, เริ่มแล้ว, ไม่ยกเลิก | ตรง | `MeetingDetails.tsx:32-35,81` |
| อีเมลผู้สมัครและผู้สัมภาษณ์เปิดโปรแกรมอีเมล | ตรง | `MailLink.tsx:6` |
| My notes บนสุด, ของผู้อื่นอ่านอย่างเดียวพร้อมชื่อและวันที่, ลบจนว่าง = ลบโน้ต | ตรง | `InterviewNotes.tsx:25,38,44,69` |
| Notes ของนัดแสดงเมื่อมีข้อความ | ตรง | `MeetingDetails.tsx:62` |

### หัวข้อ 4.5: Dialog

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| หัวข้อ ข้อความ และปุ่มของ 4 dialog ตรงกับภาพ 5 | ตรง | `MeetingDialogs.tsx:26-27,35-36,52-53`, `EditCandidateDialog.tsx`, `FormDialog.tsx` (Close) |
| Cancel และ Delete ต้องยืนยันก่อน และแสดงเวลาพร้อม offset ของวันนัด | ตรง | `MeetingDialogs.tsx:19`, `dates.ts:24` |

### ข้อกำหนดร่วมของทุกหน้า

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| กำลังโหลด, error ที่ลองใหม่ได้, Not Found | ตรง | `CandidatePage.tsx:35-50` |
| ข้อความสำเร็จ และกดซ้ำระหว่างส่งไม่ได้ | ตรง | `queries.ts:65`, `FormDialog.tsx:45`, `ConfirmDialog.tsx:26` |
| เตือน "Leave without saving?" ก่อนออก | **ไม่ตรงในบางกรณี** | 🔴1 |
| ใช้คีย์บอร์ดได้, คืน focus หลังปิด dialog | ตรงจากโค้ดและ test ยกเว้น 🔴1 | `CandidatePage.tsx:66-75` |

### หัวข้อ 4.8: Responsive

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ปุ่มหลักใต้ชื่อ, ปุ่มในการ์ดขึ้นแถวใหม่ได้ | ตรงจากโค้ด | `CandidatePage.tsx:113`, `MeetingDetails.tsx:77` |
| ฟอร์ม: มือถือแถวละช่อง, Start คู่ End | ตรงจากโค้ด | `WhenFields.tsx:107-117` |
| สูง 44px และตัวอักษร 16px บนมือถือ | ตรงจาก token | `tokens.ts` (`controlHeight`, `controlHeightSM`, `fontSize`) |
| Dialog อยู่กลางจอ และเลื่อนภายใน | **ไม่ตรง** | 🟡3 |
| ไม่มี scroll แนวนอนที่ 360px และหน้าตาจริงทั้งสองธีม | ตรวจไม่ได้ | ต้องเปิด browser |

### หัวข้อ 5 และ 8

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ตรวจจาก permission ไม่ใช่ชื่อ role | ตรง | `Can.tsx`, `MeetingDetails.tsx:35` |
| "Times shown in … (GMT+7)" เหนือเวลา | ตรง | `CandidatePage.tsx:111`, `WhenFields.tsx:104` |
| ข้อความเลือกจาก `error.code`, `details` แสดงใต้ช่อง | ตรง | `errors.ts`, `FormDialog.tsx:53`, `MeetingForm.tsx:48-58` |
| R14 เมื่อแก้ไขผู้สมัคร แจ้งที่ช่อง Email | ตรง | `EditCandidateDialog.tsx:68` |
| body และ path ตรงกับ `openapi.yaml` | ตรง | type จาก schema และ typecheck ผ่าน |

---

## ข. ปัญหาที่พบ

### 🔴 ต้องแก้

**🔴1. กล่อง "Leave without saving?" ไปอยู่ใต้ dialog อื่น ถ้าเคยเปิดมาก่อนในหน้าเดียวกัน**
ที่: `CandidatePage.tsx:94,137-140`, `LeaveGuard.tsx:18`

- **ขั้นตอนที่พัง:**
  1. พิมพ์ใน My notes แล้วยังไม่บันทึก
  2. กด Back to meetings แล้วเลือก Stay
  3. เปิด Add Feedback, Edit Candidate, Cancel หรือ Delete
  4. กด Back ของ browser
- **สาเหตุ:** กล่องเตือนใช้ที่เดิมใน `<body>` ซ้ำหลังเปิดครั้งแรก (`@rc-component/dialog` ใช้ Portal แบบ `autoDestroy: false`) ส่วน dialog ใหม่ต่อท้ายทีหลัง ทั้งคู่ไม่มี z-index กำหนดเอง จึงได้ค่าเท่ากันจาก CSS และตัวที่อยู่หลังใน DOM อยู่บน
- **ผลต่อผู้ใช้:** dialog กว้างเท่ากันและเริ่มที่ความสูงเดียวกัน กล่องเตือนซึ่งเตี้ยกว่าจึงน่าจะถูกบังทั้งกล่อง ผู้ใช้เห็นเหมือนปุ่ม Back ไม่ทำงาน
- **ยืนยันแล้ว (test ชั่วคราว):** ถ้าไม่เคยถามมาก่อน กล่องเตือนอยู่หลังใน DOM (อยู่บน) ถ้าเคยกด Stay แล้ว กล่องเตือนอยู่ก่อน (อยู่ล่าง)
- **ยังไม่ได้ยืนยันใน browser:** จากการอ่าน `useLockFocus` ของ library, focus จะถูกล็อกไว้ในกล่องที่มองไม่เห็น ทำให้พิมพ์ในฟอร์มข้างบนไม่ได้จนกว่าจะกด Esc หรือปิดฟอร์ม ซึ่งมือถือไม่มีปุ่ม Esc (jsdom จำลองส่วนนี้ไม่ได้)
- **Test เดิมจับไม่ได้:** `CandidatePage.dialogs.test.tsx:167` เปิดกล่องเตือนเป็นครั้งแรก และตรวจแค่ว่ามีอยู่ใน DOM ไม่ได้ตรวจว่าอยู่บนสุด

### 🟡 ควรปรับ

**🟡1. ข้อความ error ของผลผู้สมัครค้างหลังสาเหตุหายไปแล้ว** (`OutcomeSelect.tsx:17,42`)
- กรณี: เลือก Rejected แล้วได้ 409 เพราะมีคนจองนัดเพิ่ม จากนั้นยกเลิกหรือลบนัดนั้น หน้าแสดง "No upcoming meetings" แต่ใต้ช่องผลยังขึ้น "This candidate still has meetings that have not ended." จนกว่าจะเปลี่ยนผลอีกครั้ง
- ยืนยันด้วย test ชั่วคราว

**🟡2. Add to Calendar ไม่มีทางแจ้ง error ในแอป** (`MeetingDetails.tsx:80`)
- เป็นลิงก์ `download` ตรงไปที่ API จึงไม่ผ่าน `request()`
- กรณี: session หมดอายุ (401), นัดเพิ่งถูกยกเลิก (409) หรือถูกลบ (404) ผู้ใช้จะเห็นแค่การดาวน์โหลดล้มเหลวของ browser ไม่ถูกพาไป Login พร้อม "Your session has expired" และหน้าไม่โหลดข้อมูลใหม่
- พฤติกรรมที่แน่นอนของแต่ละ browser ยังไม่ได้ลอง

**🟡3. Dialog ไม่ได้อยู่กลางจอ และไม่ได้เลื่อนภายใน** (`FormDialog.tsx:59`, `ConfirmDialog.tsx:38`, `LeaveGuard.tsx:18`)
- SPEC 4.8 ระบุ "อยู่กลางจอ" และ "หากเนื้อหายาวให้เลื่อนภายใน"
- ไม่มีตัวไหนตั้ง `centered` ค่าเริ่มต้นของ antd คือห่างขอบบน 100px และถ้าเนื้อหายาว ทั้งกล่องรวมหัวข้อและปุ่มจะเลื่อนไปด้วยกันในชั้น overlay
- กรณี: Add Feedback ที่ title ยาวบนจอ 360px พร้อมแป้นพิมพ์ ต้องเลื่อนทั้งกล่องเพื่อหาปุ่ม Save
- ถ้า SPEC หมายถึงกลางจอเฉพาะแนวนอน และยอมให้เลื่อนทั้งกล่อง ข้อนี้ถือว่าตรง

**🟡4. ไม่มีข้อความ "Waking up the server…" สองจุดในหน้า Candidate** (SPEC 10)
- `OutcomeSelect.tsx`: เปลี่ยนผลตอน backend หลับ จะเห็นแค่ไอคอนหมุนเกิน 5 วินาที ต่างจาก Save Notes และ dialog ที่มีข้อความ
- `CandidatePage.tsx:37-50`: การโหลดซ้ำขณะมีข้อมูลเดิมอยู่ไม่แสดงอะไร ต่างจาก Dashboard ที่แสดง (`DashboardPage.tsx:60`)

**🟡5. Type ของข้อมูลฟอร์มอยู่ในไฟล์ component**
- `CandidateValues` (`EditCandidateDialog.tsx:14`) และ `FeedbackValues` (`MeetingDialogs.tsx:42`)
- `frontend/CLAUDE.md` ให้ type ของข้อมูลอยู่ใน `types.ts` ของหมวด แม้ใช้ไฟล์เดียว เหมือนที่ `MeetingFormValues` ทำอยู่ ไม่มีผลต่อการทำงาน

**🟡6. ไม่มี test กรณี session หมดอายุขณะมีโน้ตหรือ feedback ค้าง**
- โค้ดทำถูกสำหรับโน้ต (ลองแล้ว) แต่ถ้าอนาคตกล่องเตือนขวางการไปหน้า Login จะไม่มี test ในสองไฟล์ของหน้า Candidate จับได้ SPEC 10 ระบุ session หมดอายุไว้ในขอบเขต component test

**🟡7. ไม่มี test ว่า Interviewer เห็นปุ่มอะไรในนัดที่ยกเลิกแล้ว**
- ตารางที่ `CandidatePage.test.tsx:125` มีแต่นัดที่ยังไม่ยกเลิก กรณียกเลิกมีเฉพาะ Recruiter (บรรทัด 114) โค้ดปัจจุบันถูกต้อง (`MeetingDetails.tsx:80-81`)

---

## ค. ความน่าเชื่อถือของ test ที่มีอยู่

- Test ของสิทธิ์ สถานะ เวลา และการส่งข้อมูล เทียบกับข้อความและ body จริง ไม่ได้ตรวจแค่ว่า mock ถูกเรียก
- ไม่พบการ skip test ใน diff ส่วน `errorOf` ใน `tests/meeting-form-steps.ts` เปลี่ยนให้อ่านเฉพาะข้อความ error ไม่รวมคำแนะนำใต้ช่อง ซึ่งไม่ได้ทำให้การตรวจอ่อนลง
- jsdom ไม่มี layout จึงไม่มี test ใดพิสูจน์การซ้อนกันของ dialog, scroll แนวนอน หรือขนาดปุ่มจริง

## ง. ตรวจไม่ได้

- การแสดงผลจริงที่ 360, 768 และ 1280px ทั้งสองธีม และ error ใน console
- การล็อก focus ตาม 🔴1 ใน browser จริง
- การดาวน์โหลด `.ics` กับ backend จริง

---

# ผลการจัดการ (Agent Frontend)

ทำซ้ำ 🔴1 ได้ใน Chrome กับ backend จริงที่ 18080 ทั้ง 1280 และ 360px: หลังเคยกด Stay แล้ว กล่องเตือนอยู่ใต้ Edit Candidate และ Delete ทุกครั้ง

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🔴1 กล่องเตือนอยู่ใต้ dialog อื่น | แก้แล้ว | `LeaveGuard.tsx` ใช้ `destroyOnHidden` กล่องจึงกลับมาอยู่ท้าย `<body>` ทุกครั้ง test ใหม่ fail ก่อนแก้ และใน Chrome กล่องอยู่บนสุดทั้งสองความกว้าง |
| 🟡1 ข้อความผลผู้สมัครค้าง | แก้แล้ว | ล้างเมื่อไม่เหลือนัดที่ยังไม่สิ้นสุด test ใหม่ fail ก่อนแก้ |
| 🟡2 Add to Calendar ไม่แจ้ง error ในแอป | ยังไม่แก้ | เป็นขอบเขตของงานที่ 10 (Add to Calendar) จดไว้ใน STATUS แล้ว กรณีปกติดาวน์โหลดจาก backend จริงได้ |
| 🟡3 Dialog ไม่อยู่กลางจอ ไม่เลื่อนภายใน | แก้แล้ว | ตั้ง `centered` และให้เนื้อหาเลื่อนใน `ConfigProvider` ที่เดียว วัดใน Chrome ที่ 360x400 ปุ่มยังอยู่ในจอ |
| 🟡4 ไม่มีข้อความ Waking up 2 จุด | แก้แล้ว | `OutcomeSelect.tsx`, `CandidatePage.tsx` test ใหม่ 2 ข้อ fail ก่อนแก้ |
| 🟡5 Type อยู่ในไฟล์ component | แก้ครึ่งหนึ่ง | `CandidateValues` ย้ายแล้ว ส่วน `FeedbackValues` ต้องอยู่ใน `features/meetings/types.ts` ซึ่งเป็นไฟล์ของกลุ่ม ก ที่รอ commit จึงย้ายหลัง commit |
| 🟡6 ไม่มี test session หมดอายุ | เพิ่มแล้ว | ทั้งโน้ตและ dialog |
| 🟡7 ไม่มี test ของ Interviewer กับนัดที่ยกเลิก | เพิ่มแล้ว | นัดที่เริ่มแล้วและถูกยกเลิก |
