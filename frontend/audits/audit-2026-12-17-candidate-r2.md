# Audit รอบ 2: งานที่ 6 Candidate Summary และกลุ่ม ก (17 ธ.ค. 2026)

ผลของผู้ตรวจคนนอก คำต่อคำ

---

# รายงานตรวจโค้ดเทียบ spec: หน้า Candidate Summary, dialog, ฟอร์มนัดหมาย และการ์ด History

## สรุป

- **🔴 ต้องแก้: ไม่พบ**
- **🟡 ควรปรับ: 5 ข้อ** (ทดสอบซ้ำได้ 4 ข้อ อีก 1 ข้ออนุมานจากโค้ดและยังไม่ได้ลองใน browser)
- ปุ่ม ข้อความ สิทธิ์ และสถานะตรงกับ SPEC 4.2–4.5 ทุกข้อที่ตรวจได้จากโค้ด
- การจัดวางจริงที่ 360/768/1280px และธีมมืดตรวจไม่ได้ เพราะไม่ได้เปิด browser

## สิ่งที่รันจริง

| คำสั่ง | ผล |
|---|---|
| `npm run typecheck` | ผ่าน |
| `npm run lint` | ผ่าน |
| `npx vitest run --maxWorkers=2` ทั้งชุด | **ไม่ผ่านครบ:** ผ่าน 387, fail 2 จาก 389 (705 วินาที) |
| รันซ้ำเฉพาะ 2 ไฟล์ที่ fail | ผ่าน 76/76 (59 วินาที) |
| สร้าง type จาก `openapi.yaml` แล้ว diff กับ `src/api/schema.d.ts` | ไม่มีส่วนต่าง |

- ทั้ง 2 test ที่ fail เป็น `Test timed out in 20000ms` ไม่ใช่ assertion ผิด:
  - `tests/pages/LoginPage.test.tsx:173` `can be completed with the keyboard`
  - `tests/pages/NewMeetingPage.test.tsx:587` `is sent once, however often the button is pressed` (รายงานเวลา 632 วินาที)
- น่าจะเกิดจากเครื่องหยุดหรือโหลดหนัก แต่ไม่ได้พิสูจน์สาเหตุ และยังไม่มีรอบที่ทั้งชุดผ่านครบในครั้งเดียว
- เขียน test ชั่วคราวนอก repo (โฟลเดอร์ scratchpad) เพื่อยืนยันข้อสงสัย ไม่ได้แก้ไฟล์ใน repo

## ไล่ spec ทีละข้อ

### หัวข้อ 3: ขั้นตอนและสิทธิ์เข้าหน้า

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| `/candidates/:id` เข้าได้ทั้งสอง role | ตรง | `src/routes.tsx` อยู่ใต้ `RequireAuth` และไม่มี `RequirePermission` |
| Interviewer เรียกดู, เพิ่มลงปฏิทิน, เขียนโน้ตตนเอง, ให้ feedback ในนัดของตนเอง | ตรง | `MeetingDetails.tsx:34-35,80-81`, `tests/pages/CandidatePage.test.tsx:135-154` |
| Schedule Next Round เปิดฟอร์มพร้อมผู้สมัครคนเดิม | ตรง | `CandidatePage.tsx:127`, `NewMeetingPage.tsx:11-24` |
| Cancel ย้ายไป History, Delete ลบถาวรและไม่ลบผู้สมัคร | ตรง | `tests/pages/CandidatePage.dialogs.test.tsx:48-75` |

### หัวข้อ 4.2: การ์ดและแท็บ History

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| หัวการ์ดเป็น "ชื่อ – ตำแหน่ง" และแสดง title เมื่อต่างกัน | ตรง | `MeetingCard.tsx:40` |
| ชื่อผู้สัมภาษณ์ไม่มีอีเมล หรือ "No interviewer yet" | ตรง | `MeetingCard.tsx:45` |
| การ์ด History พื้นเทา | ตรง | `MeetingCard.tsx:30`, `tokens.ts:32,64,113` |
| "Ended" คู่สถานะเดิม ส่วนที่ยกเลิกแสดงเฉพาะ Cancelled | ตรง | `MeetingCard.tsx:24`, `DashboardPage.test.tsx` (ตรวจครบ 10 การ์ด) |
| ไม่ลดความเข้มตัวอักษรจนอ่านยาก | ตรง | `tests/theme/tokens.test.ts` คู่ `pastText`, `pastSecondary` |

