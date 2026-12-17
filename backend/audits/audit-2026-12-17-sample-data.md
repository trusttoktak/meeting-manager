# ผลตรวจ: ข้อมูลตัวอย่าง และ test ประวัติการแก้ไขนัด

**สรุป:** ไม่พบ 🔴 · พบ 🟡 3 ข้อ ทั้งหมดเป็นเรื่อง test ไม่ใช่ข้อมูลหรือโค้ดที่ทำงานผิด

**สิ่งที่รันจริง** (17 ธ.ค. 2026 ประมาณ 06:52 UTC)
- `npm run typecheck` ผ่าน
- `npm run lint` ผ่าน
- `npm test` ผ่าน 21 ไฟล์ 341 test
- รันซ้ำเฉพาะ `seed.test.ts` กับ `routes.activity.test.ts` ผ่าน 20 test

ผลที่เวลาอื่นของวันมาจากการคำนวณจากโค้ด ไม่ได้รันจริง และไม่ได้ทดลองแก้โค้ดเพื่อดูว่า test จะ fail เพราะถูกจำกัดให้อ่านอย่างเดียว

## ส่วนที่ 1: ข้อมูลตัวอย่าง

### SPEC หัวข้อ 7 "ข้อมูลตัวอย่าง"

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| เขียนลงฐานข้อมูลโดยตรง ไม่ผ่าน service | ตรง | `backend/src/seed.ts:32-38` (ใช้แค่ค่าคงที่ `POSITION_LABELS` จาก service) |
| บัญชี 5 คน ชื่อ อีเมล role และสถานะ | ตรง | `backend/src/seed.ts:6-12`, test `backend/tests/seed.test.ts:18-33` |
| Demo Recruiter สัมภาษณ์ 3–4 นัด ทั้งที่ผ่านมาและที่จะถึง | ตรง | 4 นัด: อดีต 2 (`backend/src/sample-data.ts:49`, `:87`) อนาคต 2 (`:161`, `:204`) ไม่มีนัดที่ยกเลิก |
| ผู้สมัครครบทุกผล | ตรง | Carol `PASSED` (`backend/src/sample-data.ts:104`), David `REJECTED` (`:130`) ที่เหลือใช้ค่าเริ่มต้น `IN_PROGRESS` |
| ประมาณ 25 นัด ครบทุกสถานะ | ตรง | นับได้ 25 นัดพอดี มี `CANCELLED` 2 นัด (`backend/src/sample-data.ts:169`, `:179`) |
| มีผู้สมัครที่สัมภาษณ์หลายรอบแล้ว | ตรง | Alice (`backend/src/sample-data.ts:43-64`), Carol (`:107-124`) |
| มีทั้ง Upcoming และ History เสมอ | ตรง | ดู "ผลกับเวลาที่รัน" ด้านล่าง |
| เวลาเป็นนาทีเต็ม | ตรง | คิดจากเที่ยงคืน UTC บวกชั่วโมงเต็ม `backend/src/sample-data.ts:230`, `:242` |
| ล่วงหน้าประมาณ 6 สัปดาห์ หนาแน่นสองสัปดาห์แรก | ตรง | ไกลสุดวันที่ +40 (`backend/src/sample-data.ts:213`) และ 12 จาก 16 นัดในอนาคตอยู่ภายใน 14 วัน |
| รันซ้ำแล้วคืนค่า role, สถานะ, รหัสผ่าน และไม่แตะบัญชีอื่น | ตรง | `backend/src/seed.ts:45-50`, test `backend/tests/seed.test.ts:35-51` |
| เขียนครั้งเดียวใน transaction เดียว เฉพาะเมื่อยังไม่มีผู้สมัคร | ตรง | `backend/src/seed.ts:27-39`, test `backend/tests/seed.test.ts:138-183` |

### กติกา R1–R14

| กติกา | ผล | หลักฐาน |
|---|---|---|
| R1 | ตรง | ทุกนัดยาว 1 ชั่วโมง `backend/src/sample-data.ts:243` |
| R2 | ตรง (ยกเว้นตาม SPEC) | `createdAt` อยู่ก่อนเวลาเริ่มอย่างน้อย 3 วันเสมอ `backend/src/sample-data.ts:245` |
| R3, R8 | ตรง | ไล่ครบ 25 นัด ไม่มีคู่ไหนซ้ำทั้งวันและชั่วโมง ฐานข้อมูลตรวจซ้ำด้วย exclusion constraint ตอนเขียน |
| R4, R6 | ตรง | feedback มีเฉพาะนัดในอดีตที่ไม่ถูกยกเลิก เขียนหลังนัดจบ 30 นาที `backend/src/sample-data.ts:273` |
| R5 | ตรง | นัดที่ยกเลิก ถูกยกเลิกก่อนเวลาจบเสมอ `backend/src/sample-data.ts:246`, `:267` |
| R9 | ตรง | ผู้เขียน feedback ทุกคนอยู่ในรายชื่อผู้สัมภาษณ์ของนัดนั้น |
| R12, R13 | ตรง | Carol และ David มีเฉพาะนัดในอดีต |
| R14 | ตรง | อีเมลตัวพิมพ์เล็กและไม่ซ้ำ `backend/src/sample-data.ts:234` |
| R7, R10, R11 | ไม่เกี่ยวกับข้อมูลตัวอย่าง | ผู้สัมภาษณ์ทุกคนเป็นบัญชี `ACTIVE` |

