# Audit 2026-12-19: keep-alive, การปิดด้วย SIGTERM และ connection แบบ UTC

- ผู้ตรวจ: subagent ใหม่ (general-purpose) ไม่เคยเห็นบทสนทนา
- Spec: SPEC หัวข้อ 5 (เวลา, การทำงานพร้อมกัน), 7, 10 (การทดสอบ, Deploy online), `openapi.yaml`, `backend/CLAUDE.md` และข้อกำหนดของงานจาก Lead (🟡 สองข้อจาก audit ชั้น 2 บน commit `e6e3fc2`)
- Diff: `git diff HEAD -- backend` · ไฟล์ใหม่: `src/lib/http-server.ts`, `tests/lib/http-server.test.ts`, `tests/lib/prisma.test.ts`

## ผลของผู้ตรวจ (คำต่อคำ)

# ผลตรวจ: keep-alive / การปิดด้วย SIGTERM และเวลา UTC (backend)

**สรุป: ไม่พบ 🔴 พบ 🟡 2 ข้อ** ข้อกำหนด 1 ตรงบางส่วน (🟡 ข้อ 1) และข้อกำหนด 2 ตรง ยกเว้นเมื่อ URL ของฐานข้อมูลมี `options` (🟡 ข้อ 2)

## สิ่งที่รันจริง

- เครื่องที่ตรวจใช้ Node v24.24.0
- `npm run typecheck` และ `npm run lint` ผ่าน
- `npm test` ผ่าน 25 ไฟล์ 394 test
- ทดลองการปิด server ด้วยสคริปต์นอก repo ที่ import `backend/src/lib/http-server.ts` ตัวจริง
- รัน `tests/lib/prisma.test.ts` ซ้ำโดยใส่ `?options=` ใน `TEST_DATABASE_URL`
- อ่าน source ของ pg, adapter-pg และ PgBouncer กับเอกสารของ Render, Neon และ nginx
- ไม่ได้แก้ไฟล์ใดใน repo

## ไล่ทีละข้อ

### ข้อกำหนด 1: connection ว่าง และ SIGTERM

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| `keepAliveTimeout` ยาวกว่า nginx ใน Compose | ตรง | ตั้ง 120 วินาที (`src/lib/http-server.ts:6,9`) ค่าเริ่มต้น `keepalive_timeout` ของ upstream ใน nginx คือ 60 วินาที และ `frontend/nginx/default.conf.template` ไม่ได้เปลี่ยนค่านี้ |
| `keepAliveTimeout` ยาวกว่า proxy ของ Render | ตรวจไม่ได้ | ไม่พบว่า Render ประกาศเวลาที่ proxy ถือ connection เอกสาร 502 ของ Render บอกให้เพิ่มทั้งสองค่าโดยไม่ระบุตัวเลข ส่วน 120 วินาทีตรงกับตัวอย่าง `express-hello-world` ตามที่ comment อ้าง |
| `headersTimeout` มากกว่า `keepAliveTimeout` | ตรง | 125 > 120 วินาที (`http-server.ts:10`) และยังน้อยกว่า `requestTimeout` เริ่มต้น 300 วินาที |
| ปิดเร็วเมื่อมี connection ที่เคยใช้แล้วว่างอยู่ | ตรง | วัดได้ 0 ms |
| ปิดเร็วเมื่อมี request ค้างตอบอยู่ | ตรง | request ที่ใช้ 300 ms ปิดจบใน 1.3 วินาที (Node บวก buffer ให้อีก 1 วินาที) ของเดิมใช้ 6.3 วินาที |
| ปิดเร็วเมื่อมี connection ที่เปิดไว้แต่ยังไม่เคยส่งอะไร | **ไม่ตรง** | ผ่านไป 20 วินาทียังไม่ปิด ดู 🟡 ข้อ 1 |
| `server.ts` เรียกใช้ถูกที่ | ตรง (จากการอ่าน) | `src/server.ts:40-45` เรียก `keepConnectionsOpen` ทันทีหลัง `listen` และ `process.exit(0)` ทำงานแม้ `$disconnect` ล้มเหลว |