### หัวข้อ 4.3: Booking และ Edit Form

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ค้นหาจากชื่อหรืออีเมล แสดงชื่อ อีเมล ตำแหน่ง และล็อก Email กับ Position | ตรง | `CandidateNameInput.tsx:69-76`, `MeetingForm.tsx:209,214` |
| ข้อความใต้ช่อง Candidate Name | ตรง | `MeetingForm.tsx:174` (ไม่แสดงในหน้า Edit ซึ่งเปลี่ยนผู้สมัครไม่ได้) |
| อีเมลซ้ำ: บอกชื่อ, ปุ่ม "Use this candidate" หรือผลการสัมภาษณ์ | ตรง | `MeetingForm.tsx:193-206` |
| ผู้สมัครที่ปิดผลแล้วเห็นแต่เลือกไม่ได้ | ตรง | `CandidateNameInput.tsx:39-41,74` |
| เปิดจาก Next Round แต่ปิดผลแล้ว | ตรง | `NewMeetingPage.tsx:20-22` |
| Interviewers ค้นหาได้ทั้งชื่อและอีเมล, Available/Busy, เตือนเมื่อไม่ว่าง, Disabled | ตรง | `InterviewersField.tsx:30-62,89-115` |
| Date/Start/End เลือกอดีตไม่ได้ และ End ต้องอยู่หลัง Start | ตรง | `form.ts:60-77`, `WhenFields.tsx:44,56-63` |
| พิมพ์เองหรือเวลาผ่านไประหว่างกรอก ให้แจ้งที่ช่อง | ตรง | `WhenFields.tsx:32-35,94-99` |
| Edit นัดที่เริ่มแล้ว แก้ช่องอื่นได้โดยไม่เปลี่ยนเวลา | ตรง | `form.ts:65,68,70` |
| เวลาทับซ้อนแจ้งที่ช่องเวลา รวมกรณีไม่มี `details` | ตรง | `MeetingForm.tsx:50-51,114-125` |
| ส่งเฉพาะช่องที่เปลี่ยน และปุ่มกดไม่ได้เมื่อไม่มีการเปลี่ยน | ตรง | `form.ts:89-102`, `MeetingForm.tsx:146` |
| เปิด Edit ของนัดที่ยกเลิกแล้ว | ตรง | `EditMeetingPage.tsx` (`RedirectWithMessage`) |
| แก้ชื่อหลังเลือกผู้สมัคร ให้ล้าง Email กับ Position | ตรง | `MeetingForm.tsx:102-106` |
| บันทึกแล้วไป Candidate Summary และ Back ไม่กลับมาที่ฟอร์ม | ตรง | `MeetingForm.tsx:78` |
| ปุ่ม Back | ตรง | `MeetingForm.tsx:140` |
| Error ที่ไม่ใช่ของช่องใด แสดงเหนือปุ่มบันทึก | ตรง | `MeetingForm.tsx:244-246` |

### หัวข้อ 4.4: Candidate Summary

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| Schedule Next Round เฉพาะ In progress และมีสิทธิ์ | ตรง | `CandidatePage.tsx:125-131` |
| Edit Candidate แสดงเสมอสำหรับผู้มีสิทธิ์ | ตรง | `CandidatePage.tsx:122-124` |
| เปลี่ยนผล โดยปิดผลไม่ได้เมื่อมีนัดที่ยังไม่สิ้นสุด | ตรง | `OutcomeSelect.tsx:32,42-46`, `CandidatePage.tsx:120` |
| Add to Calendar: ยังไม่ยกเลิกและยังไม่สิ้นสุด | ตรงเรื่องเงื่อนไข | `MeetingDetails.tsx:80` (กรณีโหลดไม่สำเร็จดู 🟡 1) |
| Activity: ทุกนัด, โหลดเมื่อกด, ไม่แสดง null | ตรง | `MeetingDetails.tsx:82-103`, `activity.ts:21,38-39` |
| Edit / Cancel / Delete ตามสถานะ | ตรง | `MeetingDetails.tsx:78-79,92-94` |
| Add Feedback ตาม R4, R6, R9 | ตรง | `MeetingDetails.tsx:35,81` |
| Save Notes ทั้งสอง role เฉพาะของตนเอง | ตรง | `InterviewNotes.tsx:24-25,58` |
| ชื่อและอีเมลที่กดแล้วเปิดโปรแกรมอีเมล | ตรง | `MailLink.tsx:6`, `CandidatePage.tsx:111`, `MeetingDetails.tsx:57` |
| โน้ตของตนอยู่บนสุด ของผู้อื่นอ่านอย่างเดียวพร้อมชื่อและวันที่ | ตรง | `InterviewNotes.tsx:44-74` (ลำดับล่าสุดก่อนมาจาก API) |
| ล้างข้อความแล้วบันทึกถือเป็นการลบ | ตรง | `InterviewNotes.tsx:38`, `candidates/queries.ts:45` |
| Notes ของนัดแสดงเมื่อมีข้อความ | ตรง | `MeetingDetails.tsx:62-66` |

