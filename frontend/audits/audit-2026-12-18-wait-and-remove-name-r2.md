# Audit: เวลารอของ test และชื่อปุ่ม Remove ของผู้สัมภาษณ์ (รอบ 2)

- วันที่: 2026-12-18
- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เห็นบทสนทนาและไม่เห็นรอบ 1 ใช้ prompt กลางของ `../CLAUDE.md`
- ขอบเขต: `git diff HEAD -- frontend ':!frontend/audits'` (HEAD `b4f752d`) หลังแก้ 🟡1 ของรอบ 1 (`audit-2026-12-18-wait-and-remove-name.md`) · SPEC 4 ข้อกำหนดร่วม, 4.3, 4.8, 10, `openapi.yaml`, หัวข้อ Test ของ `../CLAUDE.md` และ `CLAUDE.md`

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ: ไม่พบ 🔴 · พบ 🟡 1 ข้อ

ไฟล์ diff ที่ส่งมา (`two-fixes-r2.diff`) ตรงกับ `git diff HEAD -- frontend ':!frontend/audits'` ทุกบรรทัด (เทียบด้วย `diff -q`) จึงตรวจจากโค้ดชุดเดียวกัน

### คำสั่งที่รันจริง
- `npm run typecheck` ได้ exit 0
- `npm run lint` ได้ exit 0
- `npm test` ใช้ worker เต็ม 28 core: ผ่าน 40 ไฟล์ 675 test (146.9 วินาที)
- `npx vitest run --reporter=verbose` รันเต็มอีกรอบ: ผ่าน 675 test
  - "shows the next meetings first" ใช้ **1614 ms** ซึ่งเกินค่าเริ่มต้น 1 วินาทีของ `waitFor` ใน `firstCard` (`tests/pages/DashboardPage.test.tsx:15,43`) จึงเป็นหลักฐานว่าสาเหตุที่ระบุไว้มีจริง
  - test ที่ใช้ `waitFor` หรือ `findBy` ช้าสุดคือ 6.8 วินาที (`NewMeetingPage` "is mentioned above the button while saving") ยังต่ำกว่า `testTimeout` 20 วินาทีมาก
- รัน 3 test ของ Remove ที่แก้ใน `NewMeetingPage`/`EditMeetingPage` แบบ verbose: ผ่านทั้ง 3

### ไล่ spec ทีละข้อ

**SPEC 4 ข้อกำหนดร่วม: ปุ่มที่ซ้ำกันต้องมีชื่อสำหรับโปรแกรมอ่านหน้าจอที่บอกว่าเป็นของรายการใด**
- **ตรง**
- ชื่อปุ่มเป็น `Remove ${name} · ${email}` (`src/features/meetings/InterviewersField.tsx:97,103`) Dan สองคนที่ชื่อซ้ำกันจึงได้ชื่อปุ่มไม่ซ้ำกัน
- เรื่อง "ขึ้นต้นด้วยข้อความที่มองเห็น" ไม่ขัดกัน เพราะปุ่มนี้มีแค่ไอคอน `CloseOutlined` ไม่มีข้อความให้เห็น เหมือนก่อนแก้

**SPEC 4.3 ผู้ใช้ที่ชื่อซ้ำกัน**
- **ตรง** สำหรับชื่อปุ่ม
- test ใหม่ `tests/pages/NewMeetingPage.test.tsx:767-784` พิสูจน์ได้จริง
  - กดปุ่มด้วยชื่อที่มีอีเมล (บรรทัด 778) ด้วย `getByRole` แบบไม่รอ ถ้าไม่มีโค้ดที่แก้ ชื่อจะเป็น "Remove Dan" และ test จะล้มทันที (ดูจากโค้ด ไม่ได้รันแบบเอาโค้ดออก เพราะห้ามแก้ไฟล์)
  - ตรวจว่าเอาคนถูกออกจาก body ที่ส่งจริง `interviewerIds: [ids.dan]` (บรรทัด 783) ถ้าชื่อปุ่มสลับคน test จะล้ม
- ข้อมูลตัวอย่างกลับเป็นค่าเริ่มต้นทุก test (`tests/render-app.tsx:16-19` เรียก `resetDb`) การ `db.users.push` จึงไม่ไปกระทบ test อื่น
- ส่วนที่มองเห็นบนจอยังแยกคนชื่อซ้ำกันไม่ได้ ดู 🟡 ข้อ 1

