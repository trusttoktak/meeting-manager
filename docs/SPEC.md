# Candidate Meeting Scheduler: Spec

สถานะ: **อนุมัติแล้ว** · 16 ธ.ค. 2026 · กำหนดส่ง: พุธ 23 ธ.ค. 2026

Candidate Meeting Scheduler เป็นเว็บแอปพลิเคชันภายในองค์กรสำหรับฝ่าย HR ใช้จัดการนัดสัมภาษณ์ผู้สมัครงาน ครอบคลุมการสร้าง แก้ไข ยกเลิก ลบ และเรียกดูนัดหมาย การกำหนดผู้สัมภาษณ์ในแต่ละรอบ และการบันทึกโน้ตกับ feedback ของผู้สมัครแต่ละราย

เอกสารนี้เป็นข้อกำหนดกลางของการพัฒนา backend และ frontend หากโค้ดไม่สอดคล้องกับเอกสาร ต้องปรับปรุงเอกสารให้ถูกต้องก่อนแก้ไขโค้ด

## 1. ขอบเขตและการตัดสินใจ

### ขอบเขต

| ประเด็น | ข้อกำหนดของโครงการ |
|---|---|
| ผู้ใช้งาน | ฝ่าย HR เป็นผู้ใช้หลัก ไม่รวมบุคคลภายนอก ผู้สมัครงานไม่มีบัญชีในระบบ และผู้ลงทะเบียนใช้งานต้องได้รับอนุมัติจาก Recruiter ก่อน (D5) |
| Field | รวม field จาก wireframe และ core feature ทั้งสองชุด (หัวข้อ 2) |
| Due date | หมายถึงกำหนดการของนัดหมาย ประกอบด้วยวันที่ เวลาเริ่ม และเวลาสิ้นสุด |
| Deploy | ใช้งานแบบออนไลน์ได้ (D1) |

### การตัดสินใจด้านการออกแบบ

ประเด็นต่อไปนี้โจทย์ไม่ได้ระบุไว้ หรือระบุเป็นทางเลือก จึงกำหนดขึ้นพร้อมเหตุผลประกอบ

| # | ประเด็น | ข้อกำหนด | เหตุผล |
|---|---|---|---|
| D1 | ระบบที่ใช้ deploy | Frontend ใช้ Render Static Site, backend ใช้ Docker บน Render และฐานข้อมูลใช้ Neon | ใช้แผนฟรีได้ทั้งหมด รายละเอียดอยู่ในหัวข้อ 10 |
| D2 | Continue as Guest | **ไม่รองรับ** | wireframe ระบุเป็น optional และระบบไม่รวมบุคคลภายนอก หากเปิดใช้ บุคคลทั่วไปจะเห็นชื่อและเวลานัดของผู้สมัครได้ ผู้ประเมินสามารถใช้บัญชี demo ที่ระบุใน README แทน |
| D3 | นัดหมายที่ยกเลิกแล้ว | กู้คืนหรือแก้ไขไม่ได้ ต้องสร้างนัดหมายใหม่ | ประวัติมีความชัดเจน และกติกาไม่ซับซ้อน |
| D4 | นัดหมายที่เวลาทับซ้อน | ไม่อนุญาต ทั้งฝั่งผู้สมัครและผู้สัมภาษณ์ทุกคน | บุคคลหนึ่งไม่สามารถเข้าร่วมนัดหมายที่มีเวลาทับซ้อนกันได้ ส่วนนัดหมายของบุคคลต่างกันกำหนดเวลาเดียวกันได้ตามปกติ |
| D5 | บัญชีและ role | ผู้ใช้ลงทะเบียนเองได้ แต่ต้องให้ Recruiter อนุมัติและกำหนด role ก่อนจึงเข้าใช้งานได้ ระบบมี 2 role คือ Recruiter และ Interviewer | เว็บไซต์เปิดสาธารณะแต่ระบบไม่รวมบุคคลภายนอก การแบ่ง 2 role มาจากการที่ HR เป็นผู้นัดหมาย และรอบถัดไปมี senior dev หรือ manager เป็นผู้สัมภาษณ์ ซึ่งสอดคล้องกับ "recruiter/engineer notes" ใน wireframe |
| D6 | Manager | ใช้ role Interviewer และมีสิทธิ์เท่ากับ senior dev | ทั้งสองตำแหน่งมีหน้าที่เดียวกันในระบบนี้ คือสัมภาษณ์และให้ feedback |
| D7 | ขอบเขตการเข้าถึงของ Interviewer | เรียกดูนัดหมายและผู้สมัครได้ทั้งหมด แต่ให้ feedback ได้เฉพาะนัดหมายที่ตนเองเป็นผู้สัมภาษณ์ | เป็นทีมภายใน และจำเป็นต้องอ่านผลรอบก่อนเพื่อหลีกเลี่ยงคำถามซ้ำ |
| D8 | ช่อง Interviewers | ไม่บังคับ และเลือกได้หลายคน | wireframe ไม่มีช่องนี้ และ HR อาจนัดผู้สมัครก่อนทราบตัวผู้สัมภาษณ์ |
| D9 | ภาษาของส่วนติดต่อผู้ใช้ | ภาษาอังกฤษ | สอดคล้องกับข้อความในโจทย์ |
| D10 | ผลของผู้สมัคร | In progress / Passed / Rejected เมื่อปิดผลแล้วสร้างนัดหมายเพิ่มไม่ได้ แต่เปิดผลกลับได้ | การสัมภาษณ์หลายรอบควรมีข้อสรุปผล |
| D11 | ประวัติการแก้ไขนัดหมาย | บันทึกผู้สร้าง ผู้แก้ไข ผู้ยกเลิก และรายการที่เปลี่ยนแปลง เมื่อลบนัดหมาย ประวัติจะถูกลบตามไปด้วย | ตรวจสอบได้ว่าผู้ใดเลื่อนนัดหมาย ส่วน Delete หมายถึงการลบถาวร หากต้องการเก็บประวัติให้ใช้ Cancel |
| D12 | รูปแบบรหัสผ่าน | 8–16 ตัวอักษร ประกอบด้วยตัวพิมพ์ใหญ่ ตัวพิมพ์เล็ก ตัวเลข และอักขระพิเศษ อย่างน้อยอย่างละ 1 ตัว | เป็นรูปแบบที่ผู้ใช้คุ้นเคย ส่วนแนวทางปัจจุบันของ NIST ที่เน้นความยาวอยู่ในแผนพัฒนาต่อ (หัวข้อ 13) |
| D13 | อีเมลผู้สมัคร | บังคับกรอก และต้องไม่ซ้ำกันในระบบ | wireframe ไม่มีช่องนี้ แต่การติดต่อผู้สมัครใช้อีเมลเป็นหลัก และใช้จำแนกผู้สมัครที่ชื่อซ้ำกันได้ |

## 2. ความสอดคล้องกับข้อกำหนด

| ข้อกำหนดในโจทย์ | การดำเนินการ |
|---|---|
| เพิ่ม / แก้ไข / ลบ meeting | หน้า Booking Form, หน้า Edit และปุ่ม Delete |
| รายการ meeting แบบมี pagination | Dashboard แสดงหน้าละ 10 รายการ |
| `title` | ช่อง Title หากเว้นว่าง ระบบกำหนดเป็น "ชื่อ – ตำแหน่ง" |
| `description` | ช่อง Notes ในฟอร์ม |
| `due date` | วันที่ เวลาเริ่ม และเวลาสิ้นสุด |
| `status` | Pending / Confirmed / Cancelled |
| ข้อมูลต้องคงอยู่ | PostgreSQL |
| React/Vue + Express/FastAPI/Flask | React + Express (ใช้ TypeScript ทั้งสองส่วน) |
| Container ครบ 3 ส่วน | Docker Compose: `frontend`, `backend`, `db` |
| ช่องใน wireframe ที่ core feature ไม่มี | Candidate, Position, Meeting Type, Interview Notes, Feedback |
| Bonus | Login/logout, UI design, tests, GitHub Actions, deploy online |

**ส่วนที่เพิ่มเติมจากโจทย์:** อีเมลผู้สมัคร, ผู้สัมภาษณ์ของแต่ละนัดหมายพร้อมการตรวจสอบเวลาว่าง, สิทธิ์ตาม role, การลงทะเบียนและอนุมัติบัญชี, ปุ่มนัดรอบถัดไป, ผลของผู้สมัคร, การเพิ่มลงปฏิทิน, ประวัติการแก้ไขนัดหมาย และธีมสว่างกับธีมมืด

**นอกขอบเขต:** Guest, login ผ่าน Google, การยืนยันอีเมล, การกู้คืนหรือเปลี่ยนรหัสผ่าน, การตอบรับหรือปฏิเสธนัดหมายโดยผู้สัมภาษณ์, การส่งอีเมลแจ้งเตือน, การสร้างลิงก์ Zoom/Meet จริง, การแนบไฟล์ และนัดหมายแบบวนซ้ำ (เหตุผลและแนวทางของประเด็นสำคัญอยู่ในหัวข้อ 13)

## 3. ขั้นตอนการใช้งาน

```mermaid
flowchart TD
  S["Sign Up"] -->|"รออนุมัติ"| L["Login"]
  L -->|"Login"| D["Dashboard"]
  D -->|"Team"| T["Team"]
  D -->|"+ Schedule Meeting"| B["Booking Form"]
  D -->|"View Details"| C["Candidate Summary"]
  B -->|"Book Meeting"| C
  C -->|"Schedule Next Round"| B
  C -->|"Edit Meeting"| E["Edit Form"]
  E -->|"Save Changes"| C
  C -->|"Cancel / Delete / Add Feedback"| M["Dialog"]
  M --> C
  D -->|"Logout"| L
```

| Path | หน้า | Recruiter | Interviewer |
|---|---|---|---|
| `/login` | Login | เข้าถึงได้ | เข้าถึงได้ |
| `/signup` | Sign Up | เข้าถึงได้ | เข้าถึงได้ |
| `/team` | Team | ใช้งานได้ | เปลี่ยนเส้นทางไป `/` |
| `/` | Dashboard | ใช้งานได้ครบ | เรียกดูได้ |
| `/meetings/new` | Booking Form | ใช้งานได้ | เปลี่ยนเส้นทางไป `/` |
| `/meetings/:id/edit` | Edit Form | ใช้งานได้ | เปลี่ยนเส้นทางไป `/` |
| `/candidates/:id` | Candidate Summary | ใช้งานได้ครบ | เรียกดู, เพิ่มลงปฏิทิน, เขียน Interview Notes ของตนเอง และให้ feedback ในนัดหมายของตนเอง |
| `/calendar` | My Calendar | ใช้งานได้ | ใช้งานได้ |

หากผู้ใช้ที่ยังไม่ login เปิดหน้าอื่น ระบบต้องนำไปยัง `/login` เมื่อ login สำเร็จให้ไปยัง Dashboard เสมอ ไม่ว่าจะมาจากการ Logout, session หมดอายุ หรือการเปิดลิงก์โดยตรง ระบบไม่จดจำหน้าเดิม เพื่อไม่ให้ผู้ใช้คนถัดไปบนเครื่องเดียวกันถูกนำไปยังหน้าของผู้ใช้คนก่อน

### การลงทะเบียนและอนุมัติบัญชี

1. ผู้ใช้ลงทะเบียนด้วยชื่อ อีเมล รหัสผ่าน และการยืนยันรหัสผ่าน จากนั้นระบบแสดงหน้า "Waiting for approval" โดยยังไม่ login ให้
2. Recruiter เห็นจำนวนบัญชีที่รออนุมัติที่เมนู Team และเลือก Approve พร้อมกำหนด role (ค่าเริ่มต้นคือ Interviewer) หรือเลือก Reject
3. ผู้ใช้ที่ได้รับอนุมัติสามารถ login ได้ตามปกติ ระบบไม่ส่งอีเมลแจ้ง

### การสัมภาษณ์หลายรอบ

นัดหมายหนึ่งรายการเท่ากับการสัมภาษณ์หนึ่งรอบ ผู้สมัครหนึ่งคนมีได้หลายนัดหมาย และแต่ละรอบกำหนดผู้สัมภาษณ์ต่างกันได้ ระบบไม่มี field เลขรอบ ให้ระบุใน `title` เช่น "Round 2 – System design"

1. Recruiter สร้างนัดหมายและเลือกผู้สัมภาษณ์
2. Interviewer login แล้วเห็นนัดหมายของตนเอง พร้อมโน้ตและ feedback จากรอบก่อน
3. Interviewer ให้ feedback ได้เมื่อนัดหมายเริ่มแล้ว
4. Recruiter พิจารณาผล แล้วเลือก "Schedule Next Round" ซึ่งเปิด Booking Form พร้อมข้อมูลผู้สมัครคนเดิม หรือปิดผลเป็น Passed / Rejected

### สถานะของนัดหมาย