ข้อกำหนดข้อมูลอื่นก็ตรง:
- rating อยู่ในช่วง 2–5
- ประวัติ `CREATED` และ `CANCELLED` มี `changes` ว่าง
- `UPDATED` ใช้รูปแบบเดียวกับที่ service เขียน (`backend/src/sample-data.ts:261-267` เทียบ `backend/src/modules/meetings/service.ts:242-254`)

### ผลกับเวลาที่รัน

คำนวณจากโค้ดทั้งช่วง 00:00–23:59 UTC
- นัดในอดีตที่ใกล้ที่สุดจบวันที่ -1 เวลา 06:00 จึงผ่านมาแล้วอย่างน้อย 18 ชั่วโมง
- นัดในอนาคตที่ใกล้ที่สุดเริ่มวันที่ +1 เวลา 04:00 จึงเหลืออย่างน้อย 4 ชั่วโมง
- นัดไกลสุดอยู่ห่าง 39.25–40.25 วัน อยู่ในช่วง 35–43 วันที่ test กำหนด

ข้อมูลและ test จึงไม่ขึ้นกับเวลาที่รัน

## ส่วนที่ 2: ประวัติการแก้ไขนัด

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| 50 รายการล่าสุด เรียงจากใหม่สุด | ตรง | `backend/src/modules/meetings/service.ts:81`, test `backend/tests/modules/meetings/routes.activity.test.ts:94-106` ใส่ 52 รายการและตรวจว่าตัดรายการเก่าออก |
| รูปแบบ response ตาม `openapi.yaml` | ตรง | `backend/src/modules/meetings/mapper.ts:32-41`, test `:74-89` เทียบทั้ง body |
| Notes ไม่เก็บเนื้อหา | ตรง | `backend/src/modules/meetings/service.ts:248`, test `:83`, `:90` |
| `CREATED` และ `CANCELLED` มี `changes` ว่าง | ตรง | test `:76`, `:87` |
| 401 และ 404 รวม id ผิดรูปแบบ | ตรง | test `:50-54` |
| สิทธิ์ `meeting:read` ทั้งสอง role | ตรง | `backend/src/modules/meetings/routes.ts:46`, test `:91` |
| 403 ไม่มีสิทธิ์ | ตรวจไม่ได้ | ทุก role ปัจจุบันมี `meeting:read` จึงไม่มีกรณีให้ทดสอบ |
| บันทึกใน transaction เดียวกับการแก้นัด | ตรง | `backend/src/modules/meetings/service.ts:139-177`, `:181-193`, test `:138-152` ครอบการแก้ไขและยกเลิก ส่วนการสร้างยืนยันจากการอ่านโค้ด (`service.ts:106-115`) |
| ไม่มีค่าเปลี่ยน ไม่ต้องบันทึก | ตรง | `backend/src/modules/meetings/service.ts:164-165`, test `backend/tests/modules/meetings/routes.change.test.ts:147` |
| ลำดับถูกเมื่อคำขอต้องรอ lock | ตรง | test `:117-135` สร้างการรอจริง |
| N+1 | ไม่พบ | ดึงประวัติและผู้กระทำพร้อมนัด `backend/src/modules/meetings/service.ts:78-83` |

## ปัญหาที่พบ

### 🔴 ต้องแก้

ไม่พบ

### 🟡 ควรปรับ

**1. ถ้า test ถูกหยุดกลางคัน constraint `always_fails` จะค้างในฐานข้อมูล test ถาวร**
- **ที่:** `backend/tests/modules/meetings/routes.activity.test.ts:139-140` และ `backend/tests/seed.test.ts:156-161`
- **กรณีที่พัง:** กด Ctrl+C หรือ process ตายหลัง `ADD CONSTRAINT` แต่ก่อน `DROP CONSTRAINT` ทำให้ `afterEach` หรือ `finally` ไม่ได้ทำงาน รอบถัดไปการเขียนประวัติหรือ feedback จะ fail ในหลายไฟล์ที่ไม่เกี่ยวกัน และ `ADD CONSTRAINT` จะแจ้งว่ามีชื่อนี้แล้ว
- **ทำไมไม่หายเอง:** `backend/tests/global-setup.ts:5-9` ใช้ฐานข้อมูลเดิมต่อ และ `resetDatabase` (`backend/tests/helpers/database.ts:4-6`) ลบแค่แถว ต้องเข้าไปลบ constraint เอง
- **โอกาสเกิด:** ต่ำ เพราะช่วงเวลาสั้น และไม่กระทบ CI ที่ใช้ฐานข้อมูลใหม่ทุกครั้ง เมื่อรันจนจบตามปกติไม่มีอะไรค้าง
- **แนวทาง:** เพิ่ม `DROP CONSTRAINT IF EXISTS always_fails` ของทั้งสองตารางก่อนเริ่มชุด test

