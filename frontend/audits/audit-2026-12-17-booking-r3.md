# ผลตรวจ: Booking / Edit Form และ Dashboard เทียบ SPEC

**สรุป:** ไม่พบ 🔴 · พบ 🟡 5 ข้อ · SPEC ตีความได้สองทาง 1 ข้อ (Q1)

**ที่รันจริง (ใน `frontend/`):** `npm run typecheck` ผ่าน, `npm run lint` ผ่าน, `npm test` ผ่าน 21 ไฟล์ 295 tests

**ไม่ได้ทำ:** ไม่ได้เปิด browser (อยู่นอกคำสั่งที่อนุญาต) ข้อ 🟡 ทุกข้อมาจากการอ่านโค้ดและ source ของ library ไม่ได้รันให้เกิดซ้ำ

## ไล่ตาม spec

### หัวข้อ 3 และสิทธิ์ (R7)

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| `/meetings/new`, `/meetings/:id/edit` ส่ง Interviewer ไป `/` | ตรง | `src/routes.tsx:24-31`, `src/features/auth/RequirePermission.tsx:7`, test `tests/pages/NewMeetingPage.test.tsx`, `tests/pages/EditMeetingPage.test.tsx:168` |
| ตรวจจาก permission ไม่ใช่ชื่อ role | ตรง | `RequirePermission.tsx:7`, `src/pages/DashboardPage.tsx:96`, `src/features/meetings/filters.ts:43` |
| จองหรือแก้สำเร็จแล้วไป Candidate Summary | ตรงเฉพาะ path | `src/features/meetings/MeetingForm.tsx:83` ส่งไป `/candidates/:id` แต่ `src/routes.tsx` ยังไม่มี route นี้ ตอนนี้ผู้ใช้จึงเห็น "Page not found" หลังจอง (หน้า 4.4 อยู่นอกงานนี้) |

### 4.2 Dashboard

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ลำดับรายการของ Upcoming / History | ตรง (API เป็นผู้เรียง) | ส่ง `view` ที่ `src/features/meetings/queries.ts:6-11` |
| หัวการ์ด และ `title` เป็นบรรทัดรองเมื่อต่างกัน | ตรง | `src/features/meetings/MeetingCard.tsx:25,39` |
| ชื่อผู้สัมภาษณ์ / "No interviewer yet" ไม่มีอีเมล | ตรง | `MeetingCard.tsx:44` |
| "My interviews only" ค่าเริ่มต้นตามสิทธิ์ และระบุ `mine` ใน URL แบบ replace | ตรง | `filters.ts:31,43,56`, `DashboardPage.tsx:29` |
| "+ Schedule Meeting" เฉพาะผู้มีสิทธิ์ | ตรง | `DashboardPage.tsx:96-100` |
| แท็บ, คำค้น, ตัวกรอง, หน้า อยู่ใน URL, กลับหน้า 1, เลขหน้าเกินไปหน้าสุดท้าย | ตรง | `filters.ts:26-48`, `DashboardPage.tsx:43-45` |
| หัวหน้า และข้อความกรณีว่างของทั้งสอง role | ตรง | `DashboardPage.tsx:20-23`, `src/features/meetings/NoMeetings.tsx:27-40` |
| ค้นหาไม่พบ และ "Clear filters" คืนค่าเริ่มต้นของ role | ตรง | `NoMeetings.tsx:16-25`, `filters.ts:36-37,53` |
| ตัวกรองสถานะเหมือนกันทั้งสองแท็บ | ตรง | `src/features/meetings/MeetingFilterBar.tsx:21-25` |
| พิมพ์คำค้นแทนที่ URL, การเปลี่ยนอื่นเพิ่มประวัติ | ตรง | `DashboardPage.tsx:37`, `filters.ts:47-48` |
| คงรายการเดิมระหว่างรอ และสัญลักษณ์โหลดในช่องค้นหา | ตรง | `queries.ts:12-13`, `MeetingFilterBar.tsx:34` |
| โหลดซ้ำไม่สำเร็จ: คงรายการ, ข้อความ, "Try again" | ตรง | `DashboardPage.tsx:115-124` |