### ข้อกำหนด 2: เวลาเป็น UTC

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| สาเหตุที่ comment อ้างถูกต้อง | ตรง | adapter-pg ส่งเวลาโดยไม่มี offset (`formatDateTime`) และตอนอ่านเปลี่ยน offset ใด ๆ เป็น `+00:00` (`normalize_timestamptz`) จึงถูกต้องเฉพาะเมื่อ session เป็น UTC |
| เก็บและอ่านเป็น UTC แม้ฐานข้อมูลตั้ง timezone อื่น | ตรง ยกเว้นกรณีใน 🟡 ข้อ 2 | `src/lib/prisma.ts:11` ส่ง `-c TimeZone=UTC` ตอนเปิดทุก connection และ test ที่ตั้งฐานข้อมูลเป็น Asia/Bangkok ผ่าน |
| ทุกทางที่ต่อฐานข้อมูลใช้ค่านี้ | ตรง | server, `prisma/seed.ts` และ test สร้าง client ผ่าน `createPrismaClient` ทั้งหมด ส่วน `migrate deploy` ต่อแยกเอง แต่ migration มีแต่ DDL และคอลัมน์เวลาเป็น `TIMESTAMPTZ(3)` ทุกตัว |
| ใช้ได้กับ PostgreSQL ในเครื่อง | ตรง | ชุด test รันบน PostgreSQL จริงที่พอร์ต 5433 |
| ใช้ได้กับ Neon | ตรวจกับของจริงไม่ได้ แต่เอกสารและ source รองรับ | ถ้าใช้ URL แบบ pooled, PgBouncer รับ `-c key=value` เฉพาะค่าที่ติดตาม ซึ่งมี `TimeZone` และเอกสาร Neon ระบุว่า `timezone` ใช้ได้ เอกสารใน repo ไม่ได้บอกว่าเว็บจริงใช้ URL แบบ pooled หรือไม่ |
| คง `connectionTimeoutMillis: 15000` ตาม `backend/CLAUDE.md` | ตรง | `src/lib/prisma.ts:9` |

### ข้อกำหนด 3: test เรื่อง timezone

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| เทียบกับค่าที่เก็บจริง | ตรง | `tests/lib/prisma.test.ts:35-38` เขียนผ่าน client แล้วอ่านด้วย SQL ส่วนบรรทัด 43-48 ทำกลับกัน ข้อผิดพลาดสองฝั่งจึงหักล้างกันไม่ได้ |
| Test จับบั๊กได้จริง | ตรง | เมื่อทำให้ `TimeZone=UTC` หายไป (วิธีใน 🟡 ข้อ 2) test fail ทั้งสองตัว: เก็บเป็น `2026-12-17 20:00` แทน `2026-12-18 03:00` และอ่านได้ `10:00Z` แทน `03:00Z` |
| คืนค่า `meetings_test` | ตรง (จากการอ่าน) | `RESET timezone` ใน `afterAll` (`prisma.test.ts:18-22`) และอีกครั้งตอนเริ่มชุด test (`tests/global-setup.ts:18-19`) เผื่อ test ถูกหยุดกลางทาง ไฟล์ test ไม่รันพร้อมกัน (`fileParallelism: false`) คำสั่งนี้ลบค่าที่ตั้งไว้ ไม่ได้จำค่าเดิม จึงเหมือนเดิมตราบที่ไม่มีใครตั้ง timezone ให้ `meetings_test` เอง ซึ่งโปรเจกต์ไม่ได้ตั้ง |

### ขอบเขตและ API

**ตรง:** diff ไม่แตะ route, schema หรือ response จึงไม่กระทบ `openapi.yaml` และไม่มีส่วนที่เกินสองเรื่องนี้

## 🔴 ต้องแก้

ไม่พบ

## 🟡 ควรปรับ

