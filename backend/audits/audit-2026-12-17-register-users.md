# ผลตรวจ backend: register, users, candidates, seed

**สรุป: 🔴 0 ข้อ · 🟡 2 ข้อ**

| คำสั่งที่รัน | ผล |
|---|---|
| `npm run typecheck` | ผ่าน |
| `npm run lint` | ผ่าน |
| `npm test` | ผ่าน 300 test ใน 19 ไฟล์ |
| รัน test ของ users, candidates และ auth ซ้ำ 8 รอบ | ผ่านทุกรอบ (129 test ต่อรอบ) |

ไม่ได้เปิด server ยิง HTTP เอง เพราะอยู่นอกคำสั่งที่อนุญาต ข้อสรุปมาจากการอ่านโค้ดและ test ที่ยิงผ่าน Supertest บน PostgreSQL จริง

## ส่วนที่ 1: register และ users

### POST /auth/register

| ข้อใน spec | ผล | หลักฐาน |
|---|---|---|
| ไม่ต้อง login, 201 `{status: "PENDING"}`, ไม่เริ่ม session | ตรง | `backend/src/modules/auth/routes.ts:15`, `backend/tests/modules/auth/routes.test.ts:130` |
| role เริ่มต้น `INTERVIEWER`, status เริ่มต้น `PENDING` (หัวข้อ 7) | ตรง | ใช้ค่าเริ่มต้นของฐานข้อมูลใน `backend/prisma/schema.prisma` ส่ง `role` หรือ `status` เองได้ 400 (`backend/tests/modules/auth/routes.test.ts:163`) |
| ชื่อ 1–100, อีเมลไม่เกิน 254, ตัดช่องว่าง, อีเมลเป็นตัวพิมพ์เล็ก | ตรง | `backend/src/modules/auth/schema.ts:12`, `backend/src/lib/fields.ts` |
| รูปแบบรหัสผ่าน 8–16 ตัว ครบทุกชนิด ไม่มีอักขระอื่น ไม่ตัดช่องว่าง | ตรง | `backend/src/lib/password.ts` ตรงกับ pattern ใน `openapi.yaml`, test ที่ `backend/tests/modules/auth/routes.test.ts:174` |
| ปฏิเสธรหัสที่ใช้แพร่หลาย เทียบทั้งรหัส ไม่สนตัวพิมพ์ ข้อความตาม spec | ตรงบางส่วน | กลไกและข้อความถูก แต่รายการมีช่องว่าง ดู 🟡 1 |
| รายการเป็นไฟล์ใน backend ไม่เรียกบริการภายนอก | ตรง | `backend/src/lib/common-passwords.ts` |
| Argon2id 19 MiB, 2 รอบ, parallelism 1 | ตรง | `backend/src/lib/password.ts`, test ที่ `backend/tests/modules/auth/routes.test.ts:141` |
| อีเมลซ้ำได้ 409 `EMAIL_TAKEN` รวมกรณีส่งพร้อมกัน (`23505`) | ตรง | `backend/src/modules/auth/service.ts:40`, test พร้อมกันที่ `backend/tests/modules/auth/routes.test.ts:226` |
| ลำดับ 429 → 400 → 409 | ตรง | ลำดับ middleware ใน `backend/src/modules/auth/routes.ts:15`, test ที่บรรทัด 221 และ 268 |
| จำกัด 10 ครั้งต่อนาทีต่อ IP แยกจาก login | ตรง | สร้างตัวนับแยกต่อ route, test ที่ `backend/tests/modules/auth/routes.test.ts:238` และ 268 |
| `SEED_USER_PASSWORD` ใช้กติกาเดียวกัน | ตรง | `backend/src/lib/env.ts:9` ค่าตัวอย่างใน `backend/.env.example` และ `docker-compose.yml` ไม่อยู่ในรายการต้องห้าม |

### GET /users และ PATCH /users/:id

| ข้อใน spec | ผล | หลักฐาน |
|---|---|---|
| R7: ต้องมี `user:manage` ทั้งสอง route | ตรง | `backend/src/modules/users/routes.ts:20` ไม่เทียบชื่อ role |
| รายชื่อทุกสถานะ เรียงจากเก่าสุด | ตรง | `backend/src/modules/users/service.ts` (`listUsers`) ใช้ query เดียว |
| field ตรง `User` และไม่มี `passwordHash` หลุด | ตรง | `toUser` เลือก field เอง, test เทียบทั้ง object ที่ `backend/tests/modules/users/routes.test.ts:107` |
| รับ `role`, `status` อย่างน้อยหนึ่งอย่าง ไม่รับ `PENDING` หรือ field อื่น | ตรง | `backend/src/modules/users/schema.ts:22`, test ที่บรรทัด 209 |
| R11: แก้บัญชีตนเองได้ 409 `CANNOT_CHANGE_SELF` | ตรง | ครอบ id ตัวพิมพ์ใหญ่ด้วย เพราะ `backend/src/lib/params.ts:6` แปลงเป็นตัวเล็ก, test ที่บรรทัด 174 |
| R10: บัญชีที่ถูกปิดได้ 401 ใน request ถัดไป และ role ใหม่มีผลทันที | ตรง | `backend/src/middleware/auth.ts`, test ที่บรรทัด 145 และ 152 |
| ลำดับ 401 → 403 → 404 → 400 → 409 | ตรง | `userIsKnown` ทำงานก่อน `express.json()`, test ที่บรรทัด 188, 196 และ 209 |
| Reject แล้วเปิดใช้งานภายหลังได้ (4.7) | ตรง | test ที่บรรทัด 137 |

