# Audit: เวลารอของ test และชื่อปุ่ม Remove ของผู้สัมภาษณ์

- วันที่: 2026-12-18
- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เห็นบทสนทนา ใช้ prompt กลางของ `../CLAUDE.md`
- ขอบเขต: `git diff HEAD -- frontend` (HEAD `b4f752d`) 2 เรื่องที่จะแยก commit
  - (ก) `tests/setup.ts` ค่าเวลารอของ findBy/waitFor เพราะ test DashboardPage "shows the next meetings first" ล้มบางครั้งเมื่อ `npm test` ใช้ worker เต็มเครื่อง
  - (ข) ชื่อปุ่ม Remove ใน `src/features/meetings/InterviewersField.tsx` กับ test ใน `tests/pages/NewMeetingPage.test.tsx`, `tests/pages/EditMeetingPage.test.tsx`
- Spec: SPEC 4 ข้อกำหนดร่วม (ชื่อปุ่ม), 4.3 (Interviewers, ชื่อซ้ำ), 4.5, 4.8, `openapi.yaml`, หัวข้อ Test ของ `../CLAUDE.md` และ `CLAUDE.md`

## ผลของผู้ตรวจ (คำต่อคำ)

ผลตรวจ: ไม่พบ 🔴 มี 🟡 2 ข้อ

## ไล่ spec ทีละข้อ

**ข้อกำหนดร่วมของทุกหน้า: ปุ่มที่ซ้ำกันต้องมีชื่อบอกว่าเป็นของรายการใด และขึ้นต้นด้วยข้อความที่มองเห็น (WCAG 2.5.3)** ตรง
- `frontend/src/features/meetings/InterviewersField.tsx:97,103` ตั้งชื่อปุ่มเป็น `Remove <name> · <email>` คนชื่อซ้ำกันจึงได้ชื่อปุ่มไม่ซ้ำกัน
- ไม่มีทางที่อีเมลจะว่าง เพราะ `openapi.yaml:805-812` (`PersonWithEmail`) บังคับให้มี `email` และ `Meeting.interviewers` ก็ใช้ schema นี้ (`openapi.yaml:979-982`) ทั้งคนที่ยังใช้งานอยู่และคนที่บัญชีถูกปิดแล้ว (`InterviewersField.tsx:32,35`)
- ปุ่มนี้เป็นไอคอน X อย่างเดียวและไม่มีตัวอักษรบนปุ่ม การขึ้นต้นด้วย "Remove" จึงไม่ขัดกับ 2.5.3

**4.3 รายชื่อแสดงทั้งชื่อและอีเมล และค้นหาได้จากทั้งสองอย่าง** ตรง (diff ไม่ได้แก้ส่วนนี้) `InterviewersField.tsx:62-63,82` ส่วน tag ของคนที่เลือกแล้วยังแสดงแค่ชื่อ ดู 🟡2

**4.3 คนที่ Busy หรืออยู่ระหว่าง Checking เลือกเพิ่มไม่ได้ แต่คนที่เลือกไว้แล้วยังเอาออกได้** ตรง test ที่แก้ชื่อปุ่มแล้วยังกดเอาคนที่ Busy ออก และตรวจผลจริง (`NewMeetingPage.test.tsx:794-795`, `:863-864`)

**การแก้ไขนัดหมาย (หัวข้อ "การแก้ไขและบันทึก" ใน 4.3):** ผู้สัมภาษณ์เดิมที่บัญชีถูกปิดแสดง "Disabled" คงไว้หรือนำออกได้ และส่งเฉพาะช่องที่เปลี่ยน ตรง
- `EditMeetingPage.test.tsx:169-172` กด Remove ของ Mia แล้วตรวจว่าส่งไปแค่ `{ interviewerIds: [dan] }`
- ในโจทย์เรียกว่า "4.5 Edit Meeting" แต่ใน SPEC ข้อ 4.5 คือ Dialog กติกาของหน้า Edit อยู่ใน 4.3 จึงตรวจกับข้อนั้น

**4.8 Responsive: ปุ่มบนมือถือสูง 44px** ตรงตามโค้ด และตรวจใน browser จริงไม่ได้
- diff ไม่ได้แตะ `removeStyle` (`InterviewersField.tsx:49`)
- `aria-label` ไม่มีผลกับการจัดวาง
- ไม่ได้เปิด browser เพราะงานนี้เป็นงานอ่านอย่างเดียว

**openapi.yaml** ตรง ไม่มีการเปลี่ยน API

