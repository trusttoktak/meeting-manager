# Audit ชั้น 2: ติดตั้งจาก clone ใหม่ตาม README

- วันที่: 19 ธ.ค. 2026 (02:24–02:52 เวลาเครื่อง) · ผู้เปิดผู้ตรวจ: Lead · ผู้ตรวจ: subagent ใหม่ ไม่เคยเห็นบทสนทนา
- สิ่งที่ตรวจ: `git clone` จาก GitHub (main = `a3951b7`) ลงโฟลเดอร์ว่าง แล้วทำตาม `README.md`, `frontend/README.md` และ `backend/README.md` ทีละขั้น รวมถึงเปิดเว็บที่ deploy แล้วแบบดูอย่างเดียว
- ก่อนตรวจ Lead ปิด project `meeting-manager` ในเครื่อง (สำรองฐานข้อมูลไว้ก่อน) ให้พอร์ต 8080, 5433, 3000 และ 5173 ว่าง หลังตรวจคืนฐานข้อมูลแล้ว
- prompt: ตามกติกาใน `CLAUDE.md` หัวข้อ "ชั้น 2 ต้องรวมการตรวจการติดตั้ง" ห้ามรัน `npm run test:e2e` และห้ามเขียนข้อมูลบนเว็บที่ deploy แล้ว

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลการตรวจการติดตั้ง (คนนอก, clone ใหม่ commit `a3951b7`)

**สรุป:** ในเครื่องใช้ได้ครบทุกทาง ทำตาม README หลัก, `backend/README.md` และ `frontend/README.md` แล้วรันได้ เปิดเว็บได้ login ได้ทุก role และฟีเจอร์หลักทำงานตามที่เขียน ส่วน**เว็บที่ deploy แล้วใช้ไม่ได้** ทุก `/api/*` ตอบ 502 นานกว่า 12 นาที จึง login ไม่ได้ เจอ 🔴 1 ข้อ, 🟡 4 ข้อ ใช้เวลารวมประมาณ 28 นาที (02:24–02:52)

### แต่ละขั้น

**1. Clone** (2 วินาที): `git clone https://github.com/trusttoktak/meeting-manager.git .` ลง `D:\tmp\mm-install` ได้ commit `a3951b7`

**2. README หลัก "Run it locally"** (ประมาณ 8 นาที)
- `docker compose up --build`: ขึ้นครบใน 14 วินาที เพราะเครื่องนี้มี build cache อยู่แล้ว เครื่องใหม่จะนานกว่านี้แต่วัดไม่ได้เพราะห้ามลบ cache พอร์ต 8080, 5433, 3000 และ 5173 ว่างก่อนเริ่ม จึงไม่มีพอร์ตชน
- ระหว่างทางผมสลับเป็น `up -d` เพราะคำสั่งแบบ foreground ของผมมี timeout ของตัวเอง ไม่ใช่ปัญหาของเอกสาร
- `http://localhost:8080` ได้ 200 และ `/api/health` ได้ `{"status":"ok"}`
- ข้อมูลตัวอย่างตรงกับ backend/README:76 คือ 10 candidates, 25 meetings, 5 users (นับจาก psql)
- Login ผ่าน UI:
  - recruiter เข้าได้ทุกหน้า: Meetings, History, Team, My Calendar, Schedule Meeting, Candidate และ Edit
  - dan, mia, ploy เข้าได้ ไม่มีลิงก์ Team และเปิด `/team` หรือ `/meetings/new` แล้วถูกส่งกลับหน้าแรก
  - nok ถูกปฏิเสธ (403) ขึ้นข้อความ "Your account is waiting for approval." ตรงกับ README:18