**SPEC 4.3 การแก้ไขนัด: ผู้สัมภาษณ์เดิมที่ถูกปิดบัญชีแล้ว คงไว้หรือเอาออกได้**
- **ตรง**
- อีเมลมาจาก `meeting.interviewers` (`InterviewersField.tsx:32-39`) ซึ่งเป็น `PersonWithEmail` ที่บังคับมี `email` (`docs/openapi.yaml:805-812`) ชื่อปุ่มจึงไม่มีทางเป็น "undefined"
- test: `tests/pages/EditMeetingPage.test.tsx:168-172`

**SPEC 4.3 คนที่ Busy ยังเอาออกได้ และคำเตือนหายเมื่อเอาออก**
- **ตรง** มี test ที่ `NewMeetingPage.test.tsx:793-795` และ `:863-864`

**SPEC 4.8 Responsive (ปุ่ม Remove สูง 44px บนมือถือ)**
- **ตรง** เพราะไม่ได้แก้ส่วนนี้ (`removeStyle` อยู่ที่ `InterviewersField.tsx:49`) การเปลี่ยนชื่อปุ่มไม่กระทบการจัดวาง
- ไม่ได้เปิด browser เพราะงานนี้อ่านอย่างเดียว

**SPEC 10 ข้อความ server กำลังตื่น เมื่อรอเกิน 5 วินาที**
- **ตรง** และ test ไม่ได้อ่อนลง
- test ระดับหน้าเปลี่ยนเพดานจาก 7 เป็น 10 วินาที (`tests/setup.ts:10`) แต่จุด 5 วินาทีพอดีมี test ด้วยนาฬิกาปลอมอยู่แล้ว (`tests/components/useWaking.test.tsx:32-35`: 4.9 วินาทียังไม่แสดง, 5.1 วินาทีแสดง)
- ทุกหน้าใช้ `useWaking` ตัวเดียวกัน (`src/components/useWaking.ts:10`) ไม่มีหน้าไหนตั้งเวลาเอง

**SPEC 10 dialog ปิดได้แม้หน้าข้างหลังยังโหลดใหม่ไม่ได้** (`CandidatePage.dialogs.test.tsx:105-112, 128-141`)
- **ตรง** ยังพิสูจน์ได้แม้รอนานขึ้นเป็น 10 วินาที
- กรณี 503 ตอบตลอด ระบบลองใหม่ทุก 5 วินาที สูงสุด 20 ครั้ง (`src/api/queryClient.ts:6-11`) ส่วนอีกกรณี gate ไม่เปิดจนกว่าจะเรียก `answer()` การโหลดใหม่จึงไม่มีทางเสร็จใน 10 วินาที
- dialog ที่ปิดได้จึงต้องปิดเพราะ `RELOAD_WAIT` 2 วินาทีเท่านั้น (`src/features/meetings/queries.ts:69,80`)

**CLAUDE.md "Test": ห้ามแก้ ลบ หรือ skip test เพื่อให้ผ่าน**
- **ตรง**
- ไม่มี assertion หรือค่าที่คาดหวังถูกลบหรือเปลี่ยน มีแค่ย้ายเวลารอจากแต่ละ test ไปตั้งกลางที่นานกว่า
- `findBy`/`waitFor` จบทันทีเมื่อเจอสิ่งที่รอ จึงไม่ซ่อนผลที่ผิด
- ไม่มี test ไหนอาศัยการรอที่หมดเวลาเร็ว ค้นด้วย grep แล้ว `rejects` มีแค่ใน `tests/mocks/handlers.test.ts` และ `tests/e2e/support/*` ซึ่งไม่ได้ใช้การรอของ Testing Library
- ชื่อ test ใหม่ระบุ SPEC 4.3

**frontend/CLAUDE.md "Test" (หา element ด้วย role หรือ label)**
- **ตรง** ปุ่มหาด้วย role และชื่อ ส่วน `getAllByTitle('Dan')` ใช้แบบเดียวกับ test อื่นในไฟล์นี้

**frontend/CLAUDE.md "Accessibility"**
- **ตรง** ไม่มีการเปลี่ยน label, focus หรือคีย์บอร์ด

**ค่าตั้งใน vite.config.ts**
- **ตรง** `asyncUtilTimeout` 10 วินาที (`tests/setup.ts:10`) เป็นครึ่งหนึ่งของ `testTimeout` 20 วินาที (`vite.config.ts:22`) ตามที่ comment ใน `setup.ts:9` บอก

### 🔴 ต้องแก้
ไม่พบ

### 🟡 ควรปรับ

