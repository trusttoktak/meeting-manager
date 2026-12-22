# Audit ชั้น 2 ส่วน backend: 2026-12-19

- ผู้ตรวจ: subagent ใหม่ (general-purpose) ไม่เคยเห็นบทสนทนา ไม่ได้รับผล audit รอบก่อน ทำงานบนสำเนาของ repo
- ขอบเขตที่ commit `e6e3fc2`: โค้ด backend ทั้งหมด, `docker-compose.yml`, CI, SPEC ส่วน backend, `openapi.yaml` และ SPEC เทียบโจทย์ต้นฉบับ
- แก้ในรายงานเฉพาะ path เต็มของเครื่อง 1 จุด เป็น "สำเนาของ repo" ตามกติกาใน `CLAUDE.md`
- ผู้ใช้อนุมัติให้ตรวจ 19 ธ.ค. การตรวจทั้งระบบก่อนส่งวันที่ 22 ธ.ค. ยังทำตามเดิม

## ผลของผู้ตรวจ (คำต่อคำ)

# ผลตรวจ Backend เทียบ SPEC (ชั้น 2)

โฟลเดอร์ สำเนาของ repo ที่ commit `e6e3fc2` · path ด้านล่างนับจากโฟลเดอร์นี้ และ `src/`, `tests/`, `prisma/` หมายถึงใน `backend/`

## (ก) สรุป

**🔴 0 ข้อ · 🟡 3 ข้อ**

- โค้ด backend ตรงกับ SPEC และ `openapi.yaml` ทุก endpoint, ทุกกติกา R1–R14, ทุกแถวของตารางสิทธิ์ และทุกข้อของ "การทำงานพร้อมกัน" ไม่พบข้อมูลหลุด, N+1 หรือ route ที่ไม่ตรวจสิทธิ์
- 🟡 ทั้งสามข้อเกิดเฉพาะบางสภาพแวดล้อมหรือบางข้อมูล และ test ชุดปัจจุบันจับไม่ได้
  1. server ไม่ตั้ง `keepAliveTimeout` อาจเกิด 502 เป็นครั้งคราวบน Render
  2. ไม่บังคับ timezone ของ connection เป็น UTC หากฐานข้อมูลตั้ง timezone อื่น เวลาที่จัดเก็บจะผิด
  3. "เรียงตามชื่อ" แยกตัวพิมพ์เล็กใหญ่ ชื่อตัวพิมพ์เล็กจึงไปอยู่ท้ายสุด
- SPEC เทียบโจทย์ (API, ฐานข้อมูล, container, CI/CD): ไม่พบข้อที่ขาด หรือทำต่างโดยไม่บอกเหตุผล

## (ข) สิ่งที่รันจริง

| สิ่งที่รัน | ผล |
|---|---|
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0 |
| `npx vitest run` ทั้งชุดบน `meetings_test` (Node 24.24.0) | 23 ไฟล์ 389 test ผ่านทั้งหมด 45.18 วินาที ไม่มี `.skip` / `.only` / `.todo` |
| `SELECT` อย่างเดียวบน `meetings_test` ผ่าน `@prisma/adapter-pg` | ใช้ยืนยัน 🟡2 และ 🟡3 และยืนยันว่ามี exclusion constraint ครบสองตัว ไม่เขียนข้อมูล ไม่สร้างไฟล์ |
| `node -p` ดูค่าเริ่มต้นของ http server | `keepAliveTimeout` 5000, `headersTimeout` 60000 (ใช้กับ 🟡1) |
| ค้น secret ในไฟล์และประวัติ git (ตัดโฟลเดอร์ audits) | พบเฉพาะค่าในเครื่องและค่าใน test |
| เทียบข้อความใน .docx กับ `assignment.txt` | ตรงกัน |
| เปิดหน้า troubleshooting ของ Render docs | ใช้ประกอบ 🟡1 |

- ระหว่าง test มี `DeprecationWarning` ของ `pg` เรื่องเรียก `client.query()` ซ้อนกัน จะมีผลเมื่อขึ้น pg 9 ตอนนี้ lockfile ล็อกไว้ที่ 8.23.1 จึงไม่นับเป็นปัญหา
- หลังตรวจ `git status` มีเพียง `assignment.txt` ที่ไม่ได้ track ซึ่งมีอยู่ก่อนแล้ว
- ไม่ได้เปิด `audits/`, `sessions/` และ `STATUS.md` แต่เห็นชื่อไฟล์ audit หนึ่งไฟล์และหัวข้อ commit จากคำสั่ง git