- ฟีเจอร์ที่ลองแล้วผ่านทั้งหมด:
  - จองนัดผู้สมัครใหม่
  - ฟอร์มแสดงว่า Dan "Busy" ก่อนบันทึก และ API ตอบ 409 `INTERVIEWER_OVERLAP`
  - แก้เวลาจบ แล้ว Activity บันทึกการเปลี่ยน
  - ดาวน์โหลด `meeting.ics` (เวลาเป็น UTC ถูกต้อง)
  - Cancel (นัดย้ายไป History เป็น Cancelled) และ Delete
  - Dan ให้ feedback 4/5 บนนัดที่จบแล้ว
  - บันทึก interview notes, ค้นหาใน History (ค่าค้นหาอยู่ใน URL), หน้าละ 10 นัด
  - Sign up ได้หน้า "Waiting for approval" และ login ถูกปฏิเสธ
  - Approve nok แล้ว nok login ได้
  - Outcome Passed แล้วจองนัดเพิ่มได้ 409 `CANDIDATE_CLOSED`
  - Dark theme และ Logout (หลัง logout เปิด `/team` ถูกส่งไป `/login`)

**3. frontend/README** (ประมาณ 4 นาที)
- `npm ci`: 32 วินาที, 0 vulnerabilities
- `npm run dev:mock`: พร้อมใน 1.3 วินาที ทั้ง 5 บัญชีทำงานเหมือนของจริง (nok ได้ 403)
- `npm run dev`: ต่อ backend ที่พอร์ต 3000 จากขั้นที่ 4 ได้ login และเปิดหน้าต่าง ๆ ได้
- Scripts ผ่านทุกตัว:

| คำสั่ง | ผล | เวลา |
|---|---|---|
| `npm run typecheck` | ผ่าน | 5s |
| `npm run lint` | ผ่าน | 9s |
| `npm test` | 675/675 | 99s |
| `npm run build` | ผ่าน | 4s |

- `api:types`: ผมสั่งให้เขียนผลไปไฟล์ชั่วคราวแทน เพื่อไม่ให้แก้ repo ผลตรงกับ `src/api/schema.d.ts` ทุกตัวอักษร
- คำสั่ง "Check without Docker Compose": `npx vitest run tests/e2e/` ได้ 93/93 และ `npx playwright test --list` ได้ 17 tests ใน 6 ไฟล์
- ขั้นตอน E2E ข้อ 1–4 ครบและตรงกับโค้ด: ไฟล์ `.env.e2e`, คำเตือนเรื่องเครื่องหมายคำพูด, `E2E_CHANNEL`, จำกัดให้รันเฉพาะ localhost และเช็ก header ว่าเป็น nginx ชื่อที่เอกสารอ้าง (`step`, `ROLE_NOTE`, `SPEC_NOTE`, `FULL_RUN`, `LAYOUT_PAGES`, `NOT_TESTED`, `reportSheets`, `cases`) มีอยู่จริงทุกตัว ไม่ได้รัน `test:e2e` ตามที่สั่ง

**4. backend/README** (ประมาณ 3 นาที)
- `docker compose -f ../docker-compose.yml up -d db`, `cp .env.example .env`, `npm ci` (18 วินาที)
  - คำเตือนตอนติดตั้งตรงกับ README:30 (install scripts ของ argon2, esbuild, Prisma)
  - `npm audit` รายงาน 3 high ตรงกับ README:141
- `npm run dev`: ขึ้นใน 5 วินาที `curl /api/health` ได้ `{"status":"ok"}` และ seed บนฐานข้อมูลใหม่ได้ 10/25/5
- ผ่านทุกตัว:

| คำสั่ง | ผล | เวลา |
|---|---|---|
| `typecheck` | ผ่าน | 2s |
| `lint` | ผ่าน | 3s |
| `build` | ผ่าน | 2s |
| `npm test` | 389/389 | 25s |
| `db:deploy` | ผ่าน | 19s |
| `db:seed` | รันซ้ำแล้วไม่มีข้อมูลซ้ำ | 3s |

- หลังรันทุกอย่าง `git status` ยังว่าง

**5. Live demo** (ประมาณ 12 นาที, ไม่ผ่าน)
- หน้า `/` ได้ 200 แต่ `/api/health` และ `/api/auth/me` ตอบ **502 ภายใน 0.1 วินาทีทุกครั้ง** ตั้งแต่ 02:39 ถึง 02:51 (poll ทุก 15 วินาที)
- Response มี header `x-render-routing: no-deploy` และหน้า Render เขียนว่า "This service is currently unavailable"
- ในเบราว์เซอร์ลอง 2 รอบ ได้ผลเหมือนกัน: ขึ้น "Waking up the server…" แล้วหลังประมาณ 103 วินาทีเปลี่ยนเป็น "Couldn't load the page – Check your connection and try again" ไม่มีฟอร์ม login ให้กด
- จึง login บัญชีไหนก็ไม่ได้ และไม่ได้ทำอะไรที่เขียนข้อมูลบนเว็บนี้

