# Audit ชั้น 2 ส่วนเอกสาร: 2026-12-22

- ผู้ตรวจ: subagent ใหม่ (general-purpose) ไม่เคยเห็นบทสนทนา ไม่ได้รับผล audit รอบก่อน ทำงานบนสำเนาของ repo ที่ไม่มี `.git`, `node_modules`, ไฟล์ PDF และโฟลเดอร์ `audits/` อ่านโค้ดเป็นหลักฐานโดยไม่รัน test
- ขอบเขต: `docs/SPEC.md` ทั้งฉบับเทียบโจทย์ต้นฉบับ (.docx และฉบับข้อความ) และ `docs/openapi.yaml`, README 3 ไฟล์, คู่มือผู้ใช้สองภาษาพร้อมภาพใน `docs/guide/`, ภาพใน `docs/design/` และรายงานใน `docs/e2e/`
- สำเนาทำเมื่อ 08:10 จากไฟล์ในเครื่อง: `d792766` + SPEC 4.2, 4.4, 4.7, 10 และบรรทัดเรื่องรอ server ใน README และคู่มือที่ยังไม่ commit · โค้ด frontend เป็นฉบับระหว่างรอบ 4 ของงาน Try again (แก้เฉพาะเรื่อง focus)
- ไม่ได้แก้รายงาน เพราะไม่มี path เต็มของเครื่อง

## ผลของผู้ตรวจ (คำต่อคำ)

# ผลตรวจเอกสารทั้งชุด เทียบ SPEC, openapi และโค้ด

**สรุป:** พบ 🔴 1 ข้อ และ 🟡 8 ข้อ

- SPEC กับ `docs/openapi.yaml` ไม่ขัดกันในทุก endpoint, permission, status code, error code และตัวอย่าง JSON
- ข้อความบนจอและชื่อปุ่มใน README และ USER_GUIDE ทั้งสองภาษาตรงกับโค้ด วิธีที่ใช้: ดึงทุกข้อความในเครื่องหมายคำพูดและตัวหนาออกมา แล้วค้นใน `frontend/src` และ `backend/src` ข้อความบนจอพบในโค้ดครบทุกข้อ ส่วนที่ค้นไม่พบเป็นข้อความที่โค้ดประกอบขึ้นตอนรัน เช่น "Page 1 of 2" และ "Demo Recruiter changed the time: …" ซึ่งตรวจรูปแบบกับ `frontend/src/features/meetings/activity.ts:30-41`, `frontend/src/lib/dates.ts:9-54` และ `frontend/src/features/meetings/Pager.tsx:15-19` แล้วตรงกัน
- คำสั่ง พอร์ต และลิงก์ใน README ทั้งสามไฟล์ถูกต้อง

## 1. ไล่ SPEC ทีละหัวข้อ