## (ค) ตาราง spec ทีละข้อ

### หัวข้อ 1–3

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| D2 ไม่มี Guest | ตรง | ทุก path หลัง `src/app.ts:33` ต้องมี session |
| D3 นัดที่ยกเลิกแก้หรือกู้คืนไม่ได้ | ตรง | `meetings/service.ts:175,197,252` |
| D4 ห้ามเวลาทับซ้อน | ตรง | `migration.sql:165,170` |
| D5 ลงทะเบียนแล้วรออนุมัติ, 2 role | ตรง | `auth/service.ts:33-46`, `schema.prisma:74-75` |
| D7 Interviewer อ่านได้ทั้งหมด ให้ feedback เฉพาะของตน | ตรง | `permissions.ts:3-8`, `meetings/service.ts:217-232` |
| D8 ผู้สัมภาษณ์ไม่บังคับ เลือกได้หลายคน | ตรง | `meetings/schema.ts:6-9,28` |
| D10 ผลผู้สมัคร ปิดแล้วเปิดกลับได้ | ตรง | `candidates/service.ts:137-156` |
| D11 ประวัติ ลบตามนัดหมาย | ตรง | `meetings/service.ts:127,189,203`, `schema.prisma:153` |
| D12 รูปแบบรหัสผ่าน | ตรง | `lib/password.ts:4-5` |
| D13 อีเมลผู้สมัครบังคับและไม่ซ้ำ | ตรง | `candidates/schema.ts:7`, `schema.prisma:90` |
| title ว่างได้ "ชื่อ – ตำแหน่ง" | ตรง | `meetings/service.ts:123,163,270` |
| Upcoming / History คำนวณตอนเรียกดู | ตรง | `meetings/views.ts:5-13` |
| Cancel เก็บข้อมูล, Delete ลบพร้อม feedback และประวัติ ไม่ลบผู้สมัคร | ตรง | `meetings/service.ts:194-214`, `tests/.../routes.change.test.ts:373` |

### หัวข้อ 4 (เฉพาะข้อมูลจาก API)

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| 4.1 ข้อความเดียวกันเมื่อรหัสผิดหรือไม่พบอีเมล, บอกสถานะเมื่อรหัสถูก | ตรง | `auth/service.ts:18-30` เทียบ hash หลอกเมื่อไม่พบอีเมลด้วย |
| 4.2 ลำดับ, ตัวกรอง, `mine`, หน้าเกินจริงได้ `data` ว่าง | ตรง | `meetings/service.ts:29-61` |
| 4.3 ค้นผู้สมัครด้วยชื่อหรืออีเมล รวมคนที่ปิดผลแล้ว | ตรง | `candidates/service.ts:37-45` |
| 4.3 `/interviewers` เฉพาะ ACTIVE รวม Recruiter มีอีเมลและ `available` | ตรง | `users/service.ts:9-26` |
| 4.3 นัดที่เริ่มแล้วแก้ช่องอื่นได้, ผู้สัมภาษณ์เดิมที่ถูกปิดบัญชีคงไว้ได้ | ตรง | `meetings/service.ts:161,170-174` |
| 4.4 แก้ชื่อหรือตำแหน่งแล้ว title เดิมไม่เปลี่ยน | ตรง | `candidates/service.ts:108`, test `candidates/routes.test.ts:246` |
| 4.4 โน้ตคนละ 1 รายการ, ว่างคือลบ, เรียงจากล่าสุด | ตรง | `candidates/service.ts:75,117-134` |
| 4.4 ประวัติไม่เก็บเนื้อหา Notes | ตรง | `meetings/service.ts:262` |
| 4.6 ข้อความรหัสผ่านที่เดาง่าย เทียบทั้งรหัสโดยไม่สนตัวพิมพ์ | ตรง | `lib/fields.ts:32-38` |
| 4.7 Reject เป็น `DISABLED`, เปิดใช้งานภายหลังได้ | ตรง | `users/schema.ts:22-25` |
| 4.9 ข้อมูลปฏิทิน | ตรง | `meetings/service.ts:64-75` |

