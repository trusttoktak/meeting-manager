# Audit ชั้น 2 รอบแก้ไข ส่วน backend และเอกสาร: 2026-12-19

- ผู้ตรวจ: subagent ใหม่ (general-purpose) ไม่เคยเห็นบทสนทนา ไม่ได้รับผล audit รอบก่อน อ่านจาก working tree
- ขอบเขต: สิ่งที่เปลี่ยนหลัง `e6e3fc2` ใน `backend/`, `README.md`, `CLAUDE.md`, `docs/SPEC.md` และคู่มือทั้งสองภาษา ไม่รวม frontend ซึ่งกำลังแก้อยู่ขณะตรวจ

## ผลของผู้ตรวจ (คำต่อคำ)

# ผลตรวจ: connection ของ backend และเอกสาร เทียบ SPEC

**สรุป:** 🔴 1 ข้อ (ประโยคใน README ไม่ตรงกับระบบจริง) · 🟡 4 ข้อ · ไม่พบ 🔴 ในโค้ด backend
มีอีก 1 จุดที่ SPEC ใหม่ยังไม่ตรงกับ frontend ซึ่งกำลังแก้อยู่ระหว่างที่ตรวจ (ดูหัวข้อ "ต้องตามให้จบ")

**สิ่งที่รัน**
- `npm run typecheck` และ `npm run lint` ผ่าน
- `npm test` ผ่าน 397 ข้อ ใน 25 ไฟล์
- รันแยก `http-server.test.ts` กับ `prisma.test.ts` ผ่าน 8 ข้อ

**สิ่งที่ทำนอกเหนือรายการคำสั่งที่ให้ไว้ (ไม่แก้ไฟล์ ไม่ต่อฐานข้อมูล)**
- ใช้ `node -e` ดูว่า `pg` แปลง DATABASE_URL 13 รูปแบบออกมาอย่างไร โดยคัดลอก logic ของ `addToOptions` ไปรัน
- เปิดเอกสารสาธารณะของ Render, PgBouncer และ Neon

## 🔴 ต้องแก้

**1. README บอกว่า "Only recruiters see the outcome of a candidate." ซึ่งไม่จริง** (`README.md:41`)
- `GET /candidates` และ `GET /candidates/:id` ต้องการแค่ `candidate:read` (`backend/src/modules/candidates/routes.ts:24,28`) ซึ่ง Interviewer มี (`backend/src/lib/permissions.ts:5`)
- คำตอบมี `outcome` เสมอ (`backend/src/modules/candidates/mapper.ts:4`) และติดไปกับทุก Meeting ด้วย (`backend/src/modules/meetings/mapper.ts:52`)
- โค้ดตรงกับ contract แล้ว (`docs/openapi.yaml:906-912`) และ SPEC จำกัดเฉพาะการ**เปลี่ยน**ผล (`candidate:update-outcome`) สิ่งที่ผิดคือประโยคใน README
- **กรณีที่พัง:** ผู้ประเมิน login เป็น `dan@example.com` เปิดแท็บ Network แล้วเห็น `"outcome"` ของผู้สมัคร ทั้งที่ README บอกว่าเห็นไม่ได้
- คู่มือทั้งสองภาษาไม่ผิด เพราะพูดถึงเฉพาะหน้าสรุปผู้สมัคร และหน้านั้นซ่อนจริง (`frontend/src/pages/CandidatePage.tsx:146`)
- **แนวทาง:** เขียนให้ตรงกับคู่มือ เช่น only recruiters set the outcome and see it on the candidate page ถ้าตั้งใจให้เป็นความลับจริง ต้องเปลี่ยน contract

## 🟡 ควรปรับ