```mermaid
stateDiagram-v2
  direction LR
  [*] --> PENDING
  [*] --> CONFIRMED
  PENDING --> CONFIRMED: Edit
  CONFIRMED --> PENDING: Edit
  PENDING --> CANCELLED: Cancel
  CONFIRMED --> CANCELLED: Cancel
  CANCELLED --> [*]
```

- **Upcoming:** นัดหมายที่ยังไม่สิ้นสุด (`endAt` อยู่หลังเวลาปัจจุบัน) และไม่ถูกยกเลิก
- **History:** นัดหมายที่สิ้นสุดแล้วหรือถูกยกเลิก ระบบคำนวณเมื่อเรียกดู โดยไม่จัดเก็บเป็นสถานะแยก
- **Cancel** เก็บข้อมูลไว้ใน History ส่วน **Delete** ลบนัดหมาย พร้อม feedback และประวัติของนัดหมายนั้นอย่างถาวร โดยไม่ลบผู้สมัคร

## 4. ส่วนติดต่อผู้ใช้

ภาพในหัวข้อนี้กำหนดองค์ประกอบและตำแหน่งบนหน้าจอ ส่วนสีและรูปลักษณ์จริงอ้างอิงจาก `docs/design/` และธีมมืดจาก `docs/design/dark/` หากข้อมูลไม่ตรงกัน ให้ยึดข้อความในเอกสารนี้ก่อน ตามด้วย `docs/design/` และภาพ wireframe ตามลำดับ

### 4.1 Login

![Login](wireframes/1-login.png)

กรณีรหัสผ่านไม่ถูกต้องหรือไม่พบอีเมล ระบบต้องแสดงข้อความเดียวกันว่า "Incorrect email or password" กรณีรหัสผ่านถูกต้องแต่บัญชียังไม่ได้รับอนุมัติหรือถูกปิดใช้งาน ระบบต้องแจ้งสถานะตามจริง

### 4.2 Dashboard

![Dashboard](wireframes/2-dashboard.png)

- Upcoming เรียงจากนัดหมายที่ใกล้ที่สุด ส่วน History เรียงจากล่าสุด
- หัวการ์ดแสดง "ชื่อผู้สมัคร – ตำแหน่ง" เสมอ หาก `title` ของนัดหมายต่างจากหัวการ์ด ให้แสดง `title` เป็นบรรทัดรองใต้หัวการ์ด เช่น "Round 2 – System design" เพื่อให้ทราบรอบสัมภาษณ์ และทราบเหตุที่การ์ดปรากฏในผลการค้นหา
- การ์ดแต่ละใบแสดงชื่อผู้สัมภาษณ์ หากยังไม่มีให้แสดง "No interviewer yet" โดยไม่แสดงอีเมลเพื่อให้การ์ดกระชับ ผู้ใช้ดูอีเมลได้ในหน้า Candidate Summary
- "My interviews only" แสดงเฉพาะนัดหมายที่ผู้ใช้เป็นผู้สัมภาษณ์ เมื่อเปิดครั้งแรก ระบบเลือกตัวกรองนี้ให้ผู้ใช้ที่ไม่มีสิทธิ์ `meeting:create` (Interviewer) และไม่เลือกให้ Recruiter
- "+ Schedule Meeting" แสดงเฉพาะ Recruiter
- ตัวกรอง "My interviews only" ต้องระบุ `mine=true` หรือ `mine=false` ใน URL ของหน้าเสมอ รวมถึงค่าเริ่มต้นเมื่อเปิดครั้งแรก โดยแทนที่ URL เดิมและไม่เพิ่มประวัติของ browser
- แท็บ คำค้น ตัวกรอง และเลขหน้าต้องเก็บใน URL เพื่อให้การ refresh หรือแชร์ลิงก์แสดงผลเดิม เมื่อเปลี่ยนแท็บ คำค้น หรือตัวกรอง ให้กลับไปหน้า 1 หากเลขหน้าใน URL เกินจำนวนจริง ให้แสดงหน้าสุดท้ายที่มีข้อมูล
- หัวของหน้าแสดง "Upcoming Meetings" ในแท็บ Upcoming และ "Meeting History" ในแท็บ History
- การ์ดในแท็บ History ใช้พื้นสีเทาต่างจากแท็บ Upcoming นัดหมายที่สิ้นสุดแล้วแสดงป้าย "Ended" สีเทาคู่กับสถานะเดิม ส่วนนัดหมายที่ยกเลิกแสดงเฉพาะ Cancelled โดยห้ามลดความเข้มของตัวอักษรจนอ่านยาก
- กรณีไม่มีนัดหมายในแท็บ Upcoming ให้แสดงข้อความเชิญชวน Recruiter สร้างนัดหมายแรก และแสดง "No upcoming meetings" พร้อม "You have no interviews scheduled yet." แก่ Interviewer ส่วนแท็บ History แสดง "No past meetings" พร้อม "Meetings appear here after they end or are cancelled." ทั้งสอง role
- กรณีค้นหาไม่พบ ให้แสดง "No meetings match your search" พร้อมปุ่ม "Clear filters" ซึ่งคืน "My interviews only" เป็นค่าเริ่มต้นของ role นั้น โดยค่าเริ่มต้นนี้ไม่นับเป็นการกรอง
- ตัวกรองสถานะมีตัวเลือกเหมือนกันทั้งสองแท็บ เนื่องจาก Upcoming ไม่รวมนัดหมายที่ยกเลิกแล้ว การเลือก Cancelled ในแท็บนี้จึงแสดงผลเช่นเดียวกับกรณีค้นหาไม่พบ
- การเปลี่ยนแท็บ สถานะ "My interviews only" และเลขหน้าโดยผู้ใช้เพิ่มประวัติของ browser ส่วนการพิมพ์คำค้นแทนที่ URL เดิม
- ระหว่างรอผลของคำค้น ตัวกรอง หรือเลขหน้าใหม่ในแท็บเดิม ให้คงรายการเดิมไว้ และแสดงสัญลักษณ์กำลังโหลดในช่องค้นหา
- หากโหลดรายการซ้ำไม่สำเร็จ ให้คงรายการเดิมไว้ พร้อมข้อความ "Couldn't load meetings" และปุ่ม "Try again"

### 4.3 Booking Form

![Booking Form](wireframes/3-booking.png)

**ผู้สมัคร**

- ช่อง Candidate Name ค้นหาผู้สมัครเดิมได้จากชื่อหรืออีเมล รายการผลลัพธ์แสดงชื่อ อีเมล และตำแหน่ง เมื่อเลือกแล้ว ช่อง Email และ Position จะถูกล็อกตามข้อมูลเดิม
- ใต้ช่อง Candidate Name ให้แสดง "Pick someone from the list, or type a new name to add them."
- หากไม่เลือกจากรายการ ระบบถือเป็นผู้สมัครใหม่และต้องกรอก Candidate Email หากอีเมลซ้ำกับผู้สมัครเดิม ให้แจ้งที่ช่อง Email ว่าซ้ำกับผู้ใด พร้อมปุ่ม "Use this candidate" หากผู้สมัครเดิมปิดผลแล้ว ให้แสดงผลการสัมภาษณ์พร้อมปุ่ม "View candidate" แทนปุ่มนี้ ซึ่งนำไปยังหน้า Candidate Summary เช่นเดียวกับการเลือกผู้สมัครที่ปิดผลแล้วจากรายการ
- ผู้สมัครที่ปิดผลแล้วยังปรากฏในรายการค้นหาพร้อมผลการสัมภาษณ์ (Passed / Rejected) และข้อความ "Reopen to schedule" เพื่อป้องกันการกรอกเป็นผู้สมัครใหม่ซ้ำ เมื่อเลือกให้นำไปยังหน้า Candidate Summary ของผู้สมัครคนนั้นพร้อมข้อความ "Reopen this candidate to schedule a meeting" โดยไม่เลือกผู้สมัครคนนั้นในฟอร์ม หากมีข้อมูลที่ยังไม่ได้บันทึก ให้เตือนก่อนออกจากหน้าตามข้อกำหนดร่วม แต่ไม่นับช่องของผู้สมัคร (Candidate Name, Candidate Email และ Position) เนื่องจากเป็นข้อมูลของผู้สมัครที่ผู้ใช้เลิกกรอกแล้ว หากผู้สมัครถูกเปิดผลกลับแล้วก่อนผู้ใช้เลือก ให้เลือกผู้สมัครคนนั้นในฟอร์มตามปกติ
- เมื่อเปิดจาก "Schedule Next Round" (`/meetings/new?candidateId=…`) ระบบต้องเลือกผู้สมัครคนนั้นไว้ล่วงหน้า หากผู้สมัครปิดผลแล้ว ให้นำไปยังหน้า Candidate Summary พร้อมข้อความ "Reopen this candidate to schedule a meeting"

**ผู้สัมภาษณ์และเวลา**

- Interviewers เลือกได้หลายคนจากผู้ใช้ทุกคนที่บัญชีเป็น `ACTIVE` รวมถึง Recruiter เนื่องจาก HR อาจสัมภาษณ์รอบแรกเอง รายชื่อแสดงทั้งชื่อและอีเมล และค้นหาได้จากทั้งสองอย่าง เพื่อป้องกันการเลือกผิดกรณีชื่อซ้ำ
- เมื่อกรอกวันและเวลาครบ รายชื่อผู้สัมภาษณ์ต้องแสดงสถานะ Available หรือ Busy ผู้ที่มีสถานะ Busy เลือกไม่ได้ หากเปลี่ยนเวลาแล้วผู้ที่เลือกไว้ไม่ว่าง ให้แสดงคำเตือนที่ชื่อผู้นั้น
- ช่อง Date, Start และ End ต้องไม่ให้เลือกวันที่และเวลาที่ผ่านมาแล้ว และ End ต้องไม่ให้เลือกเวลาที่ไม่อยู่หลัง Start หากผู้ใช้พิมพ์เองหรือเวลาผ่านไประหว่างกรอก ให้แจ้งที่ช่องนั้นเมื่อบันทึก ส่วนหน้า Edit ของนัดหมายที่เริ่มไปแล้วต้องยังแก้ไขช่องอื่นได้โดยไม่ต้องเปลี่ยนเวลา
- เนื่องจากอาจมีผู้ใช้อื่นจองเวลาเดียวกันระหว่างกรอกฟอร์ม backend ต้องตรวจสอบซ้ำเมื่อบันทึกเสมอ หากเวลาทับซ้อน ให้แจ้งที่ช่องเวลาว่าเกิดจากผู้สมัคร หรือผู้สัมภาษณ์คนใด

**การแก้ไขและบันทึก**

- หน้า Edit ใช้ฟอร์มเดียวกัน แต่เปลี่ยนผู้สมัครไม่ได้ และปุ่มเป็น "Save Changes" โดยส่งไปยัง API เฉพาะช่องที่ผู้ใช้เปลี่ยน หากไม่มีการเปลี่ยนแปลง ปุ่มต้องกดไม่ได้
- กรณีเปิดหน้า Edit ของนัดหมายที่ยกเลิกแล้วโดยตรง ให้นำไปยังหน้า Candidate Summary ของผู้สมัครคนนั้น พร้อมข้อความ "Cancelled meetings can't be edited"
- ผู้สัมภาษณ์เดิมที่บัญชีถูกปิดใช้งานแล้วไม่อยู่ใน `/interviewers` ให้ใช้ชื่อจากข้อมูลนัดหมาย แสดงกำกับว่า "Disabled" และคงไว้หรือนำออกได้
- หากบันทึกไม่สำเร็จ ข้อมูลที่กรอกไว้ต้องไม่สูญหาย
- หากแก้ไขชื่อหลังเลือกผู้สมัครเดิม ให้ถือว่ายกเลิกการเลือก และล้างช่อง Email กับ Position เพื่อกรอกใหม่
- เมื่อบันทึกสำเร็จ ให้แสดง "Meeting booked" หรือ "Changes saved" แล้วไปยังหน้า Candidate Summary โดยปุ่ม Back ของ browser ต้องไม่กลับมายังฟอร์ม
- ปุ่ม Back ในฟอร์มกลับไปยังหน้าก่อนหน้า หากเปิดจากลิงก์โดยตรง ให้ไปยังหน้า Candidate Summary ของผู้สมัครคนนั้น หรือ Dashboard หากขณะเปิดหน้ายังไม่ได้ระบุผู้สมัคร แม้จะเลือกผู้สมัครในฟอร์มภายหลัง
- Error ที่ไม่ได้เกิดจากช่องใดช่องหนึ่ง ให้แสดงเหนือปุ่มบันทึก
- ข้อจำกัดที่ยอมรับ: ฟอร์มมีช่องวันที่เพียงช่องเดียว นัดหมายจึงต้องเริ่มและสิ้นสุดภายในวันเดียวกันตามเวลาในเครื่องของผู้กรอก นัดหมายที่คร่อมเที่ยงคืนเนื่องจาก timezone ต่างกันยังแก้ไขช่องอื่นได้ แต่หากแก้ไขเวลา ต้องกำหนดให้สิ้นสุดภายในวันเดียวกัน

