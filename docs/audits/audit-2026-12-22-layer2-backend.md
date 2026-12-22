# Audit ชั้น 2 ส่วน backend: 2026-12-22

- ผู้ตรวจ: subagent ใหม่ (general-purpose) ไม่เคยเห็นบทสนทนา ไม่ได้รับผล audit รอบก่อน ทำงานบนสำเนาของ repo ที่ไม่มี `.git` และไม่มีโฟลเดอร์ `audits/`
- ขอบเขต: โค้ด backend ทั้งหมด, `docker-compose.yml`, CI, `backend/README.md`, ส่วนที่พูดถึง backend ใน `README.md`, SPEC ส่วน backend, `openapi.yaml` และ SPEC เทียบโจทย์ต้นฉบับ (.docx และฉบับข้อความ)
- สำเนาทำเมื่อ 07:20 จากไฟล์ในเครื่อง: backend เหมือนที่ commit เป็น `d792766` ทุกไฟล์ ส่วน SPEC และ README มีย่อหน้าที่ยังไม่ commit เพิ่ม (SPEC 4.7 Team โหลดซ้ำไม่สำเร็จ, SPEC 10 ข้อความหลังเลิกรอ server และบรรทัดเว็บ demo ใน README)
- ไม่ได้แก้รายงาน เพราะไม่มี path เต็มของเครื่อง

## ผลของผู้ตรวจ (คำต่อคำ)

# รายงานตรวจ backend ทั้งระบบเทียบ SPEC, openapi และโจทย์ต้นฉบับ (22 ธ.ค. 2026)

## สรุป

- **🔴 ต้องแก้: ไม่พบ**
- **🟡 ควรปรับ: 2 ข้อ** ข้อแรกเป็น test ที่ไม่ได้พิสูจน์การล็อกของ Cancel จริง ข้อสองเป็นจุดที่ SPEC ทำต่างจาก wireframe โดยไม่ได้เขียนเหตุผลไว้
- ไล่ตาม SPEC แล้ว โค้ด backend, `openapi.yaml`, Compose และ CI ตรงกันทุกข้อที่ตรวจจาก repo ได้ ข้อที่ต้องดูจากระบบภายนอก (Render, Neon, GitHub) ตรวจไม่ได้ รายการอยู่ท้ายรายงาน

## สิ่งที่รันจริงใน `backend/`

| คำสั่ง | ผล |
|---|---|
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0 |
| `npm test` | 25 files / **397 tests ผ่านทั้งหมด** ใช้เวลาประมาณ 25 วินาทีบน PostgreSQL จริง |

ระหว่างรัน test มี `DeprecationWarning: Calling client.query() when the client is already executing a query` จาก `@prisma/adapter-pg` ใน `node_modules` ไม่ใช่โค้ดของโปรเจกต์ adapter กำหนด `pg: ^8.16.3` ตอนนี้ได้ pg 8.23.1 จึงยังไม่พัง ถือเป็นข้อสังเกต ไม่ใช่ข้อบกพร่อง

---

## ไล่ SPEC ทีละข้อ

