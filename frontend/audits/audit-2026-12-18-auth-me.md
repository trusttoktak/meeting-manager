# Audit 2026-12-18: /auth/me ตอบ `user: null` เมื่อไม่มี session

- ผู้ตรวจ: subagent ใหม่ (general-purpose) ไม่เคยเห็นบทสนทนา
- Spec: SPEC R10, SPEC 8 แถว `GET /auth/me`, SPEC 4 ข้อกำหนดร่วม (session หมดอายุ), `openapi.yaml` `/auth/me` (Session | NoSession), `frontend/CLAUDE.md` และข้อกำหนดของ Lead: ทั้ง `user: null` และ 401 ถือว่าไม่มี session และต้องมี test ทั้งสองแบบ
- Diff: `git diff -- src/api/schema.d.ts src/features/auth/session.ts src/mocks/http.ts src/mocks/handlers.ts tests/features/auth/session.test.tsx tests/mocks/handlers.test.ts` (ไม่มีไฟล์ใหม่)

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ: ไม่พบ 🔴 มี 🟡 1 ข้อ

**รันจริง** (ใน `D:\Code\egg-meeting-manager\frontend`)
- `npm run typecheck` ผ่าน (exit 0)
- `npm run lint` ผ่าน (exit 0)
- `npm test` ผ่าน: 34 ไฟล์, 574 test
- สร้าง type จาก `openapi.yaml` ด้วย `npx openapi-typescript` (ออก stdout แล้ว diff) ได้ตรงกับ `src/api/schema.d.ts` ทุกบรรทัด

### ไล่ spec ทีละข้อ

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| SPEC 8 `GET /auth/me`: ไม่มี session ตอบ 200 `{user: null, permissions: []}` (SPEC.md:531) | ตรง | `src/features/auth/session.ts:27-28` คืน `null` เมื่อ `user === null` แล้ว `RequireAuth.tsx:22` พาไป `/login` |
| openapi `getSession`: 200 `Session \| NoSession` และไม่มี 401 (openapi.yaml:109-128, 858-864) | ตรง | `schema.d.ts` ตรงกับที่สร้างใหม่ ส่วน 401 จาก server รุ่นเก่ายังกลายเป็น `ApiError` `UNAUTHENTICATED` ได้ เพราะ `client.ts:70` และ `failureOf` ไม่ได้อิงรายการ status ใน contract |
| R10 (SPEC.md:324): บัญชีที่ไม่ ACTIVE ได้ `/auth/me` เป็น `user: null` ส่วน path อื่นได้ 401 | ตรง | mock: `src/mocks/http.ts:71-75` (กรอง `status === 'ACTIVE'`), `handlers.ts:123`, `http.ts:94-95` · test: `tests/mocks/handlers.test.ts:247-248` · ฝั่งหน้าจอ: `tests/features/auth/session.test.tsx:59-67` |
| SPEC 4 ข้อกำหนดร่วม: session หมดอายุระหว่างใช้งาน ให้ไป Login พร้อม "Your session has expired" (SPEC.md:271) | ตรง | `session.ts:56-59` ตั้ง `expired: true` เมื่อเดิมมี session, `LoginPage.tsx:64` แสดงข้อความ · test `session.test.tsx:59-67` ส่วนผู้มาเยือนที่ยังไม่เคย login ไม่ถูกบอกว่าหมดอายุ: `:29-35` |
| ข้อกำหนดหัวหน้าทีม: ถือว่าไม่มี session ทั้งเมื่อได้ `user: null` และเมื่อได้ 401 และต้องมี test ทั้งสองแบบ | ตรง (มีช่องว่าง ดู 🟡) | โค้ด: `session.ts:28` สำหรับ `user: null` และ `:30` สำหรับ 401 ซึ่งทั้ง `useSession` และการตรวจหลัง logout ที่คำตอบหาย (`:121-126`) ใช้ร่วมกัน · test แบบ `user: null`: `:29-35`, `:59-67` และ `:250-258` (ผ่าน mock ตั้งต้น) · test แบบ 401: `:37-43` (ผู้มาเยือน) และ `:45-57` (ตรวจหลัง logout) |
| frontend/CLAUDE.md: type มาจาก `api:types`, ไม่มี `any`, test อยู่ใน `tests/` path ตรงกับ source, MSW ตอบตาม contract | ตรง | ไม่มี `any` ใน diff, `tests/features/auth/session.test.tsx` ↔ `src/features/auth/session.ts`, mock ตอบ `NoSession` ตาม schema |
| test เขียนก่อนโค้ดและเคยเห็น fail | ตรวจไม่ได้ | เป็นเรื่องลำดับการทำงาน ดูจากโค้ดไม่ได้ |
| ไม่มี 401 ใน console ของ browser ก่อน login | ตรวจไม่ได้จากฝั่งนี้ | เป็นหน้าที่ backend และไม่ได้เปิด browser |

