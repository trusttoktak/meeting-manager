# Audit 2026-12-22: test การยกเลิกพร้อมกันแบบกำหนดลำดับได้

- ชั้น 1 · รอบ 1 · ผู้ตรวจ: subagent ใหม่ (ไม่ใช่ fork) ที่ไม่เคยเห็นบทสนทนา
- ที่มา: 🟡 ข้อ 1 ของ backend จาก audit ชั้น 2 ของ Lead (`docs/audits/audit-2026-12-22-layer2-backend.md`) บอกว่า test เดิมที่ใช้ `Promise.all([cancel, cancel])` ไม่รับประกันว่าสอง request ซ้อนกันจริง
- ขอบเขต: `git diff -- backend/tests/modules/meetings/routes.change.test.ts` (เพิ่ม test 2 ข้อ ไม่ได้แก้ `src/`) เทียบกับ `docs/SPEC.md` หัวข้อ 5 (R4, R5, ลำดับ error, การทำงานพร้อมกัน) และ `docs/openapi.yaml` ส่วน `POST /api/meetings/{id}/cancel`

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ: test สองข้อที่เพิ่มใน `backend/tests/modules/meetings/routes.change.test.ts`

**ไม่พบ 🔴 และไม่พบ 🟡** test ใหม่ทั้งสองข้อตรงกับ spec และพิสูจน์สิ่งที่ชื่อ test บอกได้จริง ส่วนโค้ดที่ถูกตรวจ (`cancelMeeting` และ route) ทำตาม R4, R5, ลำดับ error และ "การทำงานพร้อมกัน" ครบ

### สิ่งที่รันจริง (ในโฟลเดอร์ `backend/`)
- `npm run typecheck`: ผ่าน exit 0
- `npm run lint`: ผ่าน ไม่มี error
- `npm test`: 25 files, 399 tests ผ่านทั้งหมด
- รันไฟล์นี้ไฟล์เดียว 53 tests ผ่าน ไม่มี warning
- รันเฉพาะ test ที่ชื่อมี "at the same moment" (7 ข้อ) ซ้ำ 5 รอบ ผ่านทุกรอบ ไม่เห็นอาการ flaky
- **ไม่ได้รัน mutation test** (ลองถอด `FOR UPDATE` ออกแล้วรันดูว่า test fail ไหม) เพราะงานนี้ห้ามแก้ไฟล์ ข้อสรุปว่า "ถ้าถอด lock ออก test จะ fail" มาจากการไล่พฤติกรรม READ COMMITTED ของ PostgreSQL ตามด้านล่าง ไม่ได้มาจากการรัน

### ไล่ spec ทีละข้อ