| หัวข้อ | ผล | หลักฐาน |
|---|---|---|
| §1 ขอบเขต, D1–D14 เทียบโจทย์ | ตรง ยกเว้น 🟡-2 | D2 (Guest เป็น optional ในโจทย์): หน้า Login ไม่มีปุ่ม guest `frontend/src/pages/LoginPage.tsx:87` · D12: `backend/src/lib/password.ts:4-5` ตรงกับ pattern ใน openapi `RegisterInput` · D14: `frontend/src/components/Logo.tsx`, `frontend/public/favicon.svg` |
| §2 ความสอดคล้องกับโจทย์ | ตรง ยกเว้น 🟡-2, 🟡-3, 🟡-4 | ครอบคลุมทุกข้อของโจทย์และ wireframe ส่วนที่ทำต่างจาก wireframe (แท็บแทน section, โน้ตแยกตามผู้เขียน) มีเหตุผลกำกับ |
| §3 path และสิทธิ์ | ตรง | `frontend/src/routes.tsx:20-43`, `frontend/src/features/auth/RequirePermission.tsx:7` |
| §4.1–4.7 ข้อความบนจอ | ตรง ยกเว้น 🟡-1 | `DashboardPage.tsx:22-27`, `NoMeetings.tsx:21-38`, `MeetingForm.tsx:213,236-245`, `InterviewersField.tsx:48,73`, `EditMeetingPage.tsx:20`, `NewMeetingPage.tsx:21`, `MeetingDetails.tsx:102-118`, `MeetingDialogs.tsx:27-37`, `TeamPage.tsx:87,96,233-242`, `features/team/labels.ts:12-16`, `features/auth/rules.ts:19-22`, `SignUpPage.tsx:186-189`, `LeaveGuard.tsx:50-59`, `NotFoundPage.tsx:10-14` |
| §4.2 ข้อสุดท้าย (โหลดซ้ำไม่สำเร็จ) | ตรง | คำค้น, ตัวกรองหรือหน้าใหม่: `frontend/src/features/meetings/queries.ts:17-20` ใช้ข้อมูลเดิมเฉพาะระหว่างรอ ถ้าล้ม `DashboardPage.tsx:77-78` แสดง PageStatus แทนรายการ · โหลดซ้ำด้วยเงื่อนไขเดิม: `DashboardPage.tsx:127-136` คงรายการไว้และแสดงกล่องเตือน |
| §4.8 responsive | ตรง แต่หลักฐานเก่า (ดู 🔴) | ชีต Layout ในรายงาน e2e ผ่านครบ 66 จุด |
| §4.9 My Calendar | ตรง | `frontend/src/pages/CalendarPage.tsx:53-64`, `frontend/src/lib/dates.ts:21,44-48` |
| §5 R1–R14 และตารางสิทธิ์ | ตรง | test ทุกข้อมีรหัสกติกาในชื่อ เช่น R11 ที่ `backend/tests/modules/users/routes.test.ts:184` · ตารางสิทธิ์ใน `backend/src/lib/permissions.ts:3-28` ตรงกับ SPEC ทุกช่อง |
| §6 สถาปัตยกรรม | ตรง | `frontend/package.json:19-49`, `backend/package.json:22-46` (Prisma ล็อก 7.10.1, TypeScript 6.0.3) |
| §7 ข้อมูลตัวอย่าง | ตรง | `backend/src/seed.ts:6-12`: บัญชี 5 บัญชี, Nok เป็น PENDING · `backend/src/sample-data.ts:34-215`: ผู้สมัคร 10 คน นัดหมาย 25 นัด Carol PASSED, David REJECTED, Demo Recruiter เป็นผู้สัมภาษณ์ 4 นัด นัดไกลสุดอยู่วันที่ +40 |
| §8 API เทียบ openapi | ตรง | 45 วัน: `backend/src/modules/meetings/schema.ts:66-73` · activity 50 รายการ: `meetings/service.ts:95` · ค้นผู้สมัคร 10 คน: `candidates/service.ts:42` · ไฟล์ .ics: `meetings/routes.ts:54` · ข้อความใน details: `meetings/service.ts:350-365` |
| §9 ความปลอดภัย | ตรง | Argon2id: `backend/src/lib/password.ts:8` · cookie 8 ชม.: `lib/session.ts:6,34` · จำกัดจำนวนครั้ง: `middleware/rate-limit.ts:6-15` และ `modules/auth/routes.ts:16,20` · env: `lib/env.ts:6-18` |
| §10 CI และการรอ server ตื่น | ตรง | CI: `.github/workflows/ci.yml` · ลองใหม่เฉพาะ GET: `frontend/src/api/queryClient.ts:6-26` · เงื่อนไข waking: `frontend/src/api/errors.ts:62-67` · migration ไม่ลองซ้ำ: `backend/src/lib/database.ts:26-31` · รอฐานข้อมูล: `database.ts:13` · ส่วนที่เกี่ยวกับ Render และ Neon ตรวจไม่ได้ |
| §11 การแบ่งงาน | ตรวจไม่ได้ | เป็นเรื่องกระบวนการ |
| §12 เกณฑ์ตรวจรับ | ส่วน README ตรง | README มีครบทุกหัวข้อที่ §12 กำหนด ข้ออื่นตรวจไม่ได้ |
| §13 แผนพัฒนาต่อ | ตรง | README.md:110-121 ครอบคลุมครบ 11 ข้อ |

**เอกสารรายไฟล์**

