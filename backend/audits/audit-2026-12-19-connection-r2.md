# Audit 2026-12-19 รอบ 2: keep-alive, การปิดด้วย SIGTERM และ connection แบบ UTC

- ผู้ตรวจ: subagent ใหม่อีกตัว (general-purpose) ไม่เคยเห็นบทสนทนาและไม่รู้ผลรอบ 1
- Spec: เหมือนรอบ 1 (`audit-2026-12-19-connection.md`)
- Diff: `git diff HEAD -- src tests` ใน `backend/` · ไฟล์ใหม่: `src/lib/http-server.ts`, `tests/lib/http-server.test.ts`, `tests/lib/prisma.test.ts`

## ผลของผู้ตรวจ (คำต่อคำ)

# ผลตรวจ: อายุ connection และ timezone ของ backend

**สรุป:** ไม่พบ 🔴 พบ 🟡 4 ข้อ ข้อกำหนดทั้ง 3 ข้อทำได้ตรง ยกเว้นข้อ 2 ที่ยังมีช่องเล็ก 1 กรณี (🟡 1)

**สิ่งที่รันจริง**
- `npm run typecheck` และ `npm run lint` ผ่าน
- `npm test` ผ่าน 25 ไฟล์ 396 test
- รันสองไฟล์ test ใหม่ซ้ำ 7 รอบ ผ่าน 7/7 ทุกรอบ
- สคริปต์นอก repo 3 ตัว: ส่ง URL แบบต่าง ๆ เข้า parser ของ `pg`, จับเวลา `closeServer` ตัวจริง และวัดเวลาที่ Node 24.24 ปิด connection ว่าง
- อ่านเอกสารสาธารณะของ Render, Neon, nginx และ source ของ PgBouncer กับ Neon proxy

ไม่ได้รัน `build`, ไม่ได้เปิด `server.ts` จริง และไม่ได้ต่อ Neon, Render หรือ container

## ไล่ทีละข้อ

### ข้อกำหนด 1: connection ว่างและการปิด

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| keepAliveTimeout ยาวกว่าที่ proxy ถือไว้ | ตรง (ตามเอกสาร) | `backend/src/lib/http-server.ts:6,9` ตั้ง 120 วินาที บทความของ Render บอกว่า edge รอไม่เกิน 75 วินาที และค่าเริ่มต้นของ nginx ฝั่ง upstream คือ 60 วินาที |
| headersTimeout มากกว่า keepAliveTimeout | ตรง | `backend/src/lib/http-server.ts:10` ตั้ง 125 วินาที Node บวก buffer ให้ keep-alive อีก 1 วินาที (วัดแล้ว) จึงปิดจริงที่ 121 วินาที ยังน้อยกว่า 125 |
| ตั้งค่าก่อนรับ connection แรก | ตรง | `backend/src/server.ts:22-26` ตั้งต่อจาก `listen()` ในรอบเดียวกัน |
| ปิดเร็วแม้มี connection ว่าง | ตรง | `backend/src/lib/http-server.ts:17-28` วัดจริง: connection ว่าง 16 ms, request ที่ใช้ 300 ms จบใน 1.3 วินาทีและได้คำตอบครบ, connection ที่ไม่เคยส่ง request จบใน 8.0 วินาที ซึ่งยังไม่เกิน 10 วินาทีของ Docker |
| SIGTERM เรียกทางนี้จริง | ตรงจากการอ่านโค้ด | `backend/src/server.ts:11,27-31` ไม่ได้ส่งสัญญาณจริง และไม่มี test (🟡 2) |

### ข้อกำหนด 2: เวลาเป็น UTC

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| เก็บและอ่านเป็น UTC ไม่ว่าฐานข้อมูลตั้ง timezone อะไร | ตรง ยกเว้นกรณีใน 🟡 1 | `@prisma/adapter-pg` ส่งเวลาโดยไม่มี offset (`formatDateTime`) และตอนอ่านตัด offset ทิ้งแล้วใส่ `+00:00` (`normalize_timestamptz`) จึงถูกเฉพาะเมื่อ session เป็น UTC ซึ่ง `backend/src/lib/prisma.ts:5,11` บังคับไว้ |
| ไม่มี client อื่นที่ข้ามการตั้งค่านี้ | ตรง | `PrismaPg` ถูกสร้างที่เดียวใน `backend/src/lib/prisma.ts:9` และ `backend/prisma/seed.ts` ใช้ตัวเดียวกัน |
| URL ที่มี `options` ของตัวเอง | ตรง | `backend/src/lib/prisma.ts:19-26` ค่าใน URL ทับค่าใน config จริง ลอง `options=endpoint%3Dep-x` และ `-c TimeZone=Asia/Bangkok` แล้ว UTC ต่อท้ายทั้งคู่ รหัสผ่านที่มีอักขระพิเศษแบบ encode ไม่เพี้ยน |
| ใช้ได้กับ PostgreSQL ในเครื่อง | ตรง | test ผ่านบน PostgreSQL จริง |
| ใช้ได้กับ Neon | ตรงตามเอกสารและ source แต่ยังไม่ได้ลองจริง | แบบ pooled: เอกสาร Neon ระบุว่ารับ `timezone` และ PgBouncer อ่าน `-c key=value` ใน `options` ได้ Neon proxy ตัดเฉพาะ option ของตัวเองแล้วส่งที่เหลือต่อ |