### จุดที่เอกสารไม่ตรงกับของจริง

🔴 **1. เว็บ Live demo ใช้ไม่ได้**
- README.md:5-6 (เขียนซ้ำใน docs/USER_GUIDE.md:30 และ docs/USER_GUIDE.th.md:30) บอกว่า server หลับ รอประมาณหนึ่งนาที แล้วหน้าจะลองใหม่เองจนใช้ได้
- ของจริง: 502 ต่อเนื่องเกิน 12 นาที และ header `no-deploy` ชี้ว่า backend บน Render ไม่มี deploy ที่รันอยู่เลย ไม่ใช่แค่หลับ (ยืนยันจากข้างนอกไม่ได้ และ repo ไม่มีที่อยู่ของ backend โดยตรง)
- ผลกระทบ: คนตรวจงานที่กดลิงก์ Live demo จะเห็นแค่หน้า error และ login ไม่ได้เลย

🟡 **1. ข้อความตอนรอ server ตื่นเกินจริง**
- README.md:6 บอกว่าหน้า "retries by itself" แต่จริง ๆ หยุดลองหลังประมาณ 100 วินาที (`frontend/src/api/queryClient.ts:10-11` ลองซ้ำทุก 5 วินาทีตามจำนวนครั้งที่กำหนด)
- จากนั้นขึ้นข้อความว่าให้เช็กการเชื่อมต่อของผู้ใช้
- กรณีที่พัง: ถ้า server ใช้เวลาตื่นเกิน 100 วินาที คนตรวจจะคิดว่าเน็ตตัวเองมีปัญหา และไม่รู้ว่าต้องกด "Try again"

🟡 **2. README.md:34 บอกว่า "To work on one side without Docker" แต่ฝั่ง backend ยังต้องใช้ Docker**
- backend/README.md:9,16 ยังต้องใช้ Docker สำหรับ PostgreSQL และไม่ได้บอกวิธีใช้ PostgreSQL 18 ของตัวเอง (เช่น แก้ `DATABASE_URL`)
- กรณีที่พัง: คนที่ไม่มี Docker ทำตามต่อไม่ได้

🟡 **3. frontend/README.md:8 บอกว่า "Node.js 22.22.2, 24.15.0 or later" แต่ `package.json` จำกัดไว้ที่ `^22.22.2 || ^24.15.0 || >=26`**
- Node 25 จึงไม่อยู่ในช่วงที่รองรับ
- กรณีที่พัง: คนที่ใช้ Node 25 จะได้คำเตือน EBADENGINE

🟡 **4. frontend/README.md:22 บอกว่ารหัสของ mock อยู่ใน `src/mocks/db.ts`**
- ต้องเปิดโค้ดดูเอง ทั้งที่เป็นรหัสเดียวกับ `Interview#2026` ที่ README หลักเผยแพร่ไว้แล้ว เขียนบอกตรง ๆ ได้เลย

นอกจาก 5 ข้อนี้ ไม่พบคำสั่งผิด ขั้นตอนขาด ลิงก์เสีย (ไล่ลิงก์ภายในของ README ทั้ง 3 ไฟล์ครบทุกลิงก์แล้ว) หรือจำนวนที่ไม่ตรง

### ข้อจำกัดของการตรวจ
- เวลา build บนเครื่องใหม่ไม่ได้วัด เพราะมี build cache อยู่แล้ว
- ตอน grep หา URL ของ backend มีบางบรรทัดจากไฟล์ใน `audits/` ติดมาในผลลัพธ์ ผมไม่ได้เปิดไฟล์เหล่านั้น และไม่ได้ใช้เนื้อหาในการตัดสิน

