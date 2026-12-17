# Audit: Backend ชุด A งานที่ 4 (`/meetings`, `/interviewers`)

**สรุป:** ไม่พบ 🔴 · พบ 🟡 4 ข้อ

**สิ่งที่รันจริง** (Node 24.24.0, PostgreSQL 18 ที่ `meetings_test`)
- `typecheck` ผ่าน, `lint` ผ่าน, `test` ผ่าน 183/183 (16 ไฟล์)
- รันชุด `tests/modules` และ `tests/lib/transaction.test.ts` ซ้ำอีก 3 รอบ ผ่าน 134/134 ทุกรอบ ไม่พบ test ที่ผ่านบ้างไม่ผ่านบ้าง
- ไม่ได้รัน `build` ไม่ได้ยิง HTTP กับ server จริง และไม่ได้เขียนสคริปต์จำลองเอง เพราะอยู่นอกขอบเขตที่อนุญาต ข้อ 🟡 จึงมาจากการอ่านโค้ด

path ด้านล่างอยู่ใต้ `backend/` โดย `service.ts`, `routes.ts`, `schema.ts` หมายถึงไฟล์ใน `src/modules/meetings/`

## เทียบ spec ทีละข้อ

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| R1 (รวม PATCH ส่งเวลาฝั่งเดียว) | ตรง | `service.ts:130-138`, `236-245` |
| R2 ตรวจเมื่อสร้าง และเมื่อเวลาเริ่มต่างจากเดิม | ตรง | `service.ts:73`, `135`, `238` |
| R3 ไม่นับนัดที่ยกเลิก, ต่อกันพอดีได้ | ตรง | `migration.sql` `meetings_no_overlap`, `service.ts:298`, `305-316` |
| R4 แก้ไข / ยกเลิกซ้ำ / feedback | ตรง | `service.ts:140`, `162`, `196` |
| R5 | ตรง | `service.ts:163` |
| R6 เพิ่มได้หลายรายการ ไม่มี endpoint แก้หรือลบ | ตรง | `service.ts:197`, `routes.ts:64-74` |
| R7 เช็กจาก permission ไม่ใช่ชื่อ role | ตรง | `routes.ts:31-66`, `src/modules/users/routes.ts:10`, `src/lib/permissions.ts` |
| R8 รวมเปลี่ยนผู้สัมภาษณ์ | ตรง | `interviewers_no_overlap`, `service.ts:299`, `318-330` |
| R9 | ตรงในกรณีปกติ มีช่องว่างเมื่อทำพร้อมกัน (🟡1) | `service.ts:182-186`, `routes.ts:26-29` |
| R12 สร้าง / เปลี่ยนเวลา | ตรง | `service.ts:82`, `141` |
| R14 (เฉพาะตอนสร้าง) ไม่สนตัวพิมพ์ และบันทึกพร้อมกัน | ตรง | `src/lib/fields.ts:23`, `service.ts:99`, `src/modules/candidates/service.ts:25` |
| ลำดับ error 401→403→404→403(R9)→400→404→409 | ตรง | ตรวจ id และ R9 ก่อน `express.json()` ที่ `routes.ts:44-74`, ตรวจข้อมูลก่อน `candidateId` ที่ `service.ts:73-81` |
| ลำดับใน 409: สถานะ→R12→R14→R3→R8 | ตรง | `service.ts:140-150` ส่วน R3 มาก่อน R8 เพราะ insert/update `meetings` ก่อน `meeting_interviewers` |
| ล็อกผู้สมัคร `FOR UPDATE` และล็อกผู้สมัครก่อนนัด | ตรง | `src/modules/candidates/service.ts:20`, `service.ts:120-121` |
| ล็อกนัดก่อนแก้ ยกเลิก และ feedback | ตรง ยกเว้น R9 (🟡1) | `service.ts:121`, `161`, `195`, `208` |
| Deadlock `40P01` ทำใหม่ไม่เกิน 3 ครั้ง | ตรง | `src/lib/transaction.ts:13-26` และ adapter แปลง 40P01 เป็น `TransactionWriteConflict` จริง |
| แก้นัด: ลบคนออก → แก้นัด → เพิ่มคน | ตรง | `service.ts:148-150` |
| ดัก `23P01` นอก `$transaction` แล้วค่อยหาชื่อ ถ้าไม่พบตอบ 409 ไม่มี `details` | ตรง | `service.ts:284-302`, `333-335` |
| ประวัติอยู่ใน transaction เดียวกัน, ไม่เปลี่ยนไม่บันทึก, Notes ไม่เก็บเนื้อหา | ตรง | `service.ts:92`, `144`, `154`, `168`, `225` |
| ผู้สมัครใหม่กับนัดใน transaction เดียว | ตรง | `service.ts:77-97` |
| ลบนัดพร้อม feedback, ผู้สัมภาษณ์ และประวัติ โดยไม่ลบผู้สมัคร | ตรง | `service.ts:176-179` และ FK cascade |
| GET /meetings: view, status, q, mine, page, การเรียง, หน้าเกินคืนว่าง | ตรง | `service.ts:13-59`, `schema.ts:52-64` |
| Input: field เกิน, PATCH ว่าง, timezone, trim, ไม่รับ `CANCELLED`, ไม่เกิน 10 คน, id ซ้ำ | ตรง | `schema.ts:6-46`, `src/lib/fields.ts` |
| `field: "interviewerIds"` ไม่มีลำดับ และระบุชื่อถ้าทราบ | ตรง | `src/middleware/error-handler.ts:25`, `service.ts:247-259` |
| คนเดิมที่ถูกปิดบัญชีคงไว้ได้ | ตรง | `service.ts:126`, `139` ตรวจเฉพาะคนที่เพิ่ม |
| title ว่างสร้างใหม่, `description: null`, ผู้สัมภาษณ์เรียงตามชื่อ | ตรง | `service.ts:88-89`, `128-129`, `mapper.ts:10` |
| GET /interviewers: เฉพาะ `ACTIVE`, `available`, `excludeMeetingId` | ตรง | `src/modules/users/service.ts:7-24` |
| รูปแบบ Meeting, Feedback, Error ไม่มี field ภายในหลุด | ตรง | `mapper.ts:22-40`, `src/middleware/error-handler.ts:8-12` |
| ขั้นตอน "เห็น test fail ก่อนเขียนโค้ด" | ตรวจไม่ได้ | ไม่มี commit เดิมให้ดูลำดับ |

