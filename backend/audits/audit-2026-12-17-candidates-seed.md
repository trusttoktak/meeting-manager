# Audit: `/candidates` และข้อมูลตัวอย่าง (seed)

- วันที่: 2026-12-17
- ขอบเขต: `GET /candidates`, `GET /candidates/:id`, `PATCH /candidates/:id`, `PUT /candidates/:id/notes` และ seed ตาม SPEC หัวข้อ 7 (ไม่รวม `PUT /candidates/:id/outcome`)
- เทียบกับ: `docs/SPEC.md` หัวข้อ 3, 4.4, 5, 7, 8, 9, `docs/openapi.yaml`, `CLAUDE.md`, `backend/CLAUDE.md`
- วิธี: อ่านโค้ดและรันเฉพาะคำสั่งที่อนุญาต ไม่ได้แก้ไฟล์ และไม่ได้เปิด `audits/`, `sessions/`, `STATUS.md`

## สรุป

- 🔴 **ไม่พบ**
- 🟡 **4 ข้อ**: เวลารอ connection ของ `getCandidate` สั้นกว่าจุดอื่น, snapshot ไม่มี test พิสูจน์, test seed พร้อมกันไม่บังคับให้ชนกันจริง, คำเตือน deprecation ใหม่จาก `pg`
- ไม่พบจุดที่ไม่ตรง spec ในขอบเขตนี้ มี 2 ข้อย่อยที่ยืนยันด้วย test ไม่ได้ (ระบุในตาราง)

## คำสั่งที่รันจริง (ใน `backend/`)

| คำสั่ง | ผล |
|---|---|
| `npm run typecheck` | ผ่าน (exit 0) |
| `npm run lint` | ผ่าน (exit 0) |
| `npm test` | ผ่าน 19 ไฟล์, 239 tests (exit 0) มี `DeprecationWarning` จาก `pg` 1 ครั้ง |
| `vitest run tests/modules/candidates tests/seed.test.ts` พร้อม `NODE_OPTIONS=--trace-deprecation` | ผ่าน 49 tests และคำเตือนเดิมปรากฏระหว่างไฟล์ candidates |
| `vitest run tests/modules/meetings` | ผ่าน 107 tests ไม่มีคำเตือน |

ไม่ได้รัน: `build`, การเปิด server แล้วยิง HTTP จริง, การลบโค้ดทีละส่วนเพื่อดูว่า test จับได้ไหม (นอกคำสั่งที่อนุญาต)

## ไล่ spec ทีละข้อ

### Endpoint และ contract

| ข้อกำหนด | ผล | หลักฐาน |
|---|---|---|
| `GET /candidates` ค้นชื่อหรืออีเมล ไม่สนตัวพิมพ์, ไม่เกิน 10, เรียงตามชื่อ, ไม่ส่ง `q` ได้ 10 คนแรก, รวมคนที่ปิดผล | ตรง | `backend/src/modules/candidates/service.ts:37-45`, `backend/src/lib/search.ts:2`, test `routes.test.ts:54-86` |
| `q` ยาวไม่เกิน 254 ถ้าเกินได้ 400 | ตรง | `candidates/schema.ts:22`, test `:88-96` |
| `GET /candidates/:id` มี field ครบตาม `CandidateDetail` และไม่มี field เกิน | ตรง | `candidates/service.ts:85-94`, test `:107-120` ใช้ `toEqual` |
| นัดหมายเป็นรูปแบบ Meeting และมี `feedback` ใหม่สุดก่อน | ตรง | `candidates/service.ts:47-57`, test `:122-156` เทียบกับ `GET /meetings/:id` |
| Upcoming / History (หัวข้อ 3) นิยามและลำดับเดียวกับ `GET /meetings` | ตรง | ใช้ `meetings/views.ts:5-17` ร่วมกันทั้งสองที่, test `:158-170` |
| โน้ตทุกคน แก้ล่าสุดก่อน มีแค่ `author {id,name}`, `body`, `updatedAt` | ตรง | `candidates/service.ts:72-76, 87-91`, test `:172-185` |
| `PATCH` แก้เฉพาะ field ที่ส่ง, body ว่างหรือมี field เกินได้ 400 | ตรง | `candidates/schema.ts:13`, `lib/fields.ts:40-48`, test `:240-273` |
| แก้ชื่อหรือตำแหน่งแล้ว title นัดเดิมไม่เปลี่ยน (4.4) | ตรง | `candidates/service.ts:108` แก้ตาราง candidates เท่านั้น, test `:225-238` |
| `PUT notes` โน้ตของตนเอง 1 รายการต่อผู้สมัคร, ข้อความว่างคือลบ, คืน `CandidateDetail` | ตรง | `candidates/service.ts:117-134`, test `:303-347` |
| `body` ของโน้ตว่างได้ และไม่ใช้ schema เดียวกับ feedback | ตรง | `candidates/schema.ts:18` |
| ตัดช่องว่างหัวท้ายก่อนตรวจ, อีเมลเก็บตัวพิมพ์เล็ก | ตรง | `lib/fields.ts:7-27`, test `:227-229` |
| id ผิดรูปแบบได้ 404 | ตรง | `lib/params.ts:8-12`, test `:100-105, 202-210` |

