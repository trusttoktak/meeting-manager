# Audit: แก้ 🟡 6 ข้อของ audit ชั้น 2 frontend (รอบ 1)

- วันที่: 2026-12-18
- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เห็นบทสนทนา ใช้ prompt กลางของ `../CLAUDE.md`
- ขอบเขต: diff ของ frontend เทียบ HEAD `3bcf998` (`git diff HEAD -- frontend`) ไม่มีไฟล์ใหม่
- ข้อของ audit ชั้น 2 ที่อยู่ใน diff นี้:
  - 🟡1 ชื่อปุ่ม: `MeetingDetails.tsx`, `MeetingCard.tsx`, `e2e/new-meeting.spec.ts`, `e2e/report/template.ts`
  - 🟡2 อีเมล: `auth/rules.ts`, `MeetingForm.tsx`, `EditCandidateDialog.tsx`, `mocks/meetings.ts`
  - 🟡3 ผู้สมัครที่ถูกเปิดผลกลับ: `MeetingForm.tsx`, `candidates/queries.ts`
  - 🟡4 คงผลว่าง: `meetings/queries.ts`, `DashboardPage.tsx`
  - 🟡5 Save Notes: `InterviewNotes.tsx`
  - 🟡6 ระหว่างโหลดว่าใครว่าง: `InterviewersField.tsx`, `e2e/new-meeting.spec.ts`

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ: layer2-fixes (frontend) เทียบ SPEC 2, 4.2, 4.3, 4.4, ข้อกำหนดร่วม, 4.8, 5 และ 8 GET /interviewers

**สรุป:** พบ 🔴 2 ข้อ และ 🟡 5 ข้อ ทั้งสอง 🔴 พิสูจน์แล้วด้วย test ชั่วคราวที่วางไว้นอก repo
- `typecheck` ผ่าน (exit 0)
- `lint` ผ่าน (exit 0)
- `vitest run` ผ่าน 40 ไฟล์ 660 test

---

### ไล่ spec ทีละข้อ

**หัวข้อ 2: Title ว่าง → "ชื่อ – ตำแหน่ง"**
- ตรง (ฝั่งหน้าจอ) placeholder "Auto-filled if left blank" อยู่ที่ `MeetingForm.tsx:253` และ `candidateHeading` ใช้รูปแบบเดียวกันที่ `candidates/labels.ts:22`
- ส่วนที่ backend ตั้งชื่อให้จริง ตรวจจากโค้ดฝั่งนี้ไม่ได้

**4.2 Dashboard**
- หัวการ์ดเป็น "ชื่อ – ตำแหน่ง" และแสดง title เป็นบรรทัดรองเมื่อต่างกัน: ตรง `MeetingCard.tsx:34-40`
- แสดงชื่อผู้สัมภาษณ์ หรือ "No interviewer yet" โดยไม่แสดงอีเมล: ตรง `MeetingCard.tsx:44-46`
- ค่าเริ่มต้นของ "My interviews only" ตัดสินจาก permission: ตรง `filters.ts:44-46`
- "+ Schedule Meeting" ใช้ `Can`: ตรง `DashboardPage.tsx:97-101`
- `mine` อยู่ใน URL เสมอและใช้ replace: ตรง `DashboardPage.tsx:29`, `filters.ts:31-35`
- เลขหน้าเกินจำนวนจริงไปหน้าสุดท้าย: ตรง `DashboardPage.tsx:43-45`
- ข้อความเมื่อว่าง และ Clear filters คืนค่าเริ่มต้นของ role: ตรง `NoMeetings.tsx:16-40`, `filters.ts:54`
- **คงรายการเดิมระหว่างโหลด:** ตรงเมื่อรายการเดิมมีข้อมูล แต่**ไม่ตรง**เมื่อรายการเดิมว่างโดยยังไม่ได้กรอง (ดู 🔴1) `queries.ts:17`, `DashboardPage.tsx:57-62`
- โหลดซ้ำไม่สำเร็จแล้วคงรายการเดิมไว้: ตรง `DashboardPage.tsx:116-125`
- ลำดับการเรียงของ Upcoming / History: ตรวจไม่ได้ เพราะเป็นงานของ backend