- **`backend/README.md` และ `frontend/README.md`:** ตรงทั้งหมด หลักฐานที่ไล่แล้วอยู่ท้ายรายงาน
- **`docs/USER_GUIDE.md` กับ `.th.md`:** พูดเรื่องเดียวกันทุกย่อหน้า ตารางมี 20 แถวเท่ากัน เลขบรรทัดตรงกันทุกจุดที่อ้างในรายงานนี้ ไฟล์ไทยใช้ `<a id>` ชื่อเดียวกับหัวข้อภาษาอังกฤษ ลิงก์ภายในจึงใช้ได้
- **ภาพ `docs/guide/` 12 ภาพ:** ตรงกับโค้ดปัจจุบัน และวันที่ในภาพสอดคล้องกันเอง (seed รันวันที่ 18 ธ.ค.): Alice R3 ถูกเลื่อนไป Dec 21 ตรงกันทั้งใน `10-activity.png` และ `11-calendar.png` ที่แสดง 2 นัดในวันที่ 21
- **`docs/design/` และ `dark/`:** ข้อความตรงกับโค้ด ไฟล์สว่างกับมืดมีข้อความเหมือนกันทุกไฟล์ ต่างกันแค่ค่าสีและป้าย Dark/Light theme · สีใน `0-style.svg` ตรงกับ `frontend/src/theme/tokens.ts:9-28`
- **รายงาน `docs/e2e`:** ข้อมูลในไฟล์สอดคล้องกันเอง (Paths 17 = FULL_RUN, Layout 66 = 11×6, Not tested 23 = `NOT_TESTED` 23 รายการ, ชื่อชีตตรง `frontend/README.md:83`) แต่ไม่ใช่โค้ดชุดที่จะส่ง ดู 🔴

## 🔴 ต้องแก้

**1. README อ้างว่ารายงาน E2E เป็น "the last run before hand-in" แต่รายงานนั้นไม่ได้รันกับโค้ดที่จะส่ง**

- **ข้อความใน README:** `README.md:93` เขียนว่า "The report of the last run before hand-in, on commit `3a518d4`" และ `README.md:139` เขียนว่า "the Excel report of the last end-to-end run"
- **ข้อมูลในรายงาน:** ชีต Summary ระบุ Commit 3a518d4, Started Dec 18, 2026, 11:48 PM
- **โค้ดเปลี่ยนไปแล้ว:** ตาม git status ที่แนบมากับ session มี commit หลัง 3a518d4 ที่แก้ backend ตอนรันจริง (`60e1e1c` ใช้ UTC ทุก connection, `15ecbc7` เปลี่ยน keep-alive) และมีงาน frontend ที่ยังไม่ commit เช่น `frontend/src/components/useTryAgain.ts` (untracked) ซึ่ง `frontend/src/components/PageStatus.tsx:5,24` เรียกใช้ในสถานะโหลดและ error ของทุกหน้า
- **คำว่า "last" ผิดอยู่แล้ว:** CI รัน E2E ทุกครั้งที่ push เข้า main (`.github/workflows/ci.yml:3-6,104-106`) จึงมีการรันหลังจากนั้นแล้ว
- **กรณีที่พัง:** ผู้ประเมินเปิดรายงานเป็นหลักฐานว่าเวอร์ชันที่ส่งผ่าน E2E แต่เวอร์ชันที่ส่งมี backend และพฤติกรรม Try again ที่ไม่มีรายงานใดครอบคลุม และ hash ในรายงานไม่ตรงกับ HEAD
- **แก้ได้ 2 ทาง:** รัน E2E บน commit สุดท้ายแล้วเปลี่ยนไฟล์และ hash ใน README หรือแก้ถ้อยคำเป็น "a full run on commit 3a518d4 (Dec 18); CI runs them on every push"

## 🟡 ควรปรับ

