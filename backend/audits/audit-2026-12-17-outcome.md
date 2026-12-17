# รายงานตรวจโค้ด: PUT /candidates/:id/outcome (R12, R13) และ register / users / รายการรหัสผ่าน

## สรุป

- 🔴 ต้องแก้: **ไม่พบ**
- 🟡 ควรปรับ: **1 ข้อ** (รายการรหัสผ่านที่ใช้แพร่หลายมีช่องโหว่)
- `npm run typecheck` และ `npm run lint` ผ่าน · `npm test` ผ่าน 319 ข้อ ใน 19 ไฟล์
- นอกเหนือจากคำสั่งที่อนุญาต ผู้ตรวจรัน script Node สั้น ๆ 1 ครั้งเพื่ออ่าน `COMMON_PASSWORDS` มาเทียบกับรหัสตัวอย่าง script อยู่ในโฟลเดอร์ temp นอก repo และลบแล้ว ไม่ได้แก้ไฟล์ใน repo

## ส่วนที่ 1: PUT /candidates/:id/outcome

| ข้อใน spec | ผล | หลักฐาน |
|---|---|---|
| Method, path และ permission `candidate:update-outcome` (หัวข้อ 5, 8) | ตรง | `backend/src/modules/candidates/routes.ts:54-63`, `backend/src/lib/permissions.ts:17` มีเฉพาะ Recruiter |
| ต้อง login และบัญชีต้อง `ACTIVE` (R10) | ตรง | `backend/src/app.ts:33` อยู่ก่อน `candidateRoutes`, `backend/src/middleware/auth.ts:22-26` |
| ลำดับ 401 → 403 → 404 → 400 → 409 | ตรง | ลำดับ middleware ใน `backend/src/modules/candidates/routes.ts:54-63` ตรวจ id ก่อนอ่าน body ส่วน R13 อยู่ใน service |
| id ผิดรูปแบบได้ 404 | ตรง | `backend/src/lib/params.ts:9-13` |
| Body มี `outcome` อย่างเดียว บังคับส่ง และไม่รับ field อื่น | ตรง | `backend/src/modules/candidates/schema.ts:22` ใช้ `strictObject` กับ enum ของ Prisma ซึ่งตรงกับ `Outcome` ใน `openapi.yaml` |
| 200 คืน `CandidateDetail` ครบรูปแบบ | ตรง | `backend/src/modules/candidates/service.ts:155` ใช้ `getCandidate` ตัวเดียวกับ GET |
| R13: ปิดผลไม่ได้หากมีนัดที่ยังไม่สิ้นสุดและไม่ถูกยกเลิก ได้ 409 `CANDIDATE_HAS_UPCOMING` | ตรง | `backend/src/modules/candidates/service.ts:145-152` ใช้นิยาม Upcoming เดียวกับหัวข้อ 3 (`backend/src/modules/meetings/views.ts:7`) นัดที่กำลังดำเนินอยู่จึงถูกนับด้วย |
| D10: เปิดผลกลับได้ | ตรง | `IN_PROGRESS` ไม่ผ่านการตรวจ R13 |
| R12: ปิดผลแล้วสร้างนัดใหม่หรือเปลี่ยนเวลาไม่ได้ | ตรง | `backend/src/modules/meetings/service.ts:68` และ `:127` ตรวจทั้งเวลาเริ่มและเวลาสิ้นสุด แก้ช่องอื่นยังทำได้ |
| ล็อกแถวผู้สมัครด้วย `FOR UPDATE` ใน transaction ทั้งตอนสร้าง เลื่อน และปิดผล | ตรง | `backend/src/modules/candidates/service.ts:22-26`, `:142-154`, `backend/src/modules/meetings/service.ts:63`, `:106` การนับนัดทำหลังได้ล็อก |
| ล็อกผู้สมัครก่อนนัดหมายเสมอ | ตรง | `backend/src/modules/meetings/service.ts:105-107` ส่วน `setOutcome` ล็อกแถวผู้สมัครอย่างเดียว |
| เจอ deadlock `40P01` ทำใหม่ไม่เกิน 3 ครั้ง | ตรง | `setOutcome` ใช้ `runTransaction` (`backend/src/lib/transaction.ts:12-28`) |
| ไม่มีข้อมูลหลุด | ตรง | response ผ่าน mapper ที่เลือก field เอง ผู้เขียนและผู้สัมภาษณ์ใช้ `select` ไม่โหลด `passwordHash` |
| ไม่มี N+1 | ตรง | `getCandidate` เรียก 3 query หลักพร้อม `include` ไม่วนยิงต่อนัดหมาย (`backend/src/modules/candidates/service.ts:68-83`) |

