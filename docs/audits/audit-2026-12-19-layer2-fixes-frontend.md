# Audit ชั้น 2 รอบแก้ไข ส่วน frontend: 2026-12-19

- ผู้ตรวจ: subagent ใหม่ (general-purpose) ไม่เคยเห็นบทสนทนา ไม่ได้รับผล audit รอบก่อน อ่านจาก working tree
- ขอบเขต: ทุกจุดที่เปลี่ยนใน `frontend/` หลัง `e6e3fc2` และบรรทัด "Accounts and roles" ใน `README.md`
- **ข้อจำกัด:** agent frontend ยังแก้โค้ดอยู่ระหว่างตรวจ ผลนี้ยึดฉบับเวลา 09:39 จึงต้องตรวจซ้ำบนฉบับสุดท้าย

## ผลของผู้ตรวจ (คำต่อคำ)

# ผลตรวจ frontend เทียบ SPEC 4, 5, 8, 10

**สรุป: ไม่พบ 🔴 ในโค้ดฉบับล่าสุด มี 🟡 3 ข้อ และ README บรรทัด "Accounts and roles" ตรงกับโค้ด**

## ต้องรู้ก่อน: ไฟล์ถูกแก้ระหว่างตรวจ
ผมไม่ได้แก้ไฟล์ใด แต่ working tree เปลี่ยนหลายครั้งช่วง 09:30–09:38 (`useTryAgain.ts`, `CandidateNameInput.tsx`, `InterviewersField.tsx`, `ActivityList.tsx`, `useTryAgain.test.tsx`) ผลนี้ยึดฉบับที่อ่านล่าสุดเวลา 09:39 (SHA-1 ของไฟล์ที่แก้และไฟล์ใหม่ใน `src` กับ `tests` รวมกันขึ้นต้น `47064152a8`) ถ้ามีการแก้หลังจากนี้ ผลนี้ไม่ครอบคลุม

| รันอะไร | ผล |
|---|---|
| typecheck, lint (ฉบับล่าสุด) | ผ่าน |
| `useTryAgain.test.tsx` + `NewMeetingPage.test.tsx` (ฉบับล่าสุด) | ผ่าน 119/119 |
| test ทั้งชุด | ผ่าน 728/728 แต่รันก่อนการแก้ `useTryAgain.test.tsx` ครั้งหลังสุด ส่วน `src` ที่รันมีเนื้อหาเหมือนฉบับล่าสุดเท่าที่เทียบ diff |

ระหว่างทางเห็น test ล้ม 2 ครั้ง ทั้งสองครั้งเกิดขณะไฟล์กำลังถูกแก้:
- รันทั้งชุดรอบแรกล้ม 5 ข้อ test ใหม่กว่าโค้ดในตอนนั้น
- ข้อ "fails at once as without a network" ของ Candidate Name ล้ม 4 ครั้งติดกัน แล้วผ่านหลังขั้นเตรียมของ test ถูกแก้ให้รอการค้นหา "ali" และโค้ดที่ลองแก้ใน `CandidateNameInput.tsx` ถูกย้อนกลับ

## 1. ไล่จุดที่เปลี่ยน