## ส่วนที่ 2: candidates, transaction และ seed

| ข้อใน spec | ผล | หลักฐาน |
|---|---|---|
| `GET /candidates?q=` ค้นชื่อหรืออีเมล ไม่สนตัวพิมพ์ ไม่เกิน 10 เรียงตามชื่อ | ตรง | `backend/src/modules/candidates/service.ts` (`searchCandidates`) และ escape `%` `_` แล้ว |
| `GET /candidates/:id` field, ลำดับโน้ต, Upcoming และ History | ตรง | ใช้ `meetingViews` ชุดเดียวกับ `/meetings`, test ที่ `backend/tests/modules/candidates/routes.test.ts:122`, 158 และ 187 |
| ไม่มี N+1 | ตรง | สาม query หลักพร้อม `include` จำนวน query ไม่เพิ่มตามจำนวนนัด (จากการอ่านโค้ด ไม่มี test นับ query) |
| นัดที่ถูกยกเลิกระหว่างอ่านไม่โผล่สองรายการ | ตรง | `RepeatableRead`, test ที่บรรทัด 172 บังคับจังหวะจริง |
| PATCH: เปลี่ยนเฉพาะ field ที่ส่ง และ title ของนัดเดิมไม่เปลี่ยน | ตรง | test ที่บรรทัด 240 และ 255 |
| R14: อีเมลซ้ำได้ 409 พร้อม `candidate` รวมกรณีพร้อมกัน | ตรง | ดักนอกคำสั่งที่ล้มเหลว, test ที่บรรทัด 290 และ 302 |
| โน้ตคนละ 1 รายการ แก้ได้เฉพาะของตน ข้อความว่างคือลบ | ตรง | ผู้เขียนมาจาก session ไม่ใช่ body, test ที่บรรทัด 318 ถึง 375 |
| 404 มาก่อน 400 และ 403 มาก่อน 404 | ตรง | test ที่บรรทัด 217 และ 231 |
| Deadlock (`40P01`) ทำใหม่ไม่เกิน 3 ครั้ง | ตรง | `backend/src/lib/transaction.ts`, `backend/tests/lib/transaction.test.ts` สร้าง deadlock จริง |
| Seed: บัญชี demo 5 บัญชี คืน role, สถานะ และรหัสผ่านทุกครั้ง ไม่แตะบัญชีอื่น | ตรง | `backend/src/seed.ts`, `backend/tests/seed.test.ts:26` |
| Seed: ข้อมูลตัวอย่างเขียนครั้งเดียวใน transaction เดียว เฉพาะเมื่อยังไม่มีผู้สมัคร | ตรง | ล็อกตารางก่อนนับ, test ที่บรรทัด 125 ถึง 170 |
| Seed: 25 นัด ครบทุกสถานะและทุกผล กระจายประมาณ 6 สัปดาห์ เป็นนาทีเต็ม | ตรง | นับจาก `backend/src/sample-data.ts` ได้ 25 นัด |
| `PUT /candidates/:id/outcome` และ R13 | ยังไม่มี | ไม่มี route นี้ใน `backend/src/modules/candidates/routes.ts` แต่ `docs/tasks/backend.md` กำหนดเป็นงานชิ้นที่ 7 จึงไม่นับเป็นข้อผิดพลาดของชุดนี้ |

## 🔴 ต้องแก้

ไม่พบ

## 🟡 ควรปรับ

**1. รายการรหัสผ่านที่ใช้แพร่หลายมีช่องว่าง** (`backend/src/lib/common-passwords.ts`)