**4.3 Booking Form**
- รายการค้นหาแสดงชื่อ อีเมล และตำแหน่ง และเลือกแล้วล็อก Email / Position: ตรง `CandidateNameInput.tsx:45-49`, `MeetingForm.tsx:243,248`
- ข้อความใต้ช่อง Candidate Name: ตรง `MeetingForm.tsx:204`
- อีเมลซ้ำแสดง "Use this candidate" หรือ "View candidate": ตรง `MeetingForm.tsx:222-241`
- ผู้สมัครปิดผลแล้วแสดง "Passed/Rejected · Reopen to schedule": ตรง `CandidateNameInput.tsx:47`
- เลือกผู้สมัครที่ปิดผลแล้วไปหน้า Candidate Summary: ตรง `MeetingForm.tsx:101,110`
- ถ้าผู้สมัครถูกเปิดผลกลับก่อนเลือก ให้เลือกในฟอร์มตามปกติ: ตรง `MeetingForm.tsx:104-115` (มี 🔴2 และ 🟡2 อยู่ในส่วนนี้)
- การเตือนก่อนออกไม่นับช่องของผู้สมัคร: ตรง `MeetingForm.tsx:180-183`
- Schedule Next Round เลือกผู้สมัครไว้ล่วงหน้า: ตรง `NewMeetingPage.tsx:16-24`
- Interviewers เลือกได้หลายคน แสดงชื่อกับอีเมล และค้นหาได้ทั้งสองอย่าง: ตรง `InterviewersField.tsx:59-73`
- แสดง Available / Busy, คน Busy เลือกไม่ได้ และเตือนที่ชื่อเมื่อเปลี่ยนเวลา: ตรง `InterviewersField.tsx:40-41,61-64,94-99`
- ใหม่: ระหว่างตรวจเวลาว่าง เลือกคนใหม่ไม่ได้: `InterviewersField.tsx:28,64,71`
- อีเมลผู้สมัครตรวจแบบเดียวกับ API: ตรง
  - regex ที่ `auth/rules.ts:8` ตรงกับ `backend/node_modules/zod/v4/core/regexes.js:34`
  - backend แปลงเป็นตัวพิมพ์เล็กก่อนตรวจ (`backend/src/lib/fields.ts:24-28`) แต่ regex รับทั้งตัวพิมพ์ใหญ่และเล็กอยู่แล้ว ผลจึงเท่ากัน
  - ใช้ที่ `MeetingForm.tsx:220`, `EditCandidateDialog.tsx:66` และ `mocks/meetings.ts:67-68`
- หน้า Edit: เปลี่ยนผู้สมัครไม่ได้ และ Save Changes กดไม่ได้เมื่อไม่มีการเปลี่ยน: ตรง `MeetingForm.tsx:172-174,210`
- แก้ชื่อหลังเลือกผู้สมัคร ล้าง Email กับ Position: ตรง `MeetingForm.tsx:128-132`
- บันทึกสำเร็จแสดงข้อความและใช้ replace: ตรง `MeetingForm.tsx:87`, `queries.ts:126`
- error ที่ไม่ใช่ของช่องใด แสดงเหนือปุ่ม: ตรง `MeetingForm.tsx:278-280`
- เวลาทับซ้อนแจ้งที่ช่องเวลา: ตรง `MeetingForm.tsx:56-66`
- กติกา Date / Start / End: ไม่ได้ตรวจละเอียด เพราะไม่อยู่ใน diff

**4.4 Candidate Summary**
- ปุ่มตามตาราง: ตรง
  - Edit Meeting, Cancel Meeting, Add to Calendar, Add Feedback, Activity, Delete: `MeetingDetails.tsx:102-118`
  - Save Notes: `InterviewNotes.tsx:67-71`
  - Edit Candidate, เปลี่ยนผล, Schedule Next Round: `CandidatePage.tsx:146-155`
- ผู้สัมภาษณ์แสดงชื่อและอีเมล: ตรง `MeetingDetails.tsx:79-83`
- "Last saved": ตรง `InterviewNotes.tsx:63`