### 4.3 Booking Form

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ค้นหาผู้สมัครจากชื่อหรืออีเมล แสดงชื่อ อีเมล ตำแหน่ง | ตรง | `src/features/candidates/CandidateNameInput.tsx:26,38,63-67` |
| เลือกแล้วล็อก Email กับ Position | ตรง | `MeetingForm.tsx:90-94,226,231` |
| อีเมลซ้ำ: บอกว่าซ้ำกับใคร, "Use this candidate" หรือผลแทนปุ่ม | ตรง | `MeetingForm.tsx:209-224` |
| ผู้สมัครที่ปิดผลแล้วแสดงพร้อมผลแต่เลือกไม่ได้ | ตรง | `CandidateNameInput.tsx:37-39,68` |
| `?candidateId=` เลือกไว้ล่วงหน้า / ปิดผลแล้วพาไปพร้อมข้อความ | ตรง | `src/pages/NewMeetingPage.tsx:16-24` |
| แก้ชื่อหลังเลือก = ยกเลิกการเลือก และล้าง Email, Position | ตรง | `MeetingForm.tsx:103-107` |
| Interviewers แสดงและค้นหาได้จากชื่อกับอีเมล | ตรง | `src/features/meetings/InterviewersField.tsx:58-59,70,78` |
| Available / Busy เมื่อเวลาครบ, Busy เลือกไม่ได้, เตือนที่ชื่อ | ตรง | `InterviewersField.tsx:38-39,61,91-96` |
| เวลาทับซ้อนแจ้งที่ช่องเวลา ระบุชื่อ รวมกรณีไม่มี `details` | ตรง | `MeetingForm.tsx:53-63,115-126` |
| Edit: ผู้สมัครเปลี่ยนไม่ได้, "Save Changes", กดไม่ได้หากไม่มีการแก้ | ตรง | `MeetingForm.tsx:164-165,197` |
| Edit: ส่งเฉพาะช่องที่เปลี่ยน | ตรง ยกเว้นกรณี 🟡 3 | `src/features/meetings/form.ts:69-81` |
| นัดที่ยกเลิกแล้วพาไป Candidate Summary พร้อมข้อความ | ตรง | `src/pages/EditMeetingPage.tsx:20` |
| ผู้สัมภาษณ์เดิมที่ถูกปิดบัญชีแสดง "Disabled" คงไว้หรือนำออกได้ | ตรง | `InterviewersField.tsx:30,40,91` |
| บันทึกไม่สำเร็จ ข้อมูลไม่หาย | ตรง | `MeetingForm.tsx:115-126`, `queries.ts` (`onError` refresh เฉพาะ interviewers) |
| "Meeting booked" / "Changes saved" และ Back ของ browser ไม่กลับมาฟอร์ม | ตรง | `queries.ts` (`onSuccess`), `MeetingForm.tsx:83` (`replace`) |
| ปุ่ม Back ในฟอร์ม | ตรงเมื่อมีหน้าก่อนหน้า และเมื่อเปิดจาก `?candidateId=` หรือ Edit · อีกกรณีดู Q1 | `MeetingForm.tsx:141` |
| Error ที่ไม่ใช่ของช่องใดแสดงเหนือปุ่มบันทึก | ตรง | `MeetingForm.tsx:291-293` |
| นัดคร่อมเที่ยงคืนแก้ช่องอื่นได้ แต่แก้เวลาต้องจบในวันเดียว | ตรง | `MeetingForm.tsx:87,151-158`, `form.ts:77`, `EditMeetingPage.test.tsx:108` |

### ข้อกำหนดร่วมของทุกหน้า

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| สถานะโหลด และ error ที่ลองใหม่ได้ | ตรง | `NewMeetingPage.tsx:19`, `EditMeetingPage.tsx:18`, `src/components/RetryNote.tsx` |
| กดซ้ำระหว่างส่งไม่ได้ | ตรง | `MeetingForm.tsx:130-131,164` |
| "Leave without saving?", Stay, Leave และกล่องเตือนของ browser | ตรง | `src/components/LeaveGuard.tsx:7-28` |
| Logout / session หมดอายุไม่เตือน | ตรง | test "does not stop a logout" และ "goes to Login without asking…" ใน `NewMeetingPage.test.tsx` |
| ผู้สมัครหรือนัดที่ไม่มีแสดง Not Found | ตรง | `NewMeetingPage.tsx:18`, `EditMeetingPage.tsx:17` |
| Contrast 4.5:1 ทั้งสองธีม | ตรงเท่าที่ `tests/theme/tokens.test.ts` ครอบ สีบนหน้าจริงตรวจไม่ได้ | – |