**1. ส่วนที่มองเห็นบนจอยังแยกผู้สัมภาษณ์ชื่อซ้ำกันไม่ได้** (`InterviewersField.tsx:100,118`)
- ป้ายชื่อที่เลือกแล้วแสดงแค่ชื่อ และ tooltip (`title`) ก็เป็นแค่ "Dan" หรือ "Dan is busy at this time"
- ผลคือคนใช้โปรแกรมอ่านหน้าจอรู้ว่าเป็นอีเมลไหน แต่คนที่ดูจอและคนที่สั่งด้วยเสียงไม่รู้
- กรณีที่พัง: Recruiter เลือก Dan (dan@example.com) กับ Dan (dan.k@example.com) แล้วอยากเอา dan.k ออก จะเห็นป้าย "Dan" สองอันเหมือนกันทุกอย่าง และ tooltip ก็บอกแค่ "Dan" จึงอาจกด X ผิดอัน แล้วจองนัดกับผู้สัมภาษณ์ผิดคน ทางเดียวที่แยกได้คือเปิดรายการดู
- ไม่ได้ขัด SPEC ข้อไหนตรง ๆ (SPEC 4.3 กำหนดให้ "รายชื่อ" แสดงชื่อและอีเมล) แต่ขัดเจตนาที่ SPEC 4.3 เขียนไว้ว่า "เพื่อป้องกันการเลือกผิดกรณีชื่อซ้ำ"
- ทางแก้ที่เป็นไปได้: ใส่อีเมลใน `title` ของป้าย แต่ต้องปรับ test ที่หาด้วย `getAllByTitle('Dan')` และ `findByTitle('Dan is busy at this time')` ตามไปด้วย

### หมายเหตุ (ไม่นับเป็นข้อตรวจ)
- **การแยก commit:** `tests/pages/NewMeetingPage.test.tsx` มี hunk ของทั้งสองเรื่อง คือเรื่อง (ก) ที่บรรทัด 967-998 และเรื่อง (ข) ที่บรรทัด 767-795 และ 863
  - ต้อง stage แยกเป็น hunk แต่ `git add -p` เป็นแบบ interactive ซึ่งใช้ในสภาพแวดล้อมนี้ไม่ได้ ต้องทำผ่าน `git apply --cached` กับ patch บางส่วน
  - ไม่ได้รันตรวจว่าแต่ละ commit ผ่านเมื่อแยกกัน แต่จากโค้ด ทั้งสองเรื่องไม่ได้พึ่งกัน
- **ปัญหาที่มีก่อน diff นี้ อยู่นอกขอบเขต:**
  - ถ้าคนที่เลือกไว้หายไปจาก `/interviewers` บนหน้า New ป้ายและปุ่มจะเป็น "…" และ "Remove …" (`InterviewersField.tsx:94,97`) ถ้ามีหลายคน ชื่อปุ่มก็ซ้ำกัน
  - error ที่ช่อง Start ว่า "Dan is busy at this time." ไม่ระบุอีเมล ถ้ามี Dan สองคนจะไม่รู้ว่าคนไหน (เห็นรูปแบบข้อความที่ `NewMeetingPage.test.tsx:859`)

Output ของการรัน test อยู่ที่ `C:\Users\User\AppData\Local\Temp\claude\s\828033113696\scratchpad\flaky\audit-r2-full.txt` และ `C:\Users\User\AppData\Local\Temp\claude\s\828033113696\scratchpad\flaky\audit-r2-full-verbose.txt`

## การจัดการ

| ข้อ | ผล | เหตุผล |
|---|---|---|
| 🟡1 ป้ายของผู้สัมภาษณ์ชื่อซ้ำแยกด้วยตาไม่ได้ | ไม่แก้ แจ้ง Lead | ข้อเดียวกับ 🟡2 ของรอบ 1 · SPEC 4.3 ให้อีเมลอยู่ในรายการ ส่วนงานที่สั่งคือชื่อปุ่ม การเพิ่มอีเมลบนป้ายหรือใน title เปลี่ยนหน้าจอนอกที่ขอ ให้ Lead ถามผู้ใช้ |
| หมายเหตุ: แยก hunk ของ NewMeetingPage.test | ทำแล้ว | ส่งฉบับของไฟล์ ณ แต่ละ commit ให้ Lead (ไม่ต้อง stage ทีละ hunk) และลองใส่เฉพาะ commit แรกในสำเนาแล้ว tsc 0, lint 0, vitest 674/674 |
| หมายเหตุ: "Remove …" เมื่อคนที่เลือกหายจากรายการ, ข้อความ busy ของ API เมื่อชื่อซ้ำ | ไม่แก้ แจ้ง Lead | มีก่อนงานนี้ ข้อความ busy มาจาก `details.message` ของ API |

ไม่เหลือ 🔴 จบการตรวจของงานนี้
