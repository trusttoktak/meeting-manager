# Audit: แก้ 🟡 6 ข้อของ audit ชั้น 2 frontend (รอบ 3)

- วันที่: 2026-12-18
- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เห็นบทสนทนาและไม่เห็นรอบก่อน ใช้ prompt กลางของ `../CLAUDE.md`
- ขอบเขต: `git diff HEAD -- frontend ':!frontend/README.md' ':!frontend/audits'` (HEAD `3bcf998`) หลังแก้ผลรอบ 2 (`audit-2026-12-18-layer2-fixes-r2.md`) · SPEC 2, 4 ข้อกำหนดร่วม, 4.2, 4.3, 4.4, 4.6, 4.8, 5, 8 GET /interviewers, 10

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ: layer2-fixes-r3 (frontend) เทียบ SPEC

ไม่พบข้อที่เป็น 🔴 เจอ 🟡 5 ข้อ ข้อที่สำคัญที่สุดคือ 🟡1 ซึ่งเป็น regression ที่ diff นี้ทำให้เกิดขึ้นเอง

**คำสั่งที่รันจริง** (ใน `D:\Code\egg-meeting-manager\frontend`)
- `npm run typecheck`: exit 0
- `npm run lint`: exit 0
- `npm test`: 40 ไฟล์ 670 test ผ่านทั้งหมด
- ไม่ได้รัน E2E เพราะติดกฎ และไม่ได้เปิด browser

### ไล่ SPEC ทีละข้อ

**SPEC 2: ชื่อนัดเมื่อเว้น Title ว่าง**
- ตรงในส่วนของหน้าจอ: ฟอร์มส่ง `title: ''` ไปให้ API (`src/features/meetings/form.ts`, `toCreateInput`) และช่องมี placeholder "Auto-filled if left blank" (`MeetingForm.tsx:256`)
- `tellApart` (`labels.ts:20-21`) ใช้เวลาเริ่มแยกนัดที่ได้ title เดียวกันออกจากกัน
- การที่ backend เติมชื่อให้เอง ตรวจไม่ได้ เพราะอยู่นอกขอบเขต

**SPEC 4 ข้อกำหนดร่วม: เตือนก่อนออกจากหน้า**
- ตรง:
  - dialog มีหัวข้อ "Leave without saving?", ข้อความ "What you entered will be lost." และปุ่ม Stay / Leave (`LeaveGuard.tsx:47-60`)
  - ปิดแท็บหรือ refresh ใช้กล่องเตือนของ browser (`LeaveGuard.tsx:20-36`)
  - `onAsk` เป็น prop ที่ไม่บังคับ หน้า CandidatePage และ SignUpPage ที่ไม่ได้ส่ง `onAsk` จึงทำงานเหมือนเดิม (`CandidatePage.tsx:126`, `SignUpPage.tsx:171`)
- กรณี session หมดอายุ: `RequireAuth.tsx:22` เปลี่ยน Outlet เป็น `Navigate` ตัวกัน (blocker) จึงถูกถอดออกไปด้วย ผลคือไปหน้า Login โดยไม่เตือน ซึ่งตรง SPEC (ตัดสินจากการอ่านโค้ด)

**SPEC 4 ข้อกำหนดร่วม: ชื่อปุ่มสำหรับโปรแกรมอ่านหน้าจอ**
- ตรง: ชื่อขึ้นต้นด้วยข้อความที่มองเห็น ตามด้วยหัวการ์ดหรือ title แล้วต่อด้วยเวลาเริ่ม และคำว่า "Cancelled" เมื่อนัดถูกยกเลิก
- หลักฐานในโค้ด: `MeetingCard.tsx:52`, `MeetingDetails.tsx:61-62` และ `:94` (รายการ Feedback)
- หลักฐานใน test: `tests/features/meetings/MeetingCard.test.tsx` และ `tests/pages/CandidatePage.test.tsx` (ทั้งกรณีสองนัดที่ title เดียวกัน และกรณีนัดที่ยกเลิกกับนัดใหม่ในเวลาเดียวกัน)
- ยังเหลือช่องโหว่ ดู 🟡4

**SPEC 4 ข้อกำหนดร่วม: กดปุ่มซ้ำระหว่างส่งไม่ได้**
- ตรง: ระหว่างโหลดข้อมูลผู้สมัครซ้ำ ปุ่ม Book Meeting ถูกปิด และ `submit` ไม่ทำงาน (`MeetingForm.tsx:157`, `:174`)