**CLAUDE.md หัวข้อ Test (ทั้งสองไฟล์)** ตรง
- test อยู่ใน `tests/pages/` หา element ด้วย role และ title ไม่ได้ใช้ class
- test ใหม่ `NewMeetingPage.test.tsx:767-784` พิสูจน์ได้จริง ถ้าใช้ชื่อเดิม `Remove Dan` ปุ่มทั้งสองจะชื่อเหมือนกัน แล้ว `getByRole(... 'Remove Dan · dan.k@example.com')` จะหาไม่เจอ และบรรทัด 783 ตรวจ body ว่าคนที่ถูกเอาออกเป็นคนที่ถูกต้อง
- test เดิม 3 จุดแค่เปลี่ยนชื่อปุ่มตามของใหม่ ไม่ได้ลดสิ่งที่ตรวจ
- ส่วน "เขียนก่อนและเห็น fail" ตรวจไม่ได้จากโค้ด เพราะไม่มีประวัติ แต่ดูจากเหตุผลข้างต้นแล้ว test นี้ต้อง fail กับโค้ดที่ HEAD

**`tests/setup.ts:5-9` ค่า `asyncUtilTimeout: 10_000`** ตรง
- เป็นครึ่งหนึ่งของ `testTimeout: 20_000` (`vite.config.ts:22`) ตามที่ comment บอก
- ไม่ได้แก้ assertion ใด
- ค่านี้ไม่ทำให้ test ที่ควรล้มกลับผ่าน
  - ไม่มี test ไหนอาศัยการรอจนหมดเวลา ไม่มี `.rejects` หรือ `catch` ครอบ findBy/waitFor ในหน้าใด
  - query ลองใหม่เองเฉพาะกรณี server กำลังตื่น ซึ่งหน่วง 5 วินาที (`src/api/queryClient.ts:9-12`) test ที่เจอกรณีนี้ใช้ fake timer หรือกำหนด timeout เองอยู่แล้ว

## สิ่งที่รันจริง
- `npm run typecheck` ผ่าน (exit 0)
- `npm run lint` ผ่าน (exit 0)
- `npx vitest run` สองไฟล์ที่แก้: 102 passed
- `npm test` ทั้งชุด worker เต็มเครื่อง: 40 files / 675 tests passed (95.9 วินาที)
- ทดลองย้อนเป็นค่าเดิม 1 วินาที ผ่าน config ใน scratchpad โดยไม่แก้ไฟล์ใน repo (`C:\Users\User\AppData\Local\Temp\claude\s\828033113696\scratchpad\audit-timeout\vitest.audit.config.mts`) รันทั้งชุด 2 รอบ ผ่านทั้งคู่ จึงยังทำให้ล้มซ้ำไม่ได้
- รอบ verbose บอกเวลาของ test แรกในแต่ละไฟล์หน้าได้ 0.47–1.27 วินาที เช่น DashboardPage "shows the next meetings first" ใช้ 842 ms ใกล้ขีด 1 วินาทีมาก เหตุผลใน comment จึงฟังขึ้น แต่ยังไม่ได้พิสูจน์ด้วยการทำให้ล้มซ้ำ

## 🟡 ควรปรับ

**🟡1 timeout ที่กำหนดเองใน test ตอนนี้สั้นกว่าค่าเริ่มต้นใหม่ (10 วินาที)**
- จุดที่เกี่ยวข้อง:
  - `CandidatePage.dialogs.test.tsx:111,137` (4000) และ `:461` (7000)
  - `NewMeetingPage.test.tsx:970,979,990,998` (7000)
  - `SignUpPage.test.tsx:96` (3000) และ `:285` (7000)
- เดิมค่าเหล่านี้มีไว้ยืดจาก 1 วินาที ตอนนี้กลับเป็นค่าที่สั้นที่สุดในชุด
- กรณีที่พัง: เครื่องรับงานหนักแบบเดียวกับที่ commit นี้แก้ จุดเหล่านี้จะได้เวลาเผื่อน้อยที่สุด ตัว 7000 รอ timer จริง 5 วินาที (`LONG_WAIT`, `retryDelay: 5_000`) เหลือเผื่อแค่ราว 2 วินาที ซึ่งเท่ากับที่ comment บอกว่าช้าลง "2 s and more" จึงน่าจะเป็นจุดถัดไปที่ล้มเป็นบางครั้ง
- คนอ่าน `{ timeout: 4000 }` ยังจะเข้าใจว่ายืดเวลา ทั้งที่ตอนนี้คือย่นเวลา
- ทางแก้ที่เสนอ: ลบค่า 3000/4000 ออก ส่วนค่า 7000 จะลบออก (10 วินาทีครอบอยู่แล้ว) หรือตั้งให้สัมพันธ์กับ 5 วินาทีก็ได้

**🟡2 คนที่มองเห็นจอแยกผู้สัมภาษณ์ชื่อซ้ำที่เลือกไว้แล้วไม่ได้**
- ข้อความบน tag (`InterviewersField.tsx:118`) และ title ตอนเอาเมาส์ชี้ (`:100`) เป็นชื่ออย่างเดียว มีแค่ชื่อสำหรับโปรแกรมอ่านหน้าจอที่ได้อีเมลเพิ่ม
- กรณีที่พัง: Recruiter เลือก Dan (dan@) กับ Dan (dan.k@) แล้วจะกด X เอา dan.k ออก จะเห็นป้าย "Dan" สองอันที่ tooltip ก็เป็น "Dan" เหมือนกัน ต้องเปิดรายการแล้วดูเครื่องหมายถูกแทน
- SPEC 4.3 บังคับให้แสดงอีเมลเฉพาะในรายการ จึงไม่ใช่ 🔴 แต่เหตุผลใน SPEC ("เพื่อป้องกันการเลือกผิดกรณีชื่อซ้ำ") ใช้กับจุดนี้ได้เหมือนกัน
- อย่างน้อยควรใส่อีเมลใน title ถ้าแก้ ต้องปรับ test ที่หาด้วย `getByTitle('Dan')`/`getAllByTitle('Dan')` ด้วย (เช่น `NewMeetingPage.test.tsx:776,779`)