**ยกเลิกนัดพร้อมกับปิดผล:** `cancelMeeting` ล็อกเฉพาะแถวนัดหมาย ถ้าการยกเลิกยังไม่ commit การปิดผลจะได้ 409 และกดใหม่ได้ ไม่ทำให้ข้อมูลผิดกติกา

**คุณภาพ test:** test การทำงานพร้อมกัน (`backend/tests/modules/candidates/routes.test.ts:472-509`) ให้ request สองตัวรอล็อกเดียวกันจริง ครอบทั้งสร้างและเลื่อนนัด สลับลำดับทั้งสองทาง จากการอ่านโค้ด ถ้าเอา `lockCandidate` ออกจาก `setOutcome` หรือจากฝั่งจอง test ชุดนี้จะ fail แต่ไม่ได้ลองลบจริงเพราะห้ามแก้ไฟล์

## ส่วนที่ 2: Register, users และรหัสผ่าน

| ข้อใน spec | ผล | หลักฐาน |
|---|---|---|
| รหัสผ่าน 8–16 ตัว ครบทุกประเภท ไม่รับอักขระอื่น และไม่ตัดช่องว่าง (4.6, 9) | ตรง | `backend/src/lib/password.ts:4-5` ตรงกับ pattern ใน `openapi.yaml` · test `backend/tests/modules/auth/routes.test.ts:174-196` |
| รหัสที่ใช้แพร่หลาย: เทียบทั้งรหัส ไม่สนตัวพิมพ์ ข้อความตรง เป็นไฟล์ใน backend | ตรง | `backend/src/lib/fields.ts:38` · test `backend/tests/modules/auth/routes.test.ts:198-211` |
| ความครอบคลุมของรายการรหัสผ่าน | ตรงตามตัวอย่างใน spec แต่มีช่องโหว่ | ดู 🟡 ข้อ 1 |
| Argon2id 19 MiB, 2 รอบ, parallelism 1 | ตรง | `backend/src/lib/password.ts:8` · test `backend/tests/lib/password.test.ts:6-10` |
| Register ได้ 201 `{status: "PENDING"}` ไม่สร้าง session และกำหนด role หรือสถานะเองไม่ได้ | ตรง | `backend/src/modules/auth/service.ts:31-44` · test `:130-139`, `:163-164` |
| ไม่รับ `confirmPassword` | ตรง | test `backend/tests/modules/auth/routes.test.ts:165` |
| อีเมลซ้ำได้ 409 `EMAIL_TAKEN` รวมกรณีส่งพร้อมกัน | ตรง | `backend/src/modules/auth/service.ts:38-42` · test `:213-235` |
| จำกัด 10 ครั้งต่อนาทีต่อ IP แยก login กับ register และตรวจก่อนข้ออื่น | ตรง | `backend/src/modules/auth/routes.ts:15,19` · test `:238-276` |
| Login: 400 → 401 → 403 และบอกสถานะบัญชีเฉพาะเมื่อรหัสถูก | ตรง | `backend/src/modules/auth/service.ts:16-28` · test `:75-118` |
| Cookie และ token (8 ชั่วโมง, HttpOnly, SameSite=Lax, Secure, เก็บแค่ id) | ตรง | `backend/src/lib/session.ts:11-13,33-35` · test `:35-68` |
| `GET /users` ต้องมี `user:manage` เรียงเก่าสุดก่อน คืนเฉพาะ field ใน contract | ตรง | `backend/src/modules/users/routes.ts:20`, `backend/src/modules/users/service.ts:28-40` |
| `PATCH /users/:id` ลำดับ 403 → 404 → 400 → 409 และไม่รับ `PENDING` | ตรง | `backend/src/modules/users/routes.ts:20-35`, `backend/src/modules/users/schema.ts:22-25` · test `backend/tests/modules/users/routes.test.ts:191-226` |
| R11: เปลี่ยนบัญชีตนเองไม่ได้ รวมกรณี id ตัวพิมพ์ใหญ่ | ตรง | `backend/src/modules/users/service.ts:54-56` · test `:177-189` |
| R7, R10: role และสถานะใหม่มีผลใน request ถัดไป | ตรง | test `backend/tests/modules/users/routes.test.ts:148-164` |
| `GET /interviewers`: เฉพาะ `ACTIVE`, เวลาว่าง, `excludeMeetingId` | ตรง | `backend/src/modules/users/service.ts:9-26` · test `:43-88` |