1. **SPEC ไม่ได้ตัดสินว่า Interviewer เห็นผลของผู้สมัครหรือไม่ แต่เอกสารเขียนไปแล้วว่าไม่เห็น**
   - `README.md:41` และ `USER_GUIDE.md:279` / `.th.md:279` บอกว่าเห็นเฉพาะ Recruiter
   - ในโค้ด ผลของผู้สมัครแสดงเฉพาะใน OutcomeSelect ที่ห่อด้วย `Can candidate:update-outcome` (`frontend/src/pages/CandidatePage.tsx:148-150`) ไม่มีที่แสดงแบบอ่านอย่างเดียว ทั้งที่ API ส่ง `outcome` ให้ Interviewer อยู่แล้ว
   - SPEC D7 (`SPEC.md:32`) บอกว่า Interviewer "เรียกดู…ผู้สมัครได้ทั้งหมด" ส่วน `SPEC.md:194` พูดถึงแค่ปุ่มเปลี่ยนผล และ test `frontend/tests/pages/CandidatePage.test.tsx:296-301` ตรวจแค่ว่าเปลี่ยนไม่ได้
   - กรณีที่พัง: Interviewer เปิดผู้สมัครที่ Rejected แล้ว แต่ไม่รู้ว่าปิดผลแล้ว
   - ควรถามผู้ใช้ แล้วบันทึกลง SPEC

2. **§2 ไม่ได้บอกว่าเว็บที่ deploy ใช้ container เฉพาะ backend**
   - `SPEC.md:53` จับคู่ข้อ "Containerized the web for deployment (Including Frontend, Backend, and Database)" กับ Compose เท่านั้น แต่เว็บที่ deploy ใช้ container เฉพาะ backend (`SPEC.md:26,747-751`)
   - เหตุผลมีอยู่แล้วใน §10 แต่ §2 ไม่ได้โยงไป
   - ควรเพิ่มหนึ่งประโยคที่อ้าง D1 และ §10

3. **`SPEC.md:55` จัด "deploy online" ไว้ใน Bonus**
   - โจทย์ให้ "Deploy the app" อยู่ใน Technical Requirements ส่วน Bonus คือ "CI/CD flow for testing and deployment"
   - `USER_GUIDE.md:192` จัดหมวดถูกแล้ว ควรเปลี่ยนคำใน SPEC เป็น CI/CD

4. **ฟอร์ม Edit เลือก Cancelled ไม่ได้ แต่ SPEC ไม่บอกเหตุผล**
   - โจทย์เขียนว่า "edit a meeting (change … status)" แต่ `SPEC.md:598` ห้ามส่ง CANCELLED โดยไม่มีเหตุผล
   - USER_GUIDE (`:119` ทั้งสองภาษา) ให้เหตุผลว่า "so a cancellation is always deliberate" ซึ่งไม่มีใน SPEC ควรเพิ่มเหตุผลนี้ไว้ใกล้ D3

5. **USER_GUIDE อ้างว่าแอปปฏิทินเปิดไฟล์ .ics ได้ แต่ยังไม่มีใครทดสอบ**
   - `USER_GUIDE.md:313` / `.th.md:313` เขียนว่า "that Google Calendar, Outlook and Apple Calendar can open"
   - `frontend/e2e/report/not-tested.ts:11-16` (และชีต Not tested ในรายงาน) ระบุว่า "No calendar app or calendar parser reads the file"
   - ควรเปลี่ยนคำเป็นไฟล์มาตรฐาน RFC 5545

6. **USER_GUIDE เรื่อง server ตื่นพูดขัดกันเอง**
   - `USER_GUIDE.md:333` / `.th.md:333` เขียนว่า "keeps trying instead of showing an error"
   - แต่ `:30` ของไฟล์เดียวกันบอกว่าลองประมาณหนึ่งนาทีครึ่งแล้วแสดง "Couldn't load the page" พร้อม Try again ซึ่งตรงกับโค้ด: `queryClient.ts:6-12` หยุดหลังลอง 20 ครั้ง และ `PageStatus.tsx:39-49` แสดง error