### 4.4 Candidate Summary

![Candidate Summary](wireframes/4-candidate.png)

| ปุ่ม | ผู้มีสิทธิ์เห็น | เงื่อนไขการแสดง |
|---|---|---|
| Schedule Next Round | Recruiter | ผลเป็น In progress |
| Edit Candidate | Recruiter | แสดงเสมอ เปิด dialog สำหรับแก้ไขชื่อ อีเมล และตำแหน่ง |
| เปลี่ยนผลผู้สมัคร | Recruiter | แสดงเสมอ แต่เลือก Passed / Rejected ไม่ได้หากยังมีนัดหมายที่ยังไม่สิ้นสุด |
| Add to Calendar | ทั้งสอง role | ยังไม่ถูกยกเลิก และยังไม่สิ้นสุด |
| Activity | ทั้งสอง role | ทุกนัดหมาย ระบบโหลดประวัติของนัดหมายนั้นเมื่อผู้ใช้กด กรณีแก้ไข Notes ของนัดหมาย ให้แสดง "Demo Recruiter updated the meeting notes" และห้ามแสดง null แต่ละบรรทัดขึ้นต้นด้วยชื่อผู้ทำ เช่น "Demo Recruiter created the meeting", "Demo Recruiter cancelled the meeting" และ "Demo Recruiter changed the title: <เดิม> → <ใหม่>" (ใช้กับ title, time, end time, status, meeting type และ interviewers ค่าว่างแสดงเป็น "none") หากเลื่อนทั้งนัดหมายโดยความยาวเท่าเดิม ให้แสดงเฉพาะบรรทัดของ time เพราะเวลาสิ้นสุดเลื่อนตามกัน ตามด้วยวันที่ |
| Edit Meeting | Recruiter | ยังไม่ถูกยกเลิก |
| Cancel Meeting | Recruiter | ยังไม่ถูกยกเลิก และยังไม่สิ้นสุด |
| Delete | Recruiter | ทุกนัดหมาย |
| Add Feedback | Recruiter และ Interviewer ของนัดหมายนั้น | ยังไม่ถูกยกเลิก และเริ่มแล้ว จึงแสดงได้ทั้งใน Meeting Info (อยู่ระหว่างสัมภาษณ์) และ History (สิ้นสุดแล้ว) |
| Save Notes | ทั้งสอง role | แสดงเสมอ และบันทึกเฉพาะโน้ตของตนเอง |

ผู้สมัครและผู้สัมภาษณ์ของแต่ละนัดหมายแสดงทั้งชื่อและอีเมล เมื่อกดอีเมลให้เปิดโปรแกรมอีเมล หากแก้ไขชื่อหรือตำแหน่งของผู้สมัคร title ของนัดหมายเดิมไม่เปลี่ยนตาม

**Add to Calendar** ดาวน์โหลดไฟล์ `.ics` ของนัดหมาย หากดาวน์โหลดไม่สำเร็จต้องไม่ปล่อยให้ browser แสดงเพียงว่าดาวน์โหลดล้มเหลว ให้แจ้งข้อความสั้นตาม `error.code` เช่น "This meeting has been cancelled." เมื่อได้ 409 และ "This item no longer exists." เมื่อได้ 404 แล้วโหลดข้อมูลของหน้าใหม่ กรณี 401 ให้ไปหน้า Login ตามข้อกำหนดร่วม กรณีเชื่อมต่อ server ไม่ได้ให้แจ้ง "We couldn't reach the server. Please try again." และระหว่างดาวน์โหลดต้องกดซ้ำไม่ได้

**Meeting Info และ History** แสดงเป็นแท็บ "Meeting Info (n)" และ "History (n)" ต่อจากส่วนหัวของหน้า โดย n คือจำนวนนัดหมายในแท็บนั้น แทนการเรียงเป็นสองส่วนตาม wireframe เนื่องจากผู้สมัครที่สัมภาษณ์หลายรอบทำให้หน้ายาวเกินไป โจทย์กำหนดให้มีทั้งสองส่วนโดยไม่ได้กำหนดการจัดวาง

- เมื่อเปิดหน้า ให้เลือกแท็บ Meeting Info หากมีนัดหมายที่ยังไม่สิ้นสุด มิฉะนั้นให้เลือกแท็บ History หลังจากนั้นระบบต้องไม่สลับแท็บเอง เช่น เมื่อยกเลิกนัดหมายสุดท้ายในแท็บ Meeting Info
- แท็บที่ผู้ใช้เลือกไม่เก็บใน URL ต่างจาก Dashboard ทุกครั้งที่เข้าหน้านี้ รวมถึงการ refresh และการกด Back หรือ Forward ของ browser ให้เลือกแท็บตามกติกาข้างต้นใหม่ และการเปลี่ยนแท็บไม่เพิ่มประวัติของ browser
- ข้อความเมื่อไม่มีนัดหมายยังเป็น "No upcoming meetings" และ "No past meetings"
- Interview Notes อยู่ต่อจากแท็บและแสดงเสมอไม่ว่าจะเลือกแท็บใด

**Interview Notes แยกตามผู้เขียน** ผู้ใช้แต่ละคนมีโน้ตของตนเองได้ 1 รายการต่อผู้สมัคร 1 คน

- ช่อง "My notes" อยู่บนสุดและแก้ไขได้เฉพาะของตนเอง ถัดลงมาเป็นโน้ตของผู้อื่นซึ่งอ่านได้อย่างเดียว แสดงพร้อมชื่อและวันที่แก้ไขล่าสุด เรียงจากล่าสุด
- เมื่อมีโน้ตของตนเองที่บันทึกแล้ว ให้แสดง "Last saved" พร้อมวันที่และเวลาที่บันทึกล่าสุดข้างปุ่ม Save Notes เช่น "Last saved Dec 17, 2026 · 8:30 PM" เพื่อให้ทราบว่าข้อความในช่องถูกบันทึกแล้ว โดยไม่แสดงโน้ตของตนเองซ้ำในรายการของผู้อื่น
- การลบข้อความจนว่างแล้วกด Save Notes ถือเป็นการลบโน้ตของตนเอง
- โน้ตแก้ไขได้ตลอดและไม่ผูกกับนัดหมาย ต่างจาก feedback ซึ่งเป็นคะแนนของแต่ละรอบ และแก้ไขไม่ได้หลังบันทึก

Notes ในฟอร์มเป็นข้อมูลของนัดหมายแต่ละรายการ ให้แสดงใต้รายละเอียดนัดหมายเมื่อมีข้อความ

### 4.5 Dialog

![Dialogs](wireframes/5-dialogs.png)

การ Reject และ Disable บัญชีในหน้า Team ใช้ dialog ยืนยันรูปแบบเดียวกับ Cancel Meeting โดยมีข้อความดังนี้

| การทำงาน | หัวข้อ | ข้อความ | ปุ่ม |
|---|---|---|---|
| Reject | Reject this request? | They won't be able to log in. You can enable the account later. | Keep Request, Reject |
| Disable | Disable this account? | They will lose access right away. You can enable the account later. | Keep Account, Disable |

### 4.6 Sign Up

![Sign Up](wireframes/6-signup.png)

- รหัสผ่านต้องเป็นไปตามเงื่อนไขทุกข้อ:
  - ยาว 8–16 ตัวอักษร
  - มีตัวพิมพ์ใหญ่ (A–Z), ตัวพิมพ์เล็ก (a–z) และตัวเลข (0–9) อย่างน้อยอย่างละ 1 ตัว
  - มีอักขระพิเศษอย่างน้อย 1 ตัวจาก `! @ # $ % ^ & * _ - . ?`
  - ไม่อนุญาตให้ใช้ตัวอักษรอื่นนอกเหนือจากนี้ เช่น เว้นวรรคหรือภาษาไทย
- แสดงรายการเงื่อนไขใต้ช่องรหัสผ่าน และระบุผลทีละข้อระหว่างพิมพ์ โดยใช้ข้อความหรือเครื่องหมายประกอบ ไม่ใช้สีเพียงอย่างเดียว เครื่องหมายของแต่ละข้อมีชื่อสำหรับโปรแกรมอ่านหน้าจอว่า "Met" หรือ "Not met"
- ไม่อนุญาตรหัสผ่านที่ใช้กันแพร่หลายแม้จะครบเงื่อนไข เช่น `Password1!` ให้แสดงข้อความ "This password is too easy to guess" โดยเปรียบเทียบทั้งรหัสและไม่คำนึงถึงตัวพิมพ์เล็กใหญ่
- ช่องรหัสผ่านทุกช่องต้องวางข้อความจาก password manager ได้
- Confirm Password ต้องตรงกับรหัสผ่าน หากไม่ตรงให้แจ้งที่ช่องนั้นว่า "Passwords do not match" โดยตรวจสอบที่ frontend เท่านั้น และไม่ส่งช่องนี้ไปยัง API
- ช่องรหัสผ่านทุกช่อง รวมถึงหน้า Login ต้องมีปุ่ม Show / Hide
- หากอีเมลมีบัญชีอยู่แล้ว ให้แจ้งที่ช่อง Email
- หากพิมพ์ตัวอักษรที่ไม่อนุญาต ให้แจ้งใต้ช่องรหัสผ่านทันทีว่า "Use only letters, numbers and ! @ # $ % ^ & * _ - . ?" และหากกด Sign Up ขณะที่ยังไม่ครบเงื่อนไข ให้แจ้งที่ช่องนั้นว่า "Meet every rule below"
- ข้อความเมื่อเว้นว่างหรือรูปแบบไม่ถูกต้อง: "Enter your name", "Enter your email", "Enter a valid email address" (เช่นเดียวกับหน้า Login), "Enter a password" และ "Enter the password again"
- เมื่อลงทะเบียนสำเร็จ ให้แสดง "Waiting for approval" แทนฟอร์มในหน้า `/signup` โดยไม่เปลี่ยน path และปุ่ม "Back to Login" ไปยัง `/login` หาก refresh หน้าให้แสดงฟอร์มว่างตามปกติ

### 4.7 Team

![Team](wireframes/7-team.png)

หน้านี้เข้าถึงได้เฉพาะ Recruiter แบ่งเป็นรายการรออนุมัติและรายชื่อสมาชิก Recruiter สามารถเปลี่ยน role ปิดใช้งาน และเปิดใช้งานบัญชีได้ ยกเว้นบัญชีของตนเอง ผู้ใช้ที่บัญชีถูกปิดใช้งานยังคงมีชื่อในนัดหมายและ feedback เดิม การกด Reject หรือ Disable ต้องมีการยืนยันก่อน ผู้ที่ถูก Reject จะมีสถานะ `DISABLED` ย้ายไปอยู่ในรายชื่อสมาชิก และเปิดใช้งานบัญชีภายหลังได้

- เมนู Team แสดงจำนวนบัญชีที่รออนุมัติในรูปแบบ "Team (n)" และแสดงเพียง "Team" เมื่อไม่มีผู้รอ จำนวนต้องปรับปรุงเมื่อเปลี่ยนหน้า เมื่อกลับมาที่แท็บของ browser และหลังการแก้ไขบัญชีในหน้า Team โดยไม่ต้องโหลดซ้ำเป็นระยะ การบันทึกอื่นในแอปไม่เปลี่ยนจำนวนผู้รอ ส่วนผู้ลงทะเบียนใหม่จะปรากฏเมื่อเปลี่ยนหน้าหรือกลับมาที่แท็บ
- ส่วนรออนุมัติแสดงหัวข้อ "Waiting for approval (n)" เสมอ หากไม่มีผู้รอให้แสดง "No one is waiting for approval"
- role ของผู้รออนุมัติส่งพร้อมการ Approve ส่วนการเปลี่ยน role ของสมาชิกบันทึกทันทีเมื่อเลือกโดยไม่ต้องยืนยัน เนื่องจากเปลี่ยนกลับได้ทันที
- ข้อความเมื่อสำเร็จ: "Account approved", "Request rejected", "Role changed", "Account disabled" และ "Account enabled"

### ข้อกำหนดร่วมของทุกหน้า