| จุด | ผล | หลักฐาน |
|---|---|---|
| ข้อความหลังล้มเหลวเป็น "We couldn't reach the server. Please try again." (SPEC 10) | ตรง | `frontend/src/api/errors.ts:83` ใช้กับ Login, Sign Up, Logout, ฟอร์มนัด, dialog, โน้ต, outcome, Team และไฟล์ .ics |
| หน้าที่ยังไม่มีข้อมูล เมื่อเลิกลองแล้ว | ตรง | `frontend/src/components/PageStatus.tsx:46` ส่วนกรณีหลุดก่อน 5 วินาทียังเป็น "Check your connection and try again." ซึ่ง SPEC กำหนดแค่ให้มีหน้า error กับปุ่ม |
| Dashboard และ Candidate เมื่อโหลดซ้ำไม่สำเร็จ | ตรง | คงข้อมูลเดิม มีข้อความและปุ่ม: `DashboardPage.tsx:132-133`, `CandidatePage.tsx:56-57` |
| My Calendar (ไม่ได้แก้ แต่ได้ผลผ่าน PageStatus) | ตรง SPEC 4.9 | `frontend/src/pages/CalendarPage.tsx:64` |
| Team: โหลดซ้ำไม่สำเร็จ (SPEC 4.7) | ตรง | คงรายชื่อ มี "Couldn't load the team" และ "Try again": `TeamPage.tsx:65-76` |
| Team: โหลดหรือบันทึกช้าเกิน 5 วินาที | ตรง | ทั้งหน้า `TeamPage.tsx:33,64` แต่ละบัญชี `:135,224` ส่วน Reject/Disable แสดงใน dialog |
| PATCH/POST ไม่ถูกส่งซ้ำเอง | ตรง | `frontend/src/api/queryClient.ts` (`mutations.retry: false`) และ test นับจำนวนครั้งที่เรียก |
| Interviewers: แยกเหตุผลการรอของสองคำขอ | ตรง | `InterviewersField.tsx:30-32` มี test ทั้งสองทิศทาง |
| ส่วนย่อยของหน้า หลังเลิกลองแล้ว | **ไม่ตรงตามตัวอักษร** | ดู 🟡 1 |
| Try again กับ focus | ตรง SPEC 4 ("ใช้งานด้วยคีย์บอร์ดได้") | `useTryAgain.ts`: ระหว่างรอไปที่หัวข้อหน้าหรือช่องกรอก ล้มเหลวซ้ำกลับมาที่ปุ่ม และไม่ดึงกลับถ้าผู้ใช้ย้ายไปที่อื่นแล้ว (ยกเว้น 🟡 3) |
| ประกาศต่อ screen reader | ตรงในระดับโค้ด | `role="status"` อยู่ใน DOM ก่อนมีข้อความ ส่วน error ใช้ `role="alert"` |
| ระยะปุ่มใน dialog | โค้ดถูก แต่ยังไม่เห็นภาพจริง | `ThemeProvider.tsx:17` antd เว้นแค่แนวนอน 8px ค่าใหม่เพิ่มแนวตั้ง 8px เมื่อปุ่มขึ้นสองแถว มีผลกับ Modal ทุกตัว (ConfirmDialog, FormDialog, LeaveGuard) |
| README "Accounts and roles" | ตรง | `README.md:41` เทียบ `backend/src/lib/permissions.ts:3-20`, `backend/src/modules/candidates/routes.ts:56`, `backend/src/modules/users/routes.ts:20`, `CandidatePage.tsx:148` |

หมายเหตุ README: API ยังส่ง `outcome` ให้ Interviewer ตาม contract (`backend/src/modules/candidates/mapper.ts:4`) ประโยคใน README พูดถึงแค่สิ่งที่หน้าจอแสดง จึงไม่ผิด แต่อย่าตีความว่าเป็นข้อมูลลับ

## 2. ปัญหา

### 🔴 ต้องแก้
ไม่พบ

### 🟡 ควรปรับ

**1. สามส่วนย่อยไม่แสดงข้อความที่ SPEC 10 กำหนดหลังเลิกลอง**
- ที่: `InterviewersField.tsx:61`, `ActivityList.tsx:21`, `CandidateNameInput.tsx:95`
- กรณี: server ตอบ 503 จนครบจำนวนครั้งที่ลอง ผู้ใช้เห็นแค่ "Couldn't load interviewers" / "the activity" / "candidates" กับปุ่ม ไม่มี "We couldn't reach the server. Please try again."
- ปุ่ม Try again ยังบอกว่าต้องกดเอง จึงไม่ถึง 🔴 แต่ SPEC ไม่ได้ยกเว้นส่วนย่อย ให้เติมข้อความ หรือให้ Lead ระบุข้อยกเว้นใน SPEC

**2. ช่อง Candidate Name แสดง "กำลังรอ" กับ "ล้มเหลว" พร้อมกันได้**
- ที่: `CandidateNameInput.tsx:95` แสดงเมื่อ `isError` โดยไม่เช็ก `waking` ต่างจาก `InterviewersField.tsx:76`
- กรณี: ค้นคำหนึ่งสำเร็จ → ออกจากช่องแล้วกลับมา โหลดซ้ำล้มเหลว → กด Try again แล้วได้ 503 เมื่อมีข้อมูลเดิม TanStack Query คงสถานะ error ไว้ระหว่างโหลด รายการจึงขึ้น "Waking up the server…" ขณะที่ใต้ช่องยังขึ้น "Couldn't load candidates"
- เงื่อนไขนี้มีก่อน diff ได้จากการอ่านโค้ด ยังไม่ได้ทำให้เกิดจริง

