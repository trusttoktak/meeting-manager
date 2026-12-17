# Audit รอบ 3: งานที่ 6 Candidate Summary และกลุ่ม ก (17 ธ.ค. 2026)

ผลของผู้ตรวจคนนอก คำต่อคำ

---

# ผลตรวจ: dialog ของหน้า Candidate และการบันทึกข้อมูล เทียบ SPEC 4.3, 4.4, 4.5, ข้อกำหนดร่วม, 4.8, 8, 10

**สรุป: ไม่พบ 🔴 / พบ 🟡 3 ข้อ** ยังมีหลายจุดที่ต้องดูใน browser จริง (อยู่ท้ายรายงาน)

**สิ่งที่รัน**
- `typecheck` และ `lint` ผ่าน
- `npx vitest run --maxWorkers=2` ผ่าน 24 ไฟล์ 394 test
- test สำรวจของผมเองใน scratchpad นอก repo รันกับ `src/` จริง และใช้ยืนยัน 🟡 ทั้ง 3 ข้อ
- ไม่ได้เปิด browser, ไม่ได้รัน build และไม่ได้แก้ไฟล์ใน repo

## ไล่ตาม spec

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| 4.5 หัวข้อ ข้อความ และปุ่มของ Cancel / Delete / Add Feedback / Edit Candidate ตาม wireframe 5 | ตรง | `MeetingDialogs.tsx:26-27, 35-36, 52-53`, `EditCandidateDialog.tsx:35-36`, `FormDialog.tsx:65` |
| 4.4 Edit Candidate แก้ชื่อ อีเมล ตำแหน่ง และส่งเฉพาะช่องที่เปลี่ยน | ตรง | `EditCandidateDialog.tsx:16-22, 39, 42` |
| 4.4 / R13 เลือก Passed / Rejected ไม่ได้เมื่อยังมีนัดที่ไม่สิ้นสุด พร้อมบอกเหตุผล | ตรง | `OutcomeSelect.tsx:32, 42-44`, `CandidatePage.tsx:120` |
| 4.4 Schedule Next Round เฉพาะ In progress และปุ่มตาม permission | ตรง | `CandidatePage.tsx:119-131` |
| 4.4 โน้ตของตนเองอยู่บน ของผู้อื่นอ่านอย่างเดียว ข้อความว่างคือลบ | ตรง | `InterviewNotes.tsx:24-25, 38, 63-75`, `candidates/queries.ts:41-46` |
| ร่วม: แจ้งข้อความสั้นเมื่อสำเร็จ | ตรง | `candidates/queries.ts:23`, `meetings/queries.ts:70, 103` |
| ร่วม: กดซ้ำระหว่างส่งไม่ได้ | ตรง | `ConfirmDialog.tsx:26`, `FormDialog.tsx:45`, `InterviewNotes.tsx:36`, `OutcomeSelect.tsx:36` ลองดับเบิลคลิก Save Notes ได้ PUT ครั้งเดียว |
| ร่วม: เตือนก่อนออกจากหน้า ข้อความและปุ่มตามที่กำหนด | ตรง ยกเว้น 🟡 1 | `LeaveGuard.tsx:28-41`, `CandidatePage.tsx:99` |
| ร่วม: ปิดแท็บหรือ refresh ใช้กล่องของ browser | ตรงตามโค้ดและ test | `LeaveGuard.tsx:10-26` |
| ร่วม: session หมดอายุไปหน้า Login โดยไม่เตือน | ตรง สำหรับ 401 จากการบันทึก | `session.ts:47-50`, มี test ทั้งจากโน้ตและจาก dialog |
| ร่วม: error โหลดใหม่ได้ และไม่พบข้อมูลแสดง Not Found | ตรง | `CandidatePage.tsx:37-38, 44-53` |
| 4.3 / CLAUDE: บันทึกไม่สำเร็จ ข้อมูลไม่หาย | ตรง | `FormDialog.tsx:51-54`, `InterviewNotes.tsx:38` |
| 8 Error: ข้อความมาจาก `code`, `details` อยู่ใต้ช่อง, `CANDIDATE_EXISTS` บอกว่าเป็นของใคร | ตรง | `DialogStatus.tsx:11`, `FormDialog.tsx:27-28, 53, 90`, `EditCandidateDialog.tsx:67-68` |
| 10 รอเกิน 5 วินาทีแสดง "Waking up…" และไม่ส่งการบันทึกซ้ำเอง | ตรง | `DialogStatus.tsx:8-14`, `queryClient.ts:18-22` |
| โหลดข้อมูลที่เกี่ยวข้องซ้ำหลังบันทึก | ตรง ยกเว้น 🟡 2 | `meetings/queries.ts:57-76`, `candidates/queries.ts:22-30` |
| 4.8 Dialog เลื่อนภายใน อยู่กลางจอ | ตรวจไม่ได้ | ตั้งค่าไว้ที่ `ThemeProvider.tsx:12-15` แต่ jsdom ไม่มี layout |
| ผลต่อหน้าอื่น | ไม่พบปัญหาจากโค้ดและ test | `Modal` มีใช้แค่ `LeaveGuard`, `ConfirmDialog`, `FormDialog` หน้าอื่นที่ได้รับผลคือ Booking / Edit ผ่าน `LeaveGuard` |