### หัวข้อ 5

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| R1 รวม PATCH ฝั่งเดียวเทียบค่าที่เก็บไว้ | ตรง | `meetings/service.ts:165-173,278` |
| R2 ตรวจเมื่อสร้าง และเมื่อเวลาเริ่มเปลี่ยนจริง | ตรง | `:108,170,275` |
| R3 / R8 รวมต่อเนื่องพอดี และไม่นับนัดที่ยกเลิก | ตรง | `migration.sql:162-172`, `service.ts:321-343` |
| R4 แก้, ยกเลิกซ้ำ, feedback | ตรง | `:175,197,233` |
| R5 | ตรง | `:198` |
| R6 เพิ่มได้หลายรายการ ไม่มี route แก้หรือลบ | ตรง | `:234` |
| R7 | ตรง | `middleware/auth.ts:46`, ทุก route เรียก `requirePermission` |
| R9 ตรวจก่อน body และซ้ำหลังล็อก | ตรง | `:217-221,231-232` |
| R10 | ตรง | `auth/service.ts:23-28`, `middleware/auth.ts:28-31` |
| R11 รวม id ตัวพิมพ์ใหญ่ | ตรง | `users/service.ts:54`, `lib/params.ts:6` |
| R12 | ตรง | `meetings/service.ts:117,176` |
| R13 | ตรง | `candidates/service.ts:145-152` |
| R14 | ตรง | `candidates/service.ts:29-34,110`, `meetings/service.ts:134` |
| ลำดับ 401 → 403 → 404 → 403 (R9) → 400 → 404 `candidateId` → 409 | ตรง | ตรวจ id ก่อนอ่าน body ที่ `meetings/routes.ts:57-87`, ลำดับใน service `:112-117,173-176` |
| ลำดับ 409: สถานะ → R12 → R14 → R3 → R8 | ตรง | มี test ของลำดับเหล่านี้ใน `routes.create.test.ts:294-317` และ `routes.change.test.ts:209,295` |
| Login / register ตรวจ 429 ก่อนทุกข้อ | ตรง | `auth/routes.ts:16,20` |
| ล็อกผู้สมัคร `FOR UPDATE` ทั้งฝั่งจองและฝั่งปิดผล | ตรง | `candidates/service.ts:23-26,143`, `meetings/service.ts:112,155` |
| ล็อกนัดหมายก่อนแก้, ยกเลิก, feedback และล็อกผู้สมัครก่อนเสมอ | ตรง | `meetings/service.ts:155-156,196,230,244` |
| Deadlock ทำใหม่ไม่เกิน 3 ครั้ง | ตรง | `lib/transaction.ts:3,16-28` |
| อีเมลชนพร้อมกันได้ 409 | ตรง | `auth/service.ts:42`, `candidates/service.ts:110` |
| ตารางสิทธิ์, ตรวจจาก permission ไม่ใช่ชื่อ role | ตรง | `lib/permissions.ts` เป็นที่เดียว ไม่พบการเทียบชื่อ role ที่อื่น |
| FK ทั้งชุดแบบ cascade และลำดับ ลบ → แก้ → เพิ่ม | ตรง | `migration.sql:137`, `meetings/service.ts:182-185` |
| เวลาจัดเก็บและส่งเป็น UTC | ตรงเมื่อฐานข้อมูลเป็น UTC | ดู 🟡2 |

### หัวข้อ 6–7

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| Library, Prisma 7 ล็อกรุ่นเดียวกันสามตัว | ตรง | `package.json:23-33` |
| โครง `routes` / `service` / `schema`, ไม่มี repository | ตรง | `src/modules/*` |
| ตาราง, enum, ค่าเริ่มต้น, feedback และ activity ไม่มี `updated_at` | ตรง | `schema.prisma:69-187` |
| Migration ตรงกับ schema, index `(start_at, id)` | ตรง | `migration.sql:119` |
| ความยาวสูงสุด, ผู้สัมภาษณ์ไม่เกิน 10, rating 1–5 | ตรง | `meetings/schema.ts:8,12-13,79-80`, `fields.ts`, `auth/schema.ts:13` |
| ไม่มีค่าเปลี่ยน ไม่บันทึกประวัติ | ตรง | `meetings/service.ts:178-179` |
| Seed: บัญชี 5 คน, 10 ผู้สมัคร, 25 นัด, ครบทุกสถานะและทุกผล, Recruiter สัมภาษณ์ 4 นัด | ตรง | `seed.ts:6-12`, `sample-data.ts:34-216` |
| Seed ซ้ำ: คืนค่าบัญชี demo, ข้อมูลอื่นเขียนครั้งเดียวใน transaction เดียว | ตรง | `seed.ts:27-52` รวมกรณีสอง server เริ่มพร้อมกัน |

