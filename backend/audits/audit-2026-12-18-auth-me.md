# Audit 2026-12-18: `GET /auth/me` ตอบ 200 แทน 401 เมื่อไม่มี session

- ผู้ตรวจ: subagent ใหม่ (general-purpose) ไม่เคยเห็นบทสนทนา
- Spec: SPEC หัวข้อ 5 (R10, ตารางสิทธิ์, ลำดับ error), หัวข้อ 8 (บรรทัด "ทุก endpoint อยู่ภายใต้" และแถว `GET /auth/me`), `openapi.yaml` path `/auth/me` กับ schema `Session` และ `NoSession`
- Diff: `git diff -- backend` (ไม่มีไฟล์ใหม่)

## ผลของผู้ตรวจ (คำต่อคำ)

ผลตรวจ: diff ของ backend (`GET /auth/me` ตอบ 200 แทน 401 เมื่อไม่มี session) ตรง spec ทุกข้อที่ได้รับมอบหมาย ไม่พบ 🔴 พบ 🟡 1 ข้อ คือมีช่องว่างใน test ส่วนอีกเรื่องเป็นข้อสังเกตนอกขอบเขตเกี่ยวกับ frontend

### สิ่งที่รันจริง (ที่ D:\Code\egg-meeting-manager\backend, Node v24.24.0)
- `npm run typecheck`: ผ่าน ไม่มี error
- `npm run lint`: ผ่าน ไม่มี error
- `npm test`: 22 ไฟล์ 369 test ผ่านทั้งหมด (มี DeprecationWarning ของ pg เรื่อง client.query ซ้อนกัน ซึ่งไม่เกี่ยวกับ diff นี้)

### ไล่ spec ทีละข้อ

| ข้อ spec | ผล | หลักฐาน |
|---|---|---|
| SPEC §8 บรรทัด 521: ต้อง login ยกเว้น register, login, logout, me, health | ตรง | `src/app.ts:22-30` mount `/health` และ `/auth` ก่อน `authenticate` ที่ `src/app.ts:33` ใน `publicAuthRoutes` มีแค่ 4 route (`src/modules/auth/routes.ts:15-33`) path อื่นใต้ `/auth` ตกไปถึง `authenticate` |
| SPEC §8 บรรทัด 531: `GET /auth/me` ตอบ 200 Session หรือ `{user:null, permissions:[]}` | ตรง | `src/modules/auth/routes.ts:30-33`, `src/modules/auth/service.ts:9-13` |
| openapi `/auth/me` (บรรทัด 109-128): `security: []`, 200 แบบ oneOf Session/NoSession และ 500 | ตรง (ตรวจจากโค้ด) | ถ้า DB ล้ม `findSessionUser` จะ throw แล้ว Express 5.3.0 ส่งต่อให้ `errorHandler` ตอบ 500 `INTERNAL_ERROR` กรณี 500 ของ `/me` ไม่มี test โดยตรง |
| schema Session (`additionalProperties: false`, user = id/name/email/role) | ตรง | `src/middleware/auth.ts:28-31` select เฉพาะ 4 field และ `toSession` map ใหม่ที่ `src/modules/auth/service.ts:10` test เทียบแบบ `toEqual` ที่ `tests/modules/auth/routes.test.ts:298-301` |
| schema NoSession (`user: null`, `permissions` maxItems 0) | ตรง | `src/modules/auth/service.ts:13`, `src/modules/auth/types.ts:11-15` และ test `toEqual(NO_SESSION)` ที่ `tests/modules/auth/routes.test.ts:318-326` |
| openapi: cookie ที่ขาด เสีย หมดอายุ หรือของบัญชีที่ไม่ ACTIVE ให้ได้ `user: null` | ตรง | `src/middleware/auth.ts:24-31` (where `status: 'ACTIVE'`) และ `src/lib/session.ts` (`readSessionToken` ล็อก HS256 และ `sub` ต้องเป็น uuid) test อยู่ที่ `tests/modules/auth/routes.test.ts:283-292, 318-326, 347-367` ครอบ alg none, secret อื่น, หมดอายุ, ไม่มี sub และบัญชีถูกลบ |
| openapi: path อื่นที่ต้องมี session ยังตอบ 401 | ตรง | `src/app.ts:33` test ที่ `tests/modules/auth/routes.test.ts:328-345` (ครอบ `GET /api/meetings`, `POST /api/auth/me`, `GET /api/auth/nope`, `GET /api/nope` ทุก cookie ที่เสีย), `:357` และ `tests/modules/users/routes.test.ts:151-156` |
| สิทธิ์ของ path ที่ไม่มีอยู่ | ตรง | ไม่มี session ได้ 401 (`tests/app.test.ts:31-35`) มี session ได้ 404 JSON (`tests/app.test.ts:37-42`, `src/app.ts:41-43`) ส่วน `/api/auth/<ไม่มีอยู่>` เมื่อมี session ก็ได้ 404 ทางเดียวกัน (อ่านจากโค้ด ไม่มี test เฉพาะกรณีนี้) |
| R10 (ยกเว้น `/auth/me` ซึ่งตอบ `user: null`) | ตรง | `tests/modules/auth/routes.test.ts:347-359` ครอบ DISABLED/PENDING และ `tests/modules/users/routes.test.ts:130-141` ครอบ PENDING ไป ACTIVE |
| R7 และตารางสิทธิ์: ส่ง permission ผ่าน `/auth/me` | ตรง | `src/modules/auth/service.ts:10` ใช้ `ROLE_PERMISSIONS[role]` ซึ่ง `tests/lib/permissions.test.ts` ตรวจทั้งตารางแบบตรงตัว ส่วน `requirePermission` ไม่ถูกแตะ |
| ลำดับ error §5 (401 ก่อนทุกข้อ) และ login/register ตรวจ 429 ก่อน | ตรง | `authenticate` อยู่ก่อนทุก router ที่ต้องมี session (`src/app.ts:33-38`) `/me` ไม่มี error อื่นนอกจาก 500 ส่วน `limitAttempts` ยังอยู่ก่อน `express.json()` (`routes.ts:15,19`) |
| §9: role และสถานะอ่านจาก DB ทุก request | ตรงในโค้ด แต่ test ไม่ครอบเรื่องเปลี่ยน role | `src/middleware/auth.ts:28-31` query ทุกครั้งที่ token ถูกต้อง (ดู 🟡 ข้อ 1) |
| R1–R6, R8, R9, R11–R14 | ไม่เกี่ยว | diff ไม่แตะ service ของ meetings, candidates และ users ชุด test ทั้งหมดยังผ่าน |
| ข้อมูลที่ไม่ควรหลุด | ตรง | ไม่มี `passwordHash` หรือ `status` ใน response `/me` ไม่ตั้ง Set-Cookie (test ที่ `routes.test.ts:324`) nginx ไม่มี proxy_cache (`frontend/nginx/default.conf.template`) จึงไม่เสี่ยงที่ response ตาม cookie จะถูก cache ร่วมกัน |
| Transaction และ N+1 | ตรง | ไม่มี token ที่ถูกต้องจะไม่ query DB เลย มี token ถูกต้อง query `findUnique` ครั้งเดียว ไม่จำเป็นต้องใช้ transaction |
| README ของ backend | ตรง | `backend/README.md:80` ตรงกับ SPEC §8 |