## 🔴 ต้องแก้

ไม่พบ

## 🟡 ควรปรับ

**🟡1 R9 ไม่ได้ตรวจซ้ำหลังล็อกนัด** (`routes.ts:64-74`, `service.ts:188-204`)
- `checkMayGiveFeedback` ทำงานก่อนอ่าน body และอยู่นอก transaction ส่วน `addFeedback` ล็อกนัดแล้วตรวจแค่ R4 กับ R6
- กรณีที่พัง: Dan เป็นผู้สัมภาษณ์และส่ง feedback ผ่านการตรวจ R9 แล้ว ระหว่างที่ body ยังส่งไม่จบหรือกำลังรอล็อก Recruiter ถอด Dan ออก ผลคือ feedback ของ Dan ถูกบันทึกเป็น 201 ทั้งที่ไม่ใช่ผู้สัมภาษณ์แล้ว
- SPEC หัวข้อ 5 ให้ล็อกแถวของนัดก่อนตรวจกติกา การตรวจก่อนอ่าน body ยังจำเป็นเพื่อลำดับ error จึงควรตรวจซ้ำอีกครั้งหลัง `lockMeeting` โดยใช้ `meeting.interviewers` ที่โหลดมาแล้ว ไม่ต้อง query เพิ่ม
- ไม่จัดเป็น 🔴 เพราะช่วงเวลาแคบ และผู้เขียนเพิ่งเป็นผู้สัมภาษณ์ของนัดนั้นจริง

**🟡2 ตรวจบัญชีผู้สัมภาษณ์นอก transaction ตอนสร้าง** (`service.ts:74`)
- กรณีที่พัง: POST ผ่าน `checkInterviewers` แล้วรอล็อกผู้สมัคร ระหว่างนั้นบัญชีผู้สัมภาษณ์ถูกปิด นัดใหม่จะมีคนที่ไม่ได้ `ACTIVE`
- ตอน PATCH ตรวจใน transaction หลังได้ล็อกแล้ว (`service.ts:139`) ช่องว่างจึงแคบกว่า แต่ไม่ได้ล็อกแถวผู้ใช้เช่นกัน
- ผลกระทบต่ำ เพราะ spec ยอมให้คนที่ถูกปิดบัญชีภายหลังคงอยู่ในนัดได้

**🟡3 บางพฤติกรรมยังไม่มี test คุม** (โค้ดปัจจุบันทำถูก แต่ถ้าแก้ผิดภายหลัง test จะไม่จับ)
- ยกเลิกนัดที่ทั้งถูกยกเลิกและสิ้นสุดแล้ว ต้องได้ `MEETING_CANCELLED` ก่อน `MEETING_ENDED` ถ้าสลับ `service.ts:162` กับ `163` test ยังผ่าน
- PATCH ที่ผิดทั้ง R3 และ R8 ต้องได้ `CANDIDATE_OVERLAP` ตอนนี้มี test ลำดับนี้เฉพาะ POST (`tests/modules/meetings/create.test.ts:266`)
- PATCH สองรายการพร้อมกันที่ย้ายมาชนผู้สัมภาษณ์คนเดียวกัน (ชนผ่าน FK cascade) test จองพร้อมกันทั้งหมดใช้การสร้างนัด ส่วน PATCH ทดสอบแบบทีละรายการ
- `tests/modules/meetings/create.test.ts:280` ชื่อว่า "even when they deadlock" แต่ไม่ได้ยืนยันว่าเกิด deadlock จริง ตัวที่พิสูจน์ได้จริงคือ `tests/lib/transaction.test.ts:12`