## 🔴 ต้องแก้

ไม่พบ

## 🟡 ควรปรับ

**1. รายการรหัสผ่านขาดรูปแบบที่เดาง่าย ทั้งที่มีรูปแบบใกล้เคียงอยู่แล้ว** (`backend/src/lib/common-passwords.ts:1-5`)

รายการมี 931 ค่า แต่รหัสต่อไปนี้ผ่านกติกาและไม่ถูกปฏิเสธ จึงลงทะเบียนได้

- `P@ssw0rd!` ทั้งที่มี `p@ssw0rd`, `p@ssw0rd1!` และ `p@ssw0rd!1` (บรรทัด 56)
- `Passw0rd@` และ `Passw0rd#` ทั้งที่มี `passw0rd!` (บรรทัด 70)
- `Password1$`, `Password1&`, `Password1-`
- คำตามด้วยปี เช่น `Summer2026!`, `Welcome2026!`, `Password2026!`, `Admin@2026` รายการไม่มีรูปแบบคำตามด้วยปีปัจจุบันเลย

SPEC ไม่ได้กำหนดว่ารายการต้องมีอะไรบ้าง นอกจากตัวอย่าง `Password1!` จึงไม่นับว่าผิด spec แต่ผู้ใช้ที่ตั้ง `P@ssw0rd!` จะไม่เห็นข้อความ "This password is too easy to guess"

Test ที่มีจับเรื่องนี้ไม่ได้ เพราะ `backend/tests/lib/password.test.ts:14-20` ตรวจแค่รูปแบบและจำนวนที่มากกว่า 100 ส่วน test ของ register ตรวจ 7 ค่าซึ่งอยู่ในรายการแล้ว

## ตรวจไม่ได้

- **ที่มาของรายการรหัสผ่าน:** comment อ้างรายการ 100,000 รหัสของ NCSC แต่ใน repo ไม่มีต้นฉบับให้เทียบ
- **ตาราง 4.4 ฝั่งหน้าจอ** (แสดงหรือปิดตัวเลือก Passed / Rejected) และข้อกำหนดหน้าจอใน 4.6 อยู่นอกขอบเขต backend
- **`npm run build` และการยิง HTTP กับ server จริง:** ไม่ได้รัน เพราะไม่อยู่ในคำสั่งที่อนุญาต

---

## ผลการแก้ (เขียนโดย Agent Backend)

- วันที่ตรวจ: 2026-12-17 · รอบที่ 1 · ผู้ตรวจเป็น agent ใหม่ที่ไม่เคยเห็นงานนี้
- ส่วนที่ 2 ครอบโค้ดและ test ที่แก้หลัง audit ของงาน register และ users ซึ่งยังไม่เคยมีคนนอกตรวจ

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 รายการรหัสผ่านขาดรูปแบบที่เดาง่าย | ไม่แก้ (Lead ตัดสินให้ยอมรับ) | ค้นในไฟล์แล้ว `P@ssw0rd!` ไม่อยู่ในรายการและรูปแบบครบเงื่อนไข จึงลงทะเบียนได้ ไม่ผิด SPEC แต่ผู้ตรวจสองรอบเจอช่องว่างคนละชุด เพราะ SPEC ให้เทียบทั้งรหัส การเติมรายการจึงไม่มีวันครบ Lead ตัดสินเมื่อ 2026-12-17 ให้ยอมรับ ไม่แก้ SPEC 4.6 และไม่เติมรายการอีก ความเสี่ยงจำกัดอยู่แล้ว เพราะ login ได้ 10 ครั้งต่อนาทีต่อ IP และ Recruiter ต้องอนุมัติบัญชีก่อน ส่วนการตัดเลขและสัญลักษณ์ท้ายก่อนเทียบอาจปฏิเสธรหัสที่ไม่ได้เดาง่าย |
| ตรวจไม่ได้: ที่มาของรายการ | ไม่แก้ | มาจาก `100k-most-used-passwords-NCSC.txt` ใน SecLists โดยตัดรายการที่ดูเป็นชื่อผู้ใช้ของคนจริงออก จึงไม่เก็บต้นฉบับไว้ใน repo |

ไม่มีการแก้โค้ดหลัง audit: typecheck, lint, build ผ่าน, test ผ่าน 319/319 (Node 24.24.0) และ smoke กับ server ที่ build แล้วผ่าน ไม่มี 🔴 จึงไม่ต้องตรวจรอบ 2