7. **README บอกว่าฟอร์มแสดงว่าใครไม่ว่าง ซึ่งอ่านแล้วเหมือนรวมผู้สมัคร**
   - `README.md:39` เขียนว่า "a candidate, or any interviewer… The form shows who is busy before you save" แต่ฟอร์มตรวจล่วงหน้าเฉพาะผู้สัมภาษณ์ (`InterviewersField.tsx:28,48`) ส่วนเวลาชนของผู้สมัครรู้เมื่อกดบันทึกเท่านั้น (`backend/src/modules/meetings/service.ts:350-351`)
   - `USER_GUIDE.md:263` / `.th.md:263` อธิบาย error ตอนบันทึกว่าเกิดเพราะ "someone else books… while you fill in" เท่านั้น แต่กรณีผู้สมัครเกิดได้แม้ไม่มีใครจองพร้อมกัน

8. **ตัวเลข "Team (1)" ในขั้นตอนลงทะเบียนไม่ตรงกับ demo**
   - `USER_GUIDE.md:225` / `.th.md:225` เขียนว่า "A recruiter sees **Team (1)**"
   - ข้อมูล demo มี Nok รออนุมัติอยู่แล้ว และ server รีเซ็ต Nok กลับเป็น PENDING ทุกครั้งที่เริ่ม (`backend/src/seed.ts:11,43-49`) เมื่อมีคนลงทะเบียนใหม่ เมนูจะเป็น "Team (2)" (`AppHeader.tsx:59-62`)
   - ควรเขียนเป็น "Team (n)"

## ตรวจไม่ได้

- **ระบบที่ deploy:** URL ของเว็บ demo, การตั้งค่า Render (After CI Checks Pass, `TRUST_PROXY=5`, หยุดทำงานหลัง 15 นาที), Neon และผลทดสอบแอปเปล่าใน §10
- **ต้องติดตั้ง package หรือใช้เครือข่าย:** `npm audit` 3 high (`README.md:106`, `backend/README.md:141`), คำเตือน npm 11 (`backend/README.md:30`), Node 24.15.0 crash (`backend/README.md:142`)
- **ตัวเลขในแผนพัฒนาต่อ:** 980 kB และ 5 ms ใน SPEC §13
- **ประวัติ commit และกระบวนการ:** commit history, "approved every commit" และ "Reviews repeated until nothing blocking was left" (`README.md:130-131`) ห้ามเปิด audits จึงยืนยันไม่ได้ ประโยคเหล่านี้ต้องเป็นจริงในวันส่ง
- **คีย์บอร์ด:** "Every action works by keyboard" (`USER_GUIDE.md:324`) มีเพียงหลักฐานบางส่วนจาก component test

## ไล่แล้ว ไม่พบปัญหา

- **พอร์ต:** Compose 8080 และ db `127.0.0.1:5433` (`docker-compose.yml:12-13,49-50`), Vite 5173 พร้อม proxy (`frontend/vite.config.ts:11-14`)
- **backend:** ค่าเริ่มต้นของ `TEST_DATABASE_URL` (`backend/tests/helpers/test-database-url.ts:1`), ตาราง scripts ตรงกับ `package.json`, ค่าเริ่มต้น env ตรงกับ `lib/env.ts`, `engines` ตรงกับ README ทั้งสองฝั่ง
- **frontend README ส่วน E2E:**
  - จำกัด host: `e2e/support/env.ts:23-46`
  - รอโหลด 15 s: `e2e/support/loading.ts:8`
  - เก็บรายงานล่าสุดไฟล์เดียว: `e2e/report/excel-reporter.ts:91`
  - `phone-dark`: `playwright.config.ts:52`
  - `FULL_RUN` และ `LAYOUT_PAGES`: `e2e/report/full-run.ts:12-22`
  - signature ของ `step`: `e2e/support/step.ts:63`
  - รอข้ามเที่ยงคืน 8 นาที: `e2e/support/start.ts:11`
  - `localStorage` `theme`: `index.html:19`
  - `API_UPSTREAM` และ `PORT`: `frontend/Dockerfile`
- **CI:** คำอธิบายใน README ตรงกับ `ci.yml`
- **ลิงก์:** ลิงก์และ anchor ทุกจุดใน README และ USER_GUIDE ชี้ไปที่ไฟล์และหัวข้อที่มีอยู่จริง

## การดำเนินการ (Lead)

