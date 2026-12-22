# Audit 2026-12-22: ตรวจการติดตั้งจาก clone ใหม่

- **ชั้น:** 2 (Lead) · ตรวจการติดตั้งตาม `CLAUDE.md`
- **ที่ตรวจ:** clone `https://github.com/trusttoktak/meeting-manager` (main @ `6f59bf9`) ลงโฟลเดอร์ว่าง แล้วทำตาม `README.md`, `frontend/README.md` และ `backend/README.md` ทีละขั้น รวมถึงเปิดเว็บที่ deploy แล้ว (login และดูเท่านั้น)
- **ก่อนตรวจ:** Lead สำรองแล้วถอด stack `meeting-manager` ในเครื่อง พอร์ต 8080, 5173, 3000 และ 5433 ว่าง และหลังตรวจกู้ฐานข้อมูลทดสอบคืนแล้ว
- **ผู้ตรวจ:** subagent ใหม่ 1 ตัว (ไม่ใช่ fork) ไม่เคยเห็นบทสนทนาหรือโค้ดมาก่อน
- **รอบ:** 1

## ผลของผู้ตรวจ (คำต่อคำ)

## รายงานตรวจการติดตั้ง: clone `trusttoktak/meeting-manager` (main @ `6f59bf9`) ลงโฟลเดอร์ว่าง แล้วทำตามเอกสาร

**ผลรวม:** ทำตามเอกสารทุกฉบับแล้วรันได้จริงทุกขั้น เปิดเว็บได้ในเครื่องทั้ง 3 แบบ (Docker Compose, `dev:mock`, `dev` + backend) และเว็บ deploy ก็เปิดได้ Login ได้ทุกบัญชีตาม README ส่วน `nok` ถูกปฏิเสธตามที่เขียนไว้ ฟีเจอร์หลักใช้ได้หมด
**ไม่พบ 🔴** มี 🟡 3 ข้อ เป็นข้อความหรือตัวเลขในเอกสารที่ไม่ตรงกับของจริง

---

### 1. Clone
- `git clone https://github.com/trusttoktak/meeting-manager` ใช้เวลา 3.6 s ได้ HEAD = `6f59bf9` ก่อนเริ่มเช็กแล้วว่าพอร์ต 8080, 5173, 3000 และ 5433 ว่างทั้งหมด

### 2. README.md ส่วน "Run it locally" (http://localhost:8080)
- `docker compose up --build`: build ใช้ cache ของเครื่อง ตั้งแต่สั่งจน frontend healthy ใช้ราว 16 s ตอนท้ายจึงลองอีกรอบแบบไม่ใช้ cache คือ `docker compose build --no-cache` ใช้ 50 s แล้ว `up -d --wait` อีก 10 s ผ่านทั้งคู่ (base image มีในเครื่องอยู่แล้ว เครื่องใหม่ต้องดาวน์โหลดเพิ่ม)
- `/api/health` ตอบ `{"status":"ok"}` และ `/api/auth/me` ตอบ `{"user":null,"permissions":[]}` ตรงกับ backend/README
- **Login ทุกบัญชี (Playwright + Chrome):**
  - `recruiter` เข้า `/?mine=false` เห็น Team (1)
  - `dan`, `mia`, `ploy` เข้า `/?mine=true` และไม่เห็น Team กับ Schedule Meeting
  - `nok` ค้างที่ `/login` ขึ้นข้อความ "Your account is waiting for approval." (API ตอบ 403) ตรงกับ README:18
- **Recruiter ใช้ได้ทุกข้อต่อไปนี้:**
  - เปลี่ยนหน้า ("Page 1 of 2" → `page=2`) และแท็บ History ที่หัวข้อเป็น "Meeting History" มีป้าย Ended
  - ค้นหา และ filter สถานะ ค่าอยู่ใน URL แม้ reload แล้วก็ยังอยู่
  - จองนัดให้ผู้สมัครใหม่ ขึ้น "Meeting booked" แล้วพาไปหน้าผู้สมัคร
  - ดาวน์โหลด `.ics` ได้ `meeting.ics` เป็น `BEGIN:VCALENDAR` และเวลา DTSTART เป็น UTC ถูกต้อง
  - แก้นัด ขึ้น "Changes saved" และ Activity บันทึกการเปลี่ยนชื่อและสถานะ
  - ยกเลิกนัด ขึ้นกล่อง "Cancel this meeting?" แล้ว "Meeting cancelled" นัดย้ายไป History
  - ลบนัด ขึ้นกล่อง "Delete this meeting?" แล้ว "Meeting deleted" History กลับเป็น (0)
  - จองนัดชนเวลา: Mia และ Ploy ขึ้น Busy และบันทึกไม่ได้ เพราะ "Alice already has a meeting at this time."
  - บันทึก notes ขึ้น "Last saved …"
  - Outcome มีตัวเลือก In progress / Passed / Rejected
  - หน้า Team กด Approve Nok ได้ ("Account approved") แล้ว Nok login ได้
  - My Calendar และหน้า Not found ("Page not found" พร้อมปุ่ม Back to Dashboard) ใช้ได้
  - ที่ 360px ธีมมืด ไม่มี scroll แนวนอน (scrollWidth = 360)