**ข้อกำหนดร่วม: ชื่อสำหรับโปรแกรมอ่านหน้าจอ**
- ขึ้นต้นด้วยข้อความที่เห็น: ตรง `MeetingCard.tsx:51`, `MeetingDetails.tsx:61-62,94`
- บอกได้ว่าเป็นของรายการใด: ตรงเกือบทุกกรณี ไม่ตรงในกรณีของ 🟡1

**4.8 Responsive**
- diff ไม่ได้เปลี่ยน layout และปุ่มบนมือถือยังเต็มความกว้าง (`block={isMobile}` ที่ `MeetingCard.tsx:51`, `InterviewNotes.tsx:68`)
- ภาพจริงที่ 360 / 768 / 1280px: ตรวจไม่ได้ เพราะไม่ได้เปิด browser

**5 สิทธิ์ของแต่ละ role**
- Save Notes ซ่อนด้วย `<Can permission="candidate:update-notes">` และช่องเป็น readOnly: ตรง `InterviewNotes.tsx:26,55,67`
- ไม่พบการเทียบชื่อ role ใน diff

**8 GET /interviewers**
- ส่ง `startAt` กับ `endAt` คู่กัน และส่ง `excludeMeetingId` เมื่อแก้ไข: ตรง `meetings/queries.ts:41-47`
- เมื่อ `available` เป็น null ไม่แสดงสถานะ: ตรง `InterviewersField.tsx:41`

**Timezone**
- เวลาในชื่อปุ่มใช้ `formatDateTime` ซึ่งแสดงตามเวลาของ browser (`lib/dates.ts:51`): ตรง
- test ตรึง timezone (`vite.config.ts:5`) และเวลาปัจจุบัน (`tests/setup.ts:6`): ตรง

---

### 🔴 ต้องแก้

**🔴1 Dashboard ประกาศว่า "ค้นหาไม่พบ" ทั้งที่ยังไม่รู้ผล (`queries.ts:17` + `DashboardPage.tsx:57-62`)**

diff ทำให้ระบบคงรายการที่ว่างไว้ระหว่างโหลด แต่เลือกข้อความจากตัวกรอง**ปัจจุบัน** ไม่ใช่จากรายการที่คงไว้

- **กรณีที่พัง:** Interviewer ที่ยังไม่มีนัดของตัวเอง เปิดหน้าแรกและเห็น "No upcoming meetings" จากนั้นเอาเครื่องหมายที่ "My interviews only" ออก ระหว่างรอผล:
  - หน้าจอเปลี่ยนเป็น "No meetings match your search / Try another name or status / Clear filters"
  - ช่อง `role="status"` ประกาศข้อความนี้ให้โปรแกรมอ่านหน้าจอ
  - เมื่อผลมาถึงก็มีนัดเต็มรายการ แต่รายการไม่อยู่ในช่องที่ประกาศ ผู้ใช้โปรแกรมอ่านหน้าจอจึงได้ยินแค่ว่าไม่พบอะไร
- เกิดได้ในแท็บ History เช่นกัน
- ขัดกับ SPEC 4.2 ที่ให้ "คงรายการเดิมไว้" ระหว่างโหลด
- ก่อน diff นี้ ระบบไม่คงรายการว่างไว้ (`previous?.data.length && …`) จึงไม่เกิดปัญหานี้
- **หลักฐาน:** test ชั่วคราวลบ Ploy ออกจากทุกนัด แล้ว login เป็น Ploy ผลคือ:
  ```
  PROBE during load, h2: ["No meetings match your search"] status: ["No meetings match your searchTry another name or status.Clear filters"]
  PROBE after load, h2 count: 10 first: Hiro – Backend Engineer
  ```
- test ใหม่ทั้งสองข้อ (`DashboardPage.test.tsx:314,329`) ครอบเฉพาะกรณีที่รายการเดิมเป็นผลของการค้นหา ไม่มีกรณีนี้

**🔴2 เลือกผู้สมัครที่ปิดผลแล้ว ระบบพาผู้ใช้ไปหน้าอื่นทั้งที่ผู้ใช้ออกจากฟอร์มไปแล้ว (`MeetingForm.tsx:104-115`)**

`pickClosed` เช็คเพียงว่าช่องชื่อยังเหมือนเดิมหรือไม่ (`isStill`) หลังออกจากหน้า antd ยังเก็บค่าในฟอร์มไว้ เช็คนี้จึงยังผ่าน แล้วระบบเรียก `showCandidate` → `navigate(...)`