**SPEC 4.2 Dashboard**
- ตรง: ระหว่างรอผลของคำค้น ตัวกรอง หรือเลขหน้าใหม่ หน้ายังคงรายการเดิมไว้ รวมถึงตอนที่รายการเดิมว่าง และขึ้นไอคอนหมุนในช่องค้นหา
  - หลักฐาน: `meetings/queries.ts:17`, `DashboardPage.tsx:45-46` และ `:62-73`
  - test ใหม่ 3 ตัวใน `DashboardPage.test.tsx` พิสูจน์พฤติกรรมนี้ได้จริง เพราะโค้ดเดิมแสดงกล่อง Loading แทน
- ไม่ตรงชั่วขณะ: กรณีเลขหน้าใน URL เกินจำนวนจริง ดู 🟡1

**SPEC 4.3 Booking Form**
- ตรง: ถ้าผู้สมัครถูกเปิดผลกลับก่อนผู้ใช้เลือก ฟอร์มจะเลือกคนนั้นตามปกติ (`MeetingForm.tsx:109-114`)
  - ถ้ายังปิดผลอยู่ หรือโหลดไม่สำเร็จ จะไปผ่าน `/meetings/new?candidateId=` แล้วต่อไปหน้า Candidate Summary พร้อมข้อความ "Reopen this candidate to schedule a meeting" (`NewMeetingPage.tsx`)
  - การเตือนก่อนออกไม่นับช่องของผู้สมัคร (`:185`)
  - ถ้าแก้ชื่อระหว่างรอ จะยกเลิกการโหลดนั้น (`:128`)
  - ถ้ากดเลือกซ้ำ จะนับเฉพาะครั้งล่าสุด เพราะใช้ `useMutation` ซึ่งส่งผลกลับเฉพาะของครั้งล่าสุด
- ตรง: ผู้สัมภาษณ์ที่ Busy เลือกไม่ได้ และคนที่เลือกไว้แล้วยังเอาออกได้ (`InterviewersField.tsx:42`, `:65`)
  - ส่วนสถานะ "Checking" ไม่มีใน SPEC ดู 🟡2
- ตรง: ตัวตรวจอีเมลตรงกับ API
  - regex ใน `features/auth/rules.ts:8` ตรงตัวอักษรกับ `backend/node_modules/zod/v4/core/regexes.js:34` (zod 4.6.7) ซึ่ง `backend/src/lib/fields.ts:29` ใช้อยู่
  - ใช้ใน `MeetingForm.tsx:223`, `EditCandidateDialog.tsx:66` และ mock (`mocks/meetings.ts:68`)
  - test ใช้อีเมล `a!b@example.com` และ `ä@example.com` ซึ่งกฎเดิม `type: 'email'` ยอมรับ test จึงพิสูจน์การแก้ได้จริง
- ระหว่าง server ตื่น (SPEC 10): การโหลดผู้สมัครซ้ำเป็น GET ที่ลองใหม่เองได้ และแสดงข้อความ waking (`candidates/queries.ts:21-27`, `MeetingForm.tsx:80-81`, `:284-286`)

**SPEC 4.4 Candidate Summary**
- ตรง: ปุ่ม Save Notes ซ่อนด้วย `<Can permission="candidate:update-notes">` และช่อง My notes เป็น `readOnly` เมื่อไม่มีสิทธิ์ (`InterviewNotes.tsx:55`, `:67-71`)
  - ทั้งสอง role มีสิทธิ์นี้ ปุ่มจึงแสดงเสมอตามตาราง 4.4
- ตรง: ฟอร์มแก้ไขผู้สมัครใช้ตัวตรวจอีเมลเดียวกัน

**SPEC 4.6 Sign Up**
- ตรง: ใช้ `LeaveGuard` ตัวเดียวกันโดยไม่ต้องแก้ (`SignUpPage.tsx:171`) และ `emailRules` ใช้ `EMAIL` ตัวเดียวกัน (`rules.ts:11-15`)

**SPEC 4.8 Responsive**
- ไม่พบการเปลี่ยน layout ใน diff (ปุ่ม `block` บนมือถือและ `Row`/`Col` เหมือนเดิม)
- ตรวจไม่ได้ เพราะไม่ได้เปิด browser ที่ 360, 768 และ 1280px

**SPEC 5 สิทธิ์ของแต่ละ role**
- ตรง: ตรวจจาก permission ทั้งหมด
- grep ไม่พบการเทียบชื่อ role ในหน้าจอ ยกเว้นค่าเริ่มต้นของ Approve (`TeamPage.tsx:114`) ซึ่งตรงกับ SPEC 3

**SPEC 8 GET /interviewers**
- ตรง: ส่ง `startAt`, `endAt` และ `excludeMeetingId` เมื่อมีช่วงเวลาที่ถูกต้องเท่านั้น (`meetings/queries.ts:41-47`, `MeetingForm.tsx:276`)