**1. DATABASE_URL บางรูปแบบยังไม่ได้ใช้ UTC** (`backend/src/lib/prisma.ts:19-25`)
- URL ที่มี user แต่ไม่มี host เช่น `postgresql://u:p@/db?host=/var/run/postgresql&options=-c%20TimeZone%3DAsia/Bangkok` ทำให้ `URL.parse` คืน `null` โค้ดจึงส่ง URL เดิมต่อ แต่ `pg` ยังอ่าน URL นี้ได้ (ใส่ host ชั่วคราวแล้วลองใหม่) และใช้ `options` ใน URL แทนของเรา
- ผลที่ได้จริงคือ `options: "-c TimeZone=Asia/Bangkok"` ไม่มี UTC เวลาจึงเพี้ยนแบบเงียบ ๆ
- เกิดเมื่อต่อผ่าน unix socket, มี user ใน URL และมี `options` พร้อมกัน ไม่กระทบ Compose, CI หรือ URL แบบปกติ
- อีกกรณีที่เล็กกว่า: ถ้ามี `options` ซ้ำสองตัว โค้ดเก็บตัวแรก แต่เดิม `pg` ใช้ตัวสุดท้าย

**2. ไม่มี test คุมว่า `server.ts` เรียกใช้ฟังก์ชันใหม่จริง** (`backend/src/server.ts:26-31`)
- test ทดสอบเฉพาะฟังก์ชันใน `http-server.ts` และไม่มี test ใด import `server.ts`
- **กรณีที่พัง:** ลบบรรทัด `keepConnectionsOpen(server)` หรือเปลี่ยน `stop` กลับเป็นแบบเดิม test ยังผ่านทั้งหมด แต่ปัญหา 502 กลับมา

**3. comment ของ `closeServer` ไม่ตรงกับสิ่งที่ทำ** (`backend/src/lib/http-server.ts:13-16,21`)
- comment บอกว่าขีดจำกัด 8 วินาทีมีไว้สำหรับ connection ที่ไม่เคยส่ง request แต่ `closeAllConnections()` ตัดทุก connection รวมถึง request ที่ยังทำงานอยู่
- **กรณีที่พัง:** ได้ SIGTERM ระหว่างที่ request รอฐานข้อมูลตื่น ซึ่งรอได้ถึง 15 วินาที (`backend/src/lib/prisma.ts:13`) request นั้นถูกตัดที่ 8 วินาที
- พฤติกรรมนี้รับได้ เพราะ Docker หยุด process ที่ 10 วินาทีอยู่แล้ว ควรแก้แค่ comment

**4. README อ้างรายงาน E2E "last run before hand-in, on commit `3a518d4`"** (`README.md:92`)
- ประโยคนี้ไม่ได้เปลี่ยนใน diff แต่จะไม่จริงเมื่อ commit งานรอบนี้ เพราะโค้ด backend และ frontend เปลี่ยนหลัง commit นั้น
- ต้องรัน E2E ใหม่แล้วเปลี่ยนลิงก์ หรือแก้ข้อความ

## ต้องตามให้จบ: SPEC ใหม่กับ frontend ยังไม่ตรงกัน ณ เวลาที่ตรวจ

`docs/SPEC.md:755` กำหนดว่าเมื่อเลิกลองแล้ว หรือบันทึกล้มเหลวเพราะ server ยังไม่ตื่น ให้แสดง "We couldn't reach the server. Please try again."
- `errorMessage()` ยังคืนข้อความ "Waking up the server…" (`frontend/src/api/errors.ts:83`) และใช้กับการบันทึกเกือบทุกจุด เช่น `MeetingForm.tsx:288`, `DialogStatus.tsx:11`, `LoginPage.tsx:61`, `TeamPage.tsx:220`
- `PageStatus.tsx:44` แสดง "Check your connection and try again."
- test ใน `frontend/tests/api/client.test.ts` และ `useWaking.test.tsx` ถูกแก้เป็นข้อความใหม่แล้วระหว่างที่ผมตรวจ แต่โค้ดยังไม่ตาม จึงน่าจะกำลังทำอยู่
- ผมไม่ได้รัน test ของ frontend และไม่นับเป็น 🔴 เพราะอยู่นอกขอบเขต **แต่ถ้า commit SPEC โดยไม่มีโค้ดส่วนนี้ SPEC จะไม่ตรงกับโค้ด**

## ไล่ทีละจุด: backend