### หัวข้อ 1–3: ขอบเขต การตัดสินใจ และสถานะ (ส่วนที่ backend รับผิดชอบ)

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| D3: ยกเลิกแล้วกู้คืนหรือแก้ไขไม่ได้ | ตรง | `backend/src/modules/meetings/schema.ts:17` ไม่รับ CANCELLED, `service.ts:175` |
| D4: ห้ามเวลาทับซ้อน ทั้งผู้สมัครและผู้สัมภาษณ์ | ตรง | `backend/prisma/migrations/20261216161316_init/migration.sql:165-172` |
| D5/D7: 2 role; Interviewer อ่านได้ทั้งหมด แต่ให้ feedback เฉพาะนัดของตน | ตรง | `backend/src/lib/permissions.ts:3-28`, `meetings/service.ts:217-221,231-232` |
| D8: ผู้สัมภาษณ์ไม่บังคับ และมีได้หลายคน | ตรง | `meetings/schema.ts:6-9,28` |
| D10: ปิดผลแล้วสร้างนัดไม่ได้ แต่เปิดผลกลับได้ | ตรง | `meetings/service.ts:299-303`, `candidates/service.ts:145` |
| D11: บันทึกผู้สร้าง ผู้แก้ไข ผู้ยกเลิก; ลบนัดแล้วประวัติหายตาม | ตรง | `meetings/service.ts:127,189,203`, `migration.sql:143` |
| D12: รูปแบบรหัสผ่าน | ตรง | `backend/src/lib/password.ts:4-5`, `backend/src/lib/fields.ts:32-38` |
| D13: อีเมลผู้สมัครบังคับและไม่ซ้ำ | ตรง | `candidates/schema.ts:5-9`, `backend/prisma/schema.prisma:90` |
| Upcoming / History (หัวข้อ 3) | ตรง | `backend/src/modules/meetings/views.ts:5-13` คำนวณตอนเรียกดู ไม่เก็บเป็นสถานะ |
| Cancel เก็บไว้ / Delete ลบพร้อม feedback และประวัติ แต่คงผู้สมัคร | ตรง | `meetings/service.ts:194-214`, `migration.sql:131,137,143,149` |

### หัวข้อ 5: กติกา R1–R14

| # | ผล | หลักฐานในโค้ด | test |
|---|---|---|---|
| R1 | ตรง: PATCH ที่ส่งเวลามาฝั่งเดียวเทียบกับค่าที่เก็บไว้ | `meetings/service.ts:273-282,165-166` | `routes.create.test.ts:117-118`, `routes.change.test.ts:195-200` |
| R2 | ตรง: ตรวจเฉพาะเมื่อ startAt เปลี่ยนจริง | `service.ts:108,170,173,275` | `routes.create.test.ts:119`, `routes.change.test.ts:202-207` |
| R3 | ตรง: มี exclusion constraint และ details ระบุชื่อ | `migration.sql:165-167`, `service.ts:335,345-353` | `routes.create.test.ts:257-271,319-325`, `tests/prisma/constraints.test.ts:63-115` |
| R4 | ตรง: ครอบ ics / แก้ไข / ยกเลิก / feedback | `service.ts:86,175,197,233,252-254` | `routes.change.test.ts:209,331,457,464`, `routes.calendar.test.ts` |
| R5 | ตรง | `service.ts:198-200` | `routes.change.test.ts:342-346` |
| R6 | ตรง: ไม่มี endpoint แก้หรือลบ feedback | `service.ts:234-236`, `meetings/routes.ts` | `routes.change.test.ts:452` |
| R7 | ตรง: ตรวจจาก permission ไม่ใช่ชื่อ role | `permissions.ts:24-32`, `backend/src/middleware/auth.ts:46-51` | `tests/lib/permissions.test.ts`, 403 ทุก endpoint |
| R8 | ตรง | `migration.sql:170-172`, `service.ts:336,355-367` | `routes.create.test.ts:273,327`, `routes.change.test.ts:281-317` |
| R9 | ตรง: ตรวจก่อน body และตรวจซ้ำหลังล็อก | `service.ts:217-221,231-232`, `meetings/routes.ts:77-87` | `routes.change.test.ts:425-450` |
| R10 | ตรง: `/auth/me` ตอบ `user: null` | `backend/src/modules/auth/service.ts:23-28`, `middleware/auth.ts:28-31`, `auth/routes.ts:31-34` | `tests/modules/auth/routes.test.ts:92,362`, `tests/modules/users/routes.test.ts:151` |
| R11 | ตรง: id ตัวพิมพ์ใหญ่ก็กันได้ | `backend/src/modules/users/service.ts:54-56` | `tests/modules/users/routes.test.ts:184` |
| R12 | ตรง: ตรวจเมื่อสร้าง และเมื่อ start หรือ end เปลี่ยน | `service.ts:117,176` | `routes.create.test.ts:205-221`, `routes.change.test.ts:243-265` |
| R13 | ตรง | `backend/src/modules/candidates/service.ts:143-152` | `tests/modules/candidates/routes.test.ts:432-505` |
| R14 | ตรง: ทั้งสร้างและแก้ไข ไม่สนตัวพิมพ์ รวมกรณีชนพร้อมกัน | `fields.ts:25-29`, `meetings/service.ts:133-135`, `candidates/service.ts:29-34,107-112` | `routes.create.test.ts:228-253`, `candidates/routes.test.ts:296-317` |

