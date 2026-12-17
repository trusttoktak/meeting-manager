# Audit: Backend ชุด A งานที่ 1 (ตั้งโปรเจกต์, schema, constraint, /health)

## สรุป

- 🔴 ต้องแก้: **ไม่พบ**
- 🟡 ควรปรับ: **3 ข้อ**
- constraint ทั้งสองตัวตรง SPEC ทั้งในไฟล์ migration และในฐานข้อมูลจริง และ test จองพร้อมกันทำให้ transaction ที่สองรอตัวแรกจริง

### สิ่งที่รัน

| คำสั่ง | ผล |
|---|---|
| `npm run typecheck` | ผ่าน |
| `npm run lint` | ผ่าน |
| `npm test` | 5 ไฟล์ 32 test ผ่านทั้งหมด |
| `\d meetings`, `\d meeting_interviewers`, `select version()`, `pg_extension` บน `meetings_test` | PostgreSQL 18.7, `btree_gist` 1.8, constraint และ foreign key ครบ |
| `prisma migrate diff` (ฐานข้อมูลจริงเทียบ `schema.prisma`) | `This is an empty migration` |
| `prisma migrate status` แบบมีและไม่มี `DATABASE_URL` | มี: up to date / ไม่มี: `Connection url is empty` |

ไม่ได้รัน `build` และไม่ได้เปิด server เพราะอยู่นอกขอบเขตที่อนุญาต

## ไล่ตาม spec

### ใบงาน งานที่ 1

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| Script ครบตาม `backend/CLAUDE.md` | **ไม่ตรง** | `package.json:9-20` มี dev, typecheck, lint, test, build, db:migrate, db:deploy แต่ไม่มี `db:seed` (🟡1) |
| Schema ทุกตารางใน SPEC หัวข้อ 7 รวมชุด B | ตรง | `prisma/schema.prisma:69-187` ครบ 7 ตาราง |
| Migration พร้อม constraint ทั้งสองตัว | ตรง | `migration.sql:162-172` |
| ฐานข้อมูล `meetings_test` | ตรง | `tests/global-setup.ts:5-26` สร้างถ้ายังไม่มี แล้ว migrate |
| รอฐานข้อมูลตอนเริ่ม | ตรง (อ่านโค้ด + test) | `src/lib/database.ts:11-24`, `src/server.ts:11-12` |
| `/health` | ตรง | `src/app.ts:12-19`, `tests/app.test.ts:12-27` |
| ทั้งสอง constraint มี test จองพร้อมกันจริงบน PostgreSQL 18 | ตรง | `tests/prisma/constraints.test.ts:41-62, 106-115, 156-164` รอจน `pg_blocking_pids` ยืนยันว่า query ที่สองถูกบล็อก แล้วจึง commit ตัวแรก |

### ต้องตรงกับ `docker-compose.yml` (ส่วนงานที่ 1)

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ฟังที่ `PORT` ค่าเริ่มต้น 3000 | ตรง | `src/lib/env.ts:10`, `src/server.ts:14` |
| ลำดับ รอ → migrate → เปิด server | ตรง | `src/server.ts:11-14` (seed ยังไม่มี เป็นของงานที่ 3 และ 5) |
| Env ทั้ง 7 ตัว | ตรง | `src/lib/env.ts:6-18` และค่าใน Compose ผ่าน schema ทุกตัว |
| `TEST_DATABASE_URL` และค่าเริ่มต้น | ตรง | `tests/helpers/test-database-url.ts:1-5` |
| ปฏิเสธชื่อฐานข้อมูลที่ไม่ลงท้าย `_test` | ตรง | `tests/helpers/test-database-url.ts:6-9` เรียกตั้งแต่โหลด `vitest.config.ts:12` จึงหยุดก่อนแตะฐานข้อมูล |
| Container รันด้วย user ที่ไม่ใช่ root | ยังไม่ถึงคิว | งานที่ 2 |