### 4.8 Responsive

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| มือถือ: ช่องค้นหาและตัวกรองคนละแถว | ตรงตามโค้ด | `MeetingFilterBar.tsx:41` |
| มือถือ: แถวละช่อง, Start คู่ End, ปุ่มเต็มความกว้าง | ตรงตามโค้ด | `MeetingForm.tsx:188-283,161-164,297-299` |
| 768px ขึ้นไป: แถวละ 2 ช่อง, Date/Start/End แถวเดียว | ตรงตามโค้ด | `MeetingForm.tsx:188-283` |
| ปุ่มและช่องสูง 44px, ตัวอักษร 16px บนมือถือ | ตรงตาม token | `src/theme/tokens.ts` (`controlHeight`, `controlHeightSM`, `fontSize`, `timeCellHeight`), `InterviewersField.tsx:46` |
| ไม่มี scroll แนวนอนที่ 360px และขนาด popup ของปฏิทินกับเวลา | ตรวจไม่ได้ | ต้องใช้ browser |

### 5, 8, 10

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| R1, R2 ตรวจที่หน้าจอ และ R2 เว้นเวลาเริ่มที่ไม่เปลี่ยน | ตรง | `MeetingForm.tsx:143-158` |
| R3, R4, R8, R12, R14 แสดงผลถูกที่ | ตรง | `MeetingForm.tsx:53-63,209-224,291`, `EditMeetingPage.tsx:20` |
| ส่งเวลาเป็น UTC แสดงตาม browser | ตรง | `src/lib/dates.ts:9-17` |
| ข้อความ timezone เหนือเวลา ใช้ offset ปัจจุบัน | ตรง | `dates.ts:20-24`, `MeetingForm.tsx:241-243`, `DashboardPage.tsx:94` |
| รูปแบบ body ของ POST / PATCH | ตรง | `form.ts:60-81` |
| ความยาวสูงสุดและจำนวนผู้สัมภาษณ์ตาม `openapi.yaml` | ตรง | `MeetingForm.tsx:194,226,236,288`, `InterviewersField.tsx:19` |
| ข้อความ "Waking up…" และลองใหม่เฉพาะ GET | ตรง | `src/api/queryClient.ts:18-22`, `MeetingForm.tsx:75,294-296` |

## 🔴 ต้องแก้

ไม่พบ

## 🟡 ควรปรับ

**1. error ที่ช่อง Interviewers ไม่หายหลังแก้แล้ว** · `src/features/meetings/InterviewersField.tsx:64`, `src/features/meetings/MeetingForm.tsx:102-113,123`
- **กรณี:** เลือก Ploy แล้วมีคน Disable บัญชี Ploy ก่อนกดบันทึก backend ตอบ 400 `interviewerIds` "Ploy does not have an active account." ผู้ใช้นำ Ploy ออก แต่ข้อความยังอยู่ และยังค้างถ้าบันทึกครั้งถัดไปล้มเหลวด้วยเหตุอื่น
- **สาเหตุ:** error ใส่ด้วย `form.setFields` แต่ช่องนี้ไม่มี `rules` ซึ่ง `@rc-component/form` จะไม่ตรวจซ้ำและไม่ล้าง error ทั้งตอนแก้ค่าและตอน submit (`Field.js:538`, `useForm.js:782`) ส่วน `forgetErrors` ล้างเฉพาะ `start`
- **ผล:** ยังบันทึกได้ แต่ข้อความบนจอผิด Title และ Notes เป็นแบบเดียวกัน แต่เกิดยากเพราะมี `maxLength` กันไว้
- test ที่มีตรวจแค่ว่า error แสดง ไม่ได้ตรวจว่าหายเมื่อแก้

**2. ผู้สัมภาษณ์ที่เพิ่งเลือกแล้วถูกปิดบัญชี ชื่อกลายเป็น "…"** · `InterviewersField.tsx:30-33,89-90`
- **กรณี:** ต่อจากข้อ 1 เมื่อบันทึกไม่สำเร็จ ระบบโหลด `/interviewers` ใหม่ Ploy ไม่อยู่ในรายชื่อ ACTIVE และไม่ได้อยู่ในนัดเดิม ป้ายจึงแสดง "…" และปุ่มลบอ่านว่า "Remove …" ถ้าถูกปิดพร้อมกันสองคนจะแยกไม่ออก
- ไม่มี test ครอบ

**3. แก้แค่ End แต่อาจส่ง `startAt` ไปด้วย ถ้าเวลาเดิมมีวินาที** · `src/features/meetings/form.ts:78-79`, `src/lib/dates.ts:16-17`
- **กรณี:** นัดที่สร้างผ่าน API โดยตรงมี `startAt` เป็น `10:00:30` (backend รับได้ `backend/src/lib/fields.ts:45`) และเริ่มไปแล้ว เมื่อแก้แค่ End โค้ดปัดวินาทีทิ้งแล้วเทียบกับค่าเดิม เห็นว่าต่าง จึงส่ง `startAt` ไปด้วย และ backend ตอบ R2 "Start time must be in the future." ทั้งที่ผู้ใช้ไม่ได้แตะ Start
- ฟอร์มและข้อมูลตัวอย่างไม่สร้างวินาที จึงเกิดยาก

