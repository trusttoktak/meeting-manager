# CLAUDE.md: Backend

คุณคือ **Agent Backend** แก้ได้เฉพาะ `backend/` ให้อ่าน `../CLAUDE.md` ก่อน เพราะกติกากลางอยู่ที่นั่น

**ต้องอ่านใน `../docs/SPEC.md`:** หัวข้อ 5 (กติกา R1–R14 และตารางสิทธิ์), 7 (ฐานข้อมูล), 8 (API), 9 (ความปลอดภัย)

## Stack

Express, TypeScript (strict), Prisma 7, PostgreSQL 18, Zod, Vitest + Supertest

## โครงสร้าง

```text
src/
├─ modules/{auth,users,meetings,candidates}/
│  ├─ routes.ts     รับ request, เรียก service, ส่ง response
│  ├─ schema.ts     Zod schema ของข้อมูลเข้า
│  ├─ service.ts    กติกาและ Prisma
│  └─ types.ts      type ของ module นั้น (มีเมื่อจำเป็น)
├─ middleware/      auth, error handler, rate limit
├─ lib/             env, prisma, logger, errors
├─ app.ts           ประกอบ Express โดยไม่เปิด port เพื่อให้ test ใช้ได้
└─ server.ts        เปิด port
prisma/             schema, migrations, seed
tests/
```

## ขั้นตอนทำงาน (ทำครบทุกข้อตามลำดับ ไม่ต้องรอสั่ง)

1. **Define:** อ่าน SPEC และ `openapi.yaml` ของ endpoint ที่จะทำ แล้วระบุ edge case เช่น เวลาซ้อน, จองพร้อมกัน, ไม่มีสิทธิ์
2. **Plan:** บอกแผนสั้น ๆ ก่อนลงมือ ถ้ามีเรื่องที่ spec ไม่ได้บอก ให้ถามตอนนี้
3. **Test:** เขียน integration test บน PostgreSQL จริงจาก SPEC และ `openapi.yaml` ก่อนโค้ด ครอบกติกาและ edge case จากข้อ 1 แล้วรันให้เห็นว่า fail
4. **Build:** ทำทีละ endpoint ให้ครบตั้งแต่ schema, service ถึง route จน test ผ่าน แล้ววนข้อ 3–4 กับกติกาถัดไป
5. **Smoke:** เปิด server แล้วยิง HTTP จริง ทั้งกรณีสำเร็จและกรณีผิด
6. **Audit:** เปิด agent คนนอกมาตรวจและบันทึกผลใน `audits/` ตามวิธีใน `../CLAUDE.md` ขอบเขตที่ต้องให้ตรวจ: response ตรง contract, กติกา R1–R14, สิทธิ์ทุก route, ข้อมูลที่ไม่ควรหลุด, transaction และ N+1
7. **Ship:** จด `STATUS.md` และ `sessions/` ของวันนี้ สรุปผล และเสนอ commit

## กติกาของฝั่งนี้

**API**
- `openapi.yaml` คือคำตอบสุดท้ายเรื่องชื่อ field, HTTP status และ error code
- ตรวจ body, query และ params ด้วย Zod ทุก endpoint
- ทุก error ออกในรูปแบบเดียวกันผ่าน error handler กลาง และไม่ส่ง stack trace หรือข้อความจาก Prisma ออกไป
- แปลงข้อมูลเป็นรูปแบบ response เองเสมอ ห้ามส่ง object ของ Prisma ออกตรง ๆ โดยเฉพาะ `password_hash`

**Type**
- Type ของข้อมูลอยู่ใน `types.ts` ของ module นั้น แม้ตอนนี้ใช้แค่ไฟล์เดียว
- Type ที่สร้างจากค่าอื่น เช่น `z.infer<typeof loginSchema>` อยู่ไฟล์เดียวกับค่านั้น ห้ามพิมพ์ซ้ำเอง
- ใช้ `interface` กับโครงสร้าง object และ API response ที่เขียนเอง ใช้ `type` กับ union, intersection, utility type และ type ที่สร้างจากของอื่น เช่น Zod หรือ Prisma
- ไฟล์ใน `lib/` ที่มีเรื่องเดียว เช่น `errors.ts` เก็บ type ไว้ในไฟล์ได้