### 1. connection ที่เปิดไว้แต่ยังไม่เคยส่ง request ทำให้การปิดไม่จบ
`src/lib/http-server.ts:14-19`

- **กรณีที่พัง:** มีใครเปิด TCP มาที่ backend แล้วไม่ส่งอะไร จากนั้นมี SIGTERM `closeServer` จะไม่ resolve จนกว่าอีกฝั่งจะปิดเอง ทดลองแล้วยังค้างเมื่อครบ 20 วินาที กรณีส่ง header มาครึ่งเดียวก็ค้างเหมือนกัน
- **สาเหตุ:** Node ไม่นับ connection แบบนี้เป็น idle `server.close()` จึงไม่ปิดให้ และยังหยุดตัวตรวจ `headersTimeout` ไปด้วย `keepAliveTimeout = 1` ก็ไม่ช่วย เพราะมีผลหลังตอบ request เท่านั้น
- **ผล:** process ค้างจนถูก SIGKILL (ปกติ 10 วินาทีใน Docker Compose และ 30 วินาทีบน Render) โดยไม่ได้เรียก `$disconnect` ไม่พบว่าทำให้ข้อมูลเสีย
- **เหตุผลที่ให้ 🟡:** โค้ดใน HEAD ค้างแบบเดียวกัน (ทดลองแล้ว) และไม่พบหลักฐานว่า proxy ในระบบนี้เปิด connection ทิ้งไว้โดยไม่ส่งอะไร แต่ยืนยันกับ Render ไม่ได้ ถ้าตีความ "connection ว่าง" ในข้อกำหนด 1 ว่ารวมแบบนี้ด้วย ข้อนี้คือส่วนที่ยังไม่ผ่าน
- **ส่วนที่ diff ทำให้แย่ลงเล็กน้อย:** `headersTimeout` เพิ่มจาก 60 เป็น 125 วินาที connection แบบนี้จึงค้างอยู่ก่อน SIGTERM ได้นานขึ้น (จากการอ่าน ไม่ได้วัด)
- **แนวแก้:** กำหนดเวลาสูงสุดของการปิด แล้วเรียก `server.closeAllConnections()` เมื่อครบ พร้อม test ที่เปิด socket โดยไม่ส่งอะไร ตอนนี้ test "does not wait for an unused connection" ครอบเฉพาะ connection ที่เคยใช้แล้ว และ comment บรรทัด 15 ที่ว่า `close` ปิด connection ที่ไม่ได้ใช้อยู่ ไม่จริงกับกรณีนี้

### 2. ถ้า URL ของฐานข้อมูลมี `options` การตั้ง UTC จะหายไปเงียบ ๆ
`src/lib/prisma.ts:7,11`

- **สาเหตุ:** pg ให้ค่าจาก connection string ทับค่าใน config (`node_modules/pg/lib/connection-parameters.js`, `Object.assign({}, config, parse(config.connectionString))`) URL ที่มี `?options=...` จึงแทนที่ `-c TimeZone=UTC` ทั้งก้อน ไม่ได้รวมกัน
- **กรณีที่พัง:** `DATABASE_URL` มี `options` และฐานข้อมูลไม่ได้ตั้งเป็น UTC เวลาจะเลื่อนทั้งตอนเก็บและอ่านโดยไม่มี error ทดลองด้วยค่าที่ไม่เกี่ยวกับเวลาเลย (`?options=-c%20enable_indexscan%3Don`) แล้ว `prisma.test.ts` fail ทั้งสองตัว เลื่อน 7 ชั่วโมง ส่วน URL ที่มีแค่ `sslmode` และ `channel_binding` ไม่มีปัญหา
- **ใน repo มีจุดที่เจอแล้ว:** `tests/modules/meetings/routes.list.test.ts:132-134` ใส่ `options` ใน URL client ตัวนั้นจึงไม่ได้ใช้ UTC ถ้ารันชุด test บน PostgreSQL ที่ตั้ง timezone เป็น Asia/Bangkok ทั้งเครื่อง กรณี `history` น่าจะ fail เพราะข้อมูลเขียนด้วย client ที่เป็น UTC แต่อ่านด้วย client ที่ไม่ใช่ (จากการอ่าน ไม่ได้รัน) ใน Compose และ CI ไม่เห็นปัญหานี้ ชุด test ผ่านครบใน Compose
- **แนวแก้:** รวม `options` จาก URL เข้ากับ `-c TimeZone=UTC` หรือหยุดพร้อมข้อความชัดเจนเมื่อ URL มี `options` แล้วเพิ่ม test ของกรณีนี้