### หัวข้อ 4.5: Dialog

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| Cancel: หัวข้อ ข้อความ ปุ่ม | ตรง | `MeetingDialogs.tsx:26-27` |
| Delete: หัวข้อ ข้อความ ปุ่ม | ตรง | `MeetingDialogs.tsx:35-36` |
| Add Feedback: Rating 1–5, Comment, Close, Save Feedback | ตรง | `MeetingDialogs.tsx:51-81` |
| Edit Candidate: Name, Email, Position, Close, Save Changes | ตรง | `EditCandidateDialog.tsx:34-74` |

### ข้อกำหนดร่วมของทุกหน้า

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| กำลังโหลด, error ที่ลองใหม่ได้, ว่าง | ตรง | `CandidatePage.tsx:37-54,83-86` |
| ข้อความแจ้งเมื่อบันทึกสำเร็จ | ตรง | `candidates/queries.ts`, `meetings/queries.ts` |
| กดปุ่มซ้ำระหว่างส่งไม่ได้ | ตรง | `ConfirmDialog.tsx:26`, `FormDialog.tsx:45` และลอง double click ที่ Save Notes แล้วส่งครั้งเดียว |
| เตือนก่อนออกเมื่อยังไม่บันทึก | ตรง | `CandidatePage.tsx:99`, `LeaveGuard.tsx` |
| Session หมดอายุไป Login โดยไม่เตือน | **ตรงบางส่วน** | ทุก request ผ่าน `api/client` ทำงานถูก ยกเว้นลิงก์ Add to Calendar (🟡 1) |
| ผู้สมัครที่ไม่มีอยู่แสดง Not Found | ตรง | `CandidatePage.tsx:37` |
| Contrast 4.5:1 | ตรงเท่าที่ test ครอบ | `tests/theme/tokens.test.ts` |

### หัวข้อ 4.8: Responsive

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| 44px และตัวอักษร 16px บนมือถือ | ตรงในระดับ token | `tokens.ts:124-126` รวมปุ่มปิดของ Modal ซึ่งใช้ `controlHeight` |
| แถวละช่อง และ Start/End คู่กัน | ตรง | `WhenFields.tsx:107-117` |
| Dialog ยาวเลื่อนภายใน และอยู่กลางจอ | ตรงในโค้ด | `ThemeProvider.tsx:12-15` |
| กว้างไม่เกิน 1120px | ตรง | `PageContainer.tsx:10` |
| ไม่มี scroll แนวนอนที่ 360px และหน้าตาตามภาพแบบ | **ตรวจไม่ได้** | ต้องเปิด browser |

### หัวข้อ 5, 8 และ 10

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ตรวจจาก permission ไม่ใช่ชื่อ role | ตรง | `MeetingDetails.tsx`, `Can.tsx` |
| ข้อความ timezone อยู่เหนือเวลา | ตรง | `CandidatePage.tsx:116`, `WhenFields.tsx:103-105` |
| Offset ของวันนัดใน dialog Cancel/Delete | ตรง | `dates.ts` (`formatPeriodWithOffset`), test กรณี New York ฤดูร้อนได้ GMT-4 |
| ข้อความ error เลือกจาก `error.code` | ตรง | `errors.ts:6-27,78-83` |
| R14 ใน Edit Candidate บอกชื่อเจ้าของอีเมล | ตรง | `EditCandidateDialog.tsx:31,67-68` |
| `details` แสดงใต้ช่อง | ตรง | `FormDialog.tsx:53-54`, `MeetingForm.tsx:122` |
| ข้อความ "Waking up the server…" และไม่ส่งการบันทึกซ้ำเอง | ตรง | `DialogStatus.tsx`, `queryClient.ts:18,22` |

## 🔴 ต้องแก้

ไม่พบ

## 🟡 ควรปรับ