| ข้อ spec | ผล | หลักฐาน |
|---|---|---|
| R4: ยกเลิกซ้ำได้ 409 `MEETING_CANCELLED` (docs/SPEC.md:320) | ตรง | `backend/src/modules/meetings/service.ts:197`, `:252-254` · test `routes.change.test.ts:331-340` (ยิงตามกันและยิงพร้อมกัน) และข้อใหม่ `:342-356` |
| R5: นัดที่สิ้นสุดแล้วยกเลิกไม่ได้ 409 `MEETING_ENDED` (docs/SPEC.md:321) | ตรง | `service.ts:198-200` ใช้เงื่อนไข `endAt <= now` ซึ่งตรงกับนิยาม upcoming = `endAt` อยู่ในอนาคต (docs/openapi.yaml:140) · test `:371-375` (จบแล้วได้ 409, กำลังสัมภาษณ์อยู่ยกเลิกได้) และข้อใหม่ `:358-369` |
| ลำดับ R4 ก่อน R5 (docs/SPEC.md:342) | ตรง | `service.ts:197` มาก่อน `:198` · test `:338-339` นัดที่ทั้งยกเลิกแล้วและจบแล้วได้ `MEETING_CANCELLED` |
| ลำดับ 401 → 403 → 404 → 400 → 409 (docs/SPEC.md:334-342) | ตรง | `backend/src/middleware/auth.ts:35-51` → `backend/src/modules/meetings/routes.ts:70` (`requirePermission` → `meetingExists` → `noBody` → service) · test `:56-59`, `:61-69` (403 มาก่อน 404), `:71-77`, `:79-87`, `:390-398` |
| ล็อกแถวนัดหมายก่อนตรวจกติกา (docs/SPEC.md:349) | ตรง | `service.ts:196` → `:244-249` ทำ `SELECT … FOR UPDATE` ก่อน แล้วค่อยอ่านแถวใหม่หลังได้ lock แล้ว การตรวจ R4 และ R5 ใช้ข้อมูลที่อ่านหลัง lock |
| ล็อกผู้สมัครก่อนนัดหมายเมื่อต้องล็อกทั้งคู่ | ไม่เกี่ยว (ตรงตามความหมาย) | การยกเลิกล็อกแค่นัดหมาย การยกเลิกทำให้ R13 ผ่านง่ายขึ้น จึงไม่มีกรณีพร้อมกันที่ทำให้ R12/R13 ถูกละเมิด |
| Deadlock `40P01` ทำใหม่ไม่เกิน 3 ครั้ง (docs/SPEC.md:350) | ตรง | `backend/src/lib/transaction.ts:12-23` และ `cancelMeeting` เรียกผ่าน `runTransaction` |
| บันทึกประวัติใน transaction เดียวกับการแก้นัด | ตรง | `service.ts:201-205` ใช้ nested create ของ activity ใน `tx.meeting.update` |
| openapi `POST /meetings/{id}/cancel`: 200 Meeting, 409 สองรหัส, body ต้องว่างหรือ `{}` (docs/openapi.yaml:310-333) | ตรง | `service.ts:206` ผ่าน `toMeeting` · `backend/src/middleware/no-body.ts:12-35` · test `:377-388` |

### test ใหม่พิสูจน์อะไรได้จริงไหม

Helper `duringUncommitted` (`backend/tests/helpers/database.ts:69-83`) จะ commit การแก้ของอีกฝั่งก็ต่อเมื่อ `waitForBlockedQuery` (`:55-63`) เห็นว่ามี query ถูก lock ขวางอยู่จริงแล้ว ถ้าไม่มี query ไหนถูกขวาง helper จะ throw ภายในราว 2 วินาที test จะ fail คำว่า "waits for" ในชื่อ test จึงมีการตรวจรองรับจริง

- **R4 `:342-356`**: สมมติ `lockMeeting` ไม่มี `FOR UPDATE` หรืออ่านแถวก่อน lock การอ่านจะเห็นสถานะ `PENDING` เพราะการแก้อีกฝั่งยังไม่ commit แล้ว `UPDATE` จะไปรอ lock แทน พอฝั่งนั้น commit เงื่อนไข `WHERE id = …` ยังตรงอยู่ จึงยกเลิกซ้ำและได้ activity แถวที่สอง ผลคือได้ 200 แทน 409 และ `activities()` มี 2 แถว test จึง fail
  - ใช้ `toMatchObject` กับ array ซึ่งบังคับให้ความยาวเท่ากัน จึงจับ activity แถวที่สองได้
  - ให้ `actorId: dan.id` ต่างจากคนยิง request (recruiter) ทำให้ยืนยันได้ว่าแถวที่เหลือเป็นของการยกเลิกที่เกิดพร้อมกัน
- **R5 `:358-369`**: ใช้เหตุผลเดียวกัน ถ้าไม่มี lock จะเห็น `endAt` เดิมที่ +25 ชั่วโมง แล้วยกเลิกสำเร็จ ได้ 200 ส่วน test คาดหวัง 409 `MEETING_ENDED` สถานะยังเป็น `PENDING` และไม่มี activity test จึง fail
- **ไฟล์ทำงานทีละไฟล์** (`fileParallelism: false` ใน `backend/vitest.config.ts`) การนับ query ที่ถูกขวางในฐานข้อมูลจึงไม่ปนกับไฟล์อื่น

