# Audit: Backend ชุด A งานที่ 3 (auth, สิทธิ์, rate limit, error handler, seed ผู้ใช้)

**ผล:** 🔴 0 ข้อ · 🟡 1 ข้อ โค้ดของงานนี้ตรงกับ spec ทุกข้อที่ตรวจได้ ข้อ 🟡 คือชุด test ล้มแบบสุ่มบนเครื่องนี้

## สิ่งที่รันจริง

| คำสั่ง | ผล |
|---|---|
| `npm run typecheck`, `npm run lint` | ไม่มี error |
| `npm test` ทั้งชุด 17 รอบ | 14 รอบผ่านครบ 72/72 · 3 รอบล้มเพราะ worker ของ Vitest ตาย ไม่ใช่เพราะ assertion (ดู 🟡 1) |
| `tests/modules/auth/routes.test.ts` เดี่ยว 6 รอบ | ผ่าน 23/23 ทุกรอบ |
| `tests/prisma/constraints.test.ts` เดี่ยว 12 รอบ | ผ่าน 11 รอบ worker ตาย 1 รอบ |

ไม่ได้รัน `build`, ไม่ได้เปิด server และไม่ได้ยิง HTTP นอก test เพราะอยู่นอกคำสั่งที่อนุญาต

## ไล่ตาม spec

### Login, logout, me (SPEC 4.1, 8 / openapi)

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| Login สำเร็จได้ 200 Session ไม่มี field เกิน ไม่มี `password_hash` | ตรง | `src/modules/auth/service.ts:13-15`, `routes.test.ts:38-41` |
| อีเมลไม่มีในระบบกับรหัสผิดได้ 401 และข้อความเดียวกัน (โค้ด verify กับ hash สำรองด้วย เพื่อให้ใช้เวลาใกล้กัน) | ตรง | `service.ts:18-23`, `routes.test.ts:73-85` |
| `ACCOUNT_PENDING` / `ACCOUNT_DISABLED` ตอบเฉพาะเมื่อรหัสถูก | ตรง | `service.ts:23-30`, `routes.test.ts:87-101` |
| LoginInput: ไม่รับ field เกิน, อีเมลไม่เกิน 254, รหัส 1–128, ไม่ตรวจรูปแบบและไม่ตัดช่องว่างรหัส | ตรง | `schema.ts:5-8`, `src/lib/fields.ts:4-8`, `routes.test.ts:77,103-122` |
| อีเมลตัดช่องว่างและแปลงเป็นตัวพิมพ์เล็ก | ตรง | `fields.ts:6-7`, `routes.test.ts:68-71` |
| Logout ได้ 204 และล้าง cookie แม้ไม่มี session | ตรง | `src/modules/auth/routes.ts:21-23`, `routes.test.ts:213-224` |
| `/auth/me` คืนผู้ใช้และ permission ของ role, ไม่มี session ได้ 401 | ตรง | `routes.ts:31-33`, `routes.test.ts:155-191` |

### กติกาและสิทธิ์ (SPEC 5)

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ตารางสิทธิ์ตรงทั้งสอง role และชื่อตรง enum `Permission` ครบ 12 ตัว | ตรง | `src/lib/permissions.ts:3-28`, `permissions.test.ts:17-20` (เทียบแบบเท่ากันพอดี) |
| R7: เช็กจาก permission ไม่เทียบชื่อ role, ตอบ 403 `FORBIDDEN` | ตรง | `src/middleware/auth.ts:35-40`, `auth.test.ts:22-38` |
| Error ด้านสิทธิ์มาก่อนข้ออื่น แม้ body พัง | ตรง | `auth.test.ts:27-43` |
| R10: บัญชีไม่ `ACTIVE` ได้ 401 ใน request ถัดไป, เปลี่ยน role มีผลทันที | ตรง | `auth.ts:23-27`, `routes.test.ts:193-204`, `auth.test.ts:45-51` |
| ทุก route ต้อง login เป็นค่าเริ่มต้น ยกเว้น `health`, `login`, `logout` | ตรง | `src/app.ts:19-31`, `app.test.ts:30-42` |

ยังไม่มี route จริงที่ใช้ `requirePermission` (เริ่มงานที่ 4) test จึงใช้ route จำลองที่ต่อกับ middleware จริงและฐานข้อมูลจริง

### Error (SPEC 8)

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| รูปแบบ `{error: {code, message, details?}}` จากที่เดียว รวม 404 และ 429 | ตรง | `src/middleware/error-handler.ts:8-12`, `src/middleware/rate-limit.ts:12-14` |
| `VALIDATION_ERROR` มี `details` เสมอ, ว่างเมื่อ JSON พัง, field ซ้อนใช้จุด | ตรง | `error-handler.ts:16-28`, `error-handler.test.ts:29-49` |
| 500 ไม่เปิดเผยรายละเอียดภายใน | ตรง | `error-handler.ts:20`, `error-handler.test.ts:23-27` |
| 503 เฉพาะ `/health` | ตรง | `app.ts:19-26`, `app.test.ts:20-27` |
| id ที่ decode ไม่ได้ ได้ 404 | ตรง | `error-handler.ts:18`, `error-handler.test.ts:51-55` |