### ข้อกำหนด 3: test เรื่อง timezone

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| เทียบกับค่าที่เก็บจริง | ตรง | `backend/tests/lib/prisma.test.ts:34-51` ฝั่งเขียนตรวจด้วย SQL `AT TIME ZONE 'UTC'` ฝั่งอ่านใช้ค่าที่ SQL เขียนพร้อม `Z` ความผิดสองฝั่งจึงหักล้างกันไม่ได้ จากการอ่าน adapter ถ้าถอดการแก้ออก test ทั้งสองต้อง fail (ไม่ได้ลองถอดจริง เพราะห้ามแก้ไฟล์) |
| คืนค่า `meetings_test` | ตรง | `backend/tests/lib/prisma.test.ts:20-24` สั่ง `RESET` และ `backend/tests/global-setup.ts:18-19` เก็บกวาดเมื่อรอบก่อนถูกหยุดกลางทาง `RESET` เท่ากับค่าเดิมเพราะ repo สร้างฐานนี้โดยไม่ตั้ง timezone ถ้ามีคนตั้งเองไว้ ค่านั้นจะหาย ไม่ได้ query ยืนยันหลังรัน |
| ไม่กระทบ test ไฟล์อื่น | ตรง | `fileParallelism: false` ใน `backend/vitest.config.ts` |

### SPEC และ contract

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| หัวข้อ 5 "เวลา": เก็บและส่งเป็น UTC | ตรง | ตามข้อกำหนด 2 |
| หัวข้อ 5 "การทำงานพร้อมกัน" | ไม่ถูกกระทบ | diff ไม่แตะ service, transaction หรือ constraint |
| หัวข้อ 7: `timestamptz` ทุก column | ตรง | DateTime ทุกตัวใน `backend/prisma/schema.prisma` เป็น `Timestamptz(3)` |
| หัวข้อ 10: test บน PostgreSQL จริง, รอฐานข้อมูลก่อน migration | ตรง | `backend/src/server.ts:18-19` ลำดับเดิม |
| `connectionTimeoutMillis: 15000` | ตรง | `backend/src/lib/prisma.ts:13` |
| ไม่เปลี่ยน API | ตรง | `docs/openapi.yaml` และ route ไม่เปลี่ยน |

## 🔴 ต้องแก้

ไม่พบ

## 🟡 ควรปรับ

**1. `DATABASE_URL` ที่มี `options=` ว่าง ทำให้ไม่ได้ตั้ง UTC โดยไม่มีอะไรเตือน** (`backend/src/lib/prisma.ts:22`)
- **กรณีที่พัง:** `postgresql://…/db?options=` เงื่อนไข `!options` มองค่าว่างเหมือนไม่มี จึงคืน URL เดิม แต่ `pg` เอาค่าว่างไปทับ `options: UTC` ลองกับ parser ของ `pg` แล้ว ไม่มี `options` ถูกส่งไปเลย
- **ผล:** ถ้าฐานข้อมูลไม่ได้ตั้งเป็น UTC เวลาจะเลื่อนเงียบ ๆ โอกาสเกิดต่ำเพราะต้องมีสองเงื่อนไขพร้อมกัน
- **ทางแก้:** เช็ก `options === null` แทนค่า falsy และเพิ่มกรณีนี้ใน test

**2. ไม่มี test ที่พิสูจน์ว่า `server.ts` เรียกใช้ฟังก์ชันใหม่** (`backend/src/server.ts:26-31`)
- **กรณีที่พัง:** ลบบรรทัด `keepConnectionsOpen(server)` หรือเปลี่ยนกลับเป็น `server.close()` แล้ว test ยังผ่านทั้งหมด เพราะไม่มี test ไหน import `server.ts` และ `backend/tests/lib/http-server.test.ts` เรียกฟังก์ชันเองกับ server จำลอง
- **ผล:** 502 กลับมาได้โดยที่ CI ไม่รู้
- **ทางแก้:** เพิ่ม test ที่คุมการต่อสายนี้ หรืออย่างน้อยรัน server จริง ดู header `Keep-Alive: timeout=120` แล้วส่ง SIGTERM และจดผลไว้