### SPEC หัวข้อ 5

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| R3 `meetings_no_overlap` | ตรง | `migration.sql:165-167` |
| R8 `interviewers_no_overlap` | ตรง | `migration.sql:170-172` |
| ไม่นับนัดที่ยกเลิก | ตรง | test บรรทัด 87, 149 |
| นัดต่อกันพอดีทำได้ | ตรง | test บรรทัด 80, 135 |
| ตรวจตอนแก้เวลา | ตรง | test บรรทัด 99, 142 |
| Foreign key ทั้งชุด 4 คอลัมน์ `ON UPDATE CASCADE ON DELETE CASCADE` | ตรง | `migration.sql:137`, test บรรทัด 168-185 |

### SPEC หัวข้อ 6

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| Prisma 7 ล็อกรุ่นเดียวกันทั้ง 3 package | ตรง | `package.json:22,23,27` เป็น 7.10.1 ตายตัว และติดตั้งจริงรุ่นเดียวกัน |
| ไม่มี library นอกรายการ | ตรง | ที่เหลือเป็นเครื่องมือ dev (argon2, jsonwebtoken, express-rate-limit ยังไม่ถึงคิว) |

### SPEC หัวข้อ 7 และ enum/ความยาวใน `openapi.yaml`

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ชื่อ ชนิด และ nullable ของทุกคอลัมน์ตาม ERD | ตรง | `schema.prisma:69-187` |
| Enum ทั้ง 7 ชุดตรงทั้ง SPEC และ contract | ตรง | `schema.prisma:11-67` |
| ค่าเริ่มต้น role, status ผู้ใช้, outcome, status นัด | ตรง | `schema.prisma:74, 75, 93, 112` |
| FEEDBACK และ MEETING_ACTIVITY ไม่มี `updated_at` | ตรง | `schema.prisma:145-173` |
| ความยาว ชื่อ 100, อีเมล 254, title 200 | ตรง | `schema.prisma:71, 72, 90, 91, 108` |
| ข้อความยาว 5,000, rating 1–5, ไม่เกิน 10 คน, อีเมลตัวพิมพ์เล็ก | ตรวจไม่ได้ | ฐานข้อมูลไม่ได้บังคับ ต้องตรวจที่ Zod/service ในงานที่ 3–6 ซึ่ง SPEC ไม่ได้ระบุว่าต้องเป็น CHECK |
| Index `meetings(start_at, id)` | ตรง | `migration.sql:119` |
| ลบนัดแล้ว feedback, ผู้สัมภาษณ์, ประวัติ ถูกลบตาม | ตรง | `migration.sql:137, 143, 149`, test บรรทัด 187-204 |
| เวลาเป็น `timestamptz` ทั้งหมด | ตรง | ทุกคอลัมน์เวลาเป็น `TIMESTAMPTZ(3)` |

### SPEC หัวข้อ 8 และ `openapi.yaml`

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| 200 `{status: "ok"}` ไม่ต้อง login | ตรง | `src/app.ts:18` |
| 503 `SERVICE_UNAVAILABLE` เมื่อต่อฐานข้อมูลไม่ได้ | ตรง | `src/app.ts:15-17`, `tests/app.test.ts:19-26` |
| รูปแบบ `{error: {code, message}}` และไม่เปิดเผยรายละเอียดภายใน | ตรง | `src/middleware/error-handler.ts:10-13` เส้นทาง 500 ถูกจากการอ่านโค้ด แต่ยังไม่มี test (error handler กลางเป็นงานที่ 3) |