- **Dan:** ให้ feedback กับนัดของตัวเองที่เริ่มไปแล้วได้ ขึ้น "Feedback saved" และแสดง "4 / 5" ส่วนที่ไม่มีสิทธิ์ถูกกันไว้ครบ:
  - เปิด `/meetings/new` หรือ `/team` แล้วถูกพากลับ dashboard
  - API `POST /api/meetings` และ `GET /api/users` ตอบ 403
  - Logout แล้ว `me` เป็น null
- **ข้อมูลอยู่รอดตามที่เขียน:** สั่ง `docker compose down` (ไม่มี `-v`) แล้ว `up -d --wait` (13 s) ข้อมูลที่สร้างไว้ยังอยู่ และ Nok กลับเป็นรออนุมัติ (login ตอบ 403) ตรงกับ README:30 และ backend/README:76

### 3. frontend/README.md
- `npm ci` ใช้ 40 s ไม่มีช่องโหว่
- `npm run typecheck` ผ่าน (40 s), `npm run lint` ผ่าน (39 s)
- `npm test` ผ่าน 41 ไฟล์ 750 test (166 s)
- `npm run build` ผ่าน (46 s) มีแค่คำเตือนว่า chunk ใหญ่เกิน 500 kB
- `npm run api:types` ไม่ได้รันแบบเขียนทับในโฟลเดอร์ repo แต่ให้ `openapi-typescript` เขียนผลไปไว้นอก repo แล้วเทียบ ได้ไฟล์เหมือน `src/api/schema.d.ts` ทุกตัวอักษร
- `npm run dev:mock` พร้อมใน 1 s ทุกบัญชี login ได้เหมือน backend จริง (nok ถูกปฏิเสธ) และ flow จอง→แก้→.ics→ยกเลิก→ลบ ผ่านครบ
- "Check without Docker Compose":
  - `npx vitest run tests/e2e/` ผ่าน 11 ไฟล์ 93 test (89 s)
  - `npx playwright test --list` ได้ "17 tests in 6 files" (2 s)
- E2E เต็มบน stack ในเครื่อง (`E2E_PASSWORD` กับ `E2E_CHANNEL=chrome` ตั้งผ่าน env ไม่ได้สร้าง `.env.e2e`): `npm run test:e2e` ผ่าน 17/17 ใช้ 4.7 นาที รายงาน `test-results/e2e/e2e-report-2026-12-22-1246.xlsx` Summary บอก Passed, 37 steps, 66 layout, Commit `6f59bf9`
- `npm run dev` ที่ต่อกับ backend ในขั้นที่ 4: ทุกบัญชี login ได้ และ flow จองถึงลบผ่านครบผ่าน proxy

### 4. backend/README.md (ตัวแอปไม่ใช้ Docker)
- เริ่มจาก `docker compose down -v` เพื่อให้เหมือนเครื่องใหม่
- `docker compose -f ../docker-compose.yml up -d db` ใช้ 2 s
- `cp .env.example .env` (git ignore อยู่ `git status` จึงยังสะอาด)
- `npm ci` ใช้ 32 s มีคำเตือน install scripts ของ argon2, esbuild และ Prisma ตรงกับ README:30 แต่บอก "4 high severity vulnerabilities" (ดู 🟡 ข้อ 1)
- `npm run dev` ขึ้น "Server is listening" หลังสั่งราว 27 s และ `curl http://localhost:3000/api/health` ตอบ `{"status":"ok"}`
- ฐานข้อมูลมี 10 candidates, 25 meetings และ 5 users ตรงกับ README:76
- cookie เป็น `HttpOnly`, `Max-Age=28800` และ error มีรูปแบบตรงกับ README:95
- `npm run db:deploy` ตอบ "No pending migrations" และ `npm run db:seed` รันซ้ำแล้วข้อมูลไม่ซ้ำ (7 s)
- `typecheck` ผ่าน (8 s), `lint` ผ่าน (22 s)
- `npm test` ผ่าน 25 ไฟล์ 399 test (37 s)
- `build` ผ่าน (2 s)
- `npm start` โดยไม่ตั้ง env หยุดทันที บอกชื่อ `DATABASE_URL`, `JWT_SECRET` และ `SEED_USER_PASSWORD` ว่าขาด โดยไม่แสดงค่า ตรงกับ README:62