- R3/R8 ไม่นับนัดที่ยกเลิก อนุญาตนัดต่อเนื่องกันพอดี และตรวจเมื่อสร้าง แก้เวลา และเปลี่ยนผู้สัมภาษณ์: **ตรง** (`service.ts:342-343`, constraint ใช้ `'[)'`)
- **ลำดับ error: ตรง**
  - 401 ก่อนทุกอย่าง (`backend/src/app.ts:33`)
  - 403 `requirePermission` อยู่ก่อนการหา id และก่อน `express.json()` ทุก route
  - 404 id ใน URL: `meetingExists` / `candidateIsKnown` / `userIsKnown` อยู่ก่อนอ่าน body
  - R9 อยู่ก่อน body (`meetings/routes.ts:80-82`)
  - 400 (zod → R1/R2 → interviewerIds) อยู่ก่อน 404 candidateId (`service.ts:108,114,116`)
  - 409 เรียง R4 (175) → R12 (176) → R14 (สร้างผู้สมัครที่ 115 ก่อนสร้างนัดที่ 120) → R3 (แถว meetings) → R8 (insert ผู้สัมภาษณ์ หรือ cascade)
  - Login เรียง 429 → 400 → 401 → 403 (`auth/routes.ts:20`, `auth/service.ts:18-29`)
  - มี test ลำดับทุกคู่สำคัญ
- **การทำงานพร้อมกัน: ตรง**
  - ล็อกผู้สมัครเมื่อสร้าง / เลื่อน / ปิดผล (`service.ts:112,155`, `candidates/service.ts:143`)
  - ล็อกนัดหมายเมื่อแก้ไข / ยกเลิก / feedback (`service.ts:156,196,230`) โดยล็อกผู้สมัครก่อนนัดหมาย (`service.ts:155-156`)
  - 40P01 ทำใหม่ไม่เกิน 3 ครั้ง (`backend/src/lib/transaction.ts:3,12-28`) มี test deadlock จริง
  - 23505 → 409 ทั้ง `CANDIDATE_EXISTS` และ `EMAIL_TAKEN` (`auth/service.ts:41-43`)
- **ลำดับใน transaction แก้ไข** ลบผู้สัมภาษณ์ที่ถูกถอด → แก้นัด → เพิ่มคนใหม่: **ตรง** (`service.ts:183-185`)
- **activity บันทึกใน transaction เดียวกับการแก้ และไม่บันทึกเมื่อไม่มีอะไรเปลี่ยน: ตรง** (`service.ts:179,189`, `routes.activity.test.ts:138-151`)
- **เก็บเวลาเป็น UTC: ตรง** (`backend/src/lib/prisma.ts:5-26` บังคับ TimeZone=UTC, `mapper.ts:48-55`, `tests/lib/prisma.test.ts`)

### หัวข้อ 6: สถาปัตยกรรม

**ตรง**
- dependency ตรงรายการ library ในหัวข้อ 6 ไม่มีของนอกรายการ และล็อกเวอร์ชันตรงตัว (`backend/package.json`)
- โครงสร้าง `modules/{auth,users,meetings,candidates}` แบ่งเป็น routes / service / schema และไม่มีชั้น repository

### หัวข้อ 7: ฐานข้อมูลและข้อมูลตัวอย่าง