### SPEC หัวข้อ 9 (env) และ 10 (การเริ่มทำงาน)

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| หยุดทันทีถ้าขาด env ที่จำเป็น | ตรง (อ่านโค้ด) | `src/server.ts:8, 26-31` และ `tests/lib/env.test.ts:26-28` พิสูจน์ว่า `parseEnv` throw |
| `JWT_SECRET` อย่างน้อย 32 ตัว | ตรง | `src/lib/env.ts:8` |
| `SEED_USER_PASSWORD` ผ่านกติการหัสผ่าน | ตรง | `src/lib/password.ts:2-3` ตรงกับ pattern ใน contract ทุกตัวอักษร |
| `COOKIE_SECURE` ค่าเริ่มต้น `true`, `TRUST_PROXY` เป็นจำนวน | ตรง | `src/lib/env.ts:13-17` |
| ข้อความ error ของ env ไม่พิมพ์ค่า | ตรง | `tests/lib/env.test.ts:42-46` |
| ลอง `SELECT 1` ไม่เกิน 5 ครั้ง ห่าง 2 วินาที | ตรง | `src/lib/database.ts:13` |
| Migrate ครั้งเดียว ไม่ลองซ้ำ | ตรง | `src/lib/database.ts:27-32` |
| `connectionTimeoutMillis: 15000` | ตรง | `src/lib/prisma.ts:7` |
| จบด้วย exit code 1 เมื่อต่อไม่ได้หรือ migration ผิด | ตรวจไม่ได้ | อ่าน `src/server.ts:26-31` แล้วถูก แต่ไม่มี test และไม่ได้เปิด server |

### กติกาโค้ดและ test

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ไม่ใช้ `any` | ตรง | lint ผ่าน โดยใช้ `recommendedTypeChecked` |
| Test บน PostgreSQL จริง ไม่ mock Prisma | ตรง | กรณีฐานข้อมูลล่มใช้ client จริงที่ชี้ไป port ปิด |
| Test อยู่ใน `tests/` และ path ตรงกับ source | ตรง | – |
| เขียน test ก่อนโค้ดและเห็น fail | ตรวจไม่ได้ | ไม่มี commit เดิมให้ดู |

## 🔴 ต้องแก้

ไม่พบ

## 🟡 ควรปรับ

### 🟡1 ไม่มี script `db:seed`

- **ที่:** `package.json:9-20`
- **กรณีที่พัง:** `npm run db:seed` ได้ `Missing script` ทั้งที่งานที่ 1 เขียนว่า "script ครบตาม `backend/CLAUDE.md`"
- **ทำไมไม่เป็น 🔴:** ตัว seed เป็นเนื้องานของงานที่ 3 และ 5 ตอนนี้จึงยังไม่มีอะไรให้รัน แต่ถ้านับตามตัวอักษร ข้อนี้ยังไม่ครบ

### 🟡2 `db:migrate` และ `db:deploy` ไม่อ่าน `.env` แต่ `dev` อ่าน

- **ที่:** `package.json:10` ใช้ `--env-file-if-exists=.env` ส่วน `package.json:16-17` เรียก `prisma` ตรง ๆ และ `prisma.config.ts:7` อ่านเฉพาะ `process.env` โดย Prisma 7 ไม่โหลด `.env` ให้ (`dotenv: false` ใน `@prisma/config`)
- **กรณีที่พัง:** นักพัฒนาใส่ `DATABASE_URL` ใน `.env` แล้ว `npm run dev` ใช้ได้ แต่ `npm run db:migrate` จะไม่เห็นค่านั้น ผมรัน `prisma migrate status` โดยไม่มีตัวแปรนี้ ได้ `Error: Connection url is empty` ตอนนี้ยังไม่มีไฟล์ `.env` ในโฟลเดอร์ จึงไม่ได้ลองกรณีมีไฟล์ตรง ๆ
- **ข้อเสนอ:** ให้คำสั่ง Prisma ตอน dev โหลด `.env` แบบเดียวกับ `dev`

### 🟡3 Test จองพร้อมกันครอบแค่ลำดับเดียว และไม่ได้ตรึงรูปแบบ error

