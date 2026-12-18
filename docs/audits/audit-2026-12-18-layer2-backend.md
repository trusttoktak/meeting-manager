# Audit ชั้น 2 ส่วน backend (ล่วงหน้า): 2026-12-18

- ผู้ตรวจ: subagent ใหม่ (general-purpose) ไม่เคยเห็นบทสนทนา ไม่ได้รับผล audit รอบก่อน
- ขอบเขต: โค้ด backend ทั้งหมดที่ HEAD `2f54aa2` (ทุกไฟล์จาก `git ls-files backend` ยกเว้น `audits/`, `sessions/`, `STATUS.md`), `docker-compose.yml`, job `backend` และ `stack` ใน `.github/workflows/ci.yml`
- Spec: `docs/SPEC.md` หัวข้อ 1, 2, 3, 5–10, 12 และส่วนของหัวข้อ 4 ที่ระบุข้อมูลจาก API, `docs/openapi.yaml`, โจทย์ต้นฉบับ (ข้อความจากไฟล์ .docx)
- ผู้ใช้อนุมัติให้ตรวจล่วงหน้า 18 ธ.ค. เพื่อให้มีเวลาแก้ก่อน 19–21 ธ.ค. การตรวจทั้งระบบตามแผนวันที่ 22 ธ.ค. ยังทำตามเดิม

## ผลของผู้ตรวจ (คำต่อคำ)

ผลโดยรวม: โค้ด backend, `docker-compose.yml` และ job `backend` กับ `stack` ใน `ci.yml` ที่ commit ล่าสุด (2f54aa2) ไม่พบ 🔴 ทุกข้อใน spec ที่ตรวจได้ตรงกับโค้ด มี 🔴 หนึ่งข้อที่เป็นสถานะของ repo ไม่ใช่โค้ด คือ README หลักยังไม่ได้ commit และมี 🟡 สองข้อ

สิ่งที่รันจริง (ในโฟลเดอร์ `backend/`, Node v24.24.0):
- `npm run typecheck`: exit 0
- `npm run lint`: exit 0
- `npx vitest run` บน `meetings_test` ที่ 5433: 22 ไฟล์ **370/370 ผ่าน** (48.6 วินาที)
- มี DeprecationWarning ของ pg หนึ่งครั้ง trace ชี้ไปที่ `@prisma/adapter-pg` `PgTransaction.queryRaw` ไม่ได้มาจากโค้ดแอป

ไม่ได้รัน Docker, `npm install`, e2e และไม่ได้แก้ไฟล์ใดเลย

---