- **กรณีที่พัง:** รหัสที่คำหลักมีสัญลักษณ์อยู่แล้วและตามด้วยตัวเลขไม่อยู่ในรายการ ค้นในไฟล์แล้วไม่พบ `p@ssw0rd1`, `p@ssw0rd123`, `p@ssword123`, `pa$$w0rd1` และ `pa$$word123` ทุกตัวผ่านรูปแบบ ดังนั้น `P@ssw0rd123` จะลงทะเบียนได้ ทั้งที่ `P@ssw0rd` และ `P@ssw0rd123!` ถูกปฏิเสธ
- **กลุ่มอื่นที่ไม่พบ:** `password1?`, `password1*`, `password!1`, `pass1234!`, `welcome2026!` และ `summer2026!`
- **เหตุผลที่ให้ 🟡:** spec ไม่ได้ระบุว่ารายการต้องครอบคลุมแค่ไหน และตัวอย่าง `Password1!` ถูกปฏิเสธถูกต้อง แต่กลุ่มแรกขัดเจตนาของข้อ 4.6 ชัดเจน
- **test จับไม่ได้:** `backend/tests/lib/password.test.ts` ตรวจแค่ว่ามีเกิน 100 รายการและรูปแบบถูก ส่วน `backend/tests/modules/auth/routes.test.ts:198` ลองเพียง 4 ตัว
- **แนะนำ:** เติมคำหลักที่มีสัญลักษณ์ตามด้วย `1`, `12`, `123`, `1234` และเพิ่ม `P@ssw0rd123` ใน test

**2. test ลำดับรายชื่อผู้ใช้อาจล้มเป็นครั้งคราว** (`backend/tests/modules/users/routes.test.ts:107`)

- **กรณีที่พัง:** test คาดลำดับ `recruiter, dan, nok` จากเวลาที่สร้างติดกันใน `beforeEach` แต่ `created_at` ละเอียดแค่มิลลิวินาที ถ้าสองคนถูกสร้างในมิลลิวินาทีเดียวกัน ระบบจะเรียงด้วย id แบบสุ่ม
- **สถานะ:** ยังไม่เคยเห็นล้มจริง เป็นความเสี่ยงจากการอ่านโค้ด ตัวโค้ดที่ถูกทดสอบถูกต้อง
- **แนะนำ:** กำหนด `createdAt` ของทุกคนใน test ให้ต่างกันชัดเจน

## ข้อสังเกตที่ไม่นับเป็นปัญหา

- Recruiter สองคนที่ปิดบัญชีกันและกันพร้อมกันอาจทำให้ไม่เหลือ Recruiter ที่ใช้งานได้ R11 ห้ามเฉพาะบัญชีตนเอง จึงไม่ขัด spec และ seed คืนบัญชี demo ทุกครั้งที่ server เริ่ม
- ตอนรัน test มี `DeprecationWarning` ของ `client.query()` ซึ่ง stack trace ชี้ไปที่ `@prisma/adapter-pg` และไม่มีบรรทัดของโปรเจกต์ใน stack ที่เห็น

## ตรวจไม่ได้

- ลำดับชื่อบน Neon เทียบกับ PostgreSQL ใน Docker เพราะขึ้นกับ collation ของฐานข้อมูล
- การนับ IP จริงหลัง proxy ของ Render ตรวจได้เฉพาะพฤติกรรมของ `TRUST_PROXY` ใน test

---

## ผลการแก้ (เขียนโดย Agent Backend)

- วันที่ตรวจ: 2026-12-17 · รอบที่ 1 · ผู้ตรวจเป็น agent ใหม่ที่ไม่เคยเห็นงานนี้
- ส่วนที่ 2 ครอบโค้ดที่แก้หลัง audit ของงาน candidates และ seed ซึ่งยังไม่เคยมีคนนอกตรวจ

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 รายการรหัสที่ใช้แพร่หลายมีช่องว่าง | แก้แล้ว | เติมคำที่มีสัญลักษณ์ตามด้วย `1`, `12`, `123`, `1234` และตอนจบแบบ `!1`, `1?`, `1*` รวมเป็น 931 รายการ เพิ่ม test 3 ตัว เห็น fail ก่อนแก้ ส่วนรหัสที่ต่อท้ายด้วยปี เช่น `summer2026!` ไม่เติม เพราะรายการแบบเทียบทั้งรหัสไล่ตามปีได้ไม่จบ |
| 🟡2 test ลำดับผู้ใช้อาจล้มเป็นครั้งคราว | แก้แล้ว | กำหนด `createdAt` ของทุกคนให้ห่างกันคนละวัน |
| ข้อสังเกต: Recruiter สองคนปิดกันเองพร้อมกัน | ไม่แก้ | SPEC ไม่ได้ห้าม และ seed คืนบัญชี demo ทุกครั้งที่ server เริ่ม |
| ข้อสังเกต: คำเตือนจาก `@prisma/adapter-pg` | ไม่แก้ | ดูอีกครั้งตอนอัปเกรด Prisma |

หลังแก้: typecheck, lint, build ผ่าน, test ผ่าน 303/303 (Node 24.24.0) ไม่มี 🔴 จึงไม่ต้องตรวจรอบ 2 แต่รายการรหัสที่เติมและ test ที่แก้หลัง audit ยังไม่มีคนนอกตรวจ