## 🔴 ต้องแก้

ไม่พบ

## 🟡 ควรปรับ

**1. กล่อง "Leave without saving?" ค้างอยู่หลังบันทึกสำเร็จแล้ว** (`LeaveGuard.tsx:7, 28-41`)
- กรณี: พิมพ์โน้ต กด Save Notes แล้วกด Back to meetings ขณะ server ยังไม่ตอบ กล่องเตือนขึ้นมา จากนั้นบันทึกสำเร็จและขึ้น "Notes saved" แต่กล่องยังบอกว่า "What you entered will be lost." ซึ่งไม่จริงแล้ว
- ยืนยันด้วย test ทั้ง Save Notes และ Edit Candidate
- เหตุ: เมื่อ `when` กลับเป็น false สถานะ `blocked` ที่เกิดไปแล้วไม่ถูกยกเลิก
- ข้อมูลไม่หาย แต่ผู้ใช้ได้ข้อความผิด

**2. ลบนัดที่เปิด Activity ค้างไว้ ยังเรียก `/activity` ของนัดที่ลบแล้ว และ test ที่มีจับไม่ได้** (`meetings/queries.ts:82-88`, test `CandidatePage.dialogs.test.tsx:108-118`)
- กรณี: เปิด Activity แล้วลบนัดนั้น โดยหน้า candidate โหลดใหม่ช้า ผมหน่วงไว้ 1 วินาที พบ GET `/activity` หลัง DELETE และการ์ดแสดง "Couldn't load the activity" หลัง dialog จนกว่าหน้าจะโหลดเสร็จ
- เหตุ: `removeQueries` ลบข้อมูลขณะที่ `ActivityList` ยังแสดงอยู่ เมื่อหน้า render ซ้ำจึงโหลดใหม่
- test ชื่อ "does not ask for the activity of a meeting that is gone" ผ่านเพราะ mock ตอบแทบทันที ควรหน่วงคำตอบของ `/candidates/:id` ใน test

**3. เมื่อ server ช้ากว่า 2 วินาที focus หลุดไปที่ `body` หลัง Cancel** (`meetings/queries.ts:61, 73`, `CandidatePage.tsx:76-80`)
- กรณี: ยกเลิกนัด แล้วหน้าโหลดใหม่ใช้ 4 วินาที dialog ปิดตามกำหนด 2 วินาที focus กลับไปที่ปุ่ม Cancel Meeting เดิม เมื่อข้อมูลใหม่มา ปุ่มนั้นหายไปและ focus ตกไปที่ `body`
- การย้าย focus ไปหัวข้อทำครั้งเดียวตอน dialog ปิด จึงไม่ครอบกรณีนี้ ผู้ใช้คีย์บอร์ดต้องเริ่มจากต้นหน้า
- ช่วงรอนั้นการ์ดเดิมยังมีปุ่มให้กดซ้ำได้ด้วย ซึ่งจะได้ error จาก server

## ตรวจไม่ได้ / ยังไม่ยืนยัน