- **กรณีที่พัง:** ผู้ใช้เลือก "Ivy · Passed" แล้วคำตอบของ `GET /candidates/:id` มาช้า ระหว่างนั้นผู้ใช้กด Back → Leave และกลับไป Dashboard แล้ว พอคำตอบมาถึง ระบบพาไป `/meetings/new?candidateId=…` แล้วต่อไปหน้า Candidate Summary
- หลักฐานจาก test ชั่วคราว:
  ```
  PROBE after Back: /?mine=false
  PROBE after the reload answered: /meetings/new?candidateId=00000000-0000-4000-8200-000000000008
  ```
- ถ้าผู้ใช้ไปเริ่มกรอกฟอร์มอื่นแล้ว จะเห็น dialog "Leave without saving?" โผล่ขึ้นมาเอง
- ขัดกับเจตนาที่เขียนไว้ใน comment ของโค้ดเอง ("What the user does meanwhile comes first")
- เกิดเมื่อคำตอบช้าเท่านั้น แต่ 🟡2 (ไม่มีอะไรบอกว่ากำลังโหลด) ทำให้ผู้ใช้มีโอกาสกดอย่างอื่นระหว่างรอมากขึ้น

---

### 🟡 ควรปรับ

**🟡1 ชื่อปุ่มยังซ้ำกันได้ ทั้งที่ comment บอกว่าเวลาเริ่ม "never the same" (`MeetingDetails.tsx:59-62`)**
- R3 ไม่นับนัดที่ยกเลิก และ D3 ให้ "สร้างนัดหมายใหม่" แทนการกู้คืน ดังนั้นการยกเลิกแล้วจองช่วงเวลาเดิมซ้ำเป็นวิธีที่ระบบตั้งใจไว้
- **กรณีที่พัง:** เมื่อนัดใหม่สิ้นสุด แท็บ History ของ Candidate Summary จะมี "Delete: Alice – Software Engineer, Dec 18, 2026 · 10:00 AM" สองปุ่ม และ "Activity: …" สองปุ่ม ซึ่งเป็นของคนละนัด (นัดหนึ่ง Cancelled อีกนัด Ended)
- Dashboard แท็บ History ก็มี "View Details" ชื่อซ้ำ แต่ไปหน้าเดียวกัน จึงร้ายแรงน้อยกว่า
- เช่นเดียวกับผู้สมัครสองคนที่ชื่อและตำแหน่งซ้ำกัน (D13) และนัดเวลาเดียวกัน

**🟡2 ไม่มีอะไรบอกว่ากำลังโหลดผู้สมัครที่ปิดผลอีกครั้ง (`MeetingForm.tsx:104-115`, `candidates/queries.ts:16-21`)**
- กดตัวเลือกแล้วรายการปิดไป และไม่มีอะไรเกิดขึ้นจนกว่าคำตอบจะมา
- `fetchQuery` ใช้ค่า retry ของ client เวลา server กำลังตื่น (`queryClient.ts:8-12,22`) จึงอาจรอเงียบได้ถึง 20 ครั้ง × 5 วินาที โดยไม่มีข้อความ "Waking up the server"
- ถ้าเลือกซ้ำระหว่างรอ คำตอบเดียวกันจะเรียก `showCandidate` สองครั้ง และเพิ่ม history สองรายการ

**🟡3 ระหว่างตรวจเวลาว่าง ตัวเลือกถูกปิดโดยไม่มีข้อความบอกเหตุผล (`InterviewersField.tsx:28,64,71`)**
- ผู้ใช้โปรแกรมอ่านหน้าจอได้ยินแค่ว่าตัวเลือก "dimmed" มีเพียงไอคอนหมุนบอก ขัดกับกติกาใน `frontend/CLAUDE.md` ที่ให้สถานะมีข้อความ
- ถ้าโหลดเวลาว่างไม่สำเร็จ `isChecking` กลายเป็น false ทุกคนจึงเลือกได้โดยไม่มีสถานะ ขัดกับ comment ใน e2e ที่ว่า "Nobody can be chosen until it is known" แต่ backend ยังตรวจ R8 ซ้ำอยู่