## นอก diff (ไม่ได้ให้ระดับ)
เมื่อชื่อซ้ำ ข้อความเวลาทับซ้อน "Dan is busy at this time." ก็ยังกำกวม SPEC 4.3 ให้บอกว่า "ผู้สัมภาษณ์คนใด" ทับซ้อน
- ข้อความนี้มาจาก `details.message` ของ API (mock ทำเหมือนกันที่ `src/mocks/meetings.ts:117`)
- title "… is busy at this time" ของ tag (`InterviewersField.tsx:100`) ก็มีแค่ชื่อ
- เรื่องนี้มีอยู่ก่อน diff นี้ และข้อความมาจาก backend/contract

## การแบ่ง commit
แบ่งได้ตามที่ตั้งใจ แต่ละเรื่องไม่พึ่งอีกเรื่อง
- (ก) `frontend/tests/setup.ts` อย่างเดียว
- (ข) `InterviewersField.tsx` กับ test สองไฟล์

ไม่ได้แก้ไฟล์ใดใน repo ไฟล์ที่สร้างอยู่ใน scratchpad เท่านั้น: `C:\Users\User\AppData\Local\Temp\claude\s\828033113696\scratchpad\audit-timeout\` (`vitest.audit.config.mts`, `default-timeout.ts`, `verbose.txt`)

## การจัดการ

| ข้อ | ผล | วิธีแก้ / เหตุผล |
|---|---|---|
| 🟡1 timeout ที่ตั้งเองสั้นกว่าค่ากลาง | แก้แล้ว | ลบ `{ timeout: … }` ทั้ง 10 จุดใน 3 ไฟล์ ทุกจุดมีไว้ยืดจาก 1 วินาที ค่ากลาง 10 วินาทีครอบแล้ว รวมถึงการรอ 5 วินาทีก่อนข้อความ waking (เขียนไว้ใน comment ของ `tests/setup.ts`) assertion ไม่เปลี่ยน · อยู่ใน commit (ก) |
| 🟡2 ป้ายของผู้สัมภาษณ์ชื่อซ้ำที่เลือกแล้วแยกด้วยตาไม่ได้ | ไม่แก้ แจ้ง Lead | SPEC 4.3 ให้แสดงอีเมลในรายการ ส่วนงานที่สั่งคือชื่อปุ่ม การเพิ่มอีเมลบนป้ายหรือใน title เป็นการเปลี่ยนหน้าจอนอกที่ขอ ส่งให้ Lead ถามผู้ใช้ |
| นอก diff: ข้อความ "Dan is busy at this time." เมื่อชื่อซ้ำ | ไม่แก้ แจ้ง Lead | ข้อความมาจาก `details.message` ของ API (contract และ backend) |
| ทำให้ล้มซ้ำไม่ได้ (ผู้ตรวจรัน 2 รอบ) | หลักฐานของผู้เขียน | ก่อนแก้: `npm test` เต็ม worker 5 รอบผ่านหมด แต่รันสองชุดพร้อมกัน 3 คู่ ล้ม 1 ชุดที่ `firstCard` (`DashboardPage.test.tsx:15`) "Unable to find role=heading" ใช้ 1712 ms · หลังแก้: สองชุดพร้อมกัน 5 คู่ (10 ชุด) และเดี่ยว 5 รอบ ผ่านทุกรอบ · เวลา test แรกของไฟล์ตอนสองชุดพร้อมกัน: Dashboard 1695 ms, RequireAuth 2864, Login 2397, Calendar 1900, CandidatePage 1801 (ค่ากลางของ test อื่นในไฟล์ 243–631 ms) ผล: scratchpad `flaky/before/`, `flaky/after/` |

สาเหตุที่ทดลองแล้ว: เปิด Dashboard 3 ครั้งในไฟล์เดียว ครั้งแรก 423 ms ครั้งต่อไป 133–144 ms ส่วนที่ต่างคือการ render ของ React (144 ms เทียบกับ 18 ms) ไม่ใช่ MSW (ตอบใน 1–4 ms) และไม่ใช่ style ของ antd (สร้าง cache ใหม่ทุกครั้งก็ยังเร็วเท่าครั้งที่ 2) จึงเป็นการรันโค้ดของแอปครั้งแรกในแต่ละไฟล์

รอบถัดไป: `audit-2026-12-18-wait-and-remove-name-r2.md` ตรวจส่วนที่แก้หลังรอบนี้