**ตรง**
- ตารางและ field ตาม ER (`schema.prisma:69-187`); FEEDBACK และ ACTIVITY ไม่มี `updated_at`
- `meeting_interviewers` มีสำเนา start/end/status พร้อม composite FK แบบ CASCADE (`migration.sql:137`)
- index `meetings(start_at, id)` (`migration.sql:119`)
- ความยาวสูงสุด (VarChar และ zod) และ enum ทุกชุด
- **ข้อมูลตัวอย่าง:**
  - บัญชี 5 บัญชี (`backend/src/seed.ts:6-12`) คืน role / สถานะ / รหัสผ่านทุกครั้ง และไม่แตะบัญชีอื่น (`seed.ts:42-52`)
  - ข้อมูลเขียนครั้งเดียวใน transaction เดียว ล็อกตาราง และเขียนเฉพาะเมื่อยังไม่มีผู้สมัคร (`seed.ts:27-39`)
  - นัด 25 รายการครบทุกสถานะ ผู้สมัครครบทุกผล
  - Demo Recruiter เป็นผู้สัมภาษณ์ 4 นัด ผ่านไปแล้ว 2 และกำลังจะถึง 2
  - Alice สัมภาษณ์มาแล้ว 2 รอบ
  - วันกระจาย +1 ถึง +40 วัน ไม่มีนัดวันที่ 0 และแต่ละนัดใช้วันและชั่วโมงไม่ซ้ำกัน (`backend/src/sample-data.ts:34-216`)
  - มี test ใน `tests/seed.test.ts`

### หัวข้อ 8: API

- **ทั้ง 23 endpoint** มี path, method, permission และ status ตามตาราง: **ตรง** (`app.ts:22-38` และไฟล์ routes ทุก module)
- id ใน URL ผิดรูปแบบ → 404 (`backend/src/lib/params.ts:9-13`) / field แปลก → 400 (strictObject ทุกที่) / PATCH ว่าง → 400 (`fields.ts:51-59`): **ตรง**
- endpoint ที่ไม่มี body (logout, cancel, delete) รับเฉพาะ body ว่างหรือ `{}`: **ตรง** (`backend/src/middleware/no-body.ts`, `tests/middleware/no-body.test.ts`)
- วันเวลาต้องมี timezone: **ตรง** (`fields.ts:45-48`)
- **POST / PATCH /meetings: ตรง**
  - ต้องส่ง `candidateId` หรือ `candidate` อย่างเดียวเท่านั้น (`meetings/schema.ts:32-35`)
  - ค่าเริ่มต้นของ title และ status, title ว่างถูกสร้างใหม่ (`service.ts:123,163,270`)
  - `interviewerIds` ซ้ำ / ไม่มีอยู่จริง / ไม่ ACTIVE → 400 โดย field เป็น `interviewerIds` และระบุชื่อ (`service.ts:284-296`, `error-handler.ts:25`) คนเดิมที่ถูกปิดบัญชีคงไว้ได้ (`service.ts:161,174`)
  - ตัดช่องว่างทุกช่องยกเว้นรหัสผ่าน, schema ของ feedback กับ notes แยกกัน
  - `description` ว่างคืน `null`, interviewers เรียงตามชื่อ (`mapper.ts:10`)
  - details ของเวลาทับซ้อน 1 รายการต่อคน หรือไม่มี details ถ้าหาชื่อไม่พบ (`service.ts:370-372`)
- **GET /calendar: ตรง**: ต้องส่ง from และ to, ห่างไม่เกิน 45 วัน, คาบเกี่ยวช่วงเวลา, ไม่รวมนัดที่ยกเลิก, เรียง startAt แล้ว id (`meetings/schema.ts:67-74`, `service.ts:64-75`)
- **GET /interviewers: ตรง**: เฉพาะบัญชี ACTIVE, `available` เป็น null เมื่อไม่ส่งเวลา, รองรับ `excludeMeetingId` (`users/service.ts:9-26`)
- **.ics: ตรง**: มี title, เวลา UTC และประเภท, ไม่มี Notes, UID เป็น id, escape และตัดบรรทัดตาม byte, นัดที่ยกเลิก → 409 (`backend/src/modules/meetings/calendar.ts`, `routes.calendar.test.ts`)
- **รูปแบบ response: ตรงกับ openapi**: Session, Feedback, CandidateDetail, Candidate, Interviewer, User, Activity, Pagination และ error (`backend/src/lib/errors.ts:4-24`); 500 ไม่เปิดเผยรายละเอียด; 503 เฉพาะ `/health` (`app.ts:26`)

### หัวข้อ 9: Login และความปลอดภัย