### หัวข้อ 8 (เทียบ `openapi.yaml`)

| Endpoint | ผล | หลักฐาน |
|---|---|---|
| `POST /auth/register`, `/auth/login` | ตรง | `auth/routes.ts:16-24` |
| `POST /auth/logout` 204, body อื่นได้ 400 | ตรง | `auth/routes.ts:26`, `middleware/no-body.ts` |
| `GET /auth/me` ตอบ `user: null` | ตรง | `auth/routes.ts:31-34` |
| `GET /meetings` | ตรง | `meetings/schema.ts:45-57` |
| `POST /meetings` รวม `candidate` หรือ `candidateId` อย่างใดอย่างหนึ่ง | ตรง | `meetings/schema.ts:22-35` |
| `GET`, `PATCH`, `DELETE /meetings/:id`, `/cancel` | ตรง | `meetings/routes.ts:44-75` |
| `/activity` 50 รายการล่าสุด | ตรง | `meetings/service.ts:91-100` |
| `/ics` UTC, UID, ไม่มี Notes, escape, ตัด 75 byte, ยกเลิกแล้ว 409 | ตรง | `meetings/calendar.ts` |
| `/feedback` | ตรง | `meetings/routes.ts:77`, `schema.ts:78` |
| `GET /calendar` ไม่เกิน 45 วัน | ตรง | `meetings/schema.ts:67-74` |
| `GET /candidates`, `GET` / `PATCH /candidates/:id`, `/notes`, `/outcome` | ตรง | `candidates/routes.ts:24-63` |
| `GET /interviewers`, `GET /users`, `PATCH /users/:id` | ตรง | `users/routes.ts` |
| `GET /health` 200 / 503 | ตรง | `app.ts:22-29` |
| id ผิดรูปแบบ 404, field เกิน 400, PATCH ว่าง 400, เวลาต้องมี timezone | ตรง | `params.ts:9-13`, `fields.ts:45-59` |
| `details` ของเวลาทับซ้อน: 1 รายการต่อคน `field: startAt`, ไม่มีเมื่อหาชื่อไม่พบ | ตรง | `meetings/service.ts:345-372` |
| รูปแบบ error และ code ครบ, 500 ไม่เปิดเผยภายใน | ตรง | `error-handler.ts`, `errors.ts:4-24` |
| รายชื่อเรียงตามชื่อ | ตรงกับข้อความ แต่แยกตัวพิมพ์ | ดู 🟡3 |

**ข้อมูลที่ไม่ควรหลุด:** ไม่พบ ทุก response ผ่าน mapper ที่ระบุ field เอง (`meetings/mapper.ts`, `candidates/mapper.ts`, `users/service.ts:28`)

**N+1:** ไม่พบ รายการนัดและหน้าผู้สมัครใช้ `include` จำนวน query จึงคงที่ ส่วนหน้าผู้สมัครอ่านใน snapshot เดียว (`candidates/service.ts:68-83`)

### หัวข้อ 9

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| JWT 8 ชั่วโมง, `HttpOnly`, `SameSite=Lax`, `Secure` เป็นค่าเริ่มต้น | ตรง | `lib/session.ts:6,33-35`, `env.ts:14-17` |
| Token มีแค่ id, อ่าน role และสถานะทุก request, ล็อก HS256 | ตรง | `session.ts:11-18`, `middleware/auth.ts:28` |
| Argon2id 19 MiB / 2 / 1 | ตรง | `password.ts:8` |
| จำกัด 10 ครั้งต่อนาทีต่อ IP แยก login กับ register | ตรง | `rate-limit.ts`, มี test ปลอม `X-Forwarded-For` |
| หยุดเมื่อขาด env โดยไม่แสดงค่า | ตรง (อ่านโค้ดและ test ของ `parseEnv`) | `env.ts:23-32`, `server.ts:14,30-35` |
| ไม่ commit `.env` | ตรง | มีเฉพาะ `backend/.env.example` |