## Test ที่เพิ่มมาพิสูจน์อะไรได้จริง

- **"answers the running request and then does not wait for its connection"** พิสูจน์ได้จริง ทดลองใช้ `server.close()` เปล่ากับ keep-alive 120 วินาทีแล้วค้างเกิน 12 วินาที ซึ่งเกินเวลา 5 วินาทีของ Vitest
- **"does not wait for an unused connection"** ยืนยันพฤติกรรมที่ต้องการ แต่ผ่านได้แม้ไม่มีบรรทัด `keepAliveTimeout = 1` เพราะ Node 24 ปิด connection ที่เคยใช้แล้วให้เอง
- **"keeps an unused connection for 2 minutes"** ตรวจค่าที่ server ประกาศใน header และความสัมพันธ์ของสองค่า ไม่ได้รอครบ 2 นาทีจริง ซึ่งยอมรับได้
- **การเรียกใช้ใน `src/server.ts` ไม่มี test ครอบ** ถ้าลบบรรทัด 40 ออก ไม่มี test ใด fail จึงต้องยืนยันด้วยการรันจริง

## ตรวจไม่ได้

- การส่ง SIGTERM จริงให้ process ของ `server.ts` เพราะห้ามแตะ container และ Windows ส่ง SIGTERM ให้ handler ของ Node ไม่ได้ ผลข้างบนมาจากการเรียก `closeServer` โดยตรง
- เวลาที่ proxy ของ Render ถือ connection ว่าง และการที่ 502 หายไปจริงบนเว็บจริง
- การต่อ Neon จริงด้วย `options=-c TimeZone=UTC`

## การแก้ไข

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡 1: connection ที่ไม่เคยส่ง request ทำให้ปิดไม่จบ | แก้แล้ว | `closeServer` เรียก `closeAllConnections()` เมื่อครบ 8 วินาที (สั้นกว่า 10 วินาทีที่ Docker รอก่อน SIGKILL) และแก้ comment ให้ตรง เพิ่ม test "gives up on a connection that never sent a request" เห็น fail ก่อนแก้ |
| 🟡 2: `options` ใน URL ทำให้ UTC หายไป | แก้แล้ว | ถ้า URL มี `options` จะต่อ `-c TimeZone=UTC` เข้าไปใน URL ถ้าไม่มี URL ไม่ถูกแตะ เพิ่ม test "uses UTC as well as the options in the URL" เห็น fail ก่อนแก้ และรัน test ทั้งชุดบนฐานข้อมูลที่ตั้งเป็น Asia/Bangkok: ก่อนแก้ `orders history meetings…` fail จริงตามที่ผู้ตรวจคาด หลังแก้ผ่าน 396/396 |
| การเรียกใช้ใน `src/server.ts` ไม่มี test ครอบ | ไม่แก้ | ยืนยันด้วยการรันจริงแทน: Docker image ตัวจริงส่ง `Keep-Alive: timeout=120` และใช้ connection เดิมได้หลังว่าง 110 วินาที SIGTERM จบเองด้วย exit code 0 ทุกกรณี (connection ว่าง 0.7 วินาที, มี request ค้าง 1 วินาทีหลังตอบ 200, connection ที่ไม่เคยส่งอะไร 8.6 วินาที) |

โค้ดเปลี่ยนหลังตรวจ จึงเปิดผู้ตรวจคนใหม่ตรวจรอบ 2: `audit-2026-12-19-connection-r2.md`