| ข้อ | ผล | เหตุผล |
|---|---|---|
| 🔴1 README อ้างรายงาน E2E ของ `3a518d4` ว่าเป็นรอบสุดท้ายก่อนส่ง | แก้แล้ว | Lead รัน E2E แบบ CI จาก clone ของ `259f011` ซึ่งเป็นโค้ดชุดที่ส่ง ผ่าน 17 path, 37 step และตรวจ layout 66 จุด รายงาน `docs/e2e/e2e-report-2026-12-22-0916.xlsx` แทนฉบับเดิม README ทั้งสองจุดอ้าง commit นี้ บอกว่าหลังจากนั้นแก้เฉพาะเอกสาร และบอกว่า CI รัน E2E ทุกครั้งที่ push |
| 🟡1 SPEC ไม่ได้ตัดสินว่า Interviewer เห็นผลของผู้สมัครหรือไม่ | แก้ที่ SPEC | ผู้ใช้ตัดสินให้เป็นตามที่ทำอยู่: SPEC 4.4 เขียนว่าหน้านี้ไม่แสดงผลให้ Interviewer เพราะผลเป็นการตัดสินของ HR และ API ยังส่ง `outcome` ให้ทุก role ตาม contract |
| 🟡2 §2 ไม่บอกว่าเว็บที่ deploy ใช้ container เฉพาะ backend | แก้แล้ว | แถว Container บอกว่าเว็บที่ deploy ใช้ container เฉพาะ backend อ้าง D1 และหัวข้อ 10 |
| 🟡3 §2 จัด deploy ไว้ใน Bonus | แก้แล้ว | เพิ่มแถว Deploy (Render และ Neon, D1) และ Bonus เปลี่ยนเป็น CI/CD ด้วย GitHub Actions |
| 🟡4 SPEC ไม่บอกเหตุผลที่ฟอร์ม Edit เลือก Cancelled ไม่ได้ | แก้แล้ว | D3 เพิ่มว่าต้องยกเลิกด้วยปุ่ม Cancel Meeting ที่ยืนยันก่อน เพื่อไม่ให้ยกเลิกโดยไม่ตั้งใจระหว่างแก้ช่องอื่น |
| 🟡5 คู่มืออ้างว่าแอปปฏิทินเปิดไฟล์ `.ics` ได้ | แก้แล้ว | คู่มือสองภาษาบอกว่าเป็นไฟล์ตามมาตรฐาน iCalendar (RFC 5545) โดยไม่อ้างชื่อแอปที่ยังไม่ได้ทดสอบ |
| 🟡6 คู่มือเรื่อง server ตื่นขัดกันเอง | แก้แล้ว | บรรทัด 333 สองภาษาบอกว่าลองเองประมาณหนึ่งนาทีครึ่งก่อนให้กด Try again ตรงกับบรรทัด 30 |
| 🟡7 README และคู่มืออ่านแล้วเหมือนฟอร์มเช็กผู้สมัครก่อนบันทึก | แก้แล้ว | README บอกว่าฟอร์มแสดงผู้สัมภาษณ์ที่ไม่ว่าง ส่วนผู้สมัครที่ชนแจ้งตอนบันทึก คู่มือบรรทัด 263 สองภาษาเพิ่มกรณีผู้สมัครมีนัดอยู่แล้ว |
| 🟡8 "Team (1)" ไม่ตรงกับข้อมูล demo | แก้แล้ว | คู่มือสองภาษาบอกว่า Team แสดงจำนวนคนที่รอ เช่น Team (2) ในข้อมูล demo ซึ่งมี Nok รออยู่แล้ว |
| ตรวจไม่ได้: ประโยคเรื่องกระบวนการใน README | ตรวจก่อนส่ง | Lead เช็กก่อน push รอบสุดท้ายว่าเอกสาร audit ทุกฉบับไม่เหลือ 🔴 ที่ยังไม่ได้ปิด |
| ตรวจไม่ได้: ระบบที่ deploy และการติดตั้ง | ตรวจในการตรวจการติดตั้ง | ผู้ตรวจอีกคน clone จาก GitHub ทำตาม README และเปิดเว็บที่ deploy หลัง push รอบสุดท้าย |