### เก็บกวาดแล้ว
- รัน `docker compose down -v` ในโฟลเดอร์ clone แล้ว container, volume `meeting-manager_db-data` และ network ของ `meeting-manager` ไม่เหลือ
- Process ที่ผมเปิดหยุดด้วย PID ของมันเองครบ:
  - 74512 คือ `docker compose up` ที่ค้างอยู่
  - 9160 คือ Vite mock
  - 45200 คือ Vite dev
  - 46232 และ 9396 คือ backend `tsx watch`
- พอร์ต 8080, 5433, 3000, 5173 ว่างแล้ว และไม่มี Chrome headless ค้าง
- `mm-verify-*` ไม่ได้แตะและยังรันอยู่
- ที่ยังเหลือโดยตั้งใจ: image `meeting-manager-backend` และ `meeting-manager-frontend` (ห้ามลบ image) และในโฟลเดอร์ clone มี `node_modules`, `backend/.env`, `dist` ซึ่งเกิดจากการทำตามเอกสาร ไม่อยู่ใน git และ `git status` ยังว่าง

### ไฟล์หลักฐานใน `D:\tmp\mm-install-scripts\`
- ภาพหน้าจอทั้งหมด 66 ภาพอยู่ใน `shots\` ภาพเด่น:
  - `shots\local-recruiter-home.png`
  - `shots\F-01-nok-refused.png`
  - `shots\F-15-dark.png`
  - `shots\M-rec-0.png`
  - `shots\W-01.png` (live ตอนขึ้น "Waking up")
  - `shots\W-final.png` (live ตอนขึ้น "Couldn't load the page")
- Log:
  - `flows.log`
  - `fe-checks.log`
  - `be-checks.log`
  - `compose-up.log`
  - `live-502-headers.txt`

## การจัดการของ Lead

| ข้อ | ผล | เหตุผล |
|---|---|---|
| 🔴1 เว็บ Live demo ใช้ไม่ได้ | แก้แล้ว 19 ธ.ค. 06:48 | Lead ยืนยันตอนตรวจ: backend `meeting-manager-api` ตอบ 502 พร้อม `x-render-routing: no-deploy` ตลอด 02:23–02:52 และ Static Site ยังเป็น bundle เก่าหลัง CI ของ `a3951b7` ผ่าน ผู้ใช้จึงสั่ง deploy ใหม่จาก dashboard ของ Render หลังจากนั้น Lead ตรวจผ่าน API ว่าทั้งสองบริการเป็นโค้ดใหม่ บัญชีตัวอย่าง 4 บัญชี login ได้ และ `nok` ได้ 403 ตาม spec ช่วงที่ backend ล่มตรงกับเหตุขัดข้องที่ Render ประกาศเอง "Free services not spinning up and delayed deploys for new free services" (00:31–04:48 เวลาเครื่อง) ส่วนการไม่ deploy เองหลัง CI ผ่านน่าจะมาจากเหตุเดียวกันแต่ยังไม่ยืนยัน ส่วนเอกสารไม่ต้องแก้เพราะข้อความใน README ถูกต้องแล้ว |
| 🟡1 ข้อความตอนรอ server ตื่น | แก้แล้ว รอ commit | README และคู่มือสองภาษาบอกว่าลองใหม่ราวหนึ่งนาทีครึ่ง แล้วให้กด Try again |
| 🟡2 "without Docker" | แก้แล้ว รอ commit | README บอกว่าแต่ละฝั่งรันนอก Docker Compose ได้ และ backend ยังต้องใช้ PostgreSQL 18 ซึ่ง README ของ backend รันใน Docker |
| 🟡3 รุ่น Node ของ frontend | แก้แล้ว รอ commit | เขียนตรงกับ `engines`: 22 (22.22.2 ขึ้นไป), 24 (24.15.0 ขึ้นไป) หรือ 26 ขึ้นไป |
| 🟡4 รหัสของ mock | แก้แล้ว รอ commit | บอกรหัส `Interview#2026` ตรง ๆ ซึ่งเผยแพร่ใน README หลักอยู่แล้ว |

การแก้ทั้ง 4 ข้อเป็นเอกสารล้วน จึงไม่ได้เปิดผู้ตรวจรอบใหม่ การตรวจการติดตั้งซ้ำจะทำวันที่ 22 ธ.ค. หลังแก้ Render