- **Esc เมื่อมีหลายชั้น ควรลองใน browser:** ใน jsdom การกด Esc ขณะกล่อง Leave ซ้อนบน Edit Candidate ไปปิด Edit Candidate แทน และกด Esc หลังเปิดรายการ Position ก็ปิดทั้ง dialog ผม**ไม่นับเป็นบั๊ก** เพราะ antd แยกชั้นของ Esc ด้วย id และ `tests/candidate-steps.ts:44-45` ระบุว่า antd ให้ id เดียวกันทุกตัวขณะ test จึงน่าจะเป็นผลของสภาพแวดล้อม test แต่ก็แปลว่า test ชุดนี้พิสูจน์เรื่องนี้ไม่ได้ ถ้าเกิดใน browser จริง ข้อความที่พิมพ์จะหาย และควรนับเป็น 🔴
- **Layout ที่ 360 / 768 / 1280px, ธีมมืด, การเลื่อนใน dialog** และปุ่ม Keep Meeting กับ Cancel Meeting ที่ 360px ว่าตัดบรรทัดหรือไม่
- **Session หมดอายุระหว่างบันทึกสำเร็จกับการโหลดซ้ำ:** test สำรวจของผมไม่ขึ้นข้อความหมดอายุ และยังไม่ได้แยกว่าเป็นเพราะ test ของผมจำลองไม่ถูกหรือเพราะโค้ด จากการอ่าน 401 ของ GET ผ่าน `endExpiredSession` ทางเดียวกัน
- **test "does not bring back what was deleted while the notes were being saved"** (`CandidatePage.test.tsx:292-311`): การตรวจท้าย test อาจผ่านตั้งแต่ครั้งแรกก่อนข้อมูลเก่าจะแสดง ยังไม่ได้ลองถอดโค้ดเพื่อพิสูจน์ และไม่ได้ทำ mutation test กับข้ออื่น
- **SPEC ไม่ได้ระบุ:** กด Esc, X หรือ Close ใน dialog ที่กรอกค้างไว้จะทิ้งข้อมูลโดยไม่ถาม SPEC กำหนดการเตือนเฉพาะเมื่อออกจากหน้า จึงไม่นับว่าไม่ตรง

## สิ่งที่ผู้เรียกควรรู้

ผมเขียน `probe.test.tsx` และ `vitest.config.mjs` ลงใน `C:\Users\User\AppData\Local\Temp\claude\s\828033113696\scratchpad\probe` ก่อนจะเห็นว่าโฟลเดอร์นั้นมีไฟล์ของงานอื่นอยู่แล้ว ถ้าเดิมมีไฟล์ชื่อเดียวกัน **ไฟล์นั้นถูกเขียนทับและกู้ไม่ได้** คำสั่งรอบนั้นพยายามรัน `probe2`–`probe4` ที่มีอยู่ด้วย แต่โหลดไม่ขึ้น และผมไม่ได้เปิดอ่านเนื้อหา หลังจากนั้นย้ายไปใช้ `C:\Users\User\AppData\Local\Temp\claude\s\828033113696\scratchpad\audit-dialogs-a7` ซึ่งมี test สำรวจและ `log.txt` ของผลข้างต้น

---

# ผลการจัดการ (Agent Frontend)

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 กล่องเตือนค้างหลังบันทึกสำเร็จ | แก้แล้ว | `LeaveGuard.tsx` ปิดกล่องเองและอยู่หน้าเดิม เมื่อไม่มีอะไรค้างแล้ว |
| 🟡2 ยังเรียก Activity ของนัดที่ลบแล้ว | แก้แล้ว | ไม่โหลดซ้ำเฉพาะ Activity ของนัดที่ลบ แทนการลบออกจาก cache และ test หน่วงคำตอบแล้ว |
| 🟡3 focus หลุดเมื่อ server ช้า | แก้แล้ว | `CandidatePage.tsx` ย้าย focus ไปหัวข้อเมื่อปุ่มเดิมหายไปทีหลัง ส่วนปุ่มเดิมที่ยังกดได้ระหว่างรอ ไม่แก้ เพราะ server ปฏิเสธและ dialog บอกเหตุผล |
| ตรวจไม่ได้: Esc เมื่อมีหลายชั้น | ไม่ใช่บั๊ก | ลองใน Chrome: Esc ปิดเฉพาะกล่องเตือนหรือรายการ Position ส่วน Edit Candidate และข้อความที่พิมพ์ยังอยู่ |
| ตรวจไม่ได้: test "does not bring back what was deleted…" | พิสูจน์แล้ว | ถอดโค้ดที่แก้ออกแล้ว test นี้ fail |

ทุกข้อที่แก้มี test ที่เห็น fail ก่อน การแก้ 3 ข้อนี้ทำหลังรอบ 3 จึงยังไม่มีผู้ตรวจคนนอกดู