**3. focus อาจถูกดึงออกจากช่องที่ผู้ใช้กำลังใช้ด้วยเมาส์**
- ที่: `useTryAgain.ts:35` เลิกติดตามเมื่อมี `keydown` เท่านั้น
- กรณี: กด Try again ที่ Interviewers → focus ไปที่ช่อง → ผู้ใช้คลิกเปิดรายการด้วยเมาส์ → คำขอล้มเหลวอีกครั้ง focus กระโดดกลับปุ่มและรายการน่าจะปิด
- test มีเฉพาะกรณีพิมพ์ ("stays in the field when the user types there") ข้อนี้ได้จากการอ่านโค้ด ยังไม่ได้ทำให้เกิดจริง

### คุณภาพ test
ไม่พบ test ใน diff ที่ผ่านโดยไม่พิสูจน์อะไร ข้อความที่คาดหวังตรงกับ SPEC และ test ของ focus ตรวจ element ที่ได้ focus จริง ไม่ได้ตรวจแค่ว่า mock ถูกเรียก แต่ผมไม่ได้ลองลบโค้ดเพื่อยืนยันว่า test จะล้ม

## 3. ตรวจไม่ได้

| เรื่อง | เหตุผล |
|---|---|
| ระยะปุ่ม dialog ที่ 360px ทั้งสองธีม | ไม่ได้เปิด browser และไม่มี component test (jsdom ไม่คำนวณ layout) ควรดู "Keep Meeting" + "Cancel Meeting" ซึ่งยาวที่สุด |
| เสียงอ่านจริงของ NVDA/VoiceOver | ไม่มีเครื่องมือ ควรลองกรณีรอ server นานราว 1 นาทีครึ่ง เพราะเมื่อเลิกลอง focus ย้ายจากหัวข้อกลับปุ่มโดยไม่เลื่อนหน้า (`preventScroll`) |
| focus ใน Safari | ปกติ Safari ไม่ให้ focus ปุ่มที่คลิกด้วยเมาส์ โค้ดจะไม่ย้าย focus ให้ในกรณีนั้น ไม่ได้ทดสอบ |
| การตื่นของ server บน Render และ E2E | ห้ามเรียกเว็บที่ deploy และห้ามรัน E2E |
| `npm run build` | ไม่อยู่ในคำสั่งที่อนุญาต |

**แนะนำ:** เมื่อหยุดแก้ไฟล์แล้ว ให้รัน test ทั้งชุดอีกครั้งกับฉบับสุดท้าย

## การดำเนินการ (Lead)

| ข้อ | ผล | เหตุผล |
|---|---|---|
| 🟡1 ส่วนย่อย 3 จุดไม่มีข้อความ "We couldn't reach the server…" | แก้ที่ SPEC | ผู้ตรวจชั้น 1 รอบ 2 ให้ข้อเดียวกันเป็น 🔴 เพราะ SPEC 10 ไม่ได้ยกเว้นส่วนย่อย ผู้ใช้ตัดสินให้เขียนข้อยกเว้นของสามจุดนี้ใน SPEC 10 เพราะข้อความบอกแล้วว่าอะไรโหลดไม่ได้และมีปุ่มให้กด |
| 🟡2 Candidate Name อาจแสดงข้อความรอกับข้อความล้มเหลวพร้อมกัน | ค้างรอบหน้า | ได้จากการอ่านโค้ด ต้องทำให้เกิดด้วย test ก่อน |
| 🟡3 focus อาจถูกดึงกลับเมื่อผู้ใช้ใช้เมาส์ | ค้างรอบหน้า | เช่นเดียวกับ 🟡2 |
| README "Accounts and roles" | ปิดข้อ 🔴1 ของ `audit-2026-12-19-layer2-fixes.md` | ผู้ตรวจยืนยันว่าตรงกับโค้ดทั้งสองฝั่ง |

หลังการตรวจนี้ Lead รัน typecheck, lint และ test ทั้งชุดบนฉบับสุดท้าย ผ่าน 731/731
