# Audit: Backend งานที่ 2 (Dockerfile, .dockerignore, .env.example)

**ผล: ไม่พบ 🔴 · 🟡 1 ข้อ**

**วิธีตรวจ:** อ่านไฟล์ทั้งหมดในขอบเขต รัน `typecheck`, `lint`, `test` และดู image `meeting-manager-backend:latest` ด้วย `docker image inspect`, `docker history`, `docker run --rm --network none --entrypoint sh` กับประวัติใน `docker events` ไม่ได้ build ใหม่ ไม่ได้สั่ง `docker compose up` และไม่ได้เปิด server เอง

## ไล่ spec ทีละข้อ

### ใบงาน ชุด A งานที่ 2

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| มี `Dockerfile`, `.dockerignore`, `.env.example` | ตรง | มีครบใต้ `backend/` |
| `docker compose up --build db backend` แล้วขึ้น healthy | ตรง (จากประวัติ ไม่ได้รันซ้ำ) | `docker events`: `meeting-manager-backend-1` start แล้ว `health_status: healthy` ใน 6 วินาที หลัง image ถูกสร้าง 1 วินาที |

### ต้องตรงกับ `docker-compose.yml`

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ฟังที่ `PORT` (3000) | ตรง | `src/server.ts:14`, `src/lib/env.ts:10`, `Dockerfile:23`, `docker-compose.yml:27` |
| รันด้วย user ที่ไม่ใช่ root | ตรง | `Dockerfile:22`; ใน image ได้ `uid=1000(node)` และไฟล์แอปเป็นของ root |
| ลำดับ รอฐานข้อมูล → migrate → เปิด server | ตรง | `src/server.ts:11-14` |
| เครื่องมือ migrate อยู่ใน image production | ตรง | `prisma` อยู่ใน `dependencies` (`package.json:27`); ใน image รัน `prisma version` ด้วย user `node` แบบไม่มี network ได้ 7.10.1 และเจอ `schema-engine-linux-musl-openssl-3.0.x`; มี `prisma/migrations/20261216161316_init/migration.sql` |
| Seed | ยังไม่ถึงคิว | ดูหมายเหตุท้ายรายงาน |
| Env ครบ 7 ตัว | ตรง | `src/lib/env.ts:7-17`, `.env.example:4-19`, `docker-compose.yml:26-33` |
| `TEST_DATABASE_URL` มีค่าเริ่มต้น และปฏิเสธชื่อที่ไม่ลงท้าย `_test` | ตรง | `tests/helpers/test-database-url.ts:1-11` |

### SPEC หัวข้อ 6, 9, 10

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| Prisma 7 ล็อกเวอร์ชัน | ตรง | ทั้งสาม package เป็น `7.10.1` แบบตายตัว (`package.json:22,23,27`) และตรงกับ `package-lock.json`; image ใช้ `npm ci` (`Dockerfile:8`) |
| PostgreSQL 18 | ตรง | `docker-compose.yml:7` |
| argon2, jsonwebtoken, express-rate-limit | ยังไม่ถึงคิว | ยังไม่อยู่ใน `package.json`; เป็นของงานที่ 3 |
| หยุดทันทีถ้าขาด env ที่จำเป็น | ตรง (จากการอ่านโค้ด) | `src/lib/env.ts:23-31` โยน error, `src/server.ts:26-31` จบด้วย exit 1; `tests/lib/env.test.ts` ทดสอบเฉพาะ `parseEnv` |
| `JWT_SECRET` ≥ 32 ตัว และ `SEED_USER_PASSWORD` ผ่านกติการหัสผ่าน | ตรง | `src/lib/env.ts:8-9`; ค่าตัวอย่างใน `.env.example:7,10` ผ่านเงื่อนไข |
| `COOKIE_SECURE` ค่าเริ่มต้น `true` | ตรง | `src/lib/env.ts:14-17`; ตัวอย่างตั้ง `false` พร้อมบอกว่าใช้เฉพาะในเครื่อง (`.env.example:18-19`) |
| `TRUST_PROXY` เป็นจำนวน proxy | ตรงส่วนการอ่านค่า | `src/lib/env.ts:13`; ยังไม่ถูกใช้ใน `src/app.ts` เพราะ rate limit เป็นงานที่ 3 |
| ไม่ commit `.env` มีแค่ `.env.example` | ตรง | `git check-ignore`: `backend/.env` ถูก ignore, `.env.example` ถูกยกเว้น |
| Secret ไม่ติดไปกับ image | ตรง | `.dockerignore:2` ตัดทุกอย่างแล้วเปิดเฉพาะที่ใช้; ใน image ไม่มีไฟล์ `.env*`; env ที่ฝังมีแค่ `NODE_ENV` กับค่าของ base image |
| Dockerfile เดียวใช้ได้ทั้ง Compose และ Render | ตรงส่วนโค้ด / ตรวจบน Render ไม่ได้ | ไม่มีค่าที่ผูกกับ Compose ใน `Dockerfile`; port มาจาก env |
| รอฐานข้อมูลก่อน migrate และ migration ผิดให้หยุด ไม่ลองซ้ำ | ตรง | `src/lib/database.ts:11-32` |