**🟡4 test ที่พิสูจน์ได้ไม่ครบตามชื่อ**
- `NewMeetingPage.test.tsx:584` ("keeps those chosen removable") เช็คเพียงว่ามีปุ่ม "Remove Ploy" ระหว่างกำลังตรวจ
  - `tagRender` ที่เขียนเองแสดงปุ่มปิดเสมอ และ `onClose` ของ rc-select ไม่สนใจ `itemDisabled` (`@rc-component/select/lib/SelectInput/Content/MultipleContent.js:118-134`)
  - ถ้าลบเงื่อนไข `!chosen.includes(value)` บรรทัดนี้ก็ยังผ่าน และการลบจริงทดสอบเฉพาะหลังคำตอบมาแล้ว (บรรทัด 588)
- `NewMeetingPage.test.tsx:362` รอตายตัว 200 ms แล้วตรวจว่าไม่เกิดอะไร ถ้าเครื่อง CI ช้าจนคำตอบยังไม่มา test จะผ่านโดยไม่ได้พิสูจน์อะไร
- ยังไม่มี test ของกรณี 🔴1 และ 🔴2

**🟡5 อ้างหัวข้อ SPEC ผิด**
- กติกาชื่อสำหรับโปรแกรมอ่านหน้าจออยู่ใน "ข้อกำหนดร่วมของทุกหน้า" ไม่ใช่ 4.8 (4.8 คือ Responsive)
- จุดที่อ้างผิด: `e2e/new-meeting.spec.ts:95` และ `tests/pages/CandidatePage.test.tsx:316`

---

### สิ่งที่รันจริงและข้อสังเกต
- `npm run typecheck` exit 0, `npm run lint` exit 0, `vitest run` 40 ไฟล์ 660 test ผ่าน
- test ชั่วคราวอยู่นอก repo ทั้งหมด: `C:\Users\User\AppData\Local\Temp\claude\s\828033113696\scratchpad\l2probe\tests\probe.test.tsx`, `C:\Users\User\AppData\Local\Temp\claude\s\828033113696\scratchpad\l2probe\tests\probe-leave.test.tsx` และ config `C:\Users\User\AppData\Local\Temp\claude\s\828033113696\scratchpad\l2probe\vitest.probe.config.ts`
  - ตอนรันใช้ junction `node_modules` ชี้ไป `frontend/node_modules` และลบ junction ออกแล้ว (`node_modules` ของ frontend ยังอยู่ครบ) ถ้าจะรันซ้ำต้องสร้าง junction ใหม่
  - ไม่ได้แก้ไฟล์ใดใน repo
- ระหว่างตรวจ `frontend/README.md` ถูกแก้โดยคนอื่น ไฟล์นี้ไม่อยู่ใน diff และไม่ได้ตรวจ
- ผล Grep ครั้งหนึ่งมีบรรทัดจาก `frontend/audits/` ติดมาโดยไม่ได้ตั้งใจ ไม่ได้เปิดอ่านต่อและไม่ได้ใช้ในการตัดสิน
- ตรวจไม่ได้: หน้าตาจริงที่ 360 / 768 / 1280px, ธีมมืด, contrast และ e2e (ห้ามรันในการตรวจนี้)

## การจัดการ