- **ที่:** `tests/prisma/constraints.test.ts:29-31, 41-52`
- **ลำดับที่ขาด:** test ให้ตัวแรกเขียนเสร็จก่อน ตัวที่สองจึงรอและได้ `23P01` เสมอ แต่ถ้าสอง transaction ต่างรอกันเอง PostgreSQL จะตัดตัวหนึ่งด้วย deadlock `40P01` แทน เช่น A เพิ่มผู้สัมภาษณ์ Dan แล้ว Mia ขณะที่ B เพิ่ม Mia แล้ว Dan ในเวลาที่ซ้อนกัน
- **ผลที่ตามมา:** ข้อมูลไม่ซ้อนแน่นอน constraint ยังทำงานถูก แต่ถ้า service ในงานที่ 4 ดักแค่ `23P01` ผู้ใช้จะได้ 500 แทน 409
- **รูปแบบ error:** `violation()` ต่อ `message` กับ JSON ของ error ทั้งก้อนแล้วหาแค่คำ จึงไม่บอกว่า code และชื่อ constraint อยู่ใน field ไหน ขณะที่ `backend/CLAUDE.md` ให้ดูรูปแบบ error จริงที่ Prisma ส่งมา ถ้า Prisma ย้าย field test นี้ก็ยังผ่าน
- **ระดับความมั่นใจ:** กรณี deadlock มาจากความรู้เรื่องการล็อกของ PostgreSQL ไม่ได้ลองจริง เพราะต้องเขียนข้อมูลเองนอกชุด test
- **ข้อเสนอ:** ตรึง field ที่ service จะใช้ไว้ใน test และเพิ่มกรณี deadlock ตอนทำงานที่ 4

## ตรวจแล้วไม่พบปัญหา

- `prisma migrate diff` ได้ผลว่าง แปลว่า schema ปัจจุบันไม่ทำให้ Prisma สร้างคำสั่งลบ constraint ที่เขียนเอง
- Connection ที่ว่างอยู่แล้วถูกตัด (เช่น Neon หลับ) ไม่ทำให้ process ล้ม เพราะ `@prisma/adapter-pg` ดัก error ของ client ที่ว่างไว้แล้ว
- `migrateDatabase` ส่ง URL ทาง env ไม่ใช่ argument รหัสผ่านจึงไม่ติดไปกับข้อความ "Command failed"

## ข้อสังเกตสำหรับงานถัดไป (ไม่นับเป็นข้อบกพร่องของงานที่ 1)

- Path ที่ไม่มีอยู่ยังไม่มีตัวดัก 404 จึงจะได้หน้า HTML ของ Express แทน `NOT_FOUND` และ `AppError` ยังไม่มี `details` กับ `candidate` ทั้งหมดนี้ควรมาพร้อม error handler กลางในงานที่ 3
- ฐานข้อมูลไม่ได้บังคับ R1 นัดที่ `start_at` เท่ากับ `end_at` จะเป็นช่วงว่างซึ่งไม่ซ้อนกับใครเลย seed ที่เขียนลงฐานข้อมูลโดยตรงจึงต้องระวังเอง

---

## ผลการแก้ (เขียนโดย Agent Backend)

| ข้อ | สถานะ | รายละเอียด |
|---|---|---|
| 🟡1 ไม่มี `db:seed` | ยังไม่แก้ | เพิ่มพร้อม seed ผู้ใช้ในงานที่ 3 เพราะตอนนี้ยังไม่มีอะไรให้รัน |
| 🟡2 คำสั่ง Prisma ไม่อ่าน `.env` | แก้แล้ว | `prisma.config.ts` โหลด `.env` ถ้ามี ลองแล้วว่าก่อนแก้ fail หลังแก้ใช้ได้ และตัวแปรที่ตั้งไว้ก่อนยังชนะค่าในไฟล์ |
| 🟡3 รูปแบบ error | แก้แล้ว | Test ตรึง `P2039` และ `meta.driverAdapterError.cause.originalCode` / `originalMessage` |
| 🟡3 กรณี deadlock | ยังไม่แก้ | ทำพร้อม service ในงานที่ 4 ยิงจริงแล้วพบว่าเกิดได้ (`40P01`, Prisma `P2034`) |

หลังแก้: `typecheck`, `lint`, `test` (32/32) และ `build` ผ่าน ไม่มี 🔴 จึงไม่ตรวจซ้ำ