### 5. เว็บที่ deploy แล้ว (ดูอย่างเดียว)
- `curl /api/health` ครั้งแรกได้ 502 ทันที (server หลับ) ครั้งถัดไปได้ 200 หลังรอ 32 s
- ใช้ Playwright login ทั้ง 5 บัญชี แล้วเปิดแค่หน้าที่ดูได้ คือ Dashboard, History, หน้าผู้สมัคร, My Calendar, Team และฟอร์มจอง (recruiter เปิดดูเท่านั้น ไม่กดบันทึก) และ Not found
  - ทุกหน้าแสดงผลปกติ
  - `nok` ขึ้น "Your account is waiting for approval."
  - ไม่ได้สร้าง แก้ ยกเลิก ลบ หรืออนุมัติอะไร และไม่ได้รัน E2E กับเว็บนี้

### 6. รายงาน E2E ใน `docs/e2e/`
- Summary ของ `docs/e2e/e2e-report-2026-12-22-1150.xlsx` บอก Commit `84f9545` และ Passed (17 paths, 37 steps, 66 layout, 23 not tested) ตรงกับ README.md:93 และ :139 แต่ละชีตนับได้ตรงกับ Summary
- `git log 84f9545..HEAD` มี commit เดียวคือ `6f59bf9 docs: …`
- `git diff --stat 84f9545 HEAD` เปลี่ยนแค่ `README.md` (2 บรรทัด) และเปลี่ยนชื่อไฟล์ xlsx จึงเปลี่ยนแค่เอกสารจริง
- GitHub check runs ของ HEAD: stack, backend และ frontend ผ่านทั้งหมด

---

### จุดที่เอกสารไม่ตรงกับของจริง

**🔴 ต้องแก้:** ไม่พบ

**🟡 ควรปรับ**
1. **จำนวนผลจาก `npm audit` ไม่ตรง** (README.md:106, backend/README.md:141)
   - เอกสารบอก "3 high findings… All come from `effect`"
   - วันนี้ `npm ci` และ `npm audit` ใน backend บอก **4 high** ข้อที่เพิ่มมาคือ `mysql2 <=3.24.6` (GHSA-f763-mv98-7rv9) ซึ่งมากับ `prisma` ไม่ใช่ `effect`
   - กรณีที่ทำให้พัง: คนตรวจงานเห็นตัวเลขไม่ตรงทันทีหลัง `npm ci` และคำว่า "All come from effect" ก็ไม่จริงแล้ว
2. **จำนวนคนรออนุมัติใน USER_GUIDE ไม่ตรง** (docs/USER_GUIDE.md:225, docs/USER_GUIDE.th.md:225)
   - เอกสารบอก "**Team (2)** with the demo data, where Nok is already waiting"
   - ของจริงขึ้น **Team (1)** และ "Waiting for approval (1)" ทั้งบน Compose, dev:mock และเว็บ deploy ภาพ `docs/guide/08-team.png` ที่อยู่ใต้ข้อความนั้นเองก็เป็น Team (1)
   - กรณีที่ทำให้พัง: ผู้อ่านจะคิดว่าข้อมูลตัวอย่างขาดไปหนึ่งคน
3. **เวลา E2E สั้นกว่าจริง** (frontend/README.md:81)
   - เอกสารบอก "It takes 3 to 4 minutes"
   - รอบที่รันในเครื่องนี้ใช้ 4 นาที 41 วินาที (4.7m) และรายงานที่ commit ไว้เองก็บอก "Duration 4 min 54 s"
   - กรณีที่ทำให้พัง: คนที่รอเกิน 4 นาทีอาจคิดว่าค้างแล้วกดหยุด