### กติกา, ลำดับ error, สิทธิ์

| ข้อกำหนด | ผล | หลักฐาน |
|---|---|---|
| R7 ทุก route ตรวจด้วย permission ไม่เทียบชื่อ role | ตรง | `candidates/routes.ts:17, 21, 27, 38`, ตารางที่ `lib/permissions.ts:3-28` |
| `PATCH` เฉพาะ `candidate:update` | ตรง | test `:216-223` |
| 403 ของ GET และ PUT notes | ตรวจด้วย test ไม่ได้ | ทั้งสอง role มีสิทธิ์นี้ จึงยืนยันได้จากการอ่านโค้ดเท่านั้น |
| R10 ไม่มี session หรือบัญชีไม่ `ACTIVE` ได้ 401 | ตรง | `app.ts:33-36` วาง `authenticate` ก่อน, `middleware/auth.ts:22-26`, test `:50, 101, 198` |
| ลำดับ 401 → 403 → 404 → 400 → 409 | ตรง | `candidates/routes.ts:25-34` ตรวจ id ก่อน `express.json()`, test `:202-210` ส่ง JSON เสียไปยัง id ที่ไม่มีแล้วได้ 404 |
| R14 อีเมลซ้ำตอนแก้ไข ไม่สนตัวพิมพ์ ได้ 409 พร้อม `candidate` | ตรง | `candidates/service.ts:107-112`, test `:275-285` |
| R14 เมื่อชนพร้อมกัน (`23505`) ได้คำตอบเดียวกัน | ตรง | test `:287-295` บังคับให้รอ lock จริง |
| R12, R13 | ไม่เกี่ยวกับ endpoint เหล่านี้ | `PATCH` ไม่รับ `outcome` (test `:267`) ส่วน seed เป็นไปตาม R13 |

### ข้อมูลหลุด, transaction, N+1

| ข้อกำหนด | ผล | หลักฐาน |
|---|---|---|
| ไม่ส่ง object ของ Prisma ออกตรง ๆ, ไม่มี `password_hash` | ตรง | ทุก response ผ่าน `toCandidate`, `toMeeting`, `toFeedback`, ผู้ใช้โหลดด้วย `select` เท่านั้น |
| อ่านสองรายการจาก snapshot เดียวกัน | ตรงจากการอ่านโค้ด ไม่มี test | `candidates/service.ts:68-83` ดู 🟡 2 |
| ไม่มี N+1 | ตรงจากการอ่านโค้ด | ใช้ `include` ใน 3 query หลัก ไม่มี query ในลูป ไม่ได้นับ query จริง |
| บันทึกโน้ตพร้อมกันของคนเดียวกัน | ตรง | upsert บน primary key, test `:343-347` |

### ข้อมูลตัวอย่าง (หัวข้อ 7)