**SPEC 10 server ที่กำลังตื่น**
- ตรง: ดู SPEC 4.3 ข้อสุดท้าย
- test "is mentioned while one picked as closed loads again" ตอบ 503 ครั้งแรก แล้วเห็นว่าลองใหม่เองจนเลือกผู้สมัครได้

### ปัญหาที่พบ

**🔴 ต้องแก้:** ไม่พบ

**🟡1 (regression จาก diff นี้) หน้าว่างแทรกขึ้นมาชั่วขณะเมื่อเลขหน้าใน URL เกินจำนวนจริง**
- ที่มา: `meetings/queries.ts:17` เก็บคำตอบเดิมไว้แสดงแม้คำตอบนั้นจะว่าง
- ขั้นตอนที่ทำให้เกิด:
  1. Recruiter เปิด `/?mine=false&page=9`
  2. API ตอบรายการว่างพร้อม `totalPages: 2`
  3. หน้าส่งต่อไป `page=2` (`DashboardPage.tsx:48-50`)
  4. ระหว่างรอหน้า 2 ระบบใช้คำตอบว่างของหน้า 9 เป็นข้อมูลชั่วคราว (ยืนยันจาก `@tanstack/query-core/.../queryObserver.js:348`, `:420`) ทำให้ `isEmpty` เป็นจริง
  5. ผลคือขึ้น "No upcoming meetings · Schedule the first one to get started." พร้อมปุ่ม Schedule Meeting ทั้งที่มีนัดอยู่
- ถ้า URL มี `q=` จะขึ้น "No meetings match your search" พร้อม Clear filters ทั้งที่ค้นเจอ
- กรณีเดียวกันเกิดได้เมื่อกด Back กลับไปหน้าเลขที่ไม่มีแล้ว และหน้าก่อนหน้านั้นไม่อยู่ใน cache
- โค้ดเดิมแสดงกล่อง Loading ในกรณีนี้ และ test `shows the last page when the number in the address is too high` (`DashboardPage.test.tsx:210-215`) ตรวจเฉพาะผลสุดท้าย จึงไม่จับกรณีนี้

**🟡2 สถานะ "Checking" และการห้ามเลือกระหว่างตรวจเวลาว่าง ไม่มีใน SPEC**
- ตำแหน่ง: `InterviewersField.tsx:28`, `:42`, `:65`
- SPEC 4.3 กำหนดเฉพาะ Available / Busy ส่วนข้อความ "Checking" และกติกาว่าห้ามเลือกใครเพิ่มระหว่างตรวจ เป็นข้อความและพฤติกรรมใหม่
- ผลกระทบ: ระหว่าง server ตื่น คำขอนี้ลองใหม่ได้ถึง 20 ครั้ง ครั้งละ 5 วินาที จึงเลือกผู้สัมภาษณ์ไม่ได้นานสูงสุดราว 100 วินาที
- ควรให้ Lead ยืนยันหรือเพิ่มลง SPEC

**🟡3 ช่องผู้สมัครกำลังโหลดซ้ำ แต่โปรแกรมอ่านหน้าจอไม่รู้**
- ตำแหน่ง: `CandidateNameInput.tsx:61`
- มีเพียงไอคอนหมุนที่ `aria-hidden` และไม่มี `aria-busy` หรือข้อความ
- ผลกระทบ: ผู้ใช้ screen reader เห็นปุ่ม Book Meeting ถูกปิดโดยไม่รู้เหตุผล จนกว่าข้อความ waking จะขึ้นหลัง 5 วินาที ซึ่งขัดกับกฎ "สถานะต้องมีข้อความ" ใน `frontend/CLAUDE.md`

**🟡4 ชื่อสำหรับ screen reader ยังซ้ำกันได้ในบางกรณี**
- `tellApart` (`labels.ts:20-21`): ถ้ายกเลิกนัด จองใหม่เวลาเดิม แล้วยกเลิกอีกครั้ง จะมีสองนัดที่ยกเลิกแล้ว title และเวลาเริ่มเดียวกัน ปุ่ม Delete และ Activity ของทั้งสองจะได้ชื่อเดียวกันทุกตัวอักษร (`Delete: <title>, <date>, Cancelled`)
- `InterviewersField.tsx:101` (มีอยู่ก่อน diff นี้): ปุ่ม `Remove ${name}` ใช้แค่ชื่อ ถ้าเลือกผู้สัมภาษณ์สองคนที่ชื่อซ้ำกัน ซึ่ง SPEC 4.3 ยอมรับว่าเกิดได้ ปุ่มทั้งสองจะชื่อเดียวกัน