**ตรง**
- JWT 8 ชั่วโมง เก็บแค่ `sub` ล็อก HS256 (`backend/src/lib/session.ts:6,12,18`)
- Cookie HttpOnly / Lax / Secure / Path=/ (`session.ts:34`)
- `COOKIE_SECURE` ค่าเริ่มต้น true (`backend/src/lib/env.ts:14-17`)
- อ่าน role และสถานะจากฐานข้อมูลทุก request
- Argon2id m=19456, t=2, p=1 (`password.ts:8`) มี test ยืนยัน
- backend ตรวจรหัสผ่านตอนลงทะเบียน ไม่ตัดช่องว่าง ใช้รายการรหัสยอดนิยมจากไฟล์และไม่สนตัวพิมพ์ (`fields.ts:32-38`, `backend/src/lib/common-passwords.ts`) ส่วน login ไม่ตรวจรูปแบบ (`auth/schema.ts:5-8`)
- จำกัด 10 ครั้งต่อนาทีต่อ IP แยก login กับ register (`backend/src/middleware/rate-limit.ts`)
- หยุดทันทีเมื่อ env ขาด และไม่พิมพ์ค่าออกมา (`env.ts:23-31`, `backend/src/server.ts:15,34-37`)
- ไม่มี `.env` หรือ secret จริงใน repo (grep แล้ว)
- ไม่พบ `any` ใน `src/` และ `tests/` ส่วน `as unknown as` มีที่เดียวและมี comment อธิบาย (`mapper.ts:38-39`)

### หัวข้อ 10: Test, CI/CD และ deploy

- **Backend integration: ตรง**: มี test ครบทั้ง 23 endpoint, R1–R14, การจองพร้อมกัน และสิทธิ์ของทั้งสอง role บน PostgreSQL จริง ไม่ mock Prisma
- **Compose: ตรงตามการอ่าน config แต่ไม่ได้รัน**: พอร์ต 8080 และ `127.0.0.1:5433`, volume `/var/lib/postgresql` สำหรับ PG18, healthcheck, `TRUST_PROXY: 1` คู่กับ nginx ที่ใช้ `$proxy_add_x_forwarded_for` (`docker-compose.yml:13,16,31`, `frontend/nginx/default.conf.template:20`)
- **ลำดับ CI: ตรง**: lint → typecheck → test → build (`.github/workflows/ci.yml:45-48`) → compose build (`ci.yml:87`) → E2E (`ci.yml:106`) ทำงานทุก PR และทุก push เข้า main
- **ฝั่ง backend ของการ deploy: ตรง**
  - รอฐานข้อมูล 5 ครั้ง ห่างกัน 2 วินาที (`backend/src/lib/database.ts:11-24`)
  - migration ไม่ลองซ้ำ และหยุดเมื่อผิดพลาด (`database.ts:27-32`, `server.ts:18-20,39`)
  - keep-alive 120 วินาที (`backend/src/lib/http-server.ts`)
  - Dockerfile เป็นแบบ multi-stage และรันด้วย user node

### หัวข้อ 12: เกณฑ์การตรวจรับ (ส่วนของ backend)

| เกณฑ์ | ผล |
|---|---|
| R1–R14 มี test และผ่านทั้งหมด | ตรง |
| บัญชี pending หรือ disabled เข้าไม่ได้แม้เรียก API ตรง | ตรง |
| Interviewer สร้าง แก้ ยกเลิก ลบไม่ได้แม้เรียก API ตรง | ตรง |
| README มีวิธีรัน ลิงก์ บัญชี demo เหตุผล ข้อจำกัด และ What's next ครบ 11 หัวข้อของหัวข้อ 13 | ตรง (README.md:5,8,20,67,95,107) |
| clone แล้วรันคำสั่งเดียว, ข้อมูลอยู่ต่อหลัง restart, CI ผ่านบน main, เว็บที่ deploy ใช้งานได้, repo public และ commit history | ตรวจไม่ได้ |

### openapi.yaml

**ตรง** ตรวจทุก schema และ response ของ path ที่เกี่ยว backend แล้ว ไม่พบจุดต่างกับโค้ด (ตัวอย่าง: maxLength ของ `q` 200/254, pageSize ไม่เกิน 50, LoginInput password ไม่เกิน 128, `Retry-After`, Content-Disposition ของ .ics, `NoSession`, `details` เป็น `[]` เมื่อ JSON เสีย)