| ข้อกำหนด | ผล | หลักฐาน |
|---|---|---|
| บัญชี demo 5 บัญชี คืนค่า role, สถานะ, รหัสผ่านทุกครั้ง ไม่แตะบัญชีอื่น | ตรง | `seed.ts:6-12, 42-52` |
| ผู้สมัครครบทุกผล, นัดประมาณ 25, ครบทุกสถานะ, มีคนสัมภาษณ์หลายรอบแล้ว | ตรง | นับจาก `sample-data.ts:34-209` ได้ผู้สมัคร 10 คน นัด 25 รายการ, Alice และ Carol สัมภาษณ์แล้วคนละ 2 รอบ |
| คำนวณจากวันที่รัน, นาทีเต็ม, ประมาณ 6 สัปดาห์, หนาแน่นสองสัปดาห์แรก | ตรง | `sample-data.ts:223, 235`, upcoming 16 รายการ อยู่ใน 14 วันแรก 12 รายการ ไกลสุดวันที่ 40 |
| เขียนครั้งเดียวใน transaction เดียว เฉพาะเมื่อไม่มีผู้สมัคร และไม่เติมของที่ลบ | ตรง | `seed.ts:27-39`, test `seed.test.ts` ชุด sample data |
| ข้อมูลไม่ขัดกติกา (R1, R3, R4, R6, R8, R9, R13) | ตรง | ไม่มีนัดสองรายการที่ใช้วันและชั่วโมงเดียวกัน, test "follows the rules that the database does not check" |
| เปิด server สองตัวพร้อมกัน | ตรงจากการอ่านโค้ด | `seed.ts:29` ล็อกตารางก่อนนับ ดู 🟡 3 |

## 🔴 ต้องแก้

ไม่พบ

## 🟡 ควรปรับ

**1. `getCandidate` รอ connection ได้แค่ 2 วินาที ขณะที่จุดอื่นตั้งไว้ 15 วินาที**
- หลักฐาน: `backend/src/modules/candidates/service.ts:68-83` ส่งแค่ `isolationLevel` ส่วน Prisma ที่ติดตั้งใช้ค่าเริ่มต้น `maxWait` 2,000 ms และ `timeout` 5,000 ms กับ transaction แบบ array ด้วย ต่างจาก `lib/transaction.ts:15-16` (15 วินาที) และ `lib/prisma.ts:7` (15 วินาที)
- กรณีที่พัง: pool มี 10 connection (ค่าเริ่มต้นของ `pg-pool`) ถ้าเต็มนานเกิน 2 วินาที เช่น มีหลาย request รอ lock หน้า Candidate Summary จะได้ 500 แทนที่จะรอ
- ผลที่แย่กว่า: `PATCH` และ `PUT notes` เรียก `getCandidate` หลังบันทึกแล้ว (`service.ts:113, 133`) ผู้ใช้จึงอาจเห็น error ทั้งที่ข้อมูลบันทึกสำเร็จ การส่งซ้ำไม่ทำให้ข้อมูลเสีย
- สรุปจากการอ่านโค้ด ยังไม่ได้ทำให้เกิดจริง
- แนวทาง: ใส่ `maxWait` และ `timeout` ค่าเดียวกับ `runTransaction` (type ของ array รองรับ)

**2. ไม่มี test พิสูจน์ snapshot เดียวกันของ `getCandidate`**
- หลักฐาน: comment ที่ `candidates/service.ts:67` บอกว่านัดที่กำลังถูกยกเลิกต้องอยู่ในรายการเดียวเท่านั้น แต่ไม่มี test ใดยกเลิกนัดระหว่างอ่าน
- กรณีที่พัง: ถ้ามีคนเปลี่ยนเป็น `Promise.all` หรือเอา `RepeatableRead` ออก ไม่มี test ใดตรวจพฤติกรรมนี้ นัดอาจหายหรือซ้ำในสองรายการโดยไม่มีใครรู้
- ขัดกับกติกาใน `CLAUDE.md` ที่ว่าลบโค้ดแล้ว test ต้องไม่ผ่าน

**3. test "writes the data once when two servers start at the same moment" ไม่บังคับให้ชนกัน**
- หลักฐาน: `backend/tests/seed.test.ts` (test สุดท้าย) ใช้ `Promise.all` อย่างเดียว ไม่ได้ยืนยันว่าตัวที่สองรอ lock จริง ต่างจาก test อื่นที่ใช้ `duringUncommitted`
- กรณีที่พัง: ถ้าตัวแรกเสร็จก่อนตัวที่สองเริ่มนับ test จะผ่านแม้ลบ `LOCK TABLE` ออก
- ไม่ได้ลองลบจริง จึงไม่ทราบว่าเกิดบ่อยแค่ไหน