**🟡5 (โอกาสเกิดต่ำ) "Use this candidate" ไม่ยกเลิกการโหลดที่ค้างอยู่**
- ตำแหน่ง: `MeetingForm.tsx:116-120`
- ขั้นตอนที่ทำให้เกิด:
  1. บันทึกแล้วได้ 409 `CANDIDATE_EXISTS` จนขึ้นปุ่ม "Use this candidate"
  2. ผู้ใช้เลือกผู้สมัครที่ปิดผลแล้วจากรายการ ระบบเริ่มโหลดซ้ำ
  3. ระหว่างรอ ผู้ใช้กด "Use this candidate"
  4. เมื่อโหลดเสร็จ ผลที่ได้จะทับสิ่งที่ผู้ใช้เลือกทีหลัง หรือพาออกไปหน้าผู้สมัครที่ปิดผลแล้ว
- ขัดกับ comment ที่บอกว่า "Only the last pick counts" ควรเรียก `reload.reset()` ใน `takeOwner`

### Test ที่พิสูจน์ได้น้อย
- `NewMeetingPage.test.tsx:402`: test กดปุ่ม Leave เฉพาะ "ถ้ามี dialog" (`if (ask) …`) จึงไม่ยืนยันว่า dialog ต้องขึ้น ส่วนผลสุดท้ายยังตรวจถูก
- นอกจากนี้ไม่พบ test ที่ตรวจแค่ว่า mock ถูกเรียก test ใหม่ทุกตัวที่อ่านจะ fail กับโค้ดเดิม เช่นกรณีอีเมล `a!b@`, การคงหน้าว่างไว้, การนับเฉพาะครั้งเลือกล่าสุด และการยกเลิกเมื่อแก้ชื่อ

## การจัดการ

ไม่เหลือ 🔴 ตั้งแต่รอบ 2 แต่แก้ 🟡 ที่เป็น regression และที่แก้ได้ในขอบเขต แล้วให้ผู้ตรวจคนใหม่ตรวจรอบ 4 เพราะโค้ดที่แก้ยังไม่มีคนนอกเห็น

| ข้อ | ผล | วิธีแก้ / เหตุผล | test (เห็น fail ก่อนแก้) |
|---|---|---|---|
| 🟡1 หน้าว่างแทรกเมื่อเลขหน้าเกิน | แก้แล้ว | `placeholderData` คงรายการว่างเฉพาะเมื่อค้นไม่เจอจริง (`totalPages === 0`) ไม่คงหน้าที่เลยหน้าสุดท้าย ระหว่างไปหน้าสุดท้ายจึงขึ้น Loading เหมือนก่อนงานนี้ | "does not say that there are no meetings while the last page loads after a number that is too high" (ล้มที่ไม่มี Loading) |
| 🟡2 "Checking" ไม่มีใน SPEC | Lead ตัดสินแล้ว: รับ | ผู้ใช้รับผ่าน Lead และ Lead เติม SPEC 4.3 (บรรทัด 170): ระหว่างตรวจว่าใครว่างแสดง Checking และเลือกคนใหม่ไม่ได้ คนที่เลือกไว้แล้วเอาออกได้ ตรงกับโค้ด | – |
| 🟡3 ช่องชื่อโหลดซ้ำโดยโปรแกรมอ่านหน้าจอไม่รู้ | แก้แล้ว | ช่อง Candidate Name มี `aria-busy` ระหว่างโหลด (ไม่เพิ่มข้อความใหม่นอก SPEC) | เพิ่มการตรวจ `aria-busy` ใน "R12: shows that one picked as closed is loaded again…" (ล้ม) และ "R12: cannot book while…" (หลังโหลดไม่ busy) |
| 🟡4 ชื่อปุ่มซ้ำ | ไม่แก้ | (ก) นัดที่ยกเลิกสองครั้งในเวลาเดิม title เดิม: บนการ์ดไม่มีอะไรที่เห็นต่างกันเลย จะให้ชื่อไม่ซ้ำต้องใส่สิ่งที่ผู้ใช้มองไม่เห็น (b) `Remove <name>` มีก่อนงานนี้ ไม่อยู่ใน 6 เรื่องที่สั่ง แจ้ง Lead | – |
| 🟡5 "Use this candidate" ไม่ยกเลิกการโหลด | แก้แล้ว | `takeOwner` เรียก `reload.reset()` ก่อนเลือก | "R14: keeps the candidate of Use this candidate when one picked as closed before it was loaded again" (ล้มที่ dialog ถามเรื่องไปหน้า Ivy) |
| test `if (ask)` | แก้แล้ว | รอ dialog ด้วย `findByRole` เพราะพิมพ์ชื่อแล้วต้องถามเสมอ | ผ่าน |

ผลหลังแก้: typecheck, lint, vitest 40 ไฟล์ 672 test, build (ไม่มี mock), `--list` 17 · smoke mock ใน Chrome ที่ 1280/768/360 dark ไม่มี error ใน console