**3. ระหว่างปิด server ยังบอก proxy ว่าใช้ connection ต่อได้** (`backend/src/lib/http-server.ts:17-28`)
- **กรณีที่พัง:** request ที่ค้างอยู่ตอน SIGTERM ได้คำตอบพร้อม `Connection: keep-alive` และ `Keep-Alive: timeout=120` แต่ server ปิด connection นั้นในราว 1 วินาที ถ้า proxy ส่ง request ใหม่มาตรงจังหวะปิดก็ได้ 502
- **วัดจริง:** ถ้ามี request ใหม่บน connection เดิมทุก 0.2 วินาทีหลังได้คำตอบ การปิดจะยืดจนครบ 8 วินาที แล้วตัด request สุดท้ายทิ้ง (เริ่ม 16 ได้คำตอบ 15)
- **น้ำหนัก:** เกิดเฉพาะช่วงปิดและเมื่อยังมี request เข้ามา ไม่ขัดข้อกำหนดเรื่อง connection ว่าง
- **ทางแก้:** เมื่อเริ่มปิด ให้คำตอบที่เหลือส่ง `Connection: close`

**4. Comment บอกว่า Render ไม่เปิดเผยเวลา ซึ่งไม่ตรง** (`backend/src/lib/http-server.ts:4`)
- บทความของ Render เอง (`render.com/tutorials/when-deploys-go-wrong/runtime-errors`) เขียนว่า "Render's edge waits up to 75s. Match or exceed that." และแนะนำ 120 วินาที
- ค่าในโค้ดถูกแล้ว แต่คนที่มาปรับทีหลังจะไม่รู้ขอบล่างจริง ควรแก้ comment ให้อ้าง 75 วินาที

## ตรวจไม่ได้

- **พฤติกรรมจริงบน Render และ Neon:** ข้อสรุปมาจากเอกสารและ source เท่านั้น
- **ข้อมูลเดิมในฐานข้อมูลจริง:** ถ้าฐานนั้นเคยตั้ง timezone อื่น แถวที่เขียนก่อนการแก้นี้เก็บเวลาเลื่อนไว้แล้ว และจะแสดงเลื่อนหลัง deploy ควรรัน `SHOW timezone` ก่อน deploy ถ้าเป็น UTC หรือ GMT อยู่แล้วก็ไม่มีผล
- **nginx ใน Compose ใช้ connection ซ้ำหรือไม่:** image เป็น `stable-alpine` ที่ไม่ล็อกรุ่น และ `proxy_pass` ใช้ตัวแปร จึงไม่แน่ใจ ถ้าใช้ซ้ำ ค่าเริ่มต้น 60 วินาทีก็ยังสั้นกว่า 120

## หมายเหตุ

`npm test` ทั้งชุดมี `DeprecationWarning` ของ `pg` เรื่อง `client.query()` ซ้อนกัน แต่ไม่ขึ้นเมื่อรันเฉพาะสองไฟล์ใหม่ จึงไม่นับเป็นข้อของงานนี้

## การแก้ไข

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡 1: `options=` ว่างใน URL | แก้แล้ว | เช็กว่ามี `options` หรือไม่แทนการเช็กว่าว่าง เพิ่มกรณีนี้ใน test เห็น fail ก่อนแก้ (ได้ `Asia/Bangkok`) ผ่าน 397/397 ทั้งบนฐานข้อมูลปกติและฐานที่ตั้งเป็น Asia/Bangkok |
| 🟡 2: ไม่มี test ว่า `server.ts` เรียกฟังก์ชันใหม่ | ไม่แก้ | ทำตามทางเลือกที่สองของผู้ตรวจ ก่อนตรวจรอบนี้รัน Docker image ตัวจริงแล้ว: ได้ `Keep-Alive: timeout=120`, login บน connection ที่ว่าง 110 วินาทีได้ 200 และ SIGTERM จบเองด้วย exit code 0 ทุกกรณี ตัวเลขอยู่ในตารางท้ายเอกสารรอบ 1 ส่วน test อัตโนมัติต้องเปิด process จริงและส่ง SIGTERM ซึ่งทำบน Windows ไม่ได้ |
| 🟡 3: ระหว่างปิดยังบอกว่าใช้ connection ต่อได้ | ไม่แก้ | เป็นแบบนี้ตั้งแต่ก่อนงานนี้ และไม่ขัดข้อกำหนด เอกสารของ Render ระบุว่าส่ง SIGTERM ให้เครื่องเดิม 60 วินาทีหลังเครื่องใหม่รับงานแล้ว จึงแทบไม่มี request เข้ามาช่วงปิด |
| 🟡 4: comment เรื่องเวลาของ Render | แก้แล้ว | เปิดบทความยืนยันแล้วว่าเขียน 75 วินาทีและแนะนำ 120 วินาทีจริง จึงเปลี่ยน comment ให้อ้างบทความนี้ |

ไม่มี 🔴 จึงไม่ตรวจซ้ำ การแก้หลังรอบนี้มีเงื่อนไขเดียวใน `src/lib/prisma.ts`, test ของกรณีนั้น และ comment