**4. คำเตือน deprecation ใหม่จาก `pg`**
- หลักฐาน: "Calling client.query() when the client is already executing a query is deprecated and will be removed in pg@9.0" ปรากฏเมื่อรัน test ของ candidates แต่ไม่ปรากฏเมื่อรันเฉพาะ meetings และ stack อยู่ใน transaction ของ Prisma adapter สาเหตุที่น่าจะเป็นคือ Prisma โหลดหลาย relation พร้อมกันบน connection เดียวใน `getCandidate`
- ผลตอนนี้: มีแค่ข้อความใน log เพราะติดตั้ง `pg` 8.23.1 และ adapter กำหนด `^8.16.3`
- กรณีที่พัง: เมื่ออัปเกรดไปใช้ `pg` 9 ไม่จำเป็นต้องแก้ในรอบนี้ แต่ควรรู้ไว้

## ข้อสังเกต (ไม่นับเป็นปัญหาของงานนี้)

- `lib/fields.ts:11` (โค้ดเดิม) นับความยาวแบบ UTF-16 ส่วน `maxLength` ใน `openapi.yaml` นับเป็นตัวอักษร โน้ตที่มี emoji เกิน 2,500 ตัวจึงได้ 400 ทั้งที่ไม่ถึง 5,000 ตัวอักษร
- `sample-data.ts:156-165` นัดของ Frank ที่ถูกยกเลิกกับนัดที่มาแทนมีเวลาสร้างเดียวกัน ประวัติจึงแสดงว่าสร้างนัดใหม่ก่อนยกเลิกนัดเดิม ไม่ผิดกติกา

## สิ่งที่ตรวจแล้วไม่พบปัญหา

- อักขระ `%`, `_`, `\` ในคำค้นถูก escape และอักขระ NUL ได้ 400 ไม่ใช่ 500
- แก้หรือลบโน้ตของคนอื่นไม่ได้ เพราะ `authorId` มาจาก session เท่านั้น และการส่ง `authorId` ใน body ได้ 400
- แก้ข้อมูลผู้สมัครที่ปิดผลแล้วได้ ตรงกับ 4.4 ที่ปุ่ม Edit Candidate แสดงเสมอ
- seed ล้มเหลวกลางทางแล้วไม่มีผู้สมัครหรือนัดค้าง
- การย้าย `meetingViews`, `toCandidate` และ `changesSchema` ไม่เปลี่ยนพฤติกรรมของ `/meetings` จากการอ่าน diff และ test 107 ข้อยังผ่าน
- ไม่มีการใช้ `any` และไม่มี secret ในโค้ดใหม่

---

## ผลการแก้ (เขียนโดย Agent Backend)

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 เวลารอ connection | แก้แล้ว | `getCandidate` ใช้ `TRANSACTION_LIMITS` (15 วินาที) ค่าเดียวกับ `runTransaction` ไม่มี test เฉพาะ เพราะต้องทำให้ pool เต็มเกิน 2 วินาที |
| 🟡2 snapshot ไม่มี test | แก้แล้ว | เพิ่ม test ที่ยกเลิกนัดคั่นระหว่างอ่านสองรายการ เมื่อลองเอา `RepeatableRead` ออก test fail |
| 🟡3 seed พร้อมกัน | แก้แล้ว | เพิ่ม test ที่บังคับให้ seed รอ server อีกตัว เมื่อลองลบ `LOCK TABLE` ออก ทั้ง test ใหม่และ test เดิม fail |
| 🟡4 คำเตือนจาก `pg` | ไม่แก้ | ผู้ตรวจบอกว่าไม่จำเป็นต้องแก้ในรอบนี้ ให้ดูอีกครั้งตอนอัปเกรด Prisma |
| ข้อสังเกต: ความยาวข้อความที่มี emoji | ไม่แก้ | เป็นโค้ดเดิม และกระทบเฉพาะข้อความที่มี emoji หลายพันตัว |
| ข้อสังเกต: เวลาสร้างนัดของ Frank | ไม่แก้ | ไม่ผิดกติกา |

หลังแก้: typecheck, lint, build ผ่าน, test ผ่าน 241/241 (Node 24.24.0) ไม่มี 🔴 จึงไม่ต้องตรวจรอบ 2 แต่โค้ดที่แก้หลัง audit ยังไม่มีคนนอกตรวจ