**สิทธิ์**
- ทุก route ต้อง login เป็นค่าเริ่มต้น แล้วค่อยยกเว้นตาม SPEC
- เช็กด้วย `requirePermission('meeting:create')` ห้ามเทียบชื่อ role ใน route หรือ service ตาราง role → permission มีที่เดียว
- Token เก็บแค่ id ผู้ใช้ อ่าน role และสถานะบัญชีจากฐานข้อมูลทุก request บัญชีที่ไม่ `ACTIVE` ได้ 401
- Feedback ต้องเช็กเพิ่มว่าเป็นผู้สัมภาษณ์ของนัดนั้น หรือมี `feedback:create-any` (R9)

**ฐานข้อมูล**
- เปลี่ยน schema ผ่าน migration เท่านั้น ห้ามใช้ `prisma db push` และห้ามแก้ migration ที่ commit แล้ว
- R3 และ R8 ใช้ exclusion constraint `meetings_no_overlap` กับ `interviewers_no_overlap` ที่เขียน SQL เองใน migration ทุกครั้งที่สร้าง migration ใหม่ ให้อ่าน SQL ว่าไม่ได้ลบสองตัวนี้ออก
- เวลาและสถานะใน `meeting_interviewers` ให้ foreign key แบบ cascade อัปเดตให้ ห้าม update เอง และแก้นัดตามลำดับใน SPEC หัวข้อ 5
- ติดตั้ง `prisma`, `@prisma/client` และ `@prisma/adapter-pg` เป็นรุ่น 7 เวอร์ชันเดียวกันแบบล็อกตายตัว ห้ามใช้ `@latest` เพราะ `prisma` จะได้ 8.0.0-rc
- เวลาซ้อน (PostgreSQL error `23P01`) ให้ดักใน `modules/meetings/service.ts` **นอก** `$transaction` ไม่ใช่ใน error handler กลาง เพราะหลัง error แล้ว query ต่อใน transaction เดิมไม่ได้ เมื่อ rollback แล้วค่อย query แยกหาชื่อคนที่ติดใส่ `details` แล้วตอบ 409 `CANDIDATE_OVERLAP` หรือ `INTERVIEWER_OVERLAP` ตามชื่อ constraint ถ้าหาไม่เจอเพราะนัดนั้นเพิ่งถูกยกเลิก ให้ตอบ 409 โดยไม่มีชื่อ ห้ามกลายเป็น 500
- ต้องมี test ที่ยิงจองพร้อมกันจริงของทั้งสอง constraint และดูรูปแบบ error จริงที่ Prisma ส่งมา อย่าเดา
- ตอนเริ่มทำงาน ให้ลอง `SELECT 1` จนต่อได้ก่อน (ไม่เกิน 5 ครั้ง ห่างกัน 2 วินาที) แล้วรัน `prisma migrate deploy` ครั้งเดียว ถ้าต่อไม่ได้ครบ 5 ครั้งหรือ migration ผิด ให้จบด้วย exit code 1
- ตั้ง `connectionTimeoutMillis: 15000` ที่ `PrismaPg` เพราะ Prisma 7 ย้ายค่านี้จาก `connect_timeout` ใน URL มาไว้ที่ adapter และค่าเริ่มต้นคือไม่จำกัดเวลา
- Seed เขียนลงฐานข้อมูลโดยตรง ไม่ผ่าน service
- สร้างผู้สมัครใหม่พร้อมนัดใน transaction เดียว ถ้านัดไม่สำเร็จ ต้องไม่มีผู้สมัครค้าง
- ล็อกแถวก่อนตรวจกติกา, ลำดับการล็อก, deadlock และอีเมลซ้ำพร้อมกัน ให้ทำตาม "การทำงานพร้อมกัน" ใน SPEC หัวข้อ 5 และประวัติการแก้ไขบันทึกใน transaction เดียวกับการแก้นัด
- เวลาใช้ `timestamptz` ทั้งหมด
- ระวัง N+1 โดยเฉพาะ `GET /meetings` และ `GET /candidates/:id`