| ข้อ | ผล | วิธีแก้ / เหตุผล | test |
|---|---|---|---|
| 🔴1 ผลว่างที่คงไว้เปลี่ยนเป็น "No meetings match your search" | แก้แล้ว | `DashboardPage.tsx` จำว่ารายการที่แสดงอยู่มาจากตัวกรองหรือไม่ (`isShownFiltered` ตั้งเมื่อได้ข้อมูลจริงที่ไม่ใช่ placeholder) ระหว่างโหลดจึงใช้ข้อความของรายการที่คงไว้ ไม่ใช่ของตัวกรองใหม่ | ใหม่ "keeps saying that there are no meetings, not that a search found none, while the list of everyone loads" (Ploy ไม่มีนัด แล้วเอา My interviews only ออก) เห็น fail กับโค้ดก่อนแก้ที่บรรทัดระหว่างโหลด |
| 🔴2 ออกจากฟอร์มแล้วยังถูกพาไปหน้าผู้สมัคร | แก้แล้ว | โหลดผู้สมัครใหม่ด้วย `useReloadCandidate` (useMutation) callback ที่ส่งให้ `mutate` ทำงานเฉพาะการเลือกครั้งล่าสุด และไม่ทำงานเมื่อฟอร์มปิดไปแล้ว (observer ไม่มี listener) พิมพ์ชื่อใหม่ระหว่างโหลดเรียก `reset()` | ใหม่ "shows that one picked as closed is loaded again, and stays where the user went meanwhile" เห็น fail กับโค้ดก่อนแก้ (ไปที่ `/candidates/…` หลังกด Back) |
| 🟡1 ชื่อปุ่มซ้ำได้ใน History (ยกเลิกแล้วจองเวลาเดิม) | แก้ comment ไม่แก้ชื่อ | comment บอกข้อจำกัดตามจริง ชื่อที่ไม่ซ้ำทุกกรณีต้องใส่สิ่งที่ผู้ใช้ไม่เห็น เช่น id ซึ่งขัดกับ "ขึ้นต้นด้วยข้อความที่มองเห็น" และกรณีนี้ต้องยกเลิกแล้วจองเวลาเดิมจนนัดใหม่จบ | – |
| 🟡2 ไม่มีอะไรบอกว่ากำลังโหลด, รอเงียบตอน server ตื่น, เลือกซ้ำพาไปสองครั้ง | แก้แล้ว | ช่อง Candidate Name หมุนระหว่างโหลด (`isLoading` ของ `CandidateNameInput`) · mutation ไม่ลองซ้ำเอง ล้มแล้วไปหน้าผู้สมัคร ซึ่งรอ server ตื่นและบอก "Waking up the server" อยู่แล้ว · เลือกซ้ำใช้เฉพาะคำตอบล่าสุด | ใหม่ "follows only the last pick…" เห็น fail กับโค้ดก่อนแก้ (push 2 ครั้ง) · ข้อหมุนอยู่ใน test ของ 🔴2 เห็น fail ก่อนแก้ |
| 🟡3 ตัวเลือกถูกปิดโดยไม่มีข้อความ | แก้แล้ว | ระหว่างตรวจ แต่ละคนมีสถานะ "Checking" ที่ตำแหน่งเดียวกับ Available/Busy (สีปกติ) · กรณีโหลดเวลาว่างไม่สำเร็จเหมือนเดิมก่อน diff นี้ (มี "Couldn't load interviewers" + Try again และ backend ตรวจ R8) แก้ comment ใน e2e ให้ตรง | test ของข้อ 6 เปลี่ยนเป็นหา "· Checking" เห็น fail ก่อนแก้ |
| 🟡4 test พิสูจน์ไม่ครบ | แก้แล้ว | "removable" กดเอาคนที่เลือกแล้วออกจากรายการระหว่างตรวจ (ลองตัด `!chosen.includes(value)` แล้ว test ล้ม) · test ชื่อเปลี่ยนระหว่างโหลดรอจนคำตอบถึงหน้าจริง (`response:mocked`) แทนรอ 200 ms · เพิ่ม test ของ 🔴1 และ 🔴2 แล้ว | ตามช่องซ้าย |
| 🟡5 อ้าง SPEC 4.8 ผิด | แก้แล้ว | เปลี่ยนเป็น "SPEC 4, every page" ตามที่ test อื่นใช้ | – |

test ที่เปลี่ยนในรอบนี้และเหตุผล:
- "R8: lets nobody new be chosen…" เปลี่ยนชื่อเป็น "R8: says that it checks who is free…" เพราะต้องแสดงสถานะเป็นข้อความ (🟡3) และหาตัวเลือกด้วย "· Checking"
- "does not pick one who was reopened when the name was changed…" เปลี่ยนจากรอ 200 ms เป็นรอคำตอบ (🟡4) ผลที่คาดไว้เหมือนเดิม

ผลหลังแก้: typecheck, lint, vitest 40 ไฟล์ 663 test, build (ไม่มี mock), `--list` 17 · smoke mock ใน Chrome ที่ 1280/768/360 dark ไม่มี error ใน console

รอบถัดไป: `audit-2026-12-18-layer2-fixes-r2.md`