### หัวข้อ 10 และการเริ่ม / หยุด server

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| รอฐานข้อมูล → migration ครั้งเดียว → seed → เปิด port | ตรง | `server.ts:17-24`, `database.ts:11-32` |
| หยุดเมื่อได้ SIGTERM / SIGINT รวมช่วงที่ยังเริ่มไม่เสร็จ | ตรง (อ่านโค้ด) | `server.ts:9-11,25-27` |
| Dockerfile: multi-stage, ตัด dev dependencies, ไม่รันเป็น root | ตรง (อ่าน) | `backend/Dockerfile`, `.dockerignore` |
| Compose 3 ส่วน, port 8080 / 5433, volume ของ PostgreSQL 18, healthcheck | ตรง (อ่าน) | `docker-compose.yml` |
| CI: lint → typecheck → test → build → Docker → E2E | ตรง (อ่าน) | `ci.yml:44-48,71-106` |
| Backend test ทุก endpoint, R1–R14, จองพร้อมกัน, สองสิทธิ์ | ตรง | ทุกรหัส R มี test ที่มีชื่อกำกับ |
| CD, ค่าบน Render, Neon | ตรวจไม่ได้ | ดู (ฉ) |

### หัวข้อ 12

| เกณฑ์ | ผล |
|---|---|
| clone แล้วรันคำสั่งเดียว | ตรวจไม่ได้ (ห้ามเปิด container) |
| CRUD และแบ่งหน้า | ตรงที่ระดับ API |
| ข้อมูลอยู่หลัง restart | อ่านแล้วตรง (`db-data`, seed ไม่เขียนทับ) ไม่ได้ restart จริง |
| R1–R14 มี test และผ่าน | ตรง |
| บัญชีรออนุมัติหรือถูกปิดเข้าไม่ได้ / Interviewer แก้นัดไม่ได้ | ตรง |
| 360px, ธีม | นอกขอบเขต backend |
| CI บน `main`, เว็บที่ deploy, repo เป็น public | ตรวจไม่ได้ |
| ไม่มี secret, commit history อ่านเข้าใจได้ | ไม่พบ secret, 90 commit ใช้รูปแบบ Conventional Commits |
| README | มีเนื้อหาครบ แต่ดูข้อสังเกตท้าย (จ) |

## (ง) SPEC เทียบโจทย์

| โจทย์ | SPEC | ผล |
|---|---|---|
| เพิ่ม, ดูแบบแบ่งหน้า, แก้ไข, ลบ | หัวข้อ 2, 8 | ครบ |
| title, description, due date, status | description = Notes, due date = วัน เวลาเริ่ม เวลาสิ้นสุด | ครบ บอกไว้ในหัวข้อ 1–2 |
| ข้อมูลคงอยู่ | PostgreSQL | ครบ |
| Node.js + Express, REST API | Express + TypeScript | ครบ |
| Container ครบ 3 ส่วน | Compose | ครบ |
| Deploy | Render + Neon ไม่ใช้ container ของ frontend และ db | ต่าง แต่บอกเหตุผลใน D1 และหัวข้อ 10 |
| Login / logout | มี และเพิ่มการอนุมัติบัญชี | ครบ (D5) |
| Continue as Guest (optional) | ไม่ทำ | บอกเหตุผลใน D2 |
| Test, CI/CD | หัวข้อ 10 | ครบ |
| Confirmed / Pending, Cancel Meeting | เพิ่ม Cancelled และ endpoint `/cancel` | ครบ อธิบายในหัวข้อ 3 |
| Onsite / Zoom / Google Meet | `type` 3 ค่า | ครบ |
| Candidate Name แบบ autocomplete หรือพิมพ์เอง, Position | รองรับทั้งสองแบบ, 6 ตำแหน่ง | ครบ |
| Interview Notes, History / evaluations, Add Feedback | โน้ตแยกตามผู้เขียน และ feedback พร้อมคะแนน | ครบ |
| ผู้ใช้ทุกคนสร้าง / แก้ / ลบได้ | จำกัดเฉพาะ Recruiter | ต่าง แต่บอกเหตุผลใน D5 และ D7 |

ไม่พบข้อของโจทย์ในขอบเขตนี้ที่ SPEC ข้ามหรือทำต่างโดยไม่บอกเหตุผล

## (จ) ข้อที่พบ

### 🔴 ต้องแก้

ไม่พบ

### 🟡 ควรปรับ