**4. ข้อความ "Waking up the server…" ที่ช่อง Interviewers อาจไม่ถูก screen reader อ่าน** · `InterviewersField.tsx:64`
- `role="status"` ถูกสร้างพร้อมข้อความ ไม่ได้มีอยู่ก่อน ต่างจาก `DashboardPage.tsx:113-114`, `src/components/PageStatus.tsx:30-33` และ `MeetingForm.tsx:294` ที่วางพื้นที่ไว้ก่อนด้วยเหตุผลนี้
- **กรณี:** server หลับขณะเปิดฟอร์ม ผู้ใช้ screen reader อาจไม่รู้ว่ารายชื่อยังโหลดอยู่ (ยังไม่ได้ลองกับ screen reader จริง)

**5. ไม่มี test ของข้อความ "Waking up…" ตอนกดบันทึก** · `MeetingForm.tsx:75,294-296`
- test ครอบเฉพาะการโหลดผู้สัมภาษณ์และการค้นหาผู้สมัคร (`NewMeetingPage.test.tsx:484-502`) ถ้าลบข้อความนี้ออกจากฟอร์ม ไม่มี test ใด fail

## Spec ไม่ชัด ควรถาม

**Q1. ปุ่ม Back เมื่อเปิด `/meetings/new` โดยตรงแล้วเลือกผู้สมัครในฟอร์ม** · `MeetingForm.tsx:66,141`
- SPEC 4.3 ให้ไป Candidate Summary "ของผู้สมัครคนนั้น หรือ Dashboard หากยังไม่มีผู้สมัคร" แต่โค้ดดูเฉพาะผู้สมัครที่มากับ URL หรือนัดเดิม
- **กรณี:** เปิดลิงก์ตรง เลือก Alice จากรายการ แล้วกด Back และ Leave ระบบไป Dashboard ถ้า spec นับผู้สมัครที่เลือกในฟอร์มด้วย ถือว่าไม่ตรง
- test "goes back from a direct link" ไม่ครอบกรณีนี้

## คุณภาพของ test

นอกจากช่องว่างในข้อ 1, 2, 5 และ Q1 ไม่พบ test ที่ไม่ได้พิสูจน์อะไร test ของฟอร์มตรวจ body ที่ส่งจริง ข้อความใต้ช่อง และ path ปลายทาง ไม่ได้ตรวจแค่ว่า mock ถูกเรียก

---

## ผลการแก้ (Agent Frontend)

ข้อความด้านบนเป็นของผู้ตรวจคำต่อคำ ส่วนนี้เขียนเพิ่มหลังแก้ รอบนี้ไม่มี 🔴 จึงไม่ได้ตรวจซ้ำ **ส่วนที่แก้ด้านล่างยังไม่มีคนนอกตรวจ**

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 error ที่ Interviewers, Title, Notes ไม่หาย | แก้แล้ว | ล้างเมื่อแก้ช่องนั้น มี test เห็น fail ก่อนแก้ |
| 🟡2 ผู้ที่เพิ่งเลือกแล้วถูกปิดบัญชี ชื่อเป็น "…" | ไม่แก้ | เกิดเฉพาะเมื่อบัญชีถูกปิดระหว่างกรอกฟอร์ม ข้อความใต้ช่องบอกชื่อคนนั้นอยู่แล้ว และนำออกได้ |
| 🟡3 เวลาเดิมมีวินาที | แก้แล้ว | ส่งเฉพาะฝั่งที่ผู้ใช้เปลี่ยน มี test เห็น fail ก่อนแก้ |
| 🟡4 ข้อความรอ server ที่ Interviewers | แก้แล้ว | พื้นที่ `role="status"` อยู่ในหน้าตลอด ยังไม่ได้ลองกับ screen reader จริง |
| 🟡5 ไม่มี test ข้อความรอ server ตอนบันทึก | แก้แล้ว | เพิ่ม test และลองลบข้อความออกแล้ว test fail |
| Q1 ปุ่ม Back หลังเลือกผู้สมัครในฟอร์ม | ถาม Lead | ตอนนี้ไป Dashboard เพราะหน้านี้เปิดโดยไม่มีผู้สมัคร |
