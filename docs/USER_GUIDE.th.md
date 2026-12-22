# คู่มือการใช้งาน

[English](USER_GUIDE.md) · **ภาษาไทย**

Candidate Meeting Scheduler เป็นระบบสำหรับทีม HR ใช้นัดสัมภาษณ์ผู้สมัคร กำหนดผู้สัมภาษณ์ เก็บ feedback หลังสัมภาษณ์แต่ละรอบ และบันทึกผลของผู้สมัคร

คู่มือนี้แบ่งเป็น 2 ส่วน

- **[ส่วนที่ 1](#part-1-what-the-assignment-asks-for)** อธิบายทุกหน้าจอและทุกฟีเจอร์ที่โจทย์กำหนด เรียงตาม wireframe ของโจทย์ และปิดท้ายด้วยตารางว่าข้อกำหนดแต่ละข้ออยู่ตรงไหนของระบบ และมี test ใดตรวจสอบ
- **[ส่วนที่ 2](#part-2-what-was-added)** อธิบายสิ่งที่เพิ่มจากโจทย์ พร้อมเหตุผลข้อละ 1 บรรทัด

ทุกหัวข้อมีป้ายกำกับว่าเป็น **โจทย์** หรือ **ส่วนที่เพิ่ม** ภาพทั้งหมดถ่ายจากแอปจริงบน desktop ธีมสว่าง ยกเว้นภาพที่ข้อความบอกไว้เป็นอย่างอื่น ชื่อปุ่มและข้อความบนหน้าจอเขียนเป็นภาษาอังกฤษตามที่ปรากฏในแอป

## สารบัญ

- [เริ่มต้นใช้งาน](#getting-started)
- [ส่วนที่ 1: สิ่งที่โจทย์กำหนด](#part-1-what-the-assignment-asks-for)
  - [1. Login และ Logout](#1-log-in-and-log-out)
  - [2. Dashboard: นัดหมายที่กำลังจะมาถึง](#2-dashboard-upcoming-meetings)
  - [3. สร้างนัดหมายใหม่](#3-schedule-a-new-meeting)
  - [4. หน้าสรุปผู้สมัคร](#4-candidate-summary)
  - [5. แก้ไข ยกเลิก และลบนัดหมาย](#5-edit-cancel-and-delete-a-meeting)
  - [6. ให้ feedback](#6-add-feedback)
  - [ข้อกำหนดของโจทย์ทั้งหมด](#requirements-at-a-glance)
- [ส่วนที่ 2: สิ่งที่เพิ่มจากโจทย์](#part-2-what-was-added)
- [ข้อจำกัด](#limitations)

## <a id="getting-started"></a>เริ่มต้นใช้งาน

**เปิดแอป** ที่ https://meeting-manager-ve73.onrender.com หรือรันในเครื่องตัวเองด้วย `docker compose up --build` แล้วเปิด http://localhost:8080 (ดูวิธีใน [README](../README.md#run-it-locally)) เว็บ demo จะหยุดทำงานเมื่อไม่มีผู้ใช้ 15 นาที การเปิดหน้าแรกจึงอาจใช้เวลาประมาณ 1 นาที ระหว่างรอหน้าเว็บจะแสดง "Waking up the server, this can take about a minute" และลองเชื่อมต่อใหม่เองประมาณหนึ่งนาทีครึ่ง ถ้า server ยังไม่พร้อม หน้าเว็บจะแสดง "Couldn't load the page" และ "We couldn't reach the server. Please try again." ให้กด **Try again** การบันทึกจะไม่ลองใหม่เอง เพื่อไม่ให้บันทึกซ้ำ ถ้ากดบันทึกระหว่างที่ server หยุดทำงาน อาจได้ข้อความเดียวกันนี้ ให้กดบันทึกอีกครั้ง ส่วนย่อยของหน้า ได้แก่ช่อง **Interviewers**, ช่อง **Candidate Name** และรายการ **Activity** จะบอกเพียงสิ่งที่โหลดไม่สำเร็จ เช่น "Couldn't load interviewers" พร้อมปุ่ม **Try again** ของส่วนนั้น

**Login** ด้วยบัญชี demo ทุกบัญชีใช้รหัสผ่าน `Interview#2026` ซึ่งเปิดเผยโดยตั้งใจ และข้อมูลทั้งหมดเป็นข้อมูลสมมติ

| อีเมล | Role | ใช้ทดลอง |
|---|---|---|
| `recruiter@example.com` | Recruiter | ทุกอย่างในคู่มือนี้ |
| `dan@example.com` | Interviewer | สิ่งที่ผู้สัมภาษณ์เห็น และการให้ feedback |
| `nok@example.com` | Interviewer ที่รออนุมัติ | Login ไม่ได้จนกว่า Recruiter จะอนุมัติ Nok ในหน้า Team |

**Role มี 2 แบบ** **Recruiter** (HR) สร้าง แก้ไข ยกเลิก และลบนัดหมาย จัดการข้อมูลผู้สมัคร และดูแลหน้า Team ส่วน **Interviewer** (developer และ manager) ดูนัดหมายและผู้สมัครได้ทั้งหมด เขียนโน้ตการสัมภาษณ์ของตนเอง และให้ feedback ในนัดหมายที่ตนเป็นผู้สัมภาษณ์ รายละเอียดครบอยู่ในหัวข้อ [server เป็นผู้ตรวจสิทธิ์](#roles-are-enforced-by-the-server)

**ข้อมูลตัวอย่าง** มีผู้สมัคร 10 คน ตั้งแต่ Alice ถึง Jack และนัดหมายกระจายอยู่ในช่วงหลายสัปดาห์ก่อนและหลังวันที่สร้างข้อมูล Carol ผ่านแล้ว David ไม่ผ่าน ส่วนคนอื่นยังอยู่ระหว่างสัมภาษณ์

---

## <a id="part-1-what-the-assignment-asks-for"></a>ส่วนที่ 1: สิ่งที่โจทย์กำหนด

### <a id="1-log-in-and-log-out"></a>1. Login และ Logout

**โจทย์** · *"Company logo + title 'Candidate Meeting Scheduler', email + password inputs, 'Login' button."*

![หน้า Login](guide/01-login.png)

โจทย์ขอโลโก้บริษัทแต่ไม่ได้ให้ไฟล์มา แอปจึงใช้โลโก้ของตัวเอง คือรูปปฏิทินมีเครื่องหมายถูก แสดงที่หน้านี้ ที่หัวทุกหน้า และบนแท็บของ browser

1. เปิดแอป ถ้ายังไม่ login ไม่ว่าจะเปิดหน้าไหน ระบบจะพาไปที่หน้า Login
2. กรอกอีเมลและรหัสผ่าน แล้วกด **Login** ปุ่ม **Show** ใช้แสดงหรือซ่อนรหัสผ่าน
3. เมื่อ login สำเร็จ ระบบจะพาไปที่ Dashboard เสมอ
4. กด **Logout** ที่มุมขวาบนเพื่อออกจากระบบ บนมือถือปุ่มนี้อยู่ในเมนู ☰

ข้อความที่อาจเห็น

- "Incorrect email or password" ไม่ว่าจะไม่มีอีเมลนี้ในระบบหรือรหัสผ่านผิด เพื่อไม่ให้หน้าเว็บบอกได้ว่าใครมีบัญชี
- "Your account is waiting for approval." หรือ "Your account has been disabled." เมื่อรหัสผ่านถูก แต่ Recruiter ยังไม่อนุญาตให้บัญชีนี้เข้าใช้
- "Your session has expired" ที่หน้า Login เมื่อ login ไว้นานเกิน 8 ชั่วโมง

ปุ่ม **Continue as Guest** ซึ่ง wireframe ระบุว่าเป็นทางเลือก ไม่ได้ทำโดยตั้งใจ เพราะเว็บเปิดสู่สาธารณะ และผู้ใช้แบบ guest จะเห็นชื่อผู้สมัครและเวลาสัมภาษณ์

### <a id="2-dashboard-upcoming-meetings"></a>2. Dashboard: นัดหมายที่กำลังจะมาถึง

**โจทย์** · *"Header 'Upcoming Meetings'. Card list of current meetings: candidate name + role applied, date + time, status, 'View Details'."* · *"View a list of meetings (with pagination or infinite scroll)."*

![Dashboard แท็บ Upcoming](guide/02-dashboard.png)

การ์ดแต่ละใบแสดง

- ชื่อผู้สมัครและตำแหน่ง เช่น **Alice – Software Engineer** ถ้านัดหมายมีชื่อของตัวเอง เช่น "Round 2 – System design" จะแสดงในบรรทัดถัดลงมา
- วันและเวลา เช่น **Dec 20, 2026 · 10:00 AM – 11:00 AM** พร้อมรูปแบบการนัด
- สถานะ **Pending** หรือ **Confirmed**
- ผู้สัมภาษณ์ หรือ "No interviewer yet" ถ้ายังไม่ได้กำหนด
- ปุ่ม **View Details** สำหรับเปิดหน้าสรุปผู้สมัคร

แสดงหน้าละ 10 นัด เรียงจากนัดที่ใกล้ที่สุด ใต้รายการมีปุ่ม **‹ Prev** และ **Next ›** สำหรับเปลี่ยนหน้า และข้อความบอกหน้าปัจจุบัน เช่น "Page 1 of 2"

การค้นหานัดหมาย

- **Search candidate or title** ค้นจากชื่อผู้สมัครหรือชื่อนัดหมายทันทีที่พิมพ์
- **Status** กรองเฉพาะนัดที่เป็น Pending, Confirmed หรือ Cancelled นัดที่ยกเลิกแล้วย้ายไปอยู่ใน **History** การเลือก Cancelled ในแท็บ **Upcoming** จึงไม่พบรายการ
- **My interviews only** แสดงเฉพาะนัดที่ตนเองเป็นผู้สัมภาษณ์ สำหรับ Interviewer ตัวเลือกนี้เปิดไว้ตั้งแต่แรก ส่วน Recruiter ปิดไว้
- แท็บ **History** (หัวหน้าเป็น "Meeting History") แสดงนัดที่จบแล้วหรือถูกยกเลิก เรียงจากล่าสุด นัดที่จบแล้วมีป้าย **Ended** สีเทา

แท็บ คำค้น ตัวกรอง และเลขหน้าเก็บไว้ใน URL เมื่อ refresh หรือส่งลิงก์ให้คนอื่น จึงเห็นรายการเดียวกัน

### <a id="3-schedule-a-new-meeting"></a>3. สร้างนัดหมายใหม่

**โจทย์** · *"Header 'Schedule a New Meeting'. Candidate Name (autocomplete or free text), Position, date picker, time picker (start & end), meeting type (Onsite / Online [Zoom, Google Meet]), notes, 'Book Meeting'."* · *"A user can add a new meeting (title, description, due date, status)."*

![ฟอร์มสร้างนัดหมาย](guide/03-booking.png)

ใช้ได้เฉพาะ Recruiter กด **Schedule Meeting** ที่ Dashboard

1. **Candidate Name** พิมพ์ชื่อหรืออีเมล แล้วเลือกผู้สมัครเดิมจากรายการ ซึ่งแสดงอีเมลและตำแหน่งของแต่ละคน หรือพิมพ์ต่อเพื่อเพิ่มผู้สมัครใหม่ ใต้ช่องมีคำแนะนำว่า "Pick someone from the list, or type a new name to add them."
2. **Candidate Email** และ **Position** ระบบกรอกให้และล็อกไว้เมื่อเลือกผู้สมัครเดิม ถ้าเป็นผู้สมัครใหม่ต้องกรอกทั้งสองช่อง ตำแหน่งมี Software Engineer, Backend Engineer, Frontend Engineer, Full Stack Engineer, QA Engineer และ DevOps Engineer
3. **Title** ไม่บังคับ ถ้าเว้นว่าง ระบบตั้งเป็น "ชื่อ – ตำแหน่ง"
4. **Date**, **Start** และ **End** เลือกวันและเวลาที่ผ่านไปแล้วไม่ได้ และ End ต้องอยู่หลัง Start นัดหมายต้องเริ่มและจบภายในวันเดียวกัน
5. **Meeting Type** เลือก Onsite, Zoom หรือ Google Meet
6. **Status** เลือก Pending หรือ Confirmed
7. **Interviewers** ไม่บังคับ และเลือกได้หลายคน ดูหัวข้อ [ผู้สัมภาษณ์และการป้องกันนัดซ้อน](#interviewers-and-no-double-booking)
8. **Notes** ใส่วาระ สถานที่ หรือลิงก์ประชุม
9. กด **Book Meeting** ระบบแสดง "Meeting booked" แล้วเปิดหน้าสรุปผู้สมัคร

field ของนัดหมายตามโจทย์ ตรงกับช่องในฟอร์มดังนี้

| field ในโจทย์ | ช่องในฟอร์ม |
|---|---|
| title | **Title** (หรือ "ชื่อ – ตำแหน่ง" ที่ระบบตั้งให้) |
| description | **Notes** |
| due date | **Date**, **Start** และ **End** |
| status | **Status**: Pending หรือ Confirmed ส่วน Cancelled ต้องกด **Cancel Meeting** เพื่อให้การยกเลิกเป็นความตั้งใจเสมอ |

ถ้าบันทึกไม่สำเร็จ ข้อมูลที่กรอกไว้จะไม่หาย และข้อความแจ้งจะแสดงที่ช่องที่เกี่ยวข้อง

### <a id="4-candidate-summary"></a>4. หน้าสรุปผู้สมัคร

**โจทย์** · *"Header: candidate profile (name + applied role). Meeting Info: upcoming meeting(s) date, time, status. Interview Notes. History: previous interviews / evaluations. Buttons: 'Edit Meeting', 'Cancel Meeting', 'Add Feedback'."*

![หน้าสรุปผู้สมัคร](guide/04-candidate.png)

เปิดได้จากปุ่ม **View Details** บนการ์ดใน Dashboard

- **ส่วนหัว** แสดงชื่อ ตำแหน่ง และอีเมลของผู้สมัคร กดที่อีเมลเพื่อเปิดโปรแกรมส่งอีเมล
- **Meeting Info (n)** นัดหมายที่ยังไม่จบ พร้อมวัน เวลา สถานะ รูปแบบการนัด ผู้สัมภาษณ์ และ notes
- **History (n)** นัดหมายที่จบแล้วหรือถูกยกเลิก พร้อม feedback ของแต่ละนัด
- **Interview Notes** ดูหัวข้อ [โน้ตการสัมภาษณ์แยกตามผู้เขียน](#interview-notes-for-each-person)

Meeting Info และ History เป็นแท็บ แทนที่จะเรียงต่อกันลงมาตาม wireframe เพราะผู้สมัครที่สัมภาษณ์หลายรอบทำให้หน้ายาวมาก เมื่อเปิดหน้า ระบบเลือกแท็บ Meeting Info ถ้ามีนัดที่ยังไม่จบ มิฉะนั้นเลือกแท็บ History

ปุ่มของแต่ละนัดขึ้นอยู่กับสถานะของนัดและ role ของผู้ใช้

| ปุ่ม | ผู้ที่เห็น | เงื่อนไข |
|---|---|---|
| **Edit Meeting** | Recruiter | นัดยังไม่ถูกยกเลิก |
| **Cancel Meeting** | Recruiter | นัดยังไม่ถูกยกเลิกและยังไม่จบ |
| **Add Feedback** | Recruiter และผู้สัมภาษณ์ของนัดนั้น | นัดเริ่มแล้วและไม่ถูกยกเลิก |
| **Delete** | Recruiter | ทุกนัด |
| **Add to Calendar**, **Activity** | ทุกคน | ดู[ส่วนที่ 2](#part-2-what-was-added) |

### <a id="5-edit-cancel-and-delete-a-meeting"></a>5. แก้ไข ยกเลิก และลบนัดหมาย

**โจทย์** · *"A user can edit a meeting (change title, description, due date, status)."* · *"A user can delete a meeting."*

ใช้ได้เฉพาะ Recruiter จากหน้าสรุปผู้สมัคร

- **Edit Meeting** เปิดฟอร์มเดียวกับตอนสร้าง แต่ปุ่มเป็น **Save Changes** ระบบส่งเฉพาะช่องที่เปลี่ยน ในหน้านี้เปลี่ยนผู้สมัครไม่ได้ ให้ใช้ **Edit Candidate** ในหน้าสรุปผู้สมัครแทน ถ้าออกจากหน้าโดยยังไม่บันทึก ระบบจะถาม "Leave without saving?"
- **Cancel Meeting** ถามยืนยันด้วย "Cancel this meeting?" นัดจะย้ายไปอยู่ใน History เป็น **Cancelled** โดยยังเก็บข้อมูลไว้ แต่แก้ไขไม่ได้อีก ถ้าต้องการนัดใหม่ให้สร้างนัดใหม่
- **Delete** ถามยืนยันด้วย "Delete this meeting?" นัดและ feedback ของนัดนั้นจะถูกลบถาวร แต่ผู้สมัครยังอยู่

![dialog ยืนยัน Cancel Meeting](guide/05-cancel.png)

ใช้ **Cancel** เมื่อต้องการเก็บประวัติไว้ และใช้ **Delete** กับนัดที่สร้างผิด

### <a id="6-add-feedback"></a>6. ให้ feedback

**โจทย์** · *"'Add Feedback'"* และ *"History: previous interviews / evaluations."*

![dialog Add Feedback](guide/06-feedback.png)

เมื่อนัดเริ่มแล้ว ผู้สัมภาษณ์ของนัดนั้นและ Recruiter จะเห็นปุ่ม **Add Feedback**

1. กด **Add Feedback**
2. เลือก **Rating** 1 ถึง 5 และเขียน **Comment**
3. กด **Save Feedback** ระบบแสดง "Feedback saved"

feedback แสดงใต้นัดหมายเป็นคะแนน เช่น "4 / 5" พร้อมความเห็น ชื่อผู้เขียน และวันที่ ผู้สัมภาษณ์แต่ละคนให้ feedback ของตนเองได้ และแก้ไขไม่ได้หลังบันทึก เพื่อให้ผลประเมินของแต่ละรอบคงอยู่ตามที่เขียนไว้

### <a id="requirements-at-a-glance"></a>ข้อกำหนดของโจทย์ทั้งหมด

ข้อกำหนดทุกข้อของโจทย์ อยู่ตรงไหนของระบบ และมี test ใดตรวจสอบ test ของ backend รันกับฐานข้อมูล PostgreSQL จริง test ของ frontend แสดงหน้าจอโดยใช้ API จำลอง ส่วน E2E (E2E-1 ถึง E2E-4) ใช้ browser จริงทดสอบทั้งระบบที่รันใน Docker ไฟล์ test อยู่ใน [`backend/tests/`](../backend/tests), [`frontend/tests/`](../frontend/tests) และ [`frontend/e2e/`](../frontend/e2e)

| ข้อกำหนดในโจทย์ | อยู่ที่ | ตรวจสอบโดย |
|---|---|---|
| เพิ่มนัดหมาย (title, description, due date, status) | [สร้างนัดหมายใหม่](#3-schedule-a-new-meeting) | `routes.create.test.ts`, `NewMeetingPage.test.tsx`, E2E-2 |
| แสดงรายการนัดหมายแบบแบ่งหน้า | [Dashboard](#2-dashboard-upcoming-meetings) | `routes.list.test.ts`, `DashboardPage.test.tsx` |
| แก้ไขนัดหมาย | [แก้ไข](#5-edit-cancel-and-delete-a-meeting) | `routes.change.test.ts`, `EditMeetingPage.test.tsx`, E2E-2 |
| ลบนัดหมาย | [ลบ](#5-edit-cancel-and-delete-a-meeting) | `routes.change.test.ts`, `CandidatePage.dialogs.test.tsx`, E2E-2 |
| ข้อมูลต้องคงอยู่ | PostgreSQL ใน volume `db-data` | test ของ backend ใช้ฐานข้อมูลจริง และเมื่อ restart ระบบแล้วข้อมูลยังอยู่ |
| React หรือ Vue | React 19 กับ TypeScript | |
| Node.js กับ Express | Express กับ TypeScript | |
| REST API สำหรับ CRUD | [`docs/openapi.yaml`](openapi.yaml) | test ของ backend ครบทุก endpoint และ CI จะ fail ถ้า type ของ API ฝั่ง frontend ไม่ตรงกับ contract |
| README พร้อมวิธีติดตั้ง | [README](../README.md#run-it-locally) | |
| Container ครบ frontend, backend และฐานข้อมูล | [`docker-compose.yml`](../docker-compose.yml) | CI build ทั้งระบบแล้วรัน E2E |
| Deploy ออนไลน์ | https://meeting-manager-ve73.onrender.com | Render deploy เฉพาะเมื่อ CI บน `main` ผ่าน |
| Wireframe 1: Login / Logout | [Login และ Logout](#1-log-in-and-log-out) | `LoginPage.test.tsx`, `auth/routes.test.ts`, E2E-1 |
| Wireframe 2: Dashboard | [Dashboard](#2-dashboard-upcoming-meetings) | `DashboardPage.test.tsx`, E2E-4 (layout) |
| Wireframe 3: Booking Form | [สร้างนัดหมายใหม่](#3-schedule-a-new-meeting) | `NewMeetingPage.test.tsx`, E2E-2 |
| Wireframe 4: Candidate Summary | [หน้าสรุปผู้สมัคร](#4-candidate-summary) | `CandidatePage.test.tsx`, E2E-2, E2E-3 |
| Bonus: login / logout | session เก็บใน cookie แบบ `HttpOnly` | `auth/routes.test.ts`, E2E-1 |
| Bonus: UI design | [`docs/design/`](design) (ธีมสว่างและ[ธีมมืด](design/dark)) และ [`docs/wireframes/`](wireframes) | E2E-4 ตรวจทุกหน้าที่ 360, 768 และ 1280 px ทั้งสองธีม |
| Bonus: test | backend, frontend และ E2E | CI รันทุก pull request และทุกครั้งที่ push เข้า `main` |
| Bonus: CI/CD | [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) | lint, typecheck, test, build, E2E แล้วจึง deploy |
| repo สาธารณะที่ประวัติ commit อ่านเข้าใจได้ | repo นี้ | ใช้ Conventional Commits และ 1 commit ต่อ 1 เรื่อง |

E2E มี 4 ชุด

- **E2E-1** ลงทะเบียน → Recruiter อนุมัติ → login ได้
- **E2E-2** สร้างนัดหมาย → แก้ไข → ยกเลิก → ลบ
- **E2E-3** Interviewer เห็นนัดของตนเอง → บันทึกลงปฏิทิน → ให้ feedback เมื่อนัดเริ่ม
- **E2E-4** ทุกหน้าที่ 3 ความกว้างทั้งสองธีม ต้องไม่มี scroll แนวนอน และตัวอักษรมี contrast อย่างน้อย 4.5:1

---

## <a id="part-2-what-was-added"></a>ส่วนที่ 2: สิ่งที่เพิ่มจากโจทย์

โจทย์อธิบายระบบที่มีผู้ใช้คนเดียวจัดการนัดหมาย แต่ทีม HR จริงมีหลายคนที่ทำหน้าที่ต่างกัน และการสัมภาษณ์มีหลายรอบ จึงเพิ่มสิ่งต่อไปนี้ เหตุผลของแต่ละการตัดสินใจอยู่ใน [`docs/SPEC.md`](SPEC.md) หัวข้อ 1 และสรุปเป็นภาษาอังกฤษไว้ใน [README](../README.md#design-decisions)

### <a id="sign-up-and-approval"></a>ลงทะเบียนและอนุมัติบัญชี

**ส่วนที่เพิ่ม** · *เหตุผล:* เว็บเปิดสู่สาธารณะแต่ข้อมูลเป็นข้อมูลภายใน จึงต้องให้ Recruiter อนุญาตก่อนเข้าใช้งาน

![หน้าลงทะเบียนพร้อมเงื่อนไขของรหัสผ่าน](guide/07-signup.png)

1. ที่หน้า Login กด **Sign up**
2. กรอกชื่อ อีเมล รหัสผ่าน และยืนยันรหัสผ่าน รายการเงื่อนไขใต้ช่องรหัสผ่านจะติ๊กถูกทีละข้อระหว่างพิมพ์ ได้แก่ ยาว 8–16 ตัวอักษร มีตัวพิมพ์ใหญ่ ตัวพิมพ์เล็ก ตัวเลข และอักขระพิเศษ 1 ตัวจาก `! @ # $ % ^ & * _ - . ?` ระบบไม่รับรหัสผ่านที่ใช้กันแพร่หลาย เช่น `Password1!`
3. กด **Sign Up** หน้าจอจะแสดง "Waiting for approval" ซึ่งยัง login ไม่ได้
4. Recruiter จะเห็นจำนวนคนที่รออนุมัติที่ **Team** บนแถบเมนู เช่น **Team (2)** ในข้อมูล demo ซึ่งมี Nok รออยู่แล้ว เปิดหน้านั้น เลือก role แล้วกด **Approve** หรือกด **Reject**
5. หลังได้รับอนุมัติจึง login ได้

### <a id="team-page"></a>หน้า Team

**ส่วนที่เพิ่ม** · *เหตุผล:* Recruiter ต้องอนุญาตคนใหม่ เปลี่ยนหน้าที่ของสมาชิก และปิดบัญชีของคนที่ออกไปแล้ว

![หน้า Team](guide/08-team.png)

ใช้ได้เฉพาะ Recruiter จากเมนู **Team** บนแถบเมนู ตัวเลขในวงเล็บคือจำนวนคนที่รออนุมัติ

- **Waiting for approval** เลือก Recruiter หรือ Interviewer แล้วกด **Approve** หรือกด **Reject**
- **Members** เปลี่ยน role ได้ทันที หรือกด **Disable** เพื่อปิดบัญชี บัญชีที่ถูกปิดจะออกจากระบบตั้งแต่ request ถัดไป และเปิดใช้ใหม่ได้ด้วย **Enable**
- เปลี่ยน role หรือปิดบัญชีของตนเองไม่ได้ เพื่อไม่ให้ Recruiter ล็อกตัวเองออกจากระบบโดยไม่ตั้งใจ

### <a id="roles-are-enforced-by-the-server"></a>server เป็นผู้ตรวจสิทธิ์

**ส่วนที่เพิ่ม** · *เหตุผล:* การซ่อนปุ่มไม่ใช่ความปลอดภัย server ต้องปฏิเสธด้วย

| | Recruiter | Interviewer |
|---|:---:|:---:|
| ดูนัดหมายและผู้สมัครทั้งหมด | ✓ | ✓ |
| เขียนโน้ตการสัมภาษณ์ของตนเอง | ✓ | ✓ |
| ให้ feedback | ทุกนัด | เฉพาะนัดที่ตนเป็นผู้สัมภาษณ์ |
| สร้าง แก้ไข ยกเลิก และลบนัดหมาย | ✓ | |
| แก้ไขข้อมูลผู้สมัครและกำหนดผล | ✓ | |
| หน้า Team | ✓ | |

server ตรวจทุก request ตามตารางนี้ และอ่าน role กับสถานะบัญชีจากฐานข้อมูลทุกครั้ง การเปลี่ยน role หรือการปิดบัญชีจึงมีผลทันที แม้ผู้ใช้จะเรียก API โดยตรง

### <a id="interviewers-and-no-double-booking"></a>ผู้สัมภาษณ์และการป้องกันนัดซ้อน

**ส่วนที่เพิ่ม** · *เหตุผล:* คนคนเดียวเข้านัดสองนัดในเวลาเดียวกันไม่ได้ และการมารู้ในวันนัดก็สายเกินไป

![รายชื่อผู้สัมภาษณ์พร้อมสถานะ Available และ Busy](guide/09-busy.png)

- นัดหมายหนึ่งนัดมีผู้สัมภาษณ์ได้หลายคน หรือยังไม่มีก็ได้ เพราะ HR มักนัดผู้สมัครก่อนรู้ว่าใครจะสัมภาษณ์
- เมื่อกรอกวันและเวลาครบ รายชื่อผู้สัมภาษณ์จะแสดง **Available** หรือ **Busy** และเลือกคนที่ Busy ไม่ได้ ระหว่างที่ระบบตรวจว่าใครว่าง จะแสดง **Checking** และยังเลือกคนใหม่ไม่ได้
- ผู้สมัครคนเดียวกันมีสองนัดในเวลาเดียวกันไม่ได้ ผู้สัมภาษณ์ก็เช่นกัน ฟอร์มแสดงว่าผู้สัมภาษณ์คนไหนไม่ว่างก่อนบันทึก ส่วนกรณีที่ผู้สมัครมีนัดในเวลานั้นอยู่แล้ว หรือมีคนอื่นจองผู้สัมภาษณ์ระหว่างที่เรากรอกฟอร์ม ตอนบันทึกระบบจะแจ้งว่าใครไม่ว่าง เช่น "Alice already has a meeting at this time." หรือ "Dan is busy at this time."
- ฐานข้อมูลเองก็ปฏิเสธนัดที่เวลาทับซ้อน การจองสองรายการที่ส่งมาพร้อมกันจึงผ่านได้เพียงรายการเดียว

### <a id="candidates"></a>ผู้สมัคร: อีเมล ข้อมูล และการสัมภาษณ์หลายรอบ

**ส่วนที่เพิ่ม** · *เหตุผล:* HR ติดต่อผู้สมัครทางอีเมล และต้องแยกผู้สมัครที่ชื่อซ้ำกันได้ อีกทั้งการรับคนหนึ่งคนมักไม่จบในการสัมภาษณ์ครั้งเดียว

- ผู้สมัครทุกคนต้องมีอีเมล และอีเมลต้องไม่ซ้ำกัน ถ้ากรอกอีเมลที่เป็นของผู้สมัครคนอื่นอยู่แล้ว ฟอร์มจะบอกว่าเป็นของใคร
- **Edit Candidate** ในหน้าสรุปผู้สมัคร ใช้แก้ชื่อ อีเมล หรือตำแหน่ง
- **Schedule Next Round** ในหน้าสรุปผู้สมัคร เปิดฟอร์มสร้างนัดโดยเลือกผู้สมัครคนนั้นไว้แล้ว ระบุรอบในช่อง Title เช่น "Round 2 – System design" แล้วชื่อนี้จะแสดงบนการ์ดใน Dashboard
- ในหน้าสรุปผู้สมัคร ผู้สัมภาษณ์เห็นโน้ตและ feedback ของรอบก่อน จึงไม่ถามคำถามซ้ำ

### <a id="outcome"></a>ผลของผู้สมัคร: ระหว่างสัมภาษณ์ ผ่าน หรือไม่ผ่าน

**ส่วนที่เพิ่ม** · *เหตุผล:* เมื่อสัมภาษณ์หลายรอบแล้วต้องมีข้อสรุป

- **Outcome** ในหน้าสรุปผู้สมัครมี **In progress**, **Passed** และ **Rejected** เห็นและกำหนดได้เฉพาะ Recruiter
- เลือก Passed หรือ Rejected ไม่ได้ ถ้าผู้สมัครยังมีนัดที่ยังไม่จบ
- ผู้สมัครที่ปิดผลแล้วสร้างนัดใหม่ไม่ได้ แต่ยังปรากฏในรายการของฟอร์มสร้างนัด พร้อมข้อความ "Reopen to schedule" เพื่อไม่ให้ใครเพิ่มเป็นผู้สมัครใหม่ซ้ำ ถ้าต้องการนัดอีกให้เปลี่ยนผลกลับเป็น In progress

### <a id="interview-notes-for-each-person"></a>โน้ตการสัมภาษณ์แยกตามผู้เขียน

**ส่วนที่เพิ่ม** · *เหตุผล:* wireframe มีช่องโน้ตช่องเดียว แต่มีหลายคนสัมภาษณ์ผู้สมัครคนเดียวกัน และไม่ควรเขียนทับกัน

- **My notes** เป็นโน้ตของตนเองที่แก้ไขได้ กด **Save Notes** แล้วเวลาที่บันทึกจะแสดงข้างปุ่ม เช่น "Last saved Dec 17, 2026 · 8:30 PM"
- ถัดลงมาเป็นโน้ตของคนอื่น พร้อมชื่อและวันที่ อ่านได้อย่างเดียว
- โน้ตเป็นของผู้สมัคร ไม่ผูกกับนัดใดนัดหนึ่ง และแก้ไขได้ตลอด ต่างจาก feedback ซึ่งเป็นคะแนนของแต่ละรอบและแก้ไขไม่ได้
- ลบข้อความจนว่างแล้วกดบันทึก เพื่อลบโน้ตของตนเอง

### <a id="activity"></a>Activity: ใครเปลี่ยนอะไร

**ส่วนที่เพิ่ม** · *เหตุผล:* เมื่อนัดถูกเลื่อนหรือเปลี่ยนตัวผู้สัมภาษณ์ ทีมต้องรู้ว่าใครเป็นคนเปลี่ยน

![Activity ของนัดหมาย](guide/10-activity.png)

กด **Activity** ที่นัดใดก็ได้ เพื่อดูการเปลี่ยนแปลงทั้งหมด เรียงจากล่าสุด พร้อมชื่อผู้เปลี่ยนและวันที่ เช่น

- "Demo Recruiter changed the time: Dec 20, 10:00 AM → Dec 21, 10:00 AM"
- "Demo Recruiter changed the interviewers: Mia, Ploy → Dan, Mia, Ploy"
- "Demo Recruiter changed the status: Pending → Confirmed"
- "Demo Recruiter created the meeting"

ถ้าเลื่อนทั้งนัดโดยความยาวเท่าเดิม จะแสดงเฉพาะบรรทัดของเวลาเริ่ม เพราะเวลาจบเลื่อนตามกัน ส่วนการแก้ notes ของนัดจะแสดงแค่ "updated the meeting notes" โดยไม่แสดงข้อความ

### <a id="calendar"></a>Add to Calendar และ My Calendar

**ส่วนที่เพิ่ม** · *เหตุผล:* ผู้สัมภาษณ์ใช้ปฏิทินของตนเองเป็นหลัก และระบบไม่ได้ส่งอีเมล

![หน้า My Calendar](guide/11-calendar.png)

- **Add to Calendar** ในนัดที่ยังไม่จบ ดาวน์โหลดไฟล์ `.ics` ตามรูปแบบมาตรฐาน iCalendar (RFC 5545) เพื่อเพิ่มลงในแอปปฏิทิน
- **My Calendar** คือไอคอนปฏิทินบนแถบเมนู (บนมือถืออยู่ในเมนู ☰) แสดงนัดที่ตนเป็นผู้สัมภาษณ์เป็นรายเดือน วันที่มีนัดแสดงจำนวนนัด เลือกวันเพื่อดูรายการนัดของวันนั้น และเลือกนัดเพื่อเปิดหน้าผู้สมัคร โดยไม่แสดงนัดที่ถูกยกเลิก

### <a id="phones-dark-keyboard"></a>ใช้ได้บนมือถือ ธีมมืด และคีย์บอร์ด

**ส่วนที่เพิ่ม** · *เหตุผล:* ผู้สัมภาษณ์มักดูตารางระหว่างเดินทาง และทุกคนควรใช้แอปได้

![Dashboard บนมือถือ ธีมมืด](guide/12-phone-dark.png)

- ทุกหน้าใช้ได้ตั้งแต่มือถือจอกว้าง 360 px ถึง desktop โดยไม่ต้องเลื่อนในแนวนอน
- ปุ่มรูปพระจันทร์และดวงอาทิตย์สลับธีมสว่างและมืด เมื่อเปิดครั้งแรกจะใช้ธีมตามอุปกรณ์
- ทำทุกอย่างได้ด้วยคีย์บอร์ด และตัวอักษรมี contrast อย่างน้อย 4.5:1 ทั้งสองธีม

### <a id="small-things"></a>รายละเอียดเล็ก ๆ ที่ช่วยป้องกันความผิดพลาด

**ส่วนที่เพิ่ม**

- **ข้อมูลที่ยังไม่บันทึก** ถ้าออกจากฟอร์มโดยยังไม่บันทึก ระบบจะถาม "Leave without saving?"
- **Timezone** หน้าที่แสดงเวลาจะบอกว่าใช้ timezone ใด เช่น "Times shown in Asia/Bangkok (GMT+7)" ระบบเก็บเวลาเป็น UTC คนที่อยู่ต่าง timezone จึงเห็นเวลานัดเดียวกันได้ถูกต้อง
- **ข้อความแจ้งหลังทำรายการ** เช่น "Meeting booked", "Changes saved" และ "Meeting cancelled"
- **server กำลังตื่น** บนแผนฟรี server จะหยุดทำงานเมื่อไม่มีผู้ใช้ แอปจะแจ้งและลองเชื่อมต่อใหม่เองประมาณหนึ่งนาทีครึ่ง ก่อนให้กด **Try again**
- **ไม่พบหน้า** URL ของนัดที่ถูกลบแล้ว หรือ URL อื่นที่ไม่มีอยู่ จะแสดง "Page not found" พร้อมปุ่ม **Back to Dashboard**

---

## <a id="limitations"></a>ข้อจำกัด

สิ่งที่ระบบยังไม่ได้ทำ และแผนพัฒนาต่อของแต่ละข้อ อยู่ใน README (ภาษาอังกฤษ) หัวข้อ [Limitations](../README.md#limitations) และ [What's next](../README.md#whats-next) และใน [`docs/SPEC.md`](SPEC.md) หัวข้อ 13