**🟡1 ไม่ได้ตั้ง `keepAliveTimeout` อาจเกิด 502 เป็นครั้งคราวบน Render**

- หลักฐาน: `src/server.ts:21` เรียก `listen` โดยไม่ตั้งค่า และไม่พบ `keepAliveTimeout` ที่ใดใน `src/` ค่าเริ่มต้นของ Node 24.24.0 ที่ตรวจได้คือ 5 วินาที
- Render docs หัวข้อ 502 Bad Gateway (render.com/docs/troubleshooting-deploys) ระบุสาเหตุ "Your Node.js web service has intermittent timeouts or `Connection reset by peer` errors" และแนะนำให้เพิ่ม `keepAliveTimeout` กับ `headersTimeout`
- กรณีที่พัง: backend ปิด connection ที่ว่างเกิน 5 วินาที พร้อมกับที่ proxy ส่ง request ใหม่มาทางเดิม ผู้ใช้กด Book Meeting แล้วได้ 502 โดย SPEC หัวข้อ 10 ให้ลองใหม่อัตโนมัติเฉพาะ GET ผู้ใช้จึงเห็น error ทั้งที่ระบบปกติ
- ใน Compose ไม่น่าเกิด เพราะ nginx ไม่ได้ตั้ง keepalive ไปยัง backend
- ยังไม่ได้ยืนยันว่าเกิดจริงบนเว็บที่ deploy เพราะห้ามเรียก

**🟡2 ไม่ได้บังคับ timezone ของ connection เป็น UTC หากฐานข้อมูลใช้ timezone อื่น เวลาจะผิด**

- หลักฐาน: `src/lib/prisma.ts:7` ส่งแค่ connection string ส่วน `@prisma/adapter-pg` 7.10.1 ส่งเวลาโดยไม่มี offset (`formatDateTime`) และตอนอ่านแทน offset ด้วย `+00:00` โดยไม่แปลงค่า (`normalize_timestamptz`, `dist/index.mjs:274`)
- ผลที่รันจริงด้วย `SELECT`:

| TimeZone ของ session | ส่ง | ค่าที่เก็บจริง | ค่าที่อ่านกลับ |
|---|---|---|---|
| UTC | `2026-12-18T03:00Z` | `03:00Z` | `03:00Z` |
| Asia/Bangkok | `2026-12-18T03:00Z` | `2026-12-17T20:00Z` (ผิด 7 ชั่วโมง) | `03:00Z` |
| America/New_York | `2027-03-14T02:30Z` | `07:30Z` | **`03:30Z`** (ต่างจากที่ส่ง) |

- กรณีที่พัง: ใช้ PostgreSQL ที่ติดตั้งเองในเครื่องซึ่งมักตั้ง timezone ตามเครื่อง API จะดูปกติเพราะอ่านและเขียนผิดเท่ากัน แต่เวลาในฐานข้อมูลไม่ใช่ UTC ตาม SPEC หัวข้อ 5 หากย้ายข้อมูลไปฐานที่เป็น UTC หรือเปลี่ยน timezone ภายหลัง ทุกนัดจะเลื่อน และใน timezone ที่มี DST เวลาที่คืนให้ผู้ใช้จะผิดเลย
- ฐานข้อมูลของ Compose เป็น UTC (ตรวจแล้ว) จึงไม่กระทบการรันตาม README ส่วน Neon ตรวจไม่ได้
- test จับไม่ได้ เพราะ `routes.create.test.ts:85` เขียนและอ่านผ่านทางเดียวกัน
- แนวทาง: ใส่ `options: '-c timezone=UTC'` ใน `PrismaPg` และเพิ่ม test ที่ต่อฐานข้อมูลด้วย timezone อื่น

**🟡3 "เรียงตามชื่อ" แยกตัวพิมพ์เล็กใหญ่**

- หลักฐาน: `candidates/service.ts:41`, `users/service.ts:16`, `meetings/mapper.ts:10` เรียงตาม collation ของฐานข้อมูล บน `postgres:18-alpine` ที่ตรวจ `'alice' < 'Zoe'` ได้ `false`
- กรณีที่พัง: ผู้สมัครชื่อ "alice" อยู่หลัง "Zoe" และหากมีผู้สมัครที่ขึ้นต้นด้วยตัวพิมพ์ใหญ่ตั้งแต่ 10 คน "alice" จะไม่อยู่ใน 10 คนแรกของ `GET /candidates` ที่ไม่ส่ง `q` แต่ยังค้นด้วยชื่อพบ
- SPEC ไม่ได้ระบุเรื่องตัวพิมพ์ จึงเป็นเรื่องที่ควรตัดสินใจ ไม่ใช่การผิด spec