- มีปุ่มสลับธีมสว่าง / มืด บนแถบเมนู สำหรับหน้า Login และ Sign Up อยู่มุมขวาบน และบนมือถืออยู่ในเมนู ☰ เมื่อเปิดครั้งแรกให้ใช้ธีมตามอุปกรณ์ของผู้ใช้ หากผู้ใช้เลือกธีมแล้วให้จดจำไว้ใน browser นั้น และระหว่างโหลดหน้าต้องไม่แสดงอีกธีมแทรกขึ้นมาก่อน
- ปุ่ม ลิงก์ ช่องเลือก และรายการที่ซ้ำกันในแต่ละแถวหรือการ์ด ต้องมีชื่อสำหรับโปรแกรมอ่านหน้าจอที่บอกว่าเป็นของรายการใด โดยขึ้นต้นด้วยข้อความที่มองเห็น เช่น "Approve Nok" ตาม WCAG 2.2 ข้อ 2.5.3
- ตัวอักษรของทั้งสองธีมต้องมีอัตราส่วน contrast กับพื้นหลังอย่างน้อย 4.5:1 รวมถึง placeholder ยกเว้นตัวอักษรของปุ่มหรือช่องที่ถูกปิดใช้งาน (disabled) ตาม WCAG 2.2 ข้อ 1.4.3
- มีสถานะกำลังโหลด และสถานะ error ที่กดลองใหม่ได้ รวมทั้งใช้งานด้วยคีย์บอร์ดได้
- เมื่อสร้าง แก้ไข ยกเลิก ลบ หรือบันทึกสำเร็จ ให้แสดงข้อความแจ้งสั้น ๆ ได้แก่ "Meeting booked", "Changes saved" (แก้ไขนัดหมายหรือข้อมูลผู้สมัคร), "Meeting cancelled", "Meeting deleted", "Feedback saved", "Notes saved" ("Notes deleted" เมื่อบันทึกโน้ตว่าง), "Outcome saved" และข้อความของหน้า Team ในหัวข้อ 4.7 และระหว่างส่งข้อมูลต้องไม่สามารถกดปุ่มซ้ำได้
- หากมีข้อมูลในฟอร์มที่ยังไม่ได้บันทึก ต้องแจ้งเตือนก่อนออกจากหน้า ด้วย dialog "Leave without saving?" ข้อความ "What you entered will be lost." และปุ่ม Stay, Leave ส่วนการปิดแท็บหรือ refresh ใช้กล่องเตือนของ browser ยกเว้นกรณี Logout หรือ session หมดอายุ ให้ไปหน้า Login โดยไม่เตือน
- หาก session หมดอายุระหว่างใช้งาน ให้นำไปยังหน้า Login พร้อมข้อความ "Your session has expired"
- หากผู้ใช้ที่ login อยู่แล้วเปิด `/login` หรือ `/signup` ให้นำไปยัง `/`
- หากเปิด path ที่ไม่มีอยู่ หรือผู้สมัครหรือนัดหมายที่ถูกลบแล้ว ให้แสดงหน้า Not Found ที่มีหัวข้อ "Page not found" พร้อมปุ่ม "Back to Dashboard"

### 4.8 Responsive

![Mobile](wireframes/8-mobile.png)

ระบบต้องใช้งานได้ครบทุกฟังก์ชันบนหน้าจอกว้างตั้งแต่ 360px ขึ้นไป โดยไม่ต้องเลื่อนในแนวนอน มือถือและ desktop ใช้หน้าและ component ชุดเดียวกัน

| ส่วน | มือถือ (ต่ำกว่า 768px) | แท็บเล็ต (768–991px) | Desktop (992px ขึ้นไป) |
|---|---|---|---|
| เมนูบน | ปุ่ม ☰ เปิดเมนู ซึ่งมีชื่อผู้ใช้และ Logout อยู่ภายใน | แสดงครบ | แสดงครบ |
| Dashboard | การ์ดเรียงแนวตั้ง ปุ่มเต็มความกว้าง ช่องค้นหาและตัวกรองอยู่คนละแถว | เหมือน desktop | ตาม wireframe 4.2 |
| Booking / Edit | แถวละหนึ่งช่อง ยกเว้น Start กับ End ที่อยู่คู่กัน ปุ่มบันทึกเต็มความกว้าง | เหมือน desktop | แถวละ 2 ช่อง ยกเว้น Date, Start และ End ที่อยู่แถวเดียวกัน |
| Candidate Summary | ปุ่มหลักอยู่ใต้ชื่อ ปุ่มในการ์ดขึ้นแถวใหม่ได้ | เหมือน desktop | ตาม wireframe 4.4 ยกเว้นแท็บ Meeting Info และ History (หัวข้อ 4.4) |
| Team | Role และปุ่มอยู่ใต้ชื่อกับอีเมล | เหมือน desktop | ตาม wireframe 4.7 |
| My Calendar | รายการของวันที่เลือกอยู่ใต้ปฏิทิน | เหมือนมือถือ | ปฏิทินอยู่ซ้าย รายการของวันที่เลือกอยู่ขวา |
| Dialog | กว้างเกือบเต็มจอ หากเนื้อหายาวให้เลื่อนภายใน | กว้างคงที่ อยู่กลางจอ | กว้างคงที่ อยู่กลางจอ |

- บนมือถือ ปุ่มและช่องที่กดได้ต้องสูงอย่างน้อย 44px และตัวอักษรในช่องกรอกต้องไม่เล็กกว่า 16px เพื่อป้องกันการซูมอัตโนมัติของ iPhone
- บนหน้าจอกว้าง เนื้อหาต้องอยู่กึ่งกลางและกว้างไม่เกิน 1120px
- ชื่อหรือ title ที่ยาวต้องตัดบรรทัดและไม่ล้นออกนอกการ์ด

### 4.9 My Calendar

หน้า `/calendar` แสดงนัดหมายของผู้ใช้เป็นรายเดือน ตามแนวทางในหัวข้อ 13 ข้อ 12 ทั้งสอง role เข้าได้จากไอคอนปฏิทินบนแถบเมนูข้างปุ่มสลับธีม ซึ่งมีชื่อสำหรับ screen reader และ tooltip ว่า "My Calendar" บนมือถืออยู่ในเมนู ☰ เป็นรายการ "My Calendar" หน้านี้ไม่มี wireframe ให้ใช้ Calendar แบบย่อ (`fullscreen={false}`) ของ Ant Design ทุกขนาดจอ

- หัวของหน้าแสดง "My Calendar" และบรรทัดรอง "Meetings where you are an interviewer. Cancelled meetings are not shown." พร้อม timezone แบบเดียวกับหน้าอื่น เช่น "Times shown in Asia/Bangkok (GMT+7)"
- ส่วนหัวของปฏิทินเรียงจากซ้ายเป็นปุ่ม "Previous month" และ "Next month" ตามด้วยชื่อเดือน เช่น "December 2026" และปุ่ม "Today" ทางขวา โดยไม่มีมุมมองรายปี
- ขอข้อมูลจาก `GET /calendar` ครอบคลุมทุกช่องที่ตารางแสดง รวมวันของเดือนก่อนและเดือนถัดไปในตาราง โดยคำนวณขอบเขตตาม timezone ของ browser
- วันที่มีนัดหมายแสดงจำนวนเป็นตัวเลขใต้วันที่ ไม่ใช้สีหรือจุดเพียงอย่างเดียว และชื่อสำหรับ screen reader ของวันนั้นเป็นเช่น "Dec 17, 2026, 2 meetings" นัดหมายนับในวันที่เริ่มต้น
- เมื่อเปิดหน้าให้เลือกวันนี้ เมื่อเลือกวันให้แสดงหัวข้อวันที่ เช่น "Thu, Dec 17, 2026" พร้อมจำนวนนัดหมายของวันนั้นที่ด้านขวา เช่น "2 meetings" ("1 meeting" เมื่อมีรายการเดียว และไม่แสดงเมื่อไม่มีนัดหมาย) และรายการนัดหมายของวันนั้นเรียงตามเวลาเริ่ม แต่ละรายการแสดงเวลาเริ่มถึงสิ้นสุด, "ชื่อผู้สมัคร – ตำแหน่ง" และ title เป็นบรรทัดรองเมื่อต่างจากหัวรายการ เช่นเดียวกับการ์ดใน Dashboard นัดหมายที่สิ้นสุดแล้วแสดงป้าย "Ended" เมื่อกดรายการให้ไปหน้า Candidate Summary ของผู้สมัครคนนั้น
- วันที่ไม่มีนัดหมายแสดง "No meetings on this day"
- วันที่เลือกเก็บใน URL เป็น `?date=YYYY-MM-DD` ตาม timezone ของ browser เพื่อให้ refresh หรือกด Back แล้วกลับมาเห็นเดือนและวันเดิม การเปลี่ยนเดือนเพิ่มประวัติของ browser ส่วนการเลือกวันในเดือนเดิมแทนที่ URL เดิม หากไม่มีค่าหรือค่าไม่ถูกต้องให้ใช้วันนี้โดยแทนที่ URL เดิม
- เมื่อเปลี่ยนเดือนด้วยปุ่ม ให้เลือกวันที่ 1 ของเดือนนั้น หรือวันนี้หากเป็นเดือนปัจจุบัน การกดวันของเดือนอื่นที่แสดงในตารางให้ไปยังเดือนนั้นและเลือกวันนั้น
- ระหว่างโหลดครั้งแรกแสดงสัญลักษณ์กำลังโหลด ระหว่างโหลดเดือนใหม่ให้แสดงตารางของเดือนใหม่โดยยังไม่มีจำนวนนัดหมาย พร้อมสัญลักษณ์กำลังโหลดทับตารางวันและรายการ โดยปุ่มในส่วนหัวของปฏิทินยังกดได้ ห้ามแสดงจำนวนของเดือนเดิม เนื่องจากวันที่ไม่ตรงกัน หากโหลดไม่สำเร็จให้แสดง "Couldn't load your calendar" พร้อมปุ่ม "Try again" แทนทั้งปฏิทินและรายการ เพื่อไม่ให้ตารางที่ไม่มีตัวเลขดูเหมือนเดือนที่ไม่มีนัดหมาย

## 5. กติกาของระบบ

Backend เป็นผู้ตัดสินกติกาทุกข้อ ส่วน frontend ตรวจสอบซ้ำเพื่อให้ผู้ใช้ทราบผลเร็วขึ้นเท่านั้น

| # | กติกา | ผลเมื่อไม่เป็นไปตามกติกา |
|---|---|---|
| R1 | เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม | 400 `VALIDATION_ERROR` |
| R2 | เวลาเริ่มต้องอยู่ในอนาคต ตรวจสอบเมื่อสร้าง และเมื่อแก้ไขเฉพาะกรณีที่เวลาเริ่มต่างจากค่าเดิม หากส่งค่าเดิมหรือแก้ไขเฉพาะช่องอื่น ไม่ต้องตรวจสอบ | 400 `VALIDATION_ERROR` |
| R3 | ผู้สมัครคนเดียวกันมีนัดหมายที่เวลาทับซ้อนกันไม่ได้ | 409 `CANDIDATE_OVERLAP` |
| R4 | นัดหมายที่ยกเลิกแล้ว แก้ไข ยกเลิกซ้ำ หรือเพิ่ม feedback ไม่ได้ | 409 `MEETING_CANCELLED` |
| R5 | นัดหมายที่สิ้นสุดแล้วยกเลิกไม่ได้ | 409 `MEETING_ENDED` |
| R6 | เพิ่ม feedback ได้เมื่อนัดหมายเริ่มแล้ว เพิ่มได้หลายรายการ แต่แก้ไขหรือลบทีละรายการไม่ได้ | 409 `MEETING_NOT_STARTED` |
| R7 | ผู้ใช้ดำเนินการได้เฉพาะสิ่งที่ role มีสิทธิ์ (ตารางด้านล่าง) | 403 `FORBIDDEN` |
| R8 | ผู้สัมภาษณ์คนเดียวกันมีนัดหมายที่เวลาทับซ้อนกันไม่ได้ | 409 `INTERVIEWER_OVERLAP` |
| R9 | ให้ feedback ได้เฉพาะนัดหมายที่ตนเองเป็นผู้สัมภาษณ์ ยกเว้นมีสิทธิ์ `feedback:create-any` | 403 `FORBIDDEN` |
| R10 | เข้าใช้งานได้เฉพาะบัญชีที่ `ACTIVE` หากบัญชีถูกปิดใช้งานระหว่าง session request ถัดไปได้รับ 401 | เมื่อ login: 403 `ACCOUNT_PENDING` หรือ `ACCOUNT_DISABLED` |
| R11 | เปลี่ยน role หรือสถานะบัญชีของตนเองไม่ได้ เพื่อป้องกันการระงับสิทธิ์ของตนเองโดยไม่ตั้งใจ | 409 `CANNOT_CHANGE_SELF` |
| R12 | ผู้สมัครที่ปิดผลแล้ว สร้างนัดหมายใหม่หรือเปลี่ยนเวลานัดหมายไม่ได้ | 409 `CANDIDATE_CLOSED` |
| R13 | ปิดผลผู้สมัครไม่ได้ หากยังมีนัดหมายที่ยังไม่สิ้นสุดและไม่ถูกยกเลิก | 409 `CANDIDATE_HAS_UPCOMING` |
| R14 | อีเมลผู้สมัครต้องไม่ซ้ำกัน ทั้งเมื่อสร้างและแก้ไข โดยไม่คำนึงถึงตัวพิมพ์เล็กใหญ่ | 409 `CANDIDATE_EXISTS` |