## (1) ตาราง spec ทีละข้อ
(path ทั้งหมดนับจาก `D:\Code\egg-meeting-manager\backend\` ยกเว้นที่ระบุไว้)

| Spec | ผล | หลักฐาน |
|---|---|---|
| §1 D3 นัดที่ยกเลิกแล้ว แก้ไขหรือกู้คืนไม่ได้ | ตรง | `src/modules/meetings/service.ts:174`, `:251-254` และ schema ไม่รับ CANCELLED `src/modules/meetings/schema.ts:17` |
| §1 D4 กันเวลาทับซ้อนของผู้สมัครและผู้สัมภาษณ์ทุกคน | ตรง | `prisma/migrations/20261216161316_init/migration.sql:161-172` |
| §1 D5/D6 มี 2 role และต้องอนุมัติก่อนใช้งาน | ตรง | `prisma/schema.prisma:74-75` (ค่าเริ่มต้น INTERVIEWER/PENDING), `src/modules/auth/service.ts:23-28` |
| §1 D7 Interviewer อ่านได้ทั้งหมด แต่ให้ feedback ได้เฉพาะนัดของตน | ตรง | `src/lib/permissions.ts:3-8`, `src/modules/meetings/service.ts:216-232` |
| §1 D8 ผู้สัมภาษณ์ไม่บังคับ เลือกได้หลายคน ไม่เกิน 10 | ตรง | `src/modules/meetings/schema.ts:6-9,28` |
| §1 D10 ผลผู้สมัครเปิดกลับได้เสมอ | ตรง | `src/modules/candidates/service.ts:145` |
| §1 D11 ประวัติการแก้ไข และลบตามนัดหมาย | ตรง | `src/modules/meetings/service.ts:127,188-189,203`, migration `:143` (CASCADE) |
| §1 D12 / §4.6 / §9 กติการหัสผ่านและรายการรหัสผ่านยอดนิยม | ตรง | `src/lib/password.ts:4-5`, `src/lib/fields.ts:32-38`, `src/lib/common-passwords.ts` |
| §1 D13 อีเมลผู้สมัครบังคับและไม่ซ้ำ | ตรง | `src/modules/candidates/schema.ts:5-9`, migration `:116` |
| §2 CRUD, pagination, title, description, due date, status, PostgreSQL | ตรง | `src/modules/meetings/routes.ts`, `service.ts:29-61` |
| §3 นิยาม Upcoming/History คำนวณตอนเรียกดู | ตรง | `src/modules/meetings/views.ts:5-13` |
| §3 สถานะ PENDING↔CONFIRMED แก้ได้ ส่วน CANCELLED ทำผ่าน /cancel เท่านั้น | ตรง | `schema.ts:17`, `service.ts:194-207` |
| §3 Delete ลบ feedback/ประวัติ/ผู้สัมภาษณ์ แต่ไม่ลบผู้สมัคร | ตรง | `service.ts:210-214`, migration `:131,137,143,149` |
| R1 | ตรง | `service.ts:272-282` (ตอน PATCH ใช้ค่าเดิมของอีกฝั่ง `:165-166`) |
| R2 ตรวจเมื่อสร้าง และเมื่อเวลาเริ่มเปลี่ยนจริงเท่านั้น | ตรง | `service.ts:108,170,173,275` |
| R3 / R8 ตรวจที่ DB, ไม่นับนัดที่ยกเลิก, `[)` | ตรง | migration `:165-172`, แปลงเป็น 409 พร้อมชื่อที่ `service.ts:320-371` |
| R4 ทั้ง PATCH, cancel, feedback และ .ics | ตรง | `service.ts:175,197,233,86` |
| R5 | ตรง | `service.ts:198-200` |
| R6 | ตรง | `service.ts:234-236` |
| R7 ตรวจจาก permission ไม่ใช่ชื่อ role | ตรง | `src/middleware/auth.ts:46-51`; grep ใน `src/` ไม่พบการเช็กชื่อ role นอก `permissions.ts`/seed |
| R9 ตรวจก่อน body แล้วตรวจซ้ำหลังล็อก | ตรง | `meetings/routes.ts:76-86`, `service.ts:216-232` |
| R10 login ได้ 403 และ session ถัดไปได้ 401 ส่วน /auth/me ได้ user:null | ตรง | `auth/service.ts:23-28`, `middleware/auth.ts:28-31,37-38`, `auth/routes.ts:30-33` |
| R11 | ตรง | `src/modules/users/service.ts:53-56` |
| R12 ตอนสร้าง และตอนเปลี่ยน start/end | ตรง | `service.ts:117,176,298-303` |
| R13 | ตรง | `candidates/service.ts:137-156` |
| R14 ไม่สนตัวพิมพ์ ทั้งสร้างและแก้ไข พร้อม `candidate` | ตรง | `fields.ts:25-29`, `candidates/service.ts:29-34,107-112`, `meetings/service.ts:133-135` |
| §5 ลำดับ error 401→403→404→403(R9)→400→404 candidateId→409 | ตรง | ตรวจ 404 ก่อนอ่าน body: `meetings/routes.ts:56-65,76-86`, `candidates/routes.ts:32-63`, `users/routes.ts:23-35`; checkTimes ก่อน tx; interviewer 400 ก่อน 404/409 `service.ts:111-117`; R4→R12 `:175-176`; R3 ก่อน R8 เพราะ constraint ของ meetings ทำงานก่อน cascade (มี test) |
| §5 login/register ตรวจ 429 ก่อนทุกข้อ แล้ว 400→401→403 | ตรง | `auth/routes.ts:15,19`, `auth/service.ts:18-29` |
| §5 ล็อกผู้สมัครก่อนนัดหมาย, deadlock retry ≤3 ครั้ง, 23505→409 | ตรง | `candidates/service.ts:23-26`, `meetings/service.ts:154-155,243-249`, `src/lib/transaction.ts:3-28`, `auth/service.ts:42` |
| §5 ลำดับแก้ไข: ลบคนที่ถอดออก → update → เพิ่มคนใหม่ | ตรง | `service.ts:182-185` |
| §5 ตาราง permission | ตรง | `permissions.ts:3-28` (มี test เทียบตาราง) |
| §5 เวลาเป็น UTC | ตรง | `fields.ts:45-48`, `mapper.ts:48-49` |
| §6 สแตก backend, แยก routes/service/schema, ไม่มี repository, ไม่มี library เกิน | ตรง | `package.json` (Prisma ล็อกที่ 7.10.1), โครงสร้าง `src/modules/*` |
| §7 ER, enum, ความยาว, index `(start_at,id)`, FK composite CASCADE, ไม่มี `updated_at` ใน feedback/activity | ตรง | `prisma/schema.prisma`, migration `:119,122,137` |
| §7 Seed: บัญชี 5 คน, Recruiter 4 นัด, 25 นัด, ผลครบทุกแบบ, เวลาเป็นนาทีเต็ม, ~6 สัปดาห์, รันซ้ำแล้วไม่เพิ่มข้อมูล | ตรง | `src/seed.ts:6-52`, `src/sample-data.ts` (นับได้ 25 นัด และ Recruiter สัมภาษณ์ 4 นัด) |
| §8 id ผิดรูปแบบได้ 404, field เกินได้ 400, PATCH ว่างได้ 400 | ตรงเกือบทั้งหมด | `src/lib/params.ts:9-13`, `strictObject` ทุก schema, `fields.ts:51-59`; ข้อยกเว้นคือ cancel/logout ที่ไม่อ่าน body (ดู 🟡2) |
| §8 วันเวลาต้องมี timezone | ตรง | `fields.ts:45-48` |
| §8 ทุก endpoint ในตาราง (path, status, permission) | ตรง | `app.ts:22-38`, routes ทุกไฟล์ |
| §8 GET /meetings (view, status, q, mine, page, pageSize ≤50, หน้าเกินได้ data ว่าง) | ตรง | `meetings/schema.ts:45-57`, `service.ts:29-61` |
| §8 POST/PATCH: title เริ่มต้น, `description` null, interviewers เรียงตามชื่อ, field error ใช้ `interviewerIds`, คนที่ถูกปิดภายหลังยังคงอยู่ได้ | ตรง | `service.ts:123-124,159-164,270,284-296`, `mapper.ts:10`, `error-handler.ts:25` |
| §8 overlap details มี 1 รายการต่อคน และไม่มี details เมื่อนัดที่ชนหายไปแล้ว | ตรง | `service.ts:345-371` |
| §8 GET /calendar (ต้องมีทั้งคู่, ห่างไม่เกิน 45 วัน, คาบเกี่ยว, ไม่รวมที่ยกเลิก, เรียงลำดับ) | ตรง | `schema.ts:67-74`, `service.ts:64-75` |
| §8 GET /interviewers (ACTIVE เท่านั้น, `available` null, excludeMeetingId) | ตรง | `users/service.ts:9-26`, `users/schema.ts:5-17` |
| §8 .ics (UTC, UID, escape, fold 75 bytes, ไม่มี Notes, 409 เมื่อยกเลิก) | ตรง | `meetings/calendar.ts:12-57`, `service.ts:83-88` |
| §8 รูปแบบ Session/Feedback/CandidateDetail/User/Interviewer/Activity/Error | ตรง | `auth/service.ts:9-13`, `mapper.ts`, `candidates/service.ts:59-95`, `users/service.ts:28-35`, `error-handler.ts:8-11` |
| §4 ข้อมูลที่ API ต้องส่ง (อีเมลผู้สัมภาษณ์, ผู้สัมภาษณ์ที่ถูกปิดยังอยู่ในนัด, `candidate`+`outcome` ใน CANDIDATE_EXISTS, `updatedAt` ของโน้ตตนเอง, ชื่อผู้ทำใน activity) | ตรง | `mapper.ts:43-57` (ไม่กรองตามสถานะบัญชี), `candidates/service.ts:31-33,87-91`, `mapper.ts:32-40` |
| §9 JWT 8 ชม., cookie HttpOnly/Lax/Secure เป็นค่าเริ่มต้น, token เก็บเฉพาะ id | ตรง | `src/lib/session.ts:6-35`, `env.ts:14-17` |
| §9 Argon2id 19MiB/2/1 | ตรง | `password.ts:7-9` |
| §9 จำกัด 10 ครั้ง/นาที/IP แยก login กับ register | ตรง | `src/middleware/rate-limit.ts`, `auth/routes.ts:15,19` |
| §9 หยุดทันทีเมื่อขาด env, ไม่พิมพ์ค่าออกมา, ตาราง env | ตรง | `env.ts:6-31`, `server.ts:13-35` |
| §9 ไม่ commit `.env` | ตรง | `.gitignore:7-9`; `git log --all` พบแค่ `backend/.env.example` |
| §10 test integration ครอบทุก endpoint, R1–R14, การทำงานพร้อมกัน และทั้งสอง role | ตรง | `tests/**` ผ่าน 370/370 รวม test แบบพร้อมกันของ R3/R8/R12/R13/R14/R4/R9 |
| §10 compose รัน migration และ seed เอง, port 8080/5433, PG18 | ตรง | `docker-compose.yml:6-53`, `server.ts:17-19` |
| §10 รอ DB ก่อน migrate, migrate พังแล้วหยุดโดยไม่ลองซ้ำ | ตรง | `src/lib/database.ts:11-32`, `server.ts:30-35` |
| §10 CI: lint→typecheck→test→build→Docker image→E2E | ตรง | `.github/workflows/ci.yml:100-104,143-162` |
| §10 CD: deploy เมื่อ CI ผ่านบน main | ตรวจไม่ได้ | ใน repo ไม่มี job deploy และไม่มี `render.yaml` (ดู 🟡1) |
| §12 R1–R14 มี test และผ่าน | ตรง | รันจริงแล้ว |
| §12 บัญชีที่ยังไม่อนุมัติหรือถูกปิด และ Interviewer ใช้ API ตรงไม่ได้ | ตรง | `tests/modules/auth/routes.test.ts:361-373`, `tests/modules/meetings/routes.change.test.ts:61-69`, `routes.create.test.ts:108-112` |
| §12 clone แล้วรันคำสั่งเดียว / restart แล้วข้อมูลยังอยู่ | ตรวจไม่ได้ (ห้ามรัน Docker) | อ่านแบบ static แล้ว: มี volume `db-data` และ healthcheck ครบ |
| §12 CI ผ่านบน main / เว็บที่ deploy ใช้งานได้ / repo public | ตรวจไม่ได้ | – |
| §12 README หลัก | ไม่ตรง (สถานะ repo) | `README.md` ที่ root ยังเป็น `??` (ดู 🔴) |

## (2) SPEC เทียบโจทย์ (`D:\tmp\mm-lead\audit-l2\assignment.txt`)

| โจทย์ | SPEC | ผล |
|---|---|---|
| เพิ่ม/ดู/แก้/ลบ meeting (title, description, due date, status) | §2, §8 | ครบ "A user" ถูกตีความเป็น Recruiter โดยมีเหตุผลใน D5 |
| รายการแบบ pagination | §2, §8 GET /meetings | ครบ |
| ข้อมูลคงอยู่ | §2 PostgreSQL, §7 | ครบ |
| Express + REST CRUD | §2, §6, §8 | ครบ |
| README พร้อมวิธี setup / วิธีรันในเครื่อง | §12 ข้อสุดท้าย, §10 "ในเครื่อง" | SPEC ครบ แต่ไฟล์ยังไม่อยู่ใน git |
| container ครบ FE/BE/DB | §2, §6, §10 Compose | ครบ ส่วน deploy online ใช้ Static Site + Neon ไม่ใช่ container ทั้งหมด ซึ่ง D1/§10 อธิบายเหตุผลไว้ |
| Deploy | D1, §10 | ครบ |
| Bonus: auth / tests / CI/CD | §2, §9, §10 | ครบ แต่ CD ไม่ได้ระบุว่าทำด้วยกลไกอะไร (🟡1) |
| repo public, history ชัด | §12 | ครบ |
| ช่องจาก wireframe ที่ต้องมีข้อมูลจาก backend (autocomplete ผู้สมัคร, Position, Meeting type, Notes, Interview Notes, History, Feedback) | §2, §4.3–4.4, §8 | ครบ |
| Continue as Guest / Company logo | D2, D14 | ตัดสินใจไว้แล้วพร้อมเหตุผล |

ไม่พบข้อในโจทย์ด้าน backend, ฐานข้อมูล, container, README หรือ CI/CD ที่ SPEC ไม่ได้กล่าวถึง

## (3) 🔴 ต้องแก้

ในโค้ด backend, compose และ CI: **ไม่พบ**

สถานะ repo (ไม่ใช่โค้ด) มีหนึ่งข้อ:
- 🔴 **README หลักยังไม่ได้ commit**
  - `git ls-files README.md` ว่าง และ `git status` แสดง `?? README.md`
  - กรณีที่พัง: ถ้าส่งที่ HEAD 2f54aa2 คนที่ clone repo จะไม่เจอ README หลัก ทำให้ขัดกับข้อโจทย์ "Include a README with setup instructions" และ checkbox สุดท้ายของ §12 (ลิงก์เว็บ, บัญชี demo, เหตุผลการออกแบบ, ข้อจำกัด, แผนพัฒนาต่อ)
  - ตอนนี้มีเพียง `backend/README.md` และ `frontend/README.md`

## (4) 🟡 ควรปรับ

1. **CD มองไม่เห็นจาก repo**
   - `ci.yml` มีแต่ CI ไม่มี job deploy และไม่มี `render.yaml`
   - §10 บอกแค่ว่า "deploy บน Render เมื่อ CI ผ่านครบเท่านั้น" แต่ไม่บอกกลไก
   - README ที่ยังไม่ commit (บรรทัด 94) บอกว่า "Render deploys only after CI passes on main"
   - กรณีที่พัง:
     - ผู้ประเมินที่ดูข้อ "CI/CD flow ... (e.g., GitHub Action)" จะเห็นแค่ CI
     - ถ้า Render ตั้ง Auto-Deploy เป็น "On Commit" แทน "After CI Checks Pass" commit ที่ CI ไม่ผ่านจะถูก deploy ทันที และตรวจจาก repo ไม่ได้
   - แนะนำ: ระบุกลไกใน SPEC §10 กับ README หรือเพิ่ม deploy hook ใน Actions ที่ `needs: [stack]`
2. **cancel และ logout ไม่ตรวจ body**
   - §8 บอกว่า "body ที่มี field นอกเหนือจากที่กำหนด ... ได้รับ 400" แต่ `src/modules/meetings/routes.ts:67-69` และ `src/modules/auth/routes.ts:25-27` ไม่ parse body เลย
   - กรณีที่พัง: `POST /api/meetings/:id/cancel` พร้อม `{"reason":"x"}` ได้ 200 แทน 400
   - ผลกระทบต่ำมาก ให้เลือกระหว่างเขียน SPEC ยกเว้น endpoint ที่ไม่มี body หรือเพิ่มการตรวจว่า body ว่าง

## (5) สิ่งที่ตรวจไม่ได้และเหตุผล

- **Docker build, `docker compose up` และข้อมูลหลัง restart:** ห้ามรัน Docker
  - อ่าน Dockerfile แบบ static แล้ว: `prisma` อยู่ใน dependencies, `jiti` ที่ใช้อ่าน `prisma.config.ts` เป็น prod dependency, ติดตั้ง openssl แล้ว และรันเป็น `USER node`
  - ที่ยืนยันไม่ได้คือ npm 11 ใน `node:24-alpine` รัน install script ของ `@prisma/engines` (schema-engine แบบ musl) หรือไม่ ต้องอาศัยผลของ job `stack`
- **ผลการรัน CI จริงบน main และ action รุ่น `@v7`:** ไม่ได้เรียก GitHub
- **การตั้งค่าบน Render/Neon:** Auto-Deploy, `TRUST_PROXY=5`, `COOKIE_SECURE`, ความแข็งแรงของ `JWT_SECRET`, rewrite ของ Static Site, PG18 บน Neon และ `DATABASE_URL` เป็น direct หรือ pooled (`prisma migrate deploy` ใช้ advisory lock ซึ่ง pooler แบบ transaction mode อาจไม่รองรับ) ทั้งหมดอยู่นอก repo
- **เว็บที่ deploy แล้วใช้งานได้จริง และ repo เป็น public:** ไม่ได้เปิดเว็บหรือเรียก GitHub
- **ส่วน frontend ของ §4/§10/§12** (responsive, E2E): อยู่นอกขอบเขต และห้ามรัน `test:e2e`
- **DeprecationWarning ของ pg:** มาจาก Prisma ส่ง query ซ้อนบน transaction เดียวกันภายในตัว library ไม่ได้มาจากโค้ดแอป จะมีผลเฉพาะเมื่ออัปเกรดเป็น pg@9 ซึ่งตอนนี้ล็อกรุ่นไว้แล้ว

## การดำเนินการ (Lead)

| ข้อ | ผล | เหตุผล |
|---|---|---|
| 🔴 README หลักยังไม่ได้ commit | แก้แล้ว | ยืนยันแล้วว่า `README.md` ยังเป็น `??` · commit ใน `docs: add the README` ซึ่งอยู่ก่อน commit ของเอกสารนี้ และเพิ่มการตัดสินใจเรื่องโลโก้ (D14) ในตาราง Design decisions |
| 🟡1 CD มองไม่เห็นจาก repo | แก้ (เอกสาร) | ผู้ใช้เลือกเขียนกลไกลงเอกสาร 18 ธ.ค.: SPEC 10 และ README ระบุว่าทั้งสองบริการบน Render ตั้ง Auto-Deploy เป็น "After CI Checks Pass" (Lead เคยให้ผู้ใช้ตั้งไว้ตอนสร้างบริการ) ผู้ใช้ต้องยืนยันกับหน้า Settings จริงอีกครั้ง |
| 🟡2 cancel และ logout ไม่ตรวจ body | แก้ (โค้ด) | ผู้ใช้เลือกแก้โค้ดให้ตรง SPEC 18 ธ.ค. ยืนยันแล้วว่าทั้งสอง route ไม่อ่าน body และ `DELETE /meetings/{id}` ก็เช่นกัน จึงรวมด้วยตามกติกาเดียวกันใน SPEC 8 · Lead แก้ contract ก่อน (SPEC 8 + 400 ใน openapi ทั้งสาม path) · backend แก้พร้อม test และ audit · frontend สร้าง type API ใหม่ |
| ตรวจไม่ได้: `DATABASE_URL` ของ Neon เป็น direct หรือ pooled | ตรวจตอน deploy รอบสุดท้าย 22 ธ.ค. | migration ที่ผ่านมาบน Neon รันสำเร็จแล้ว แต่ยังไม่ได้ดูว่าใช้ connection แบบไหน |