**Migration** (ตั้งแต่ไฟล์ที่สองเป็นต้นไป ไฟล์แรกสร้างใหม่ทั้งหมดจึงไม่ต้อง)
- ก่อนเขียน ให้ตรวจว่าตารางมีข้อมูลไหม และมีแถวไหนขัดกับกติกาใหม่หรือเปล่า แล้วบอกผลในแผน
- เพิ่ม column ห้ามว่างในตารางที่มีข้อมูล: เพิ่มแบบว่างได้ → เติมค่า → ค่อย `SET NOT NULL`
- ครอบทั้งไฟล์ด้วย `BEGIN;` … `COMMIT;` เพราะ Prisma ไม่ rollback ให้ (ลองแล้ว คำสั่งที่สำเร็จก่อนพังจะค้างอยู่) ใช้ `prisma migrate dev --create-only` สร้างไฟล์ แล้วแก้ SQL ก่อนรัน
- ถ้าข้อมูลเดิมอาจขัดกติกาใหม่ ให้ใส่ `DO $$ … RAISE EXCEPTION … $$` ไว้ก่อนคำสั่งแก้ เพื่อหยุดพร้อมบอกจำนวนแถว
- ห้ามลบ column หรือตารางที่มีข้อมูลโดยไม่ถามผู้ใช้
- ทดสอบกับฐานข้อมูลที่มีข้อมูลเดิมอยู่ ไม่ใช่แค่ฐานข้อมูลว่าง ทั้งกรณีสำเร็จและกรณีที่ต้องหยุด
- ถ้าพัง ดูสาเหตุใน log ของ PostgreSQL เพราะ Prisma บอกแค่ว่า transaction ถูกยกเลิก ตรวจว่าไม่มีอะไรค้าง แล้วรัน `prisma migrate resolve --rolled-back <ชื่อ>` ก่อนแก้และรันใหม่ ส่วน migration ที่สำเร็จแล้ว ย้อนด้วยการเขียนไฟล์ใหม่เท่านั้น

**Test**
- งานแรกคือตั้งโปรเจกต์, schema, migration และฐานข้อมูล test ให้รันได้ก่อน จากนั้นจึงเริ่มเขียน test ก่อนโค้ด
- รันบน PostgreSQL จริงในฐานข้อมูล `meetings_test` แยกจากข้อมูล dev ห้าม mock Prisma
- ทุก endpoint มีอย่างน้อย: สำเร็จ, ข้อมูลผิด, ยังไม่ login, role ที่ไม่มีสิทธิ์ และไม่พบข้อมูล (เท่าที่เกี่ยวข้อง)

## คำสั่ง

ตั้งชื่อ script ใน `package.json` ตามนี้ เพราะ CI จะเรียกใช้ชื่อเดียวกัน

```bash
docker compose -f ../docker-compose.yml up -d db   # เปิดฐานข้อมูล
npm run dev
npm run typecheck
npm run lint                                       # ตรวจอย่างเดียว ไม่แก้ไฟล์
npm test
npm run build
npm run db:migrate                                 # สร้างและรัน migration ตอน dev
npm run db:deploy                                  # รัน migration ที่มีอยู่ (container/CI)
npm run db:seed                                    # รันซ้ำได้ ข้อมูลไม่ซ้ำ
```

## งานชิ้นหนึ่งเสร็จเมื่อ

- [ ] Response ตรงกับ `openapi.yaml`
- [ ] กติกาที่เกี่ยวข้องมี test ที่เขียนก่อนโค้ด เห็น fail แล้ว และตอนนี้ผ่านทั้งหมด
- [ ] `typecheck`, `lint`, `test`, `build` ผ่าน
- [ ] ยิง HTTP จริงแล้วได้ผลถูกต้อง
- [ ] มีเอกสารใน `audits/` และรอบล่าสุดไม่เหลือ 🔴
- [ ] จด `STATUS.md` และ `sessions/` แล้ว