### 1. Add to Calendar ไม่มีทางแจ้ง error และไม่พาไป Login เมื่อ session หมดอายุ

- **ที่:** `src/features/meetings/MeetingDetails.tsx:80` เป็น `<a href="/api/meetings/:id/ics" download>` ตรง ๆ ไม่ผ่าน `api/client` จึงไม่ถึง `endExpiredSession`
- **กรณีที่พัง:** เปิดหน้าทิ้งไว้เกิน 8 ชั่วโมงแล้วกดปุ่ม (401) หรือมีคนยกเลิกนัดไปก่อน (409 `MEETING_CANCELLED`) ผู้ใช้จะเห็นแค่การดาวน์โหลดล้มเหลวของ browser หน้าเว็บไม่แสดงอะไรและไม่ไปหน้า Login
- **ขัดกับ:** "หาก session หมดอายุระหว่างใช้งาน ให้นำไปยังหน้า Login"
- **ความมั่นใจ:** เรื่องไม่ผ่าน client ยืนยันจากโค้ด ส่วนสิ่งที่ browser แสดงเป็นการอนุมาน
- **Test:** `CandidatePage.test.tsx:174-181` ตรวจแค่ `href` กับ `download` จึงจับกรณีนี้ไม่ได้

### 2. Dialog ปิดไม่ได้ ทั้งที่บันทึกสำเร็จแล้ว หากการโหลดซ้ำเจอ server ที่กำลังตื่น

- **ที่:** `src/features/meetings/queries.ts:64-67` `onSuccess` รอ `reload()` จนจบ mutation จึงยังเป็น pending ส่วน `ConfirmDialog.tsx:45,48` และ `FormDialog.tsx:66-67` ปิดปุ่มและ Esc ระหว่าง pending
- **กรณีที่พัง:** DELETE สำเร็จ แล้ว GET ถัดมาได้ 502/503/504 ซึ่งลองใหม่ได้ถึง 20 ครั้ง ห่างกัน 5 วินาที (`queryClient.ts:6-7`) dialog "Delete this meeting?" จึงค้างได้ราว 100 วินาที ทั้งที่ขึ้น "Meeting deleted" แล้ว
- **ยืนยันแล้ว:** จำลอง GET ตอบ 503 หลังลบ ผ่านไป 3 วินาที dialog ยังเปิดและปุ่ม Keep Meeting กดไม่ได้
- **กระทบด้วย:** Cancel Meeting และ Add Feedback

### 3. คำตอบของโน้ตหรือผลผู้สมัครที่มาช้า เขียนทับข้อมูลที่ใหม่กว่า

- **ที่:** `src/features/candidates/queries.ts:22-29` ยกเลิก GET ที่ค้างอยู่ แล้วใช้คำตอบของ PUT/PATCH แทนทั้งหน้า โดยไม่โหลด `detail` ซ้ำ
- **กรณีที่พัง:** กด Save Notes แล้วคำตอบช้า ระหว่างนั้นลบนัดสำเร็จ เมื่อคำตอบเก่าของโน้ตมาถึง นัดที่ลบไปแล้วกลับมาแสดงจนกว่าจะโหลดใหม่ กรณีบันทึกโน้ตกับเปลี่ยนผลพร้อมกันก็เกิดแบบเดียวกันได้
- **ยืนยันแล้ว:** จำลองคำตอบที่สร้างก่อนการลบแต่มาถึงทีหลัง นัดที่ลบกลับมาใน History
- **โอกาสเกิด:** ต่ำ เพราะคำตอบต้องมาสลับลำดับ

### 4. ลบนัดที่เปิด Activity อยู่ ทำให้เรียกประวัติของนัดที่ไม่มีแล้ว

- **ที่:** `src/features/meetings/queries.ts:55-56` สั่งโหลดซ้ำทุก query ใต้ `meetings` รวม `['meetings','activity',id]` (บรรทัด 49) ของนัดที่เพิ่งลบ
- **กรณีที่พัง:** เปิด Activity ของนัดหนึ่งแล้วกด Delete นัดเดียวกัน จะเกิด `GET /meetings/:id/activity` ได้ 404 เป็นบรรทัด error ใน console ขัดกับเกณฑ์ "ไม่มี error ใน console" ผู้ใช้ไม่เห็นผลกระทบบนหน้าจอ
- **ยืนยันแล้ว:** ลำดับที่บันทึกได้คือ DELETE 204 ตามด้วย activity 404