### ความปลอดภัย (SPEC 9)

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| JWT 8 ชั่วโมง เก็บเฉพาะ id, ล็อก HS256 | ตรง | `src/lib/session.ts:11-22`, `routes.test.ts:51-58,174-191` |
| Cookie `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` เว้นแต่ `COOKIE_SECURE=false` | ตรง | `session.ts:33-35`, `routes.test.ts:42-48,60-66` |
| Argon2id 19 MiB, 2 รอบ, parallelism 1 | ตรง | `src/lib/password.ts:8`, `password.test.ts:5-9` |
| Login 10 ครั้ง/นาที/IP, มี `Retry-After`, ปลอม `X-Forwarded-For` เลี่ยงไม่ได้ | ตรง | `rate-limit.ts:6-15`, `routes.test.ts:125-152` |
| ตัวนับของ register แยกจาก login | ตรวจไม่ได้ | register เป็นงานที่ 6 แต่ `limitAttempts()` สร้างตัวนับใหม่ทุกครั้งที่เรียก |

### USER และ seed (SPEC 7)

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| บัญชี demo 5 บัญชี ชื่อ อีเมล role และสถานะตรง | ตรง | `src/seed.ts:4-10`, `seed.test.ts:18-33` |
| รันซ้ำแล้วคืน role, สถานะ, รหัสผ่าน ไม่เพิ่มบัญชี และไม่แตะบัญชีอื่น | ตรง | `seed.ts:17-22`, `seed.test.ts:35-51` |
| เขียนลงฐานข้อมูลโดยตรง ไม่ผ่าน service | ตรง | `seed.ts:17` |
| ค่าเริ่มต้น `INTERVIEWER` / `PENDING`, อีเมล unique | ตรง | `prisma/schema.prisma:69-78` |
| Seed ทำงานตอน server เริ่ม หลัง migration | ตรงจากการอ่านโค้ด | `src/server.ts:17-19` ไม่มี test และไม่ได้เปิด server จริง |

### กติกาของ repo
- ไม่พบ `any` ใน `src`, `tests`, `prisma` (ไม่รวมไฟล์ที่ generate)
- Prisma ทั้ง 3 แพ็กเกจล็อกที่ 7.10.1 และ library ที่ใช้ตอนรันอยู่ในรายการ SPEC หัวข้อ 6

## 🔴 ต้องแก้

ไม่พบ

## 🟡 ควรปรับ

**1. `npm test` ล้มแบบสุ่มบนเครื่องนี้ (3 ใน 17 รอบ)**
- **อาการ:** `Worker exited unexpectedly with exit code 3221226505` (0xC0000409) แล้วจบด้วย exit code 1 test ที่เหลือในไฟล์นั้นไม่ได้รัน เช่น `Tests 61 passed (72)`
- **ไฟล์ที่เจอ:** `tests/modules/auth/routes.test.ts` 2 รอบ และ `tests/prisma/constraints.test.ts` 1 รอบในชุดเต็ม กับอีก 1 รอบเมื่อรันเดี่ยว
- **สาเหตุ:** ยังไม่ทราบ `constraints.test.ts` ไม่ได้ import argon2 หรือโค้ด auth แต่ก็ล้มได้ จึงไม่น่ามาจากโค้ดของงานนี้โดยตรง สิ่งที่สองไฟล์ใช้ร่วมกันคือ Prisma, Vitest และ Node 24.15.0 บน Windows ไม่ได้ทดสอบบน Linux ซึ่งเป็น OS ของ image ที่ใช้ deploy
- **กรณีที่ทำให้พัง:** ถ้าเกิดใน CI ด้วย PR จะแดงแบบสุ่ม และถ้าใช้วิธีรันซ้ำจนผ่าน อาจมองข้ามการล้มจริง
- **แนะนำ:** รันซ้ำหลายรอบใน container Linux ก่อน ถ้าไม่เกิดให้บันทึกเป็นข้อจำกัดของเครื่อง Windows ถ้าเกิดให้หาสาเหตุก่อนเปิดใช้ CI

## คุณภาพของ test

ไม่พบ test ที่ผ่านโดยไม่ได้พิสูจน์อะไร test ของงานนี้ที่เกี่ยวกับข้อมูลใช้ PostgreSQL จริง ไม่ mock Prisma และค่าที่คาดหวังตรงกับ SPEC / openapi ส่วน `arrayContaining` ใน `routes.test.ts:40,162` เทียบ permission แบบหลวม แต่ `permissions.test.ts` เทียบทั้งชุดไว้แล้ว

---

## ผลการแก้ (เขียนโดย Agent Backend)

| ข้อ | สถานะ | รายละเอียด |
|---|---|---|
| 🟡1 test ล้มแบบสุ่ม | หาสาเหตุแล้ว ไม่แก้โค้ด | เกิดกับ Node 24.15.0 บน Windows เท่านั้น แก้ด้วยการอัปเดต Node ในเครื่อง |

| สภาพแวดล้อม | ชุดเต็มที่ล้ม |
|---|---|
| Windows, Node 24.15.0 (ที่ติดตั้งในเครื่อง) | 2/12 และ 2/20 |
| Windows, Node 24.24.0 | 0/30 |
| Linux container, Node 24.24.0 | 0/20 |

ยังไม่รู้ว่า Node แก้เรื่องนี้ในรุ่นไหน ไม่ได้รันซ้ำจนผ่านเพื่อกลบ และไม่มี 🔴 จึงไม่ตรวจซ้ำ