### SPEC เทียบโจทย์ต้นฉบับ

- `assignment.txt` ตรงกับข้อความใน .docx (docx ไม่มีรูปแนบ)
- ทุกข้อของโจทย์มีใน SPEC:
  - CRUD 4 อย่าง, pagination, persist, React + Express, REST, README, container 3 ส่วน, deploy
  - Bonus ครบ 4 ข้อ
  - wireframe 4 หน้า: Login พร้อมเหตุผลเรื่อง Guest (D2) และโลโก้ (D14); Dashboard; Booking ทุกช่อง; Candidate Summary ทุก section และทุกปุ่ม
- จุดที่ทำต่างจากโจทย์มีเหตุผลกำกับ: due date (หัวข้อ 1), CRUD เฉพาะ Recruiter (D5), แก้นัดที่ยกเลิกไม่ได้ (D3), ห้ามเวลาในอดีต (R2), แท็บแทนสองส่วน (4.4), deploy frontend เป็น Static Site และฐานข้อมูลบน Neon (D1, หัวข้อ 10)
- ยกเว้น 1 จุด (🟡 ข้อ 2 ด้านล่าง)

### README.md และ backend/README.md (ส่วนที่พูดถึง backend)

**ตรงกับโค้ด**: endpoint, cookie, rate limit, ตาราง env, ขั้นตอนตอนเริ่ม server (5 ครั้ง ห่าง 2 วินาที), seed 10 ผู้สมัคร / 25 นัด, และฐานข้อมูล `meetings_test`

---

## ปัญหาที่พบ

### 🔴 ต้องแก้

ไม่พบ

### 🟡 ควรปรับ

**1. Test การยกเลิกพร้อมกันไม่ได้พิสูจน์การล็อกแถวของ `cancelMeeting`**

- ที่ `tests/modules/meetings/routes.change.test.ts:331-336` ใช้ `Promise.all([cancel, cancel])` ซึ่งไม่รับประกันว่าสอง request จะซ้อนกันจริง
- ถ้าสอง request วิ่งตามลำดับ ผลก็ออกมาเป็น [200, 409] และมี activity 1 รายการเหมือนกัน
- ถ้ามีคนเอา `lockMeeting` ที่ `backend/src/modules/meetings/service.ts:196` ออก test นี้อาจยังผ่าน ทั้งที่ SPEC หัวข้อ 5 บังคับให้ล็อกก่อนตรวจกติกา
- **กรณีที่ทำให้พังเมื่อไม่มีล็อก:** PATCH ล็อกนัดไว้แล้วเลื่อน `endAt` ไปเป็นอดีต ขณะเดียวกัน cancel อ่าน `endAt` เดิมซึ่งยังเป็นอนาคตแล้วผ่าน R5 พอ PATCH commit แล้ว cancel ก็ UPDATE เป็น CANCELLED ได้ ผลคือนัดที่สิ้นสุดแล้วถูกยกเลิก ผิด R5 อีกกรณีคือ cancel ซ้อนกันสองครั้งได้ activity CANCELLED สองรายการ
- เทียบกับ PATCH และ feedback ซึ่งมี test แบบกำหนดผลได้ด้วย `duringUncommitted` แล้ว (`routes.change.test.ts:227,464`) ควรเพิ่ม test แบบเดียวกันให้ cancel

**2. SPEC 4.4 ทำ Interview Notes แยกตามผู้เขียน ต่างจาก wireframe โดยไม่เขียนเหตุผล**

- โจทย์เขียนว่า "Interview Notes: Text area for recruiter/engineer notes" คือช่องเดียว
- SPEC 4.4 กำหนดว่า "ผู้ใช้แต่ละคนมีโน้ตของตนเองได้ 1 รายการต่อผู้สมัคร 1 คน" แต่ไม่มีเหตุผลกำกับ ทั้งที่ข้ออื่นที่ทำต่างจาก wireframe มีเหตุผลหมด เช่น แท็บใน 4.4 และ D2/D14
- ไม่กระทบการทำงาน แต่ผู้ประเมินจะไม่เห็นเหตุผลจากเอกสาร ควรเพิ่มเหตุผลสั้น ๆ เช่น เพื่อไม่ให้เขียนทับโน้ตของกันและกัน