### 5. ข้อความ error กับข้อความรอ server แสดงพร้อมกันบนหน้า Candidate

- **ที่:** `src/pages/CandidatePage.tsx:42-54` ไม่ได้ซ่อน error ระหว่าง `waking` ต่างจาก `DashboardPage.tsx` ที่ใช้เงื่อนไข `!waking`
- **กรณีที่พัง:** โหลดซ้ำไม่สำเร็จ แล้วกด Try again ขณะ server กำลังตื่น จะเห็นทั้ง "Couldn't load the candidate" และ "Waking up the server…" พร้อมกัน
- **ยืนยันแล้ว** และเป็นเรื่องการแสดงผลเท่านั้น

## คุณภาพของ test

- ไม่พบ test ที่ผ่านโดยไม่พิสูจน์อะไร
- `R13: does not let a candidate be closed…` (`CandidatePage.dialogs.test.tsx:335`) เคยน่าสงสัยว่าตรวจเร็วเกินไป จึงลองเปิดให้เลือกได้จริง พบว่า request ถูกบันทึกทันที test นี้จึงจับความผิดได้
- **ข้อจำกัดเรื่อง Esc:** ตอนรัน test, antd ให้ id เดียวกันทุก element ทำให้ Esc ปิด dialog ผิดชั้นเมื่อมีหลายชั้นซ้อนกัน เมื่อลองใหม่ด้วย `NODE_ENV=development` Esc ปิดเฉพาะชั้นบนสุดถูกต้อง จึงไม่ใช่บั๊กของแอป แต่ชุด test ปัจจุบันยืนยันเรื่องนี้ไม่ได้ ควรมีใน E2E
- ช่องว่าง: ไม่มี test ของ 🟡 ทั้ง 5 ข้อ

## ตรวจไม่ได้

- การจัดวางจริงที่ 360, 768 และ 1280px, scroll แนวนอน, ธีมมืด, animation, การย้าย focus เข้า dialog และ console ของ browser
- ภาพใน `docs/design/` และ `docs/design/dark/` เทียบได้เฉพาะข้อความใน SVG ของธีมสว่าง ไม่ได้เทียบสีหรือตำแหน่งด้วยตา และไม่ได้เปิดภาพธีมมืด
- การดาวน์โหลด `.ics` จริง
- การกดลิงก์อีเมลขณะมีโน้ตที่ยังไม่บันทึก ควรลองว่า browser ขึ้นกล่องเตือนออกจากหน้าหรือไม่ เพราะ `LeaveGuard.tsx:12-13` ดัก `beforeunload` ไว้
- พฤติกรรมกับ backend จริง เพราะตรวจกับ MSW เท่านั้น

---

# ผลการจัดการ (Agent Frontend)

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 Add to Calendar ไม่แจ้ง error | ยังไม่แก้ | ขอบเขตของงานที่ 10 จดไว้ใน STATUS แล้ว |
| 🟡2 Dialog ค้างหลังบันทึกสำเร็จ | แก้แล้ว | รอหน้าโหลดใหม่ไม่เกิน 2 วินาที แล้วปิด (`meetings/queries.ts`) |
| 🟡3 คำตอบช้าเขียนทับข้อมูลใหม่ | แก้แล้ว | หลังบันทึกโหลดหน้าซ้ำเสมอ (`candidates/queries.ts`) |
| 🟡4 เรียก Activity ของนัดที่ลบแล้ว | แก้แล้ว | ลบออกจาก cache ก่อนโหลดซ้ำ |
| 🟡5 error กับข้อความรอแสดงพร้อมกัน | แก้แล้ว | ซ่อน error ระหว่างรอ เหมือน Dashboard |
| ตรวจไม่ได้: ลิงก์อีเมลขณะมีโน้ตค้าง | เป็นบั๊กจริง แก้แล้ว | Chrome ขึ้นกล่องเตือนออกจากหน้าทั้งที่ยังอยู่หน้าเดิม หลังแก้ไม่ขึ้นทั้งคลิกและ Enter ส่วน refresh ยังเตือน (`LeaveGuard.tsx`) |
| Test 2 ข้อหมดเวลาในรอบของผู้ตรวจ | ไม่ได้แก้ ยังไม่รู้สาเหตุแน่ | ทั้งชุดที่รันหลังจากนั้นไม่มีข้อไหนหมดเวลา |

ทุกข้อที่แก้มี test ที่เห็น fail ก่อน