### ยังไม่ได้ตรวจ / ข้อจำกัด
- ข้อความ "Waking up the server…" บนหน้าเว็บ (README:6) ไม่ได้เห็นในเบราว์เซอร์ เพราะ curl ปลุก server ไปก่อนที่ Playwright จะเปิด ที่เห็นมีแค่ 502 แล้วตามด้วย 200 ใน 32 s
- การตั้ง Auto-Deploy "After CI Checks Pass" บน Render ตรวจจากภายนอกไม่ได้ ที่เห็นคือ CI ของ HEAD ผ่าน
- เวลา build ที่วัดได้ยังไม่รวมการดาวน์โหลด base image ครั้งแรก

### เก็บกวาด
- สั่ง `docker compose down -v` ในโฟลเดอร์ clone แล้ว ไม่เหลือ container หรือ volume ของ `meeting-manager` และพอร์ต 8080, 5173, 3000, 5433 ว่าง
- หยุด process ที่เปิดเองครบแล้ว (dev:mock, dev, backend dev)
- ไม่ได้แตะ container `mm-verify-*` หรือตัวอื่น สถานะยังเหมือนตอนเริ่ม
- image `meeting-manager-backend` และ `meeting-manager-frontend` (`:latest`) ยังอยู่ในเครื่อง
- ในโฟลเดอร์ clone เหลือ `backend/.env` (สร้างตามขั้นใน README), `node_modules/`, `dist/` และ `frontend/test-results/` ทั้งหมด git ignore และ `git status` สะอาด
- ไม่ได้แก้ไฟล์ที่ track ไว้ ไม่ได้เปิด `audits/` หรือ `sessions/` และไม่ได้แตะโฟลเดอร์โปรเจกต์หลัก
- สคริปต์และภาพหลักฐานอยู่ใน `mm-install-scripts/r1222/` และ `mm-install-scripts/r1222/shots/` (นอก repo แยกจากไฟล์เก่าที่มีอยู่ก่อนในโฟลเดอร์นั้น) ภาพที่เปิดดูแล้วไม่ว่างและไม่ error เช่น `local-01-after-login-recruiter.png`, `local-01-after-login-nok.png`, `local-rec-26-activity-after-edit.png`, `local-rec2-10b-busy.png`, `local-rec2-20-team.png`, `local-rec2-50-phone-dark.png`, `local-dan-21-feedback-saved.png`, `local-dan-30-calendar.png`, `mock-rec-11-history.png`, `devreal-01-after-login-dan.png`, `live-recruiter-02-dashboard.png`, `live-dan-04-candidate.png` และ `live-recruiter-08-not-found.png`

## Lead: แก้แล้ว / ไม่แก้

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 `npm audit` 3 → 4 high | แก้แล้ว | Lead รัน `npm audit` เองแล้วได้ 4 high: `effect`, `@prisma/config`, `prisma` และ `mysql2` ทั้งหมดมาผ่าน Prisma CLI (`prisma` อยู่ใน dependencies) และทางแก้ที่ npm เสนอยังเป็น Prisma 6 อย่างเดียว · แก้ `README.md` และ `backend/README.md` ว่ามาจาก `effect` 3 ข้อ และ `mysql2` 1 ข้อ ซึ่ง Prisma CLI มีไว้สำหรับ MySQL ส่วนแอปนี้ใช้แค่ PostgreSQL |
| 🟡2 Team (2) ในคู่มือ | แก้แล้ว | ข้อมูลตัวอย่างมีคนรออนุมัติคนเดียวคือ Nok · แก้เป็น **Team (1)** ทั้ง `docs/USER_GUIDE.md` และ `docs/USER_GUIDE.th.md` ตรงกับภาพ `docs/guide/08-team.png` |
| 🟡3 เวลา E2E | แก้แล้ว | รอบของ Lead วันนี้ใช้ 4.9 นาที รอบของผู้ตรวจใช้ 4.7 นาที · แก้ `frontend/README.md` เป็น "about 5 minutes" |
| ตรวจไม่ได้: ข้อความ "Waking up the server…" | ไม่แก้ | ตรวจด้วย test ของ frontend แล้ว ผู้ตรวจไม่เห็นเพราะ curl ปลุก server ก่อน |
| ตรวจไม่ได้: Auto-Deploy บน Render | กำลังตรวจ | Lead พบว่าเว็บ frontend ที่ deploy ยังเป็น build เมื่อ 18 ธ.ค. 23:48 UTC แม้ CI ของ `6f59bf9` ผ่านแล้ว กำลังให้ผู้ใช้ดู Render dashboard ผลจะบันทึกในรอบถัดไปของงาน deploy |

ข้อที่แก้ทั้งหมดเป็นเอกสาร จึงไม่เปิดผู้ตรวจซ้ำ