### ข้อสังเกต (ไม่ใช่ปัญหา ไม่มีกรณีที่ทำให้พัง)
- **ฉากของ test R5 `:358-369` เกิดผ่าน API ไม่ได้:** test ย้ายนัดที่ +24 ชั่วโมงไปเป็น −2 ถึง −1 ชั่วโมงตรง ๆ ในฐานข้อมูล ถ้าทำผ่าน PATCH จะติด R2 หรือ R1 (`service.ts:173`, `:273-282`) ฉากที่เกิดได้จริงคือนัดที่กำลังสัมภาษณ์อยู่ (เช่น `meetingAt(-1, 1)`) แล้วมีคน PATCH `endAt` เป็นเวลาที่ผ่านไปแล้ว ซึ่ง test `:205` แสดงว่าทำได้ ถึงอย่างนั้น test ปัจจุบันก็พิสูจน์เรื่องเดียวกันได้ถูกต้อง คือ R5 อ่าน `endAt` หลังได้ lock
- **Coverage:** ยังไม่มี test "ยกเลิกระหว่างที่นัดกำลังถูกลบ" ของ cancel โดยตรง แต่โค้ดใช้ `lockMeeting` ตัวเดียวกับ PATCH ซึ่งมี test `:239-247` แล้ว ถ้าแถวหายไปหลังรอ lock จะได้ 404 (`service.ts:246-247`)
- **นอกขอบเขต:** ตอนรัน `npm test` ทั้งชุดมี `DeprecationWarning: Calling client.query() when the client is already executing a query` จากไฟล์ test อื่น เพราะรันไฟล์นี้ไฟล์เดียวแล้วไม่มี warning นี้ ไม่ได้ตามต่อว่ามาจากไฟล์ไหน

## ผลการแก้

| ข้อ | ระดับ | ผล | เหตุผล |
|---|---|---|---|
| ไม่ได้รัน mutation test | – | ทำแล้วโดยคนเขียน ก่อนส่งตรวจ | เปลี่ยน `lockMeeting(tx, id)` ใน `cancelMeeting` เป็น `findUniqueOrThrow` ที่ไม่ล็อกชั่วคราว รันกลุ่ม cancel 4 รอบ test ใหม่ทั้งสองข้อ fail ทุกรอบ (`expected 200 to be 409`) แล้วใส่ล็อกกลับ `git diff -- backend/src` ว่าง |
| ฉากของ test R5 เกิดผ่าน API ไม่ได้ | ข้อสังเกต | ไม่แก้ | ผู้ตรวจบอกว่าพิสูจน์เรื่องเดียวกันได้ถูกต้อง คือ R5 อ่าน `endAt` หลังได้ล็อก ถ้าแก้ตอนนี้ต้องพิสูจน์ด้วยการถอดล็อกและตรวจซ้ำอีกรอบ |
| ไม่มี test ยกเลิกระหว่างที่นัดกำลังถูกลบ | ข้อสังเกต | ไม่แก้ | ใช้ `lockMeeting` ตัวเดียวกับ PATCH ซึ่งมี test กรณีนี้อยู่แล้ว |
| `DeprecationWarning` จาก `pg` | นอกขอบเขต | ไม่แก้ | เป็นของเดิม บันทึกไว้แล้วใน `backend/audits/audit-2026-12-17-candidates-seed.md` และ `docs/audits/audit-2026-12-22-layer2-backend.md` มาจาก `@prisma/adapter-pg` ไม่ใช่โค้ดของโปรเจกต์ |

ไม่เหลือ 🔴 จึงไม่ต้องตรวจรอบ 2