| จุด | ผล | หลักฐาน |
|---|---|---|
| keep-alive 120 วินาที, headersTimeout 125 วินาที | ตรงกับที่ comment อ้าง · SPEC ไม่ได้กำหนด | หน้า Render ที่อ้างบอกว่า proxy ถือ connection ได้ถึง 75 วินาที และแนะนำ 120 วินาที · `http-server.ts:3-11` |
| ปิด server เมื่อได้ SIGTERM | ไม่พบข้อผิดพลาดจากการอ่าน · SPEC ไม่ได้กำหนด | ตั้ง handler ก่อนขั้นเริ่มที่ช้า, ปิด HTTP ก่อนฐานข้อมูล, รวมแล้วสั้นกว่า 10 วินาทีของ Docker · `server.ts:10-12,27-31` |
| เวลาเป็น UTC (SPEC หัวข้อ 5) | ตรง ยกเว้น 🟡 1 | adapter ตัด offset ทิ้งทั้งตอนส่งและตอนอ่านจริง การบังคับ UTC จึงจำเป็น |
| URL ปกติ, `sslmode`, `options=endpoint=…`, `options` ว่าง, TimeZone อื่นใน `options`, `socket:`, path ของ socket, รหัสผ่านที่ encode | ตรง | ทุกแบบได้ `-c TimeZone=UTC` เป็นตัวสุดท้าย และค่าอื่นไม่หาย |
| `global-setup.ts` คืนค่า timezone | ตรง | ล้างค่าที่ค้างจากการหยุด test กลางคัน และไฟล์ test รันทีละไฟล์ (`vitest.config.ts`) |

**test พิสูจน์พฤติกรรมจริงหรือไม่:** จริง ยกเว้นช่องว่างใน 🟡 2
- `prisma.test.ts` เปลี่ยน timezone ของฐานข้อมูลจริง และตรวจการเขียนกับการอ่านแยกกัน ข้อผิดสองฝั่งจึงหักล้างกันไม่ได้
- `http-server.test.ts` ใช้ socket จริง ถ้า `closeServer` ต้องรอครบ 8 วินาที test จะ fail เพราะเกินเวลา 5 วินาทีของ Vitest แต่จะใช้ไม่ได้ถ้าวันหลังตั้ง `testTimeout` เกิน 8 วินาที
- ผมไม่ได้ลองลบโค้ดเพื่อดู test fail เพราะห้ามแก้ไฟล์ ข้อนี้สรุปจากการอ่าน

## ไล่ทีละจุด: เอกสาร

| จุด | ผล | หลักฐาน |
|---|---|---|
| README: นัดย้อนหลังไม่ได้ | ตรง | R2 `docs/SPEC.md:318` |
| README: Sign up บอกว่าอีเมลมีบัญชีแล้ว แต่ Login ไม่บอก | ตรง | `backend/src/modules/auth/service.ts` ตอบ 401 เหมือนกัน และเทียบ hash แม้ไม่พบอีเมล |
| README: ปลอม IP ได้เมื่อเรียก backend ตรง | ตรงกับ SPEC หัวข้อ 9 | ไม่ได้ทดสอบจริง |
| README: ผลของผู้สมัคร | **ไม่ตรง** | 🔴 1 |
| SPEC 13 กับ README "What's next" | ตรง | ครบทั้ง 11 รายการ (ข้อ 1 และ 2 รวมเป็นแถวเดียวใน README) |
| SPEC: ย้ายการอ้าง My Calendar ไปหัวข้อ 4.9 | ตรง | ไม่เหลือการอ้าง "หัวข้อ 13 ข้อ 11" |
| SPEC 4.7: โหลดรายชื่อซ้ำไม่สำเร็จ | ตรงกับโค้ดที่กำลังแก้ | `frontend/src/pages/TeamPage.tsx` |
| SPEC: หน้า Not Found ตัดคำว่าผู้สมัครที่ถูกลบ | ตรง | ไม่มี endpoint ลบผู้สมัคร |
| SPEC 6: โครงสร้าง `docs/` | ตรง | มีทุกโฟลเดอร์ที่ระบุ |
| คู่มือ: ‹ Prev / Next › / "Page 1 of 2" | ตรง (บนมือถือเป็น "1 of 2") | `frontend/src/features/meetings/Pager.tsx:15-19` |
| คู่มือ: Cancelled ไม่พบใน Upcoming | ตรง | SPEC 4.2 |
| คู่มือ: ข้อความเวลาทับซ้อนระบุชื่อ | ตรง | `backend/src/modules/meetings/service.ts:351,365` |
| คู่มือ: เลิกอ้างหัวข้อ "Notes of others" | ตรง | เป็นชื่อสำหรับ screen reader เท่านั้น `InterviewNotes.tsx:75` |
| อังกฤษกับไทย | ตรงกันทุกจุดที่เปลี่ยน | อ่านเทียบทั้งสองไฟล์ |
| ลิงก์และ anchor ใน README, SPEC, คู่มือ 2 ภาษา, `backend/README.md` | ไม่มีลิงก์เสีย | ตรวจด้วยสคริปต์ เฉพาะลิงก์ภายใน repo |
| `CLAUDE.md`: ห้ามใส่ path เต็มของเครื่อง | สอดคล้องกันทั้ง 3 จุด | ไม่พบ path จริงของเครื่องใน README, คู่มือ, SPEC, LEAD |