R3 และ R8 ไม่นับนัดหมายที่ยกเลิก และอนุญาตนัดหมายที่ต่อเนื่องกันพอดี (10–11, 11–12) โดยตรวจสอบเมื่อสร้าง เมื่อแก้ไขเวลา และเมื่อเปลี่ยนผู้สัมภาษณ์

หากผิดหลายข้อพร้อมกัน ให้ตอบเพียงข้อแรกตามลำดับต่อไปนี้

1. 401 ยังไม่ login
2. 403 ไม่มี permission ของ endpoint
3. 404 ไม่พบข้อมูลตาม id ใน URL
4. 403 ไม่ใช่ผู้สัมภาษณ์ของนัดหมาย (R9)
5. 400 ข้อมูลไม่ถูกต้อง รวม R1 และ R2
6. 404 ไม่พบ `candidateId` ที่ส่งมา
7. 409 เรียงเป็น สถานะนัดหมาย (R4, R5, R6) → ผู้สมัครปิดผลแล้ว (R12) → อีเมลซ้ำ (R14) → ผู้สมัครเวลาทับซ้อน (R3) → ผู้สัมภาษณ์เวลาทับซ้อน (R8) ส่วน 409 อื่นอยู่ในขั้นนี้เช่นกัน

Login และการลงทะเบียนตรวจ 429 ก่อนทุกข้อ และ login ตรวจต่อเป็น 400 → 401 `INVALID_CREDENTIALS` → 403 สถานะบัญชี (R10)

**การทำงานพร้อมกัน**

- R12 และ R13 ต้องล็อกแถวของผู้สมัคร (`SELECT … FOR UPDATE`) ภายใน transaction ทั้งเมื่อสร้างหรือเลื่อนนัดหมาย และเมื่อปิดผล เพื่อป้องกันกรณีที่ผู้ใช้คนหนึ่งสร้างนัดหมายพร้อมกับที่อีกคนปิดผล
- การแก้ไข ยกเลิก และเพิ่ม feedback ต้องล็อกแถวของนัดหมายแบบเดียวกันก่อนตรวจกติกา เพื่อไม่ให้นัดหมายที่เพิ่งถูกยกเลิกกลับมาใช้งานได้ หากต้องล็อกทั้งสองแถว ให้ล็อกผู้สมัครก่อนนัดหมายเสมอ
- หากฐานข้อมูลแจ้ง deadlock (`40P01`) ให้ทำ transaction ใหม่โดยอัตโนมัติ ไม่เกิน 3 ครั้ง
- หากบันทึกอีเมลเดียวกันพร้อมกันจนขัดกับ unique constraint (`23505`) ต้องตอบ 409 `CANDIDATE_EXISTS` หรือ `EMAIL_TAKEN` เช่นเดียวกับกรณีปกติ

### สิทธิ์ของแต่ละ role

| Permission | Recruiter | Interviewer |
|---|---|---|
| `meeting:read`, `candidate:read` | ✓ | ✓ |
| `meeting:create`, `meeting:update`, `meeting:cancel`, `meeting:delete` | ✓ | – |
| `candidate:update-notes` (เฉพาะโน้ตของตนเอง) | ✓ | ✓ |
| `candidate:update` (ชื่อ อีเมล ตำแหน่ง) | ✓ | – |
| `feedback:create` (เฉพาะนัดหมายที่ตนเองเป็นผู้สัมภาษณ์, R9) | ✓ | ✓ |
| `feedback:create-any` (ทุกนัดหมาย) | ✓ | – |
| `candidate:update-outcome` | ✓ | – |
| `user:manage` (หน้า Team) | ✓ | – |

โค้ดต้องตรวจสอบจาก permission ไม่ใช่ชื่อ role เพื่อให้การเพิ่ม role ในอนาคตแก้ไขเฉพาะตารางนี้ ตารางสิทธิ์อยู่ที่ backend และส่งรายการ permission ให้ frontend ผ่าน `/auth/me` โดย frontend ใช้เพื่อซ่อนปุ่มเท่านั้น และ backend ต้องตรวจสอบซ้ำทุก request

### การป้องกันเวลาทับซ้อนที่ฐานข้อมูล

R3 และ R8 ต้องป้องกันที่ระดับฐานข้อมูลด้วย เนื่องจากการตรวจสอบในโค้ดเพียงอย่างเดียวไม่สามารถป้องกันกรณีที่มีการจองพร้อมกันได้ จึงใช้ exclusion constraint ของ PostgreSQL:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE meetings ADD CONSTRAINT meetings_no_overlap
  EXCLUDE USING gist (candidate_id WITH =, tstzrange(start_at, end_at, '[)') WITH &&)
  WHERE (status <> 'CANCELLED');

ALTER TABLE meeting_interviewers ADD CONSTRAINT interviewers_no_overlap
  EXCLUDE USING gist (user_id WITH =, tstzrange(start_at, end_at, '[)') WITH &&)
  WHERE (status <> 'CANCELLED');
```

Constraint ตรวจสอบได้ครั้งละหนึ่งตาราง `meeting_interviewers` จึงต้องมีสำเนาของ `start_at`, `end_at` และ `status` โดยผูก foreign key ทั้งชุด `(meeting_id, start_at, end_at, status)` กับ `meetings` แบบ `ON UPDATE CASCADE ON DELETE CASCADE` เมื่อแก้ไขหรือยกเลิกนัดหมาย ฐานข้อมูลจะปรับปรุงสำเนาโดยอัตโนมัติ และไม่สามารถบันทึกเวลาที่ไม่ตรงกับนัดหมายได้ แนวทางนี้ผ่านการทดสอบกับ PostgreSQL 18 แล้ว รวมกรณีจองพร้อมกัน

การแก้ไขนัดหมายต้องทำใน transaction เดียวตามลำดับ: ลบผู้สัมภาษณ์ที่ถูกถอดออก → แก้ไขนัดหมาย → เพิ่มผู้สัมภาษณ์ใหม่ มิฉะนั้นผู้ที่กำลังถูกถอดออกอาจทำให้เกิดข้อผิดพลาดเวลาทับซ้อน

**เวลา:** จัดเก็บและส่งผ่าน API เป็น UTC หน้าจอแปลงตาม timezone ของ browser และแสดงชื่อ timezone กำกับ ในรูปแบบ "Times shown in Asia/Bangkok (GMT+7)" โดยใช้ GMT offset ปัจจุบันของ browser และวางไว้เหนือข้อมูลเวลาของหน้านั้น สำหรับ Dashboard อยู่ใต้หัวของหน้า เพื่อให้ผู้ใช้เห็นก่อนอ่านเวลา ส่วน dialog ยืนยันการยกเลิกหรือลบนัดหมายให้แสดง offset ต่อท้ายเวลา เช่น "Dec 18, 2026 · 11:00 AM – 12:00 PM (GMT+7)" โดยใช้ offset ของวันที่นัดหมาย หน้าที่แสดงเพียงวันที่โดยไม่มีเวลา เช่น วันที่ลงทะเบียนในหน้า Team ไม่ต้องแสดงชื่อ timezone

## 6. สถาปัตยกรรม

```mermaid
flowchart LR
  U["Browser"] --> N["frontend<br/>nginx + React"]
  N -->|"/api/*"| A["backend<br/>Express"]
  A -->|"Prisma"| P[("PostgreSQL")]