### `openapi.yaml` `/health` และ `backend/CLAUDE.md`

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| 200 `{status: ok}` / 503 `SERVICE_UNAVAILABLE` ไม่ต้อง login | ตรง | `src/app.ts:12-19`, `src/middleware/error-handler.ts`; `tests/app.test.ts` ยิงทั้งฐานข้อมูลจริงและ port ที่ปิด |
| `SELECT 1` ไม่เกิน 5 ครั้ง ห่าง 2 วินาที, migrate ครั้งเดียว, ล้มเหลวแล้ว exit 1 | ตรง (exit 1 จากการอ่านโค้ด) | `src/lib/database.ts:13,20-21,28`, `src/server.ts:26-31` |
| `connectionTimeoutMillis: 15000` | ตรง | `src/lib/prisma.ts:7` |
| Script ตามรายการ | ตรง ยกเว้น `db:seed` ที่ยังไม่ถึงคิว | `package.json:9-20` |

## ผลการรัน

- `typecheck` และ `lint`: ผ่าน ไม่มีข้อความผิดพลาด
- `test`: ผ่าน 5 ไฟล์ 32 test บน `meetings_test`
- Image: 163 MB ตาม `docker image inspect`, Node 24.24.0, ไม่มี `src/`, `tests/`, `audits/`, `vitest`, `eslint`, `tsx`, `supertest`

## 🔴 ต้องแก้

ไม่พบ

## 🟡 ควรปรับ

**1. ระหว่างเริ่มทำงาน container ไม่ตอบ SIGTERM** (`src/server.ts:22-23`, `Dockerfile:24`)

- Handler ของ SIGTERM/SIGINT ลงทะเบียนหลังรอฐานข้อมูลและ migrate เสร็จ ส่วน `CMD` ทำให้ node เป็น PID 1 ซึ่ง Linux ไม่ใช้การจบแบบปกติของ signal ให้ถ้าไม่มี handler
- **กรณีที่พัง:** ฐานข้อมูลต่อไม่ได้ ช่วงรอนานได้ถึงราว 83 วินาที (5 × 15 + 4 × 2) ถ้าสั่ง `docker stop` หรือ platform หยุด container ตอนนั้น signal จะถูกเมิน ต้องรอครบ grace period (Docker ค่าเริ่มต้น 10 วินาที) แล้วโดน SIGKILL
- **ผลกระทบ:** หยุดช้าและ exit code ไม่ใช่ 0 หลัง server เปิดแล้วไม่มีปัญหานี้
- **แนวทาง:** ลงทะเบียน handler ก่อน `waitForDatabase` หรือใช้ init เช่น `tini`
- ข้อนี้มาจากการอ่านโค้ดและพฤติกรรมของ PID 1 ไม่ได้ทดลองหยุด container จริง

## คุณภาพของ test

- ไม่พบ test ที่ผ่านโดยไม่ได้พิสูจน์อะไรในไฟล์ที่อ่าน (`app`, `env`, `database`, `test-database-url`) ไม่ได้อ่านเนื้อหา `tests/prisma/constraints.test.ts` เพราะเป็นของงานที่ 1
- ไม่มี test อัตโนมัติของ `src/server.ts` (ลำดับการเริ่ม, exit code 1) และกรณี migration ผิด

## ตรวจไม่ได้ / หมายเหตุ

- **ตรวจไม่ได้:** การทำงานบน Render และ Neon, การ build ใหม่จาก clone เปล่า และ exit code จริงเมื่อขาด env, ต่อฐานข้อมูลไม่ได้ หรือ migration ผิด
- **หมายเหตุสำหรับงาน seed (ไม่ใช่ข้อบกพร่องของงานนี้):** ใบงานกำหนดให้ seed อยู่ใน image production แต่ `tsconfig.build.json:8` build เฉพาะ `src`, image ไม่มี `src/` และ `tsx` เป็น devDependency ถ้าวาง seed เป็น TypeScript ใน `prisma/` ตามโครงสร้างใน `backend/CLAUDE.md` จะต้องปรับการ build ด้วย

---

## ผลการแก้ (เขียนโดย Agent Backend)

| ข้อ | สถานะ | รายละเอียด |
|---|---|---|
| 🟡1 ไม่ตอบ SIGTERM ระหว่างเริ่ม | แก้แล้ว | ลงทะเบียน handler ก่อนรอฐานข้อมูล ลองจริงด้วย `docker stop` ตอนต่อฐานข้อมูลไม่ได้: ก่อนแก้ 10.7 วินาที exit 137, หลังแก้ 0.7 วินาที exit 0 |
| หมายเหตุเรื่อง seed | ทำในงานที่ 3 | จะวาง seed ให้ติดไปกับ image production |

ไม่มี 🔴 จึงไม่ตรวจซ้ำ