## ตรวจไม่ได้

- **ผลบน Render จริง** (502 หายหรือไม่, SIGTERM ตอน deploy): ห้ามเรียกเว็บที่ deploy
- **SIGTERM กับ process จริงใน container:** ห้ามเปิดปิด container จึงยืนยันได้แค่ระดับฟังก์ชันและการอ่านโค้ด
- **Neon รับ `-c TimeZone=UTC` หรือไม่:** เอกสาร PgBouncer และ Neon ระบุว่ารองรับ timezone แม้ต่อแบบ pooled แต่ไม่ได้ลองกับของจริง ควรดู log ครั้งแรกหลัง deploy เพราะตอนนี้ส่งค่านี้ทุก connection
- **การเทียบ keep-alive และการปิด server กับ SPEC:** SPEC ไม่มีข้อกำหนดเรื่องนี้ จึงตัดสินได้แค่ว่าทำงานตามที่ comment บอกหรือไม่
- **ไฟล์ PDF ใหม่ใน `docs/` และภาพหน้าจอในคู่มือ:** ไม่ได้เปิดดูว่าตรงกับเนื้อหาล่าสุดหรือไม่

## การดำเนินการ (Lead)

| ข้อ | ผล | เหตุผล |
|---|---|---|
| 🔴1 README บอกว่า Interviewer ไม่เห็น outcome | แก้แล้ว | Lead ยืนยันในโค้ดว่า API ส่ง `outcome` ให้ทุก role ตาม contract และมีเฉพาะหน้า Candidate Summary ที่ซ่อน ประโยคใหม่ใน README บอกตามนั้น |
| 🟡1 URL แบบ unix socket ที่มี user และ `options` ไม่ได้ UTC | ไม่แก้ | Compose, CI และ Neon ไม่ได้ใช้ URL แบบนี้ |
| 🟡2 ไม่มี test คุมว่า `server.ts` เรียกฟังก์ชันใหม่ | ไม่แก้ | `server.ts` เปิด port และรัน migration ทันทีที่ import การเขียน test ต้องเปิด process แยก ไม่คุ้มก่อนส่ง ยืนยันด้วย Docker image จริงแล้วในรอบของ backend |
| 🟡3 comment ของ `closeServer` ไม่ตรง | แก้แล้ว | แก้เฉพาะ comment ไม่เปลี่ยนพฤติกรรม |
| 🟡4 README อ้างรายงาน E2E ที่ `3a518d4` | แก้หลัง commit | ผู้ใช้อนุมัติให้รัน E2E ใหม่แล้ว รายงานและเลข commit จะเปลี่ยนพร้อมกัน |
| ต้องตามให้จบ: ข้อความใน SPEC 10 | แก้แล้ว | `errorMessage` คืน "We couldn't reach the server. Please try again." ทุกที่ที่ส่งข้อมูลและหลังเลิกลองแล้ว มี test ที่เห็น fail ก่อนแก้ |