```

Browser ติดต่อกับ nginx เพียงจุดเดียว และ nginx ส่งต่อ `/api` ให้ backend จึงไม่ต้องตั้งค่า CORS และใช้ login cookie ได้โดยไม่มีปัญหาข้ามโดเมน

| ส่วน | เทคโนโลยี |
|---|---|
| Frontend | React, TypeScript, Vite, React Router, TanStack Query, Ant Design 6 และ `@ant-design/icons` (รวมฟอร์มและการตรวจสอบช่องกรอก), dayjs, ฟอนต์ Inter ที่จัดเก็บภายในแอป (`@fontsource-variable/inter`), openapi-typescript สำหรับสร้าง type จาก contract |
| Backend | Express, TypeScript, Prisma 7 (ล็อกเวอร์ชัน เนื่องจาก `latest` บน npm เป็น 8.0.0-rc) พร้อม `@prisma/adapter-pg`, Zod, argon2, jsonwebtoken, helmet, express-rate-limit, pino |
| Database | PostgreSQL 18 (เวอร์ชันเดียวกันทั้ง Compose, CI และ Neon) |
| Test | Vitest, Supertest, React Testing Library, MSW, Playwright |

```text
meeting-manager/
├─ backend/    src/modules/{auth,users,meetings,candidates}, prisma/, tests/
├─ frontend/   src/{pages,features,components,api}, tests/, e2e/
├─ docs/       SPEC.md, openapi.yaml, wireframes/, design/, audits/
├─ .github/workflows/
├─ docker-compose.yml
└─ README.md
```

แต่ละ module ของ backend แบ่งเป็น `routes` (รับส่ง HTTP), `service` (กติกา) และ `schema` (ตรวจสอบข้อมูลเข้า) โดย service เรียกใช้ Prisma โดยตรง ไม่มีชั้น repository เนื่องจากไม่จำเป็นสำหรับขนาดของโครงการ

## 7. ฐานข้อมูล

```mermaid
erDiagram
  USER ||--o{ MEETING : creates
  USER ||--o{ MEETING_INTERVIEWER : interviews
  MEETING ||--o{ MEETING_INTERVIEWER : has
  MEETING ||--o{ MEETING_ACTIVITY : logs
  USER ||--o{ MEETING_ACTIVITY : acts
  USER ||--o{ FEEDBACK : writes
  CANDIDATE ||--o{ MEETING : has
  CANDIDATE ||--o{ CANDIDATE_NOTE : has
  USER ||--o{ CANDIDATE_NOTE : writes
  MEETING ||--o{ FEEDBACK : receives
  USER {
    uuid id PK
    string email UK
    string name
    string password_hash
    enum role
    enum status
    timestamptz created_at
    timestamptz updated_at
  }
  CANDIDATE {
    uuid id PK
    string email UK
    string name
    enum position
    enum outcome
    timestamptz created_at
    timestamptz updated_at
  }
  MEETING {
    uuid id PK
    uuid candidate_id FK
    uuid created_by_id FK
    string title
    text description
    timestamptz start_at
    timestamptz end_at
    enum status
    enum type
    timestamptz created_at
    timestamptz updated_at
  }
  CANDIDATE_NOTE {
    uuid candidate_id PK, FK
    uuid author_id PK, FK
    text body
    timestamptz created_at
    timestamptz updated_at
  }
  MEETING_ACTIVITY {
    uuid id PK
    uuid meeting_id FK
    uuid actor_id FK
    enum action
    jsonb changes
    timestamptz created_at
  }
  MEETING_INTERVIEWER {
    uuid meeting_id PK, FK
    uuid user_id PK, FK
    timestamptz start_at
    timestamptz end_at
    enum status
  }
  FEEDBACK {
    uuid id PK
    uuid meeting_id FK
    uuid author_id FK
    int rating
    text comment
    timestamptz created_at
  }
```

**ข้อกำหนดของข้อมูล**

- FEEDBACK และ MEETING_ACTIVITY ไม่มี `updated_at` เนื่องจากแก้ไขไม่ได้หลังบันทึก
- `start_at`, `end_at`, `status` ใน MEETING_INTERVIEWER ซ้ำกับ MEETING โดยเจตนา เพื่อใช้ป้องกันเวลาทับซ้อน (หัวข้อ 5)
- USER: `role` เป็น `RECRUITER`, `INTERVIEWER` (ค่าเริ่มต้น) และ `status` เป็น `PENDING` (ค่าเริ่มต้น), `ACTIVE`, `DISABLED` อีเมลของทั้ง USER และ CANDIDATE จัดเก็บเป็นตัวพิมพ์เล็ก
- `outcome`: `IN_PROGRESS` (ค่าเริ่มต้น), `PASSED`, `REJECTED`
- `action`: `CREATED`, `UPDATED`, `CANCELLED` บันทึกใน transaction เดียวกับการแก้ไขนัดหมาย หากไม่มีค่าใดเปลี่ยนแปลงไม่ต้องบันทึก
- `status` ของนัดหมาย: `PENDING`, `CONFIRMED`, `CANCELLED`
- `type`: `ONSITE`, `ZOOM`, `GOOGLE_MEET`
- `position` และชื่อที่แสดงบนหน้าจอกับใน title: `SOFTWARE_ENGINEER` Software Engineer, `BACKEND_ENGINEER` Backend Engineer, `FRONTEND_ENGINEER` Frontend Engineer, `FULLSTACK_ENGINEER` Full Stack Engineer, `QA_ENGINEER` QA Engineer, `DEVOPS_ENGINEER` DevOps Engineer
- ความยาวสูงสุด: ชื่อผู้ใช้และชื่อผู้สมัคร 100, อีเมล 254, title 200, ข้อความยาว 5,000 ตัวอักษร ผู้สัมภาษณ์ไม่เกิน 10 คนต่อนัดหมาย และ `rating` เป็นเลข 1–5
- กำหนด index ที่ `meetings(start_at, id)` เมื่อลบ meeting แล้ว feedback, รายชื่อผู้สัมภาษณ์ และประวัติของนัดหมายนั้นต้องถูกลบตาม

**ข้อมูลตัวอย่าง**

- เขียนลงฐานข้อมูลโดยตรง ไม่ผ่าน service เนื่องจากต้องมีนัดหมายในอดีตซึ่งขัดกับ R2
- บัญชี: Recruiter 1 คน (Demo Recruiter `recruiter@example.com`), Interviewer 3 คน (Dan เป็น senior dev `dan@example.com`, Mia เป็น manager `mia@example.com`, Ploy `ploy@example.com`) และผู้รออนุมัติ 1 คน (Nok `nok@example.com`) โดย Demo Recruiter เป็นผู้สัมภาษณ์ 3–4 นัดหมาย ทั้งที่ผ่านมาแล้วและที่กำลังจะถึง
- ผู้สมัครครบทุกผล และนัดหมายประมาณ 25 รายการที่มีครบทุกสถานะ โดยต้องมีผู้สมัครที่สัมภาษณ์หลายรอบแล้ว
- วันที่คำนวณจากวันที่รัน เพื่อให้มีทั้ง Upcoming และ History เสมอ เวลาเป็นนาทีเต็ม และกระจายนัดหมายล่วงหน้าประมาณ 6 สัปดาห์ โดยหนาแน่นในสองสัปดาห์แรก
- การรัน seed ซ้ำ:
  - บัญชี demo ทั้ง 5: สร้างหากยังไม่มี และคืนค่า role, สถานะ กับรหัสผ่านทุกครั้ง เผื่อกรณีบัญชีถูกปิดใช้งานโดยไม่ตั้งใจ และไม่เปลี่ยนแปลงบัญชีอื่น
  - ผู้สมัคร นัดหมาย feedback โน้ต และประวัติ: เขียนครั้งเดียวใน transaction เดียว เฉพาะเมื่อยังไม่มีผู้สมัครในระบบ หลังจากนั้นไม่เพิ่ม ไม่เลื่อนวัน และไม่เติมรายการที่ถูกลบ เนื่องจากอาจเขียนทับหรือมีเวลาทับซ้อนกับข้อมูลที่ผู้ใช้สร้างไว้

## 8. API

ทุก endpoint อยู่ภายใต้ `/api` รับส่งเป็น JSON และต้อง login ยกเว้น `register`, `login`, `logout` และ `health` รายละเอียดของทุก field อยู่ใน `openapi.yaml`

- id ใน URL ที่มีรูปแบบไม่ถูกต้องถือว่าไม่พบข้อมูล ได้รับ 404 ส่วน body ที่มี field นอกเหนือจากที่กำหนด หรือ PATCH ที่ไม่ส่ง field ใดเลย ได้รับ 400
- วันเวลาที่ส่งเข้ามาต้องมี timezone กำกับ (`Z` หรือ `+07:00`)

| Method | Path | การทำงาน | สำเร็จ | Permission |
|---|---|---|---|---|
| POST | `/auth/register` | `{name, email, password}` | 201 `{status: "PENDING"}` | – |
| POST | `/auth/login` | `{email, password}` | 200 Session | – |
| POST | `/auth/logout` | ล้าง cookie | 204 | – |
| GET | `/auth/me` | ผู้ใช้ปัจจุบันและสิทธิ์ | 200 Session | login เท่านั้น |
| GET | `/meetings` | รายการนัดหมาย | 200 | `meeting:read` |
| POST | `/meetings` | สร้างนัดหมาย | 201 Meeting | `meeting:create` |
| GET | `/meetings/:id` | นัดหมายรายการเดียว | 200 Meeting | `meeting:read` |
| PATCH | `/meetings/:id` | แก้ไขเฉพาะ field ที่ส่งมา | 200 Meeting | `meeting:update` |
| POST | `/meetings/:id/cancel` | ยกเลิก | 200 Meeting | `meeting:cancel` |
| DELETE | `/meetings/:id` | ลบถาวร | 204 | `meeting:delete` |
| GET | `/meetings/:id/activity` | ประวัติการแก้ไข 50 รายการล่าสุด เรียงจากใหม่สุด | 200 | `meeting:read` |
| GET | `/meetings/:id/ics` | ไฟล์ปฏิทินของนัดหมาย | 200 `text/calendar` | `meeting:read` |
| POST | `/meetings/:id/feedback` | `{rating, comment}` | 201 Feedback | `feedback:create` + R9 |
| GET | `/calendar?from=&to=` | นัดหมายของผู้ใช้ปัจจุบันในช่วงเวลาที่กำหนด | 200 | `meeting:read` |
| GET | `/candidates?q=` | ค้นหาชื่อหรืออีเมลสำหรับ autocomplete ไม่เกิน 10 คน | 200 | `candidate:read` |
| GET | `/candidates/:id` | ข้อมูลหน้า Candidate Summary | 200 | `candidate:read` |
| PATCH | `/candidates/:id` | `{name, email, position}` แก้ไขเฉพาะ field ที่ส่งมา | 200 | `candidate:update` |
| PUT | `/candidates/:id/notes` | `{body}` โน้ตของตนเอง ส่งข้อความว่างหมายถึงลบ | 200 | `candidate:update-notes` |
| PUT | `/candidates/:id/outcome` | `{outcome}` | 200 | `candidate:update-outcome` |
| GET | `/interviewers` | ผู้ที่เลือกเป็นผู้สัมภาษณ์ได้ พร้อมสถานะเวลาว่าง | 200 | `meeting:create` |
| GET | `/users` | สมาชิกและผู้รออนุมัติ | 200 | `user:manage` |
| PATCH | `/users/:id` | `{role, status}` ส่งอย่างใดอย่างหนึ่งหรือทั้งคู่ | 200 User | `user:manage` |
| GET | `/health` | ตรวจสอบว่า API และ DB พร้อมใช้งาน | 200 | – |

### GET /meetings

| Query | ค่า | ค่าเริ่มต้น |
|---|---|---|
| `view` | `upcoming`, `history` | `upcoming` |
| `status` | `PENDING`, `CONFIRMED`, `CANCELLED` | ทั้งหมด |
| `q` | ค้นหาจากชื่อผู้สมัครหรือ title ไม่คำนึงถึงตัวพิมพ์เล็กใหญ่ | – |
| `mine` | `true` เฉพาะนัดหมายที่ผู้ใช้ปัจจุบันเป็นผู้สัมภาษณ์ | `false` |
| `page`, `pageSize` | `pageSize` ไม่เกิน 50 | 1, 10 |

```json
{
  "data": [{
    "id": "0b9c…", "title": "Alice – Software Engineer",
    "description": "System design round",
    "startAt": "2026-12-18T03:00:00.000Z", "endAt": "2026-12-18T04:00:00.000Z",
    "status": "CONFIRMED", "type": "GOOGLE_MEET",
    "candidate": { "id": "77a1…", "name": "Alice", "email": "alice@example.com",
      "position": "SOFTWARE_ENGINEER", "outcome": "IN_PROGRESS" },
    "interviewers": [{ "id": "5d20…", "name": "Dan", "email": "dan@example.com" }],
    "createdAt": "2026-12-16T02:00:00.000Z", "updatedAt": "2026-12-16T02:00:00.000Z"
  }],
  "pagination": { "page": 1, "pageSize": 10, "total": 25, "totalPages": 3 }
}
```

### POST /meetings

```json
{
  "candidate": { "name": "Alice", "email": "alice@example.com", "position": "SOFTWARE_ENGINEER" },
  "title": "", "description": "System design round",
  "startAt": "2026-12-18T10:00:00+07:00", "endAt": "2026-12-18T11:00:00+07:00",
  "status": "PENDING", "type": "GOOGLE_MEET",
  "interviewerIds": ["5d20…"]
}
```

- กรณีผู้สมัครเดิม ให้ส่ง `"candidateId": "…"` แทน `candidate` โดยต้องส่งอย่างใดอย่างหนึ่งเท่านั้น หากไม่พบ `candidateId` ได้รับ 404
- `title` และ `description` ไม่บังคับ ส่วน `status` หากไม่ส่งจะเป็น `PENDING`
- `interviewerIds` ไม่บังคับ หากไม่ส่งหมายถึงยังไม่มีผู้สัมภาษณ์ การส่ง id ซ้ำ, id ที่ไม่มีอยู่จริง หรือเพิ่มผู้ที่บัญชีไม่ได้ `ACTIVE` ได้รับ 400 ส่วนผู้ที่อยู่ในนัดหมายเดิมแล้วบัญชีถูกปิดใช้งานภายหลังยังคงไว้ได้ ข้อผิดพลาดของช่องนี้ใน `details` ต้องใช้ `field: "interviewerIds"` เสมอโดยไม่ระบุลำดับ และระบุชื่อผู้ที่มีปัญหาหากทราบ
- PATCH รับ `title`, `description`, `startAt`, `endAt`, `status`, `type`, `interviewerIds` โดย `interviewerIds` ที่ส่งมาแทนที่รายชื่อเดิมทั้งชุด หาก `title` ว่าง ระบบกำหนดให้ใหม่
- ตัดช่องว่างหัวท้ายของข้อความทุกช่องก่อนตรวจสอบ ยกเว้นรหัสผ่าน
- `POST /meetings/:id/feedback` บังคับทั้ง `rating` (จำนวนเต็ม 1–5) และ `comment` (1–5,000 ตัวอักษรหลังตัดช่องว่าง) ส่วน `PUT /candidates/:id/notes` ส่ง `body` ว่างได้ จึงห้ามใช้ schema เดียวกัน
- POST และ PATCH ไม่รับ `status: "CANCELLED"` การยกเลิกต้องทำผ่าน `/cancel`
- นัดหมายที่ไม่มี Notes คืนค่า `description: null` หากต้องการล้างให้ส่งข้อความว่าง ส่วน `interviewers` เรียงตามชื่อ
- กรณีเวลาทับซ้อน `details` ต้องมี 1 รายการต่อบุคคลที่ติดนัดหมาย ใช้ `field: "startAt"` และข้อความเช่น "Dan is busy at this time." ยกเว้นเมื่อนัดหมายที่ทับซ้อนเพิ่งถูกยกเลิกหรือลบจนหาชื่อไม่พบ ให้ตอบ 409 โดยไม่มี `details` และหน้าจอแสดงข้อความตาม error code ที่ช่องเวลาแทน
- กรณี PATCH ส่งเวลามาเพียงฝั่งเดียว ให้ตรวจสอบ R1 กับค่าที่จัดเก็บไว้ของอีกฝั่ง

### GET /calendar

ใช้กับปฏิทินรายเดือน (หัวข้อ 13 ข้อ 12) ต้องส่ง `from` และ `to` ทั้งคู่ โดย `to` ต้องอยู่หลัง `from` และห่างกันไม่เกิน 45 วัน เพื่อให้ครอบคลุมตารางหนึ่งเดือนซึ่งแสดงไม่เกิน 6 สัปดาห์ หน้าจอเป็นผู้กำหนดช่วงเวลาตาม timezone ของ browser

ระบบคืน `{ "data": [Meeting] }` เฉพาะนัดหมายที่ผู้ใช้ปัจจุบันเป็นผู้สัมภาษณ์ทุก role ยังไม่ถูกยกเลิก และคาบเกี่ยวกับช่วงเวลานั้น (`startAt` ก่อน `to` และ `endAt` หลัง `from`) รวมนัดหมายที่สิ้นสุดแล้ว เรียงตาม `startAt` แล้วตาม `id` โดยไม่แบ่งหน้าเนื่องจากจำกัดช่วงเวลาแล้ว

### GET /interviewers

ส่ง `startAt` และ `endAt` คู่กันเพื่อตรวจสอบเวลาว่าง และส่ง `excludeMeetingId` เมื่อแก้ไขนัดหมายเดิม หากไม่ส่งเวลา `available` มีค่าเป็น `null` ระบบคืนเฉพาะบัญชีที่ `ACTIVE`

### ไฟล์ปฏิทิน (.ics)

ประกอบด้วยชื่อนัดหมาย, เวลาแบบ UTC และประเภทของนัดหมาย โดยไม่รวม Notes เนื่องจากเป็นข้อมูลภายใน และไฟล์อาจถูกส่งต่อให้ผู้สมัคร ใช้ id ของนัดหมายเป็น `UID` ต้อง escape อักขระพิเศษและตัดบรรทัดตาม RFC 5545 นัดหมายที่ยกเลิกแล้วได้รับ 409 `MEETING_CANCELLED`

### รูปแบบอื่น

```json
// Session
{ "user": { "id": "…", "name": "Demo Recruiter", "email": "…", "role": "RECRUITER" },
  "permissions": ["meeting:read", "meeting:create", "…"] }

// Feedback
{ "id": "…", "rating": 4, "comment": "Clear answers",
  "author": { "id": "…", "name": "Dan" }, "createdAt": "…" }

// /candidates/:id ทั้ง GET, PATCH และ PUT: นัดหมายใช้รูปแบบ Meeting และเพิ่ม feedback เรียงจากใหม่สุด
{ "id": "…", "name": "Alice", "email": "alice@example.com", "position": "SOFTWARE_ENGINEER",
  "outcome": "IN_PROGRESS",
  "notes": [{ "author": { "id": "…", "name": "Dan" }, "body": "…", "updatedAt": "…" }],
  "upcomingMeetings": [{ "…": "Meeting", "feedback": [] }],
  "history": [{ "…": "Meeting", "feedback": [] }] }

// GET /candidates?q= เรียงตามชื่อ หากไม่ส่ง q คืน 10 คนแรก
{ "data": [{ "id": "…", "name": "Alice", "email": "alice@example.com",
  "position": "SOFTWARE_ENGINEER", "outcome": "IN_PROGRESS" }] }

// GET /interviewers
{ "data": [{ "id": "…", "name": "Dan", "email": "dan@example.com",
  "role": "INTERVIEWER", "available": true }] }

// GET /users: PATCH คืน User หนึ่งรายการ
{ "data": [{ "id": "…", "name": "Nok", "email": "…", "role": "INTERVIEWER",
  "status": "PENDING", "createdAt": "…" }] }

// GET /meetings/:id/activity: Notes ระบุเพียงว่ามีการเปลี่ยนแปลง ไม่เก็บเนื้อหา ส่วน CREATED และ CANCELLED มี changes ว่าง
{ "data": [{ "id": "…", "action": "UPDATED", "createdAt": "…",
  "actor": { "id": "…", "name": "Demo Recruiter" },
  "changes": [{ "field": "startAt", "from": "…", "to": "…" },
              { "field": "interviewers", "from": ["Dan"], "to": ["Dan", "Mia"] },
              { "field": "description", "from": null, "to": null }] }] }
```

### Error

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Please check the form.",
  "details": [{ "field": "endAt", "message": "End time must be after start time." }] } }
```

| HTTP | Code |
|---|---|
| 400 | `VALIDATION_ERROR` (มี `details`) |
| 401 | `UNAUTHENTICATED`, `INVALID_CREDENTIALS` |
| 403 | `FORBIDDEN`, `ACCOUNT_PENDING`, `ACCOUNT_DISABLED` |
| 404 | `NOT_FOUND` |
| 409 | `CANDIDATE_OVERLAP`, `INTERVIEWER_OVERLAP` (มี `details` ระบุชื่อผู้ที่ติดนัดหมาย), `MEETING_CANCELLED`, `MEETING_ENDED`, `MEETING_NOT_STARTED`, `CANDIDATE_CLOSED`, `CANDIDATE_HAS_UPCOMING`, `CANDIDATE_EXISTS` (มี `candidate` ของผู้สมัครเดิม), `EMAIL_TAKEN`, `CANNOT_CHANGE_SELF` |
| 429 | `RATE_LIMITED` |
| 500 | `INTERNAL_ERROR` (ไม่เปิดเผยรายละเอียดภายใน) |
| 503 | `SERVICE_UNAVAILABLE` (เฉพาะ `/health` เมื่อเชื่อมต่อฐานข้อมูลไม่ได้) |

### ลำดับการจองนัดหมาย

```mermaid
sequenceDiagram
  actor U as Recruiter
  participant F as Frontend
  participant B as Backend
  participant D as PostgreSQL
  U->>F: Book Meeting
  F->>B: POST /api/meetings
  B->>B: ตรวจสิทธิ์และข้อมูล (R1, R2, R7)
  B->>D: transaction: ล็อกผู้สมัครและตรวจ R12, R14 แล้วบันทึก candidate + meeting + interviewers + activity
  alt เวลาทับซ้อนกัน
    D-->>B: ขัดกับ constraint (ยกเลิกทั้ง transaction)
    B-->>F: 409 CANDIDATE_OVERLAP หรือ INTERVIEWER_OVERLAP
    F-->>U: แจ้งที่ช่องเวลา ข้อมูลเดิมยังอยู่
  else สำเร็จ
    D-->>B: บันทึกแล้ว
    B-->>F: 201 Meeting
    F-->>U: แสดงหน้า Candidate Summary
  end
```

## 9. Login และความปลอดภัย

**Session**

- เมื่อ login สำเร็จ ระบบออก JWT อายุ 8 ชั่วโมงใน cookie แบบ `HttpOnly`, `SameSite=Lax` และ `Secure` โดย JavaScript ในหน้าเว็บอ่าน token ไม่ได้
- `Secure` เปิดใช้เป็นค่าเริ่มต้น และปิดด้วย `COOKIE_SECURE=false` เฉพาะเมื่อรันในเครื่อง เนื่องจาก Safari ไม่จัดเก็บ cookie ประเภทนี้บน `http://localhost`
- Token เก็บเฉพาะ id ผู้ใช้ ส่วน role และสถานะบัญชีอ่านจากฐานข้อมูลทุก request การเปลี่ยน role หรือปิดใช้งานบัญชีจึงมีผลทันที

**รหัสผ่านและการป้องกัน**

- รหัสผ่านจัดเก็บเป็น Argon2id hash (memory 19 MiB, 2 รอบ, parallelism 1) ซึ่ง OWASP แนะนำก่อน bcrypt
- Backend ต้องตรวจสอบกติกาของรหัสผ่านเมื่อลงทะเบียนด้วย หากไม่ถูกต้องได้รับ 400 `VALIDATION_ERROR` ที่ช่อง `password` รายการรหัสผ่านที่ใช้แพร่หลายเป็นไฟล์ใน backend และไม่เรียกบริการภายนอก ห้ามแก้ไขหรือตัดรหัสผ่านที่ผู้ใช้กรอก ส่วนหน้า Login ไม่ตรวจสอบรูปแบบ และแจ้งเพียงว่ารหัสผ่านไม่ถูกต้อง
- จำกัดการ login และการลงทะเบียนอย่างละ 10 ครั้งต่อนาทีต่อ IP
- Backend ต้องหยุดทำงานทันทีหากขาด environment variable ที่จำเป็น
- รหัสผ่านของบัญชี demo ระบุไว้ใน README โดยเจตนา เพื่อให้ผู้ประเมินเข้าใช้งานได้ ข้อมูลในระบบเป็นข้อมูลสมมติทั้งหมด
- ไม่ commit ไฟล์ `.env` โดยมีเฉพาะ `.env.example`

**ข้อจำกัดที่ยอมรับ**

- ระบบไม่มีการยืนยันอีเมล ดังนั้น Recruiter ต้องรู้จักผู้ที่ตนอนุมัติ และหน้าลงทะเบียนเปิดเผยได้ว่าอีเมลใดมีบัญชีแล้ว
- Logout ล้าง cookie ใน browser แต่ไม่เพิกถอน token ที่ถูกคัดลอกไปก่อนหน้า
- บน Render ค่า `TRUST_PROXY` ตั้งตามเส้นทางผ่าน Static Site หากมีผู้เรียก URL ของ backend โดยตรง อาจปลอม IP เพื่อเลี่ยงการจำกัดจำนวนครั้งได้

| Backend env | การใช้งาน |
|---|---|
| `DATABASE_URL` | เชื่อมต่อ PostgreSQL |
| `JWT_SECRET` | ลงนาม token ความยาวอย่างน้อย 32 ตัวอักษร |
| `SEED_USER_PASSWORD` | รหัสผ่านของบัญชี demo ทุกบัญชี ต้องเป็นไปตามกติกาเดียวกัน |
| `PORT`, `NODE_ENV` | ตั้งค่าแอปพลิเคชัน |
| `TRUST_PROXY` | จำนวน proxy ที่อยู่หน้า backend ใช้ระบุ IP จริงสำหรับการจำกัดจำนวนครั้ง |
| `COOKIE_SECURE` | ค่าเริ่มต้น `true` |

Frontend container ใช้ `API_UPSTREAM` เพื่อระบุที่อยู่ของ backend ให้ nginx และ `PORT` (ค่าเริ่มต้น 8080)

## 10. Test, CI/CD และ deploy

| ระดับ | ขอบเขต |
|---|---|
| Backend integration | ทุก endpoint และกติกา R1–R14 บน PostgreSQL จริง รวมกรณีจองพร้อมกัน และสิทธิ์ของทั้งสอง role |
| Responsive และธีม | Playwright เปิดทุกหน้าที่ 360, 768 และ 1280px ทั้งธีมสว่างและมืด ต้องไม่มี scroll แนวนอนและตัวอักษรต้องอ่านได้ชัดเจน และเส้นทาง E2E ของ Recruiter ต้องผ่านที่ 360px ด้วย |
| Frontend component | ฟอร์ม, กติกาของรหัสผ่านและ Confirm Password, การแสดง error, session หมดอายุ, ปุ่มตามสถานะนัดหมายและตาม role |
| E2E | 3 เส้นทาง: ลงทะเบียน → Recruiter อนุมัติ → login ได้, Recruiter login → สร้าง → แก้ไข → ยกเลิก → ลบ และ Interviewer login → เห็นนัดหมายของตนเอง → ให้ feedback โดย Frontend เขียนหลังพัฒนาทุกฟีเจอร์เสร็จ ไว้ใน `frontend/e2e/` และรันด้วย `npm run test:e2e` แยกจาก `npm test` กับระบบที่รันผ่าน Compose เท่านั้น ห้ามรันกับเว็บไซต์ที่ deploy แล้ว ทุกขั้นตอนเก็บภาพหน้าจอเป็นหลักฐาน และออกรายงาน Excel พร้อมรายการสิ่งที่ไม่ได้ทดสอบ |

**ในเครื่อง:** รัน `docker compose up --build` แล้วเปิด `http://localhost:8080` ระบบรัน migration และเพิ่มข้อมูลตัวอย่างโดยอัตโนมัติ

**CI (ทุก PR):** lint → typecheck → test → build Docker image → E2E

**CD (เมื่อ merge เข้า `main`):** deploy บน Render เมื่อ CI ผ่านครบเท่านั้น

### Deploy online

| ส่วน | ระบบที่ใช้ | เหตุผล |
|---|---|---|
| Frontend | Render Static Site | เป็นไฟล์ที่ build แล้ว หน้าเว็บจึงไม่ต้องรอ container เริ่มทำงาน |
| Backend | Render Web Service (Docker, แผนฟรี, Singapore) | ใช้ Dockerfile เดียวกับใน Compose |
| Database | Neon แผนฟรี (PostgreSQL 18, Singapore) | รองรับ `btree_gist` ส่วน PostgreSQL แผนฟรีของ Render หมดอายุใน 30 วัน ข้อมูลจึงอาจสูญหายก่อนการประเมิน |

- Static Site ตั้ง rewrite `/api/*` ไปยัง backend ตามด้วย `/*` ไปยัง `/index.html` browser จึงติดต่อเพียงโดเมนเดียวเช่นเดียวกับการรันในเครื่อง
- ผลการทดสอบด้วยแอปเปล่า (16 ธ.ค. 2026): rewrite ส่งต่อ GET, POST, PUT, PATCH, DELETE, body, status และ cookie ครบถ้วน และ `/api` ไม่ถูก cache บน Render ต้องกำหนด `TRUST_PROXY=5` เนื่องจาก request ที่มาทาง Static Site ผ่าน proxy ห้าชั้น
- Backend แผนฟรีหยุดทำงานเมื่อไม่มีการใช้งาน 15 นาที และใช้เวลาเริ่มใหม่ประมาณ 1 นาที จากการทดสอบ Render พัก request ไว้จนกว่า backend พร้อม แล้วจึงตอบ 200 (13 วินาทีกับแอปเปล่า) หากรอเกิน 5 วินาที หรือได้รับ 502/503/504 ที่ไม่ใช่ error ตาม contract หน้าเว็บต้องแสดง "Waking up the server, this can take about a minute" และลองใหม่โดยอัตโนมัติเฉพาะ GET เพื่อป้องกันการบันทึกซ้ำ กรณี GET รอเกิน 5 วินาทีแล้วการเชื่อมต่อหลุดโดยไม่มี status ให้ลองใหม่เช่นกัน แต่หากหลุดก่อนนั้น ให้แสดงหน้า error พร้อมปุ่มลองใหม่ พร้อมระบุไว้ใน README
- Neon แผนฟรีหยุดทำงานเมื่อไม่มีการใช้งาน 5 นาที และเริ่มใหม่ภายในไม่กี่ร้อยมิลลิวินาที backend ที่เพิ่งเริ่มทำงานจึงมักพบฐานข้อมูลที่ยังไม่พร้อม ต้องรอให้เชื่อมต่อฐานข้อมูลได้ก่อนจึงรัน migration
- Migration และข้อมูลตัวอย่างรันเมื่อ backend เริ่มทำงาน หาก migration ผิดพลาดต้องหยุดทันทีโดยไม่ลองซ้ำ ส่วน secret กำหนดในหน้าเว็บของ Render เท่านั้น

## 11. การแบ่งงาน

| ผู้รับผิดชอบ | หน้าที่ | ขอบเขตการแก้ไข |
|---|---|---|
| Agent Backend | API, database, seed, test และ Dockerfile ของ backend | `backend/` |
| Agent Frontend | หน้าจอ, test, E2E, nginx และ Dockerfile ของ frontend | `frontend/` |
| Lead | spec, `openapi.yaml`, Compose, CI/CD รวมขั้น E2E ใน CI, README, การรวมงาน และการจัดให้มีผู้ตรวจสอบอิสระที่ไม่ได้เขียนโค้ด | ส่วนที่เหลือทั้งหมด |

1. **เตรียมการ:** Lead แปลงหัวข้อ 8 เป็น `openapi.yaml`, ตั้ง git repo, จัดทำใบงานให้ agent ทั้งสอง และทดลอง deploy แอปเปล่า
2. **พัฒนาคู่ขนาน:** Backend พัฒนาตาม contract ส่วน Frontend ใช้ API จำลอง (MSW) จาก contract เดียวกัน จึงไม่ต้องรอกัน
3. **รวมงาน:** เชื่อมต่อระบบจริงผ่าน Compose, รัน E2E, ให้ agent อิสระ audit ทั้งระบบ และแก้ไขจุดที่ไม่สอดคล้องกัน
4. **ส่งมอบ:** deploy, จัดทำ README และตรวจสอบตามหัวข้อ 12

### ลำดับการพัฒนา

| ชุด | รายการ |
|---|---|
| A: ต้องเสร็จก่อน | CRUD, pagination, login, role, ผู้สัมภาษณ์, การป้องกันเวลาทับซ้อน, feedback, ธีมสว่าง / มืด และ deploy ได้จริง |
| B: เพิ่มทีละรายการตามลำดับ | การลงทะเบียนและอนุมัติ → การตรวจสอบเวลาว่าง → ผลผู้สมัคร → การเพิ่มลงปฏิทิน → ปฏิทินรายเดือนของผู้ใช้ (หัวข้อ 13 ข้อ 12 หากเสร็จก่อนวันที่ 19 ธ.ค.) → หน้าจอประวัติการแก้ไข |
| E2E | หลังพัฒนาทุกฟีเจอร์เสร็จ รวมปฏิทินรายเดือน |

หยุดเพิ่มฟีเจอร์หลังวันจันทร์ 21 ธ.ค. เพื่อสำรองสองวันสำหรับ audit, แก้ไขข้อผิดพลาด, README และ deploy รอบสุดท้าย หากไม่ทันกำหนด ให้ตัดจากท้ายชุด B ขึ้นมา และย้ายไปเป็นแผนพัฒนาต่อใน README

ทุก agent ทำงานในโฟลเดอร์เดียวกันแต่แก้ไขเฉพาะขอบเขตของตนเอง และ commit เมื่อผู้ใช้สั่งเท่านั้น โดยแบ่งเป็น commit ขนาดเล็กตามรูปแบบ `feat(backend): …` หากต้องเปลี่ยน contract ให้แจ้ง Lead ก่อน ห้ามแก้ไขเพียงฝั่งเดียว กติกาฉบับเต็มอยู่ใน `CLAUDE.md` ของแต่ละโฟลเดอร์

## 12. เกณฑ์การตรวจรับ

- [ ] clone repo ใหม่แล้วรันด้วยคำสั่งเดียว ใช้งานได้ครบทุกหน้า
- [ ] สร้าง แก้ไข ยกเลิก ลบ และแบ่งหน้าได้ และข้อมูลยังคงอยู่หลัง restart
- [ ] กติกา R1–R14 มี test และผ่านทั้งหมด
- [ ] บัญชีที่ยังไม่ได้รับอนุมัติหรือถูกปิดใช้งานเข้าระบบไม่ได้ แม้เรียก API โดยตรง
- [ ] Interviewer สร้าง แก้ไข ยกเลิก หรือลบนัดหมายไม่ได้ แม้เรียก API โดยตรง
- [ ] ใช้งานได้ครบบนมือถือ (360px), แท็บเล็ต และ desktop ทั้งธีมสว่างและมืด
- [ ] CI ผ่านบน `main` และเว็บไซต์ที่ deploy ใช้งานได้จริง
- [ ] repo เป็น public ไม่มี secret และ commit history อ่านเข้าใจได้
- [ ] README (ภาษาอังกฤษ) มีวิธีรัน, ลิงก์เว็บไซต์, บัญชี demo, เหตุผลของการออกแบบ, ข้อจำกัด และแผนพัฒนาต่อ (หัวข้อ 13)

## 13. แผนพัฒนาต่อ

รายการต่อไปนี้อยู่นอกขอบเขตของรอบนี้ โดยต้องระบุใน README หัวข้อ "Future improvements" และใช้ประกอบการนำเสนอ

| # | รายการ | เหตุผลที่ยังไม่ดำเนินการ | แนวทางดำเนินการ |
|---|---|---|---|
| 1 | การกู้คืนและเปลี่ยนรหัสผ่าน | ต้องมีระบบส่งอีเมลที่เชื่อถือได้ก่อน | ส่งลิงก์ที่ใช้ได้ครั้งเดียวและหมดอายุเร็ว จัดเก็บเฉพาะ hash ของ token และยกเลิก session เดิมเมื่อเปลี่ยนรหัสผ่าน |
| 2 | การยืนยันอีเมลเมื่อลงทะเบียน | ใช้ระบบส่งอีเมลเดียวกับข้อ 1 ปัจจุบันใช้การอนุมัติโดย Recruiter แทน | ผู้ใช้ต้องกดลิงก์ยืนยันก่อน รายชื่อจึงปรากฏให้ Recruiter อนุมัติ |
| 3 | Login ด้วยบัญชีองค์กร (Google / SSO) | ต้องใช้ OAuth ขององค์กร และผู้ที่ clone ไปรันจะใช้งานไม่ได้ทันที | เพิ่มเป็นอีกช่องทางหนึ่ง จำกัดเฉพาะโดเมนขององค์กร และใช้ role เดิม |
| 4 | การแจ้งเตือนเมื่อนัด เลื่อน หรือยกเลิก | เช่นเดียวกับข้อ 1 ปัจจุบันใช้ไฟล์ `.ics` แทน | บันทึกงานส่งไว้ใน transaction เดียวกับนัดหมาย และมีกระบวนการส่งแยก หากระบบอีเมลขัดข้อง การจองยังสำเร็จและส่งซ้ำได้ |
| 5 | การเชื่อมต่อ Google Calendar และสร้างลิงก์ประชุม | ต้องขอสิทธิ์เข้าถึงปฏิทินของผู้ใช้แต่ละคน | ใช้เวลาว่างจริงจากปฏิทินแทนการตรวจสอบเฉพาะนัดหมายในระบบนี้ |
| 6 | รหัสผ่านตามแนวทางปัจจุบัน และ MFA | รอบนี้ใช้รูปแบบที่ผู้ใช้คุ้นเคยก่อน | [NIST SP 800-63B](https://pages.nist.gov/800-63-4/sp800-63b.html) ให้เน้นความยาว (15 ตัวขึ้นไปหากไม่มี MFA) แทนการบังคับชนิดตัวอักษร จึงจะเพิ่มความยาวสูงสุด, เพิ่ม MFA และตรวจสอบรหัสผ่านที่เคยรั่วไหล |
| 7 | ผู้สมัครหนึ่งคนสมัครหลายตำแหน่ง | ปัจจุบันผู้สมัครหนึ่งคนมีหนึ่งตำแหน่งและหนึ่งผล หากสมัครใหม่ให้แก้ไขตำแหน่งและเปิดผลกลับ | แยกตารางใบสมัครออกจากผู้สมัคร แล้วผูกนัดหมายกับใบสมัคร |
| 8 | รอบสัมภาษณ์เป็นข้อมูลแยก พร้อมป้ายและตัวกรอง | ข้อกำหนดยังไม่ระบุว่ารอบมีรูปแบบใด เช่น เป็นลำดับเลข เป็นประเภทการสัมภาษณ์ หรือต่างกันตามตำแหน่ง จึงให้ผู้ใช้พิมพ์ในช่อง Title และใช้ช่องค้นหาแยกรอบไปก่อน | เมื่อองค์กรกำหนดรอบชัดเจนแล้ว เพิ่ม field ของรอบในนัดหมาย พร้อมตัวเลือกในฟอร์ม ป้ายบนการ์ด และตัวกรองใน Dashboard |
| 9 | การตรวจสอบ session โดยไม่เกิด 401 ใน console | ก่อน login หน้าเว็บเรียก `/auth/me` เพื่อตรวจสอบว่ามี session หรือไม่ และได้รับ 401 ซึ่งเป็นคำตอบที่ถูกต้อง browser จึงแสดงบรรทัด error ใน console โดยไม่กระทบการใช้งาน การแก้ไขต้องเปลี่ยน contract และทั้งสองฝั่ง | ให้ `/auth/me` ตอบ 200 พร้อมระบุว่าไม่มี session ส่วน endpoint อื่นยังคงตอบ 401 |
| 10 | การปรับประสิทธิภาพหน้าเว็บจากผลการวัด | ปัจจุบันแสดงหน้าละ 10 รายการ และวัดการพิมพ์ในช่องค้นหาได้ประมาณ 10 ms ต่อตัวอักษร (ประมาณ 45 ms เมื่อจำลอง CPU ช้าลง 4 เท่า) จึงใช้ `useMemo` และ `useCallback` เฉพาะค่าใน context, ธีม และการติดตามขนาดจอ | เมื่อแสดงข้อมูลจำนวนมากหรือวัดแล้วเกิน 50 ms ต่อการกดหนึ่งครั้ง ให้หาจุดที่ช้าด้วย React DevTools Profiler, ทดลอง React Compiler แล้วจึงใช้ `React.memo`, `useMemo` หรือ `useCallback` เฉพาะจุดที่ยังช้า รวมถึงแยกโหลด JavaScript ตามหน้าเพื่อลดไฟล์หลักซึ่งมีขนาดประมาณ 980 kB ก่อนบีบอัด |
| 11 | การรัน migration อย่างปลอดภัยเมื่อมีข้อมูลจริง | ปัจจุบันมี migration ไฟล์เดียว ข้อมูลทั้งหมดเป็นข้อมูลตัวอย่าง และมี backend เครื่องเดียว จึงรัน migration เมื่อ backend เริ่มทำงาน โดย Prisma บันทึกประวัติไว้ในตาราง `_prisma_migrations` | ให้ CI รัน migration ใหม่ทับฐานข้อมูลที่สร้างจากรุ่นก่อนและมีข้อมูลอยู่, สำรองข้อมูลก่อนรัน เช่น ใช้ branch ของ Neon และแยก migration เป็นขั้นตอนหนึ่งของการ deploy เมื่อมี backend หลายเครื่อง |
| 12 | ปฏิทินรายเดือนของผู้ใช้ | โจทย์ไม่ได้กำหนด จึงดำเนินการหลังหน้าจอหลักเสร็จ และตัดออกจากรายการนี้หากพัฒนาทันในรอบนี้ | ไอคอนปฏิทินในแถบเมนูสำหรับทุก role แสดงวันที่มีนัดหมายในเดือนนั้น เมื่อเลือกวันให้แสดงเวลาและชื่อนัดหมาย เฉพาะนัดหมายที่ผู้ใช้เป็นผู้สัมภาษณ์และยังไม่ถูกยกเลิก โดยใช้ `GET /calendar` และ Calendar ของ Ant Design |
| 13 | หน้ารวมผู้สมัคร | โจทย์ไม่ได้กำหนด ปัจจุบันค้นหาผู้สมัครได้จากช่อง Candidate Name ในฟอร์มและจาก Dashboard โดยค้นที่ server และส่งกลับครั้งละ 10 รายการ จากการทดสอบในเครื่องด้วยผู้สมัคร 10,000 คน ใช้เวลาในฐานข้อมูลประมาณ 5 ms | เพิ่มหน้ารายชื่อผู้สมัครที่ค้นหา กรองตามตำแหน่งและผล และแบ่งหน้าได้ หากข้อมูลมากจนค้นหาช้า ให้เพิ่ม index แบบ `pg_trgm` |