### Test ที่ไม่ได้พิสูจน์อะไรจริง

ไม่พบ test ที่ใช้ไม่ได้ การจองพร้อมกันมี test ที่บังคับให้รอ lock จริง (`duringUncommitted`, `queuedOnCandidate`) ส่วน `routes.change.test.ts:301,331` ใช้ `Promise.all` เฉย ๆ จึงไม่รับประกันว่า request ซ้อนกันจริง แต่ constraint ของ R8 มี test แบบบังคับอยู่แล้วใน `constraints.test.ts:155`

### ข้อสังเกตนอกขอบเขตไฟล์ที่ให้ตรวจ (ไม่นับจำนวน)

- SPEC หัวข้อ 13 กำหนดให้ README มีหัวข้อ "Future improvements" แต่ของจริงชื่อ "What's next" (`README.md:104`)
- SPEC หัวข้อ 13 ข้อ 11 (ปฏิทินรายเดือน) ระบุให้ตัดออกหากทำทัน ซึ่งทำเสร็จแล้วแต่ข้อนี้ยังอยู่

## (ฉ) สิ่งที่ตรวจไม่ได้

| เรื่อง | เหตุผล |
|---|---|
| `docker compose up --build`, image ที่ build จริง, ข้อมูลหลัง restart | ห้ามเปิดปิดหรือสร้าง container |
| `npm run build` | ไม่อยู่ในคำสั่งที่อนุญาต (typecheck ผ่าน) |
| การหยุดด้วย SIGTERM, exit code 1 เมื่อขาด env หรือ migration ผิด | อ่านโค้ดแล้วตรง แต่ไม่มี test อัตโนมัติของ `server.ts` และไม่ได้เปิด server จริง |
| E2E และ job `stack` | ห้ามรัน E2E ตรวจได้แค่อ่านไฟล์ |
| เว็บที่ deploy, `TRUST_PROXY=5`, Auto-Deploy, timezone และ collation ของ Neon | ห้ามเรียกเว็บที่ deploy และไม่มีสิทธิ์ดูค่าบน Render / Neon |
| ผล CI บน GitHub และ repo เป็น public | ไม่ได้เข้า GitHub |
| ข้อความใน README ว่า `npm audit` พบ 3 high | ไม่อยู่ในคำสั่งที่อนุญาต |

## การดำเนินการ (Lead)

| ข้อ | ผล | เหตุผล |
|---|---|---|
| 🟡1 ไม่ได้ตั้ง `keepAliveTimeout` | แก้แล้ว | ตั้ง 120 วินาทีตามที่ Render แนะนำ และ `headersTimeout` 125 วินาที พร้อมปิด server ให้จบเองเมื่อได้ SIGTERM (`backend/src/lib/http-server.ts`) test เห็น fail ก่อนแก้ ยืนยันด้วย Docker image จริง |
| 🟡2 ไม่บังคับ timezone เป็น UTC | แก้แล้ว | ทุก connection ใช้ `TimeZone=UTC` (`backend/src/lib/prisma.ts`) test ตั้งฐานข้อมูลเป็น Asia/Bangkok แล้วเทียบค่าที่เก็บและอ่านจริง เห็น fail ก่อนแก้ ยังไม่ได้ลองกับ Neon จริง ให้ดู `SHOW timezone` ตอนล้างข้อมูลวันที่ 22 ธ.ค. |
| 🟡3 เรียงชื่อแยกตัวพิมพ์ | ไม่แก้ | ผู้ใช้ตัดสิน 19 ธ.ค.: SPEC ไม่ได้กำหนด ยังค้นหาเจอตามปกติ และไม่คุ้มแก้ก่อนส่ง |
| ข้อสังเกต: ชื่อหัวข้อ README และปฏิทินใน SPEC 13 | แก้แล้ว | ดู `audit-2026-12-19-layer2-docs.md` 🟡5 และ 🟡6 |

การแก้สองข้อแรกตรวจโดยคนนอกอีก 2 รอบ ไม่มี 🔴: `backend/audits/audit-2026-12-19-connection.md` และ `-r2.md`