**2. ไม่มี test ตรวจเนื้อหา `changes` ของประวัติ `UPDATED` ที่ seed เขียน**
- **ที่:** `backend/tests/seed.test.ts:130-134` ตรวจ `changes` เฉพาะรายการแรก (`CREATED`) ส่วนรายการสุดท้ายตรวจแค่เวลาและว่าเป็น `CANCELLED` หรือไม่
- **กรณีที่พัง:** ถ้า `backend/src/sample-data.ts:264` พิมพ์ชื่อ field ผิด สลับ `from` กับ `to` หรือลืมใส่ `changes` test ยังผ่านทั้งหมด แต่ `GET /meetings/:id/activity` ของนัดตัวอย่างที่ `CONFIRMED` จะผิด contract หรือแสดงผิด
- **ทำไมไม่มีด่านอื่น:** column เป็น JSON และ `backend/src/modules/meetings/mapper.ts:39` แปลง type โดยไม่ตรวจ ค่าปัจจุบันถูกต้อง
- **แนวทาง:** ตรวจว่านัด `CONFIRMED` มีรายการ `UPDATED` พร้อม `[{ field: 'status', from: 'PENDING', to: 'CONFIRMED' }]`

**3. ไม่มี test พิสูจน์ว่าผลไม่ขึ้นกับเวลาของวันที่รัน**
- **ที่:** `buildSampleData` รับ `now` เป็น parameter (`backend/src/sample-data.ts:228`) แต่ไม่มี test ใดส่งเวลาเอง ทุก test ใน `backend/tests/seed.test.ts` ใช้เวลาจริงตอนรัน
- **กรณีที่พัง:** ถ้ามีคนเพิ่มนัดของผู้สมัครที่ยังเปิดอยู่เป็น `day: 0, hour: 5` พร้อม feedback test จะผ่านเมื่อรันหลัง 06:30 UTC แต่ fail เมื่อรันตอนเช้า กติกา "ห้ามเป็น 0" อยู่แค่ใน comment บรรทัด 11
- **แนวทาง:** เรียก `buildSampleData` ด้วยเวลา 00:00 และ 23:59 UTC แล้วตรวจกติกาเดิม

## นอกขอบเขต

`npm test` ทั้งชุดแสดง `DeprecationWarning` ของ `pg` (เรียก `client.query()` ขณะที่ query เดิมยังไม่จบ จะใช้ไม่ได้ใน pg 9) แต่ไม่ปรากฏเมื่อรันเฉพาะสองไฟล์ที่ตรวจ จึงไม่ได้ไล่หาต้นทาง

---

## ผลการแก้ (เขียนโดย Agent Backend)

- วันที่ตรวจ: 2026-12-17 · รอบที่ 1 · ผู้ตรวจเป็น agent ใหม่ที่ไม่เคยเห็นงานนี้
- ส่วนที่ 2 ครอบ test ที่เพิ่มหลัง audit ของงานประวัติการแก้ไขนัด ซึ่งยังไม่เคยมีคนนอกตรวจ

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 `always_fails` ค้างเมื่อหยุด test กลางคัน | แก้แล้ว | `tests/global-setup.ts` ลบ constraint นี้ของทั้งสองตารางก่อนเริ่มทุกครั้ง ลองใส่ constraint ค้างไว้แล้วรัน: ก่อนแก้ fail หลังแก้ผ่าน |
| 🟡2 ไม่มี test ตรวจ `changes` ที่ seed เขียน | แก้แล้ว | ตรวจว่านัด `CONFIRMED` มีรายการ `UPDATED` จาก `PENDING` เป็น `CONFIRMED` เมื่อลองสลับ `from` กับ `to` test fail |
| 🟡3 ไม่มี test เรื่องเวลาของวันที่รัน | ไม่แก้ | ข้อมูลปัจจุบันไม่ขึ้นกับเวลาที่รัน ตามที่ผู้ตรวจคำนวณไว้ ความเสี่ยงมีเฉพาะเมื่อเพิ่มนัดของวันนี้ ซึ่ง comment ใน `sample-data.ts` ห้ามไว้แล้ว |
| นอกขอบเขต: `DeprecationWarning` ของ `pg` | ไม่แก้ | เกิดใน `@prisma/adapter-pg` ดูอีกครั้งตอนอัปเกรด Prisma |

หลังแก้: typecheck, lint, build ผ่าน, test ผ่าน 341/341 (Node 24.24.0) ไม่มี 🔴 จึงไม่ต้องตรวจรอบ 2 แต่ test ที่แก้หลัง audit ยังไม่มีคนนอกตรวจ