**test ใหม่พิสูจน์อะไรจริงไหม** (ไล่จากโค้ด แก้ไฟล์ไม่ได้จึงไม่ได้รัน mutation จริง)
- ถ้าตัดเงื่อนไข `answer.user === null` ออก `{user: null}` จะถูกถือเป็น session และ `RequireAuth.tsx:25` จะอ่าน `session.user.id` จาก null จนหน้าพัง ปุ่ม Login จึงไม่ขึ้น `:29-35` fail และ test ส่วนใหญ่ที่เริ่มแบบไม่ login ก็ fail ด้วย เพราะ mock ตั้งต้นตอบ `user: null` แล้ว
- ถ้าตัด catch 401 ออก `:37-43` จะได้หน้า error แทน Login และ `:45-57` จะได้ "You may still be logged in" แทน Login ทั้งสองข้อ fail
- ถ้า `useSession` ไม่ตั้ง `expired` เมื่อ `/auth/me` ตอบ `user: null` ระหว่างที่ login อยู่ `:59-67` fail

### 🟡 ควรปรับ

**🟡 1. ไม่มี test ของกรณีที่ login อยู่แล้ว `/auth/me` ตอบ 401 ตอนตรวจซ้ำ ว่าต้องไป Login พร้อม "Your session has expired"**
- ก่อน diff นี้ `session.test.tsx:137-144` และ `:240-248` ได้ 401 จาก mock ตั้งต้นอยู่แล้ว แต่ตอนนี้ `handlers.ts:123` ตอบ `user: null` test สองข้อนี้จึงเปลี่ยนไปตรวจแบบ `user: null` โดยไม่มีใครตั้งใจ test แบบ 401 ที่มีอยู่ครอบแค่ผู้มาเยือน (`:37`) กับการตรวจหลัง logout (`:45`)
- กรณีที่หายไปคือช่วง deploy ที่หัวหน้าทีมพูดถึงพอดี: frontend ใหม่กับ backend เก่า, JWT อายุ 8 ชั่วโมงหมดลง แล้วผู้ใช้กลับมาที่แท็บ
- ตอนนี้โค้ดทำงานถูก (`session.ts:30` คืน null แล้ว `:58` ตั้ง `expired: true`) แต่ไม่มี test ยืนยัน ถ้ามีคนแก้ให้ 401 ถูกนับเป็น "ยังไม่เคย login" โดยไม่ตั้ง `expired` ผู้ใช้จะถูกพาไป Login โดยไม่มีข้อความ "Your session has expired" ซึ่งผิด SPEC 4 และ test ชุดนี้ทั้งหมดจะยังผ่าน
- แนะนำ: เพิ่มอีก test ใน describe ใหม่ ทำเหมือน `:59-67` แต่ให้ `/auth/me` ตอบ 401

ไม่พบปัญหาความปลอดภัยใน diff นี้ ฝั่งหน้าจอไม่สนใจ `permissions` เมื่อ `user` เป็น null และ path อื่นใน mock ยังตอบ 401 ตามเดิม

## การจัดการ

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 ไม่มี test ของ 401 ตอนตรวจซ้ำขณะ login อยู่ | แก้แล้ว | เพิ่ม test `says that the session expired when /auth/me answers 401 for a user who was logged in, as a server from before SPEC 8 changed does` ใน describe `no session, as /auth/me says it` · โค้ดทำถูกอยู่แล้ว test จึงผ่านตั้งแต่แรก จึงพิสูจน์ด้วยการแก้ `useSession` ชั่วคราวให้ 401 นับเป็น "ยังไม่เคย login" (ไม่ตั้ง `expired`) แล้วเห็น test ใหม่ fail ข้อเดียว (1 failed, 19 passed) ส่วน test เดิมทั้งหมดยังผ่าน ตรงตามที่ผู้ตรวจบอก จากนั้นคืนไฟล์เดิมจากสำเนาและเทียบแล้วตรงทุก byte |

ไม่มี 🔴 จึงไม่ต้องตรวจรอบ 2