**🟡4 ชื่อไฟล์ test ไม่ตรงกับ source ตามกติกา**
- `CLAUDE.md` ให้ path ตรงกัน เช่น `tests/modules/meetings/service.test.ts` แต่ของจริงเป็น `create.test.ts`, `change.test.ts`, `list.test.ts` และ `tests/modules/users/interviewers.test.ts` ไม่กระทบการทำงาน

## จุดที่ตรวจแล้วไม่พบปัญหา

- **N+1:** รายการนัดใช้ `include`, เพิ่มผู้สัมภาษณ์ด้วย `createMany`, `/interviewers` ใช้ไม่เกิน 2 query ของ service เอง จำนวน query ไม่โตตามจำนวนแถว
- **การล็อก:** ทุกเส้นทางที่ล็อกทั้งสองแถวล็อกผู้สมัครก่อนนัด งานใน transaction ใช้ `tx` ทั้งหมด และ query หาชื่อหลัง rollback ใช้ `db` แยก
- **Test การทำงานพร้อมกัน:** `duringUncommitted` รอจน PostgreSQL รายงานว่ามี query ติดล็อกจริงก่อน commit จากการอ่าน ถ้าเอา `FOR UPDATE` ออกจาก `lockCandidate` หรือ `lockMeeting` test ของ R12 และ R4 ที่เกี่ยวข้องควร fail (ไม่ได้ลองแก้โค้ดจริง)
- **ความปลอดภัย:** raw SQL ส่งค่าเป็น parameter ทั้งหมด, `%` `_` `\` ในคำค้นถูก escape, อักขระ NUL ถูกปฏิเสธเป็น 400 และ error ที่ไม่คาดคิดตอบ 500 โดยไม่เปิดเผยรายละเอียด
- ไม่พบ `any`, `.skip`, `.only` หรือ `eslint-disable` ใน `src` (ไม่รวม `generated`) และ `tests`

---

## ผลการแก้ (เขียนโดย Agent Backend)

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 R9 หลังล็อกนัด | แก้แล้ว | `addFeedback` ตรวจ R9 ซ้ำจาก `meeting.interviewers` หลัง `lockMeeting` test `R9: rejects an interviewer who is being removed at the same moment` ได้ 201 ก่อนแก้ และ 403 หลังแก้ |
| 🟡2 บัญชีผู้สัมภาษณ์ตอนสร้าง | แก้แล้วบางส่วน | ย้าย `checkInterviewers` เข้า transaction หลังล็อกผู้สมัคร test `rejects someone whose account is being disabled while the booking waits for the candidate` ได้ 201 ก่อนแก้ และ 400 หลังแก้ และเพิ่ม test ว่า 400 ยังมาก่อน 404 และ 409 ส่วนที่ไม่แก้: ไม่ได้ล็อกแถวผู้ใช้ จึงเหลือช่วงสั้น ๆ ระหว่างตรวจกับ commit เพราะ SPEC ไม่ได้ขอ และยอมให้คนที่ถูกปิดบัญชีภายหลังอยู่ในนัดต่อได้ |
| 🟡3 test ที่ขาด | แก้แล้ว | เพิ่ม test ยกเลิกนัดที่ทั้งยกเลิกและสิ้นสุดแล้ว, R3 ก่อน R8 ใน PATCH และ PATCH สองรายการพร้อมกันที่ชนผู้สัมภาษณ์คนเดียวกัน (ทั้งสามข้อผ่านตั้งแต่แรกเพราะโค้ดถูกอยู่แล้ว) และเปลี่ยนชื่อ test ที่อ้าง deadlock ให้ตรงกับสิ่งที่พิสูจน์ |
| 🟡4 ชื่อไฟล์ test | แก้แล้ว | `meetings/{create,change,list}.test.ts` → `meetings/routes.{create,change,list}.test.ts` และ `users/interviewers.test.ts` → `users/routes.test.ts` ส่วน test `overlap errors` ที่เรียก service ตรง ๆ ย้ายจาก `change.test.ts` ไป `meetings/service.test.ts` แยก `routes` เป็นสามไฟล์เพราะรวมแล้วยาวเกิน 900 บรรทัด ชื่อและผลของ test ก่อนและหลังตรงกันทั้ง 188 ข้อ ชื่อไฟล์และเลขบรรทัดในผลของผู้ตรวจด้านบนเป็นของก่อนเปลี่ยน |

หลังแก้: typecheck, lint, build ผ่าน, test ผ่าน 188/188 (Node 24.24.0) และยิง HTTP จริงกับฐานข้อมูลชั่วคราวแล้ว ไม่มี 🔴 จึงไม่ต้องตรวจรอบ 2 แต่โค้ดที่แก้หลัง audit ยังไม่มีคนนอกตรวจ