### ข้อสังเกต (ไม่ใช่ข้อบกพร่อง)

- ลำดับตอนเริ่ม server (รอฐานข้อมูล → migrate ไม่ลองซ้ำ → seed → listen และ exit 1 เมื่อขั้นใดล้มเหลว) ตรวจจากการอ่าน `backend/src/server.ts:14-39` เท่านั้น ไม่มี test อัตโนมัติของกรณีล้มเหลว CI ครอบคลุมแค่กรณีที่เริ่มได้สำเร็จผ่าน compose
- Deprecation warning ของ pg ที่กล่าวไว้ข้างต้น

---

## ตรวจไม่ได้

- การ deploy บน Render และ Neon: Auto-Deploy "After CI Checks Pass", `TRUST_PROXY=5`, secret ใน Render, Neon เป็น PostgreSQL 18 และมี `btree_gist` ใน repo ไม่มี `render.yaml` และไม่ได้เปิดเว็บที่ deploy
- `DATABASE_URL` บน Render เป็น pooled หรือ direct และ endpoint นั้นรับ startup parameter `options=-c TimeZone=UTC` จาก `backend/src/lib/prisma.ts` ได้หรือไม่
- CI ผ่านบน main, repo เป็น public, commit history (สำเนาไม่มี `.git`)
- การรัน `docker compose up --build` จริง และข้อมูลอยู่ต่อหลัง restart (ไม่ได้รับอนุญาตให้รัน Compose) ตรวจได้แค่จากการอ่าน config
- ข้ออ้างใน README ว่า `npm audit` พบ high 3 รายการ (ต้องใช้เครือข่าย)
- เกณฑ์ responsive และธีม: อยู่ฝั่ง frontend นอกขอบเขตรอบนี้

## การดำเนินการ (Lead)

| ข้อ | ผล | เหตุผล |
|---|---|---|
| 🟡1 test การยกเลิกพร้อมกันไม่พิสูจน์การล็อก | แก้แล้ว | agent backend เพิ่ม test 2 ข้อด้วย `duringUncommitted`: ยกเลิกระหว่างที่อีกคนยกเลิกค้างไว้ (409 `MEETING_CANCELLED`, activity รายการเดียว) และระหว่างที่อีกคนเลื่อนนัดเป็นอดีต (409 `MEETING_ENDED`) เปลี่ยนการล็อกเป็นการอ่านธรรมดาชั่วคราวแล้วทั้งสองข้อ fail ทุกรอบ ไม่ได้แก้ `src/` ผ่าน 399/399 audit ชั้น 1 ไม่มี 🔴 (`backend/audits/audit-2026-12-22-cancel-lock.md`) |
| 🟡2 SPEC 4.4 ไม่บอกเหตุผลของโน้ตแยกตามผู้เขียน | แก้แล้ว | เพิ่มเหตุผลใน SPEC 4.4 และแถวในตาราง Design decisions ของ README: ช่องเดียวทำให้การบันทึกทับข้อความของคนอื่น และไม่รู้ว่าใครเขียน |
| ตรวจไม่ได้: Render, Neon และ `options` ของ connection | ตรวจหลัง deploy | Lead เปิด `/api/health` และ login บนเว็บจริงหลัง Render ขึ้น `15ecbc7`/`60e1e1c` |
| ตรวจไม่ได้: Compose, ข้อมูลอยู่ต่อหลัง restart, CI และ repo public | ตรวจในการตรวจการติดตั้ง | ผู้ตรวจอีกคน clone จาก GitHub และทำตาม README หลัง push รอบสุดท้าย |
| ข้อสังเกต: ไม่มี test ของการเริ่ม server ที่ล้มเหลว | ไม่แก้ | ผู้ตรวจไม่นับเป็นข้อบกพร่อง และ `server.ts` เปิด port ทันทีที่ import จึงต้อง test ด้วย process แยก |