### ปัญหาที่พบ

🔴 ต้องแก้: ไม่พบ

🟡 ควรปรับ
1. **ไม่มี test ว่า `/auth/me` แสดง role ใหม่ทันทีใน session เดิม** ก่อนแก้ `/me` วิ่งผ่าน `authenticate` จึงได้ประโยชน์จาก test ที่ `tests/middleware/auth.test.ts:45-51` ไปด้วย ตอนนี้ `/me` ไม่ผ่าน `authenticate` แล้ว (`src/modules/auth/routes.ts:30-33`) test นั้นจึงไม่ครอบ `/me` อีก
   - กรณีที่พังโดยไม่มีใครรู้: ถ้าวันหลังมีคน cache user ของ `/me` ตาม token หรืออ่าน permission จากแหล่งที่ค้าง คนที่ถูกลดเป็น Interviewer จะยังเห็นปุ่มของ Recruiter ไม่ใช่ช่องโหว่ เพราะ backend ยังตอบ 403 แต่ขัด SPEC §9 ("มีผลทันที") และ §5 (ส่ง permission ผ่าน `/auth/me`)
   - test ที่ควรเพิ่ม: ใช้ cookie ของ Recruiter เรียก `/me` แล้วเห็น `meeting:create` จากนั้นเปลี่ยน role ใน DB เป็น INTERVIEWER แล้วเรียก `/me` ด้วย cookie เดิม ต้องได้ `user.role = INTERVIEWER` และไม่มี `meeting:create`

### ข้อสังเกตนอกขอบเขต backend (อ่านจากโค้ด ยังไม่ได้รัน)
frontend ยังรองรับแค่สัญญาเดิม
- `frontend/src/features/auth/session.ts:21-29` ถือว่า "ไม่มี session" เฉพาะเมื่อได้ 401 `UNAUTHENTICATED` และคืน body 200 ทั้งก้อนเป็น Session
- `frontend/src/mocks/handlers.ts:122` ยัง mock เป็น 401

กรณีที่พัง: ถ้า backend นี้ขึ้นก่อน frontend แก้ตาม `{user:null, permissions:[]}` จะกลายเป็น session ที่ไม่ใช่ null แล้วโค้ด `previous?.session?.user.id` / `next.session?.user.id` ที่ `session.ts:42` จะ throw TypeError เพราะ `user` เป็น null แอปจึงพังตั้งแต่โหลดครั้งแรกก่อน login ควรประสานลำดับ commit และ deploy กับ Agent Frontend

## การแก้ไข

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 ไม่มี test ว่า `/me` แสดง role ใหม่ทันที | แก้แล้ว | เพิ่ม `R7: shows a new role on the next request of the same session` ใน `tests/modules/auth/routes.test.ts` ทำตามที่ผู้ตรวจเสนอ ผ่านกับโค้ดปัจจุบัน ลองใส่ cache ผู้ใช้ตาม cookie ระดับ module ใน `/me` ชั่วคราวแล้ว test นี้ fail (พร้อม R10 อีก 2 ข้อ) คืนโค้ดแล้ว typecheck, lint, test 370/370, build ผ่าน |
| ข้อสังเกต frontend | ไม่แก้ (นอกเขต backend) | ส่งให้ Lead ประสานกับ Agent Frontend ให้ frontend รองรับ `{user: null}` ก่อนหรือพร้อมกับ commit นี้ |
| กรณี 500 ของ `/me` ไม่มี test | ไม่แก้ | ผู้ตรวจบันทึกไว้ในตารางเป็น "ตรง (ตรวจจากโค้ด)" ไม่ได้จัดเป็น 🔴 หรือ 🟡 และ `/me` ใช้ error handler กลางตัวเดียวกับทุก route |

ไม่เหลือ 🔴 จึงไม่ต้องตรวจซ้ำ
