# Audit: แก้ 🟡 6 ข้อของ audit ชั้น 2 frontend (รอบ 2)

- วันที่: 2026-12-18
- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เห็นบทสนทนาและไม่เห็นรอบ 1 ใช้ prompt กลางของ `../CLAUDE.md`
- ขอบเขต: `git diff HEAD -- frontend ':!frontend/README.md' ':!frontend/audits'` (HEAD `3bcf998`) หลังแก้ผลรอบ 1 (`audit-2026-12-18-layer2-fixes.md`)

## ผลของผู้ตรวจ (คำต่อคำ)

ไม่พบ 🔴 พบ 🟡 7 ข้อ โค้ดตรงกับ spec ในขอบเขตที่ตรวจ ส่วนที่เหลือเป็น race condition, accessibility และ test ที่ขาด

**คำสั่งที่รันจริง (ใน `D:\Code\egg-meeting-manager\frontend`)**
- `npm run typecheck`: exit 0
- `npm run lint`: exit 0
- `npm test`: ผ่านทั้ง 40 ไฟล์ 663 test, exit 0
- ไม่ได้รัน `build`, e2e และไม่ได้เปิด browser เพราะไม่อยู่ในคำสั่งที่อนุญาต

Path ด้านล่างอยู่ใต้ `D:\Code\egg-meeting-manager\frontend\`

## ไล่ spec ทีละข้อ

| Spec | ผล | หลักฐาน |
|---|---|---|
| **2** · title ว่างเป็น "ชื่อ – ตำแหน่ง" ทำให้หลายนัดมีชื่อเดียวกัน ปุ่มจึงต้องแยกกันได้ | ตรง (มีกรณีที่เหลือ ดู 🟡5) | `src/features/meetings/MeetingDetails.tsx:59-62` ต่อเวลาเริ่มท้ายชื่อ · `src/features/meetings/MeetingCard.tsx:50-51` · tests `tests/pages/CandidatePage.test.tsx:316`, `tests/features/meetings/MeetingCard.test.tsx:94-112` |
| **4.2** · คงรายการเดิมระหว่างรอคำค้น ตัวกรอง หรือหน้าใหม่ในแท็บเดิม พร้อมไอคอนโหลดในช่องค้นหา | ตรง | `src/features/meetings/queries.ts:15-17` คงรายการว่างไว้ด้วย และไม่คงข้ามแท็บ · `src/pages/DashboardPage.tsx:116` · tests `tests/pages/DashboardPage.test.tsx:314,329,346` |
| **4.2** · ข้อความเมื่อไม่มีนัด / "No meetings match your search" ตาม role และแท็บ | ตรง | `src/pages/DashboardPage.tsx:43-46,66` ใช้ค่า isFiltered ของรายการที่แสดงอยู่ · test `:329` (Interviewer สลับ mine) |
| **4.2** · เลขหน้าเกินจำนวนจริงไปหน้าสุดท้าย | ตรง (ไม่กระทบ) | `src/pages/DashboardPage.tsx:48` ทำงานเฉพาะเมื่อไม่ใช่ placeholder |
| **4.3** · เลือกผู้ที่ปิดผลแล้ว ไปหน้า Candidate Summary พร้อมข้อความ และไม่เลือกในฟอร์ม | ตรง | `src/features/meetings/MeetingForm.tsx:101,107-112` · tests `tests/pages/NewMeetingPage.test.tsx:304-330,363` |
| **4.3** · ถ้าเปิดผลกลับแล้วก่อนผู้ใช้เลือก ให้เลือกในฟอร์มตามปกติ | ตรง | `MeetingForm.tsx:109` · test `NewMeetingPage.test.tsx:342` |
| **4.3** · แก้ชื่อหลังเลือก ถือว่ายกเลิกการเลือก | ตรง (ยกเลิก reload ที่ค้างด้วย) | `MeetingForm.tsx:126-131` · test `:373` |
| **4.3** · แสดง Available/Busy และผู้ที่ Busy เลือกไม่ได้ | ตรง (มีคำว่า "Checking" ที่ spec ไม่มี ดู 🟡6) | `src/features/meetings/InterviewersField.tsx:27-28,42,65,72` · test `NewMeetingPage.test.tsx:621` |
| **4.3/4.4** · อีเมลที่ผิดรูปแบบขึ้น "Enter a valid email address" ด้วยเกณฑ์เดียวกับ API | ตรง | `src/features/auth/rules.ts:8` ตรงตัวอักษรกับ zod 4.6.7 (`backend/node_modules/zod/v4/core/regexes.js:34`) ที่ `backend/src/lib/fields.ts:24-28` ใช้ · `MeetingForm.tsx:219` · `src/features/candidates/EditCandidateDialog.tsx:66` · `src/mocks/meetings.ts:68` · tests `NewMeetingPage.test.tsx:90`, `CandidatePage.dialogs.test.tsx:360`, `tests/mocks/handlers.test.ts:116` |
| **4.4** · Save Notes ทั้งสอง role แสดงเสมอ / โน้ตผู้อื่นอ่านอย่างเดียว | ตรง (ตามตารางสิทธิ์ปัจจุบัน ทั้งสอง role มี `candidate:update-notes`) | `src/features/candidates/InterviewNotes.tsx:25-26,55,67-71` · test `CandidatePage.test.tsx:567` |
| **ข้อกำหนดร่วม** · ชื่อสำหรับโปรแกรมอ่านหน้าจอขึ้นต้นด้วยข้อความที่มองเห็นและบอกว่าเป็นของรายการใด | ตรง ยกเว้นกรณีใน 🟡5 | `MeetingDetails.tsx:62,94,102-117` · `MeetingCard.tsx:51` |
| **ข้อกำหนดร่วม** · มีสถานะกำลังโหลด | ตรงด้านภาพ แต่ไม่มีข้อความ (ดู 🟡3, 🟡4) | `src/features/candidates/CandidateNameInput.tsx:61` |
| **4.8 Responsive** | ตรวจไม่ได้ (เปิด browser ไม่ได้) | ใน diff ไม่มีการเปลี่ยน layout มีแค่สลับไอคอนขนาดเดียวกัน |
| **5 สิทธิ์** | ตรง | ใช้ `<Can permission>` และ `can()` (`InterviewNotes.tsx:26,67`) ไม่มีการเทียบชื่อ role ใน diff |
| **8 GET /interviewers** | ตรง | `src/features/meetings/queries.ts:41-47` ส่ง startAt/endAt คู่กันเมื่อ period ไม่เป็น null และส่ง `excludeMeetingId` ตอนแก้ไข ใช้ `available` เฉพาะเมื่อส่งเวลา ตรงกับ `docs/openapi.yaml:581-611` |
| **Timezone** | ตรง | ใช้ `formatDateTime` จาก `src/lib/dates.ts:51` (timezone ของ browser) test ใช้ค่าที่ตายตัว |
| **การแสดง error** | ตรง | reload ล้มเหลวจะไปหน้า next round ซึ่งมีสถานะ error และปุ่มลองใหม่ (`MeetingForm.tsx:111`) ส่วน 401 ไป Login ผ่าน `src/api/queryClient.ts:18` |
| **e2e** (`e2e/new-meeting.spec.ts:76-77,95-96`) | ตรวจไม่ได้ (ห้ามรัน) | อ่านแล้ว ใช้ `escapeRegExp` และรูปแบบชื่อตรงกับโค้ด |

## 🔴 ต้องแก้
ไม่พบ

## 🟡 ควรปรับ

**1. reload ที่ค้างอยู่แย่งปลายทางของ dialog "Leave without saving?"**
- จุดที่เกิด: `src\features\meetings\MeetingForm.tsx:107-112` ทำงานร่วมกับ `src\components\LeaveGuard.tsx:8`
- ใน react-router เมื่อมี navigation ใหม่ระหว่าง blocker อยู่ในสถานะ blocked จะประเมินใหม่ แล้วแทนที่ปลายทางเดิม หรือปล่อยผ่านแล้วรีเซ็ต blocker (`node_modules/react-router/dist/development/lib/router/router.js:1339-1351`)
- กรณีที่พัง: เลือกผู้ที่ปิดผลแล้ว ระหว่าง reload ช้า (server ช้าหรือกำลังตื่น) ผู้ใช้กด Back หรือเมนู แล้ว dialog ขึ้น จากนั้น reload ตอบว่ายังปิดผลอยู่
  - (ก) ถ้ากรอกช่องของนัดไว้แล้ว ปลายทางของ dialog เปลี่ยนเป็น `/meetings/new?candidateId=…` เงียบ ๆ กด Leave แล้วไปหน้าผู้สมัคร ไม่ได้ย้อนกลับ
  - (ข) ถ้าไม่ได้กรอก dialog หายไปเองและหน้าเปลี่ยนไปหน้าผู้สมัคร
- ขัดกับ comment ในโค้ดเองที่ `:125` ("What the user does meanwhile comes first")
- test `NewMeetingPage.test.tsx:389` ครอบเฉพาะกรณีที่ผู้ใช้ออกไปก่อนคำตอบมาถึง

**2. กด Book Meeting ได้ระหว่าง reload**
- จุดที่เกิด: `MeetingForm.tsx:171` ไม่ปิดปุ่ม ขณะที่ `picked` ยังเป็น undefined และ `toCreateInput(complete, picked?.id)` ที่ `:156` จะส่งเป็นผู้สมัครใหม่
- กรณีที่พัง: กรอก Email และ Position ไว้ก่อน แล้วค้นชื่อ เลือก Ivy ที่ถูกเปิดผลกลับแล้ว และกด Book หรือ Enter ทันที จะได้ผู้สมัครใหม่ชื่อตามที่พิมพ์ (ถ้าอีเมลไม่ซ้ำ) แทนการจองให้ Ivy แล้ว `pick()` จะทำงานตามมาทีหลัง
- ช่วงเวลาสั้น (หนึ่ง round trip) แต่กว้างขึ้นเมื่อ server ช้า

**3. reload ไม่มีข้อความ และไม่ทำตาม SPEC 10**
- จุดที่เกิด: `src\features\candidates\queries.ts:21-23` ไม่มี `useWaking` และไม่ retry ส่วน `CandidateNameInput.tsx:61` มีแค่ไอคอนหมุนที่ `aria-hidden`
- กรณีที่พัง: เปิดฟอร์มทิ้งไว้เกิน 15 นาทีจน backend หลับ แล้ว focus ช่องชื่อ รายการเก่ายังให้เลือกได้ราว 5 วินาทีก่อน `waking` จะซ่อนไว้ (`CandidateNameInput.tsx:39,60`) ถ้าเลือกผู้ที่ปิดผลแล้ว Render จะพัก request ไว้ราว 1 นาที
- ระหว่างนั้นมีแค่ไอคอนหมุน ไม่มี "Waking up the server…" ซึ่ง SPEC 10 บังคับเมื่อรอเกิน 5 วินาที และโปรแกรมอ่านหน้าจอไม่ได้ยินอะไรเลย

**4. รายการว่างที่คงไว้ระหว่างโหลดไม่บอกสถานะ busy ให้ assistive tech**
- จุดที่เกิด: `src\pages\DashboardPage.tsx:72` เมื่อ isEmpty จะไม่มี `<ul aria-busy>` และไอคอนใน `src\features\meetings\MeetingFilterBar.tsx:34` เป็น `aria-hidden`
- ก่อนแก้ ช่วงนี้แสดง PageStatus "Loading" (`src\components\PageStatus.tsx:27`)
- กรณีที่พัง: ผู้ใช้โปรแกรมอ่านหน้าจอค้น "nobody" แล้วพิมพ์ต่อ จะไม่ได้ยินอะไรเลยทั้งตอนโหลดและเมื่อผลยังว่างเหมือนเดิม

**5. ชื่อปุ่มยังซ้ำได้ในกรณีที่ D3 แนะนำเอง**
- จุดที่เกิด: `src\features\meetings\MeetingDetails.tsx:60-62` (comment ยอมรับไว้แล้ว)
- กรณีที่พัง: ยกเลิกนัดโดยไม่ตั้งใจ แล้วจองใหม่เวลาเดิมตาม D3 เมื่อนัดใหม่สิ้นสุด ทั้งสองนัดอยู่ในแท็บ History พร้อมกัน
  - ได้ปุ่ม "Delete: <title>, <start>" และ "Activity: …" ชื่อเหมือนกันอย่างละสองปุ่ม
  - dialog ยืนยัน (`src\features\meetings\MeetingDialogs.tsx:14-20`) ก็แสดง title และเวลาเหมือนกัน
  - ผู้ใช้โปรแกรมอ่านหน้าจออาจลบนัดผิดใบ และ feedback ของนัดนั้นหายถาวร
- ข้อกำหนดร่วมใช้คำว่า "ต้อง" แก้ได้ง่ายโดยต่อสถานะท้าย `of` (เช่น ", Cancelled")

**6. ข้อความ "Checking" ไม่มีใน SPEC 4.3**
- จุดที่เกิด: `src\features\meetings\InterviewersField.tsx:42` ขณะที่ spec ระบุแค่ Available / Busy
- ตามกติกา "spec ไม่ได้บอกไว้ให้ถาม" ต้องให้ Lead ยืนยันหรือเพิ่มใน SPEC ตอนนี้ e2e (`e2e/new-meeting.spec.ts:76`) และ test `:621` ผูกกับพฤติกรรมนี้แล้ว

**7. Test ที่ถูกแทนทำให้กิ่งหนึ่งไม่มี test ครอบ**
- test เดิม "R12: asks when Back goes to the form of one who was reopened after being picked from the list" ถูกแทนด้วย test ใหม่ ซึ่งมีเหตุผลรองรับตามประโยคท้ายของ SPEC 4.3
- แต่ตอนนี้ไม่มี test ใดย้อน (POP) ไปยังรายการประวัติที่มี state `TO_CLOSED` จึงไม่มีอะไรครอบเงื่อนไข `historyAction === NavigationType.Push` ใน `isFreeTo` (`MeetingForm.tsx:181`)
- กรณีนี้ยังเกิดได้: reload ตอบว่าปิดผล ไปหน้า next round แล้วผู้สมัครถูกเปิดผลกลับพอดี ฟอร์มจะเปิดบนรายการประวัติที่มี `TO_CLOSED`
- ถ้ามีคนลบเงื่อนไขนี้ test จะไม่จับได้

test ใหม่ที่เหลือพิสูจน์พฤติกรรมจริง: ถ้าลบโค้ดที่เพิ่ม test จะ fail เช่น ลบ `reload.reset()`, ลบ `<Can>` หรือ `readOnly`, ลบ `isChecking` ออกจาก `disabled` หรือกลับไปใช้ `type: 'email'` ซึ่งรับ `a!b@` และ `ä@`

**ยังไม่ได้ตรวจ:** build, e2e, responsive และ contrast บน browser จริงที่ 360, 768 และ 1280px

## การจัดการ

| ข้อ | ผล | วิธีแก้ / เหตุผล | test (เห็น fail ก่อนแก้) |
|---|---|---|---|
| 🟡1 reload แย่งปลายทางของ dialog | แก้แล้ว | `LeaveGuard` มี `onAsk` ทำงานเมื่อเริ่มถาม ฟอร์มส่ง `reload.reset` ให้ เมื่อผู้ใช้เลือกจะไปที่อื่น การโหลดผู้สมัครที่ค้างจึงไม่ทำอะไรต่อ หน้าอื่นที่ใช้ LeaveGuard ไม่ส่ง `onAsk` จึงเหมือนเดิม | "R12: leaves for where the user chose, with/without something about the meeting…" (2 กรณี) |
| 🟡2 กด Book ได้ระหว่าง reload | แก้แล้ว | ปุ่ม Book Meeting ปิดระหว่างโหลด และ `submit` ไม่ส่งถ้ายังโหลดอยู่ (Enter) | "R12: cannot book while one picked as closed loads again, and then books them" |
| 🟡3 reload ไม่มีข้อความ waking และไม่ retry | แก้แล้ว | mutation ใช้ `retryWhileWaking` (เป็น GET) และฟอร์มแสดง "Waking up the server…" ที่ช่อง status เหนือปุ่มด้วย `useWaking(reload.isPending, reload.failureReason)` | "is mentioned while one picked as closed loads again, which is tried again by itself" |
| 🟡4 รายการว่างที่คงไว้ไม่บอก busy | แก้แล้ว | ข้อความว่างอยู่ใน `<div aria-busy={isPlaceholderData}>` เหมือน `<ul aria-busy>` ของรายการ (ไม่ตั้งที่ช่อง status เพราะจะกันข้อความ waking ที่อยู่ในช่องเดียวกัน) | test เดิม 3 ข้อของผลว่างเพิ่มการตรวจ `aria-busy` true ระหว่างโหลด และ false หลังได้ผล |
| 🟡5 ชื่อปุ่มซ้ำเมื่อยกเลิกแล้วจองเวลาเดิม | แก้แล้ว | `tellApart` ใน `meetings/labels.ts` ต่อ ", Cancelled" ท้ายเวลาของนัดที่ยกเลิก ใช้ทั้ง MeetingDetails และ MeetingCard | "names apart a cancelled meeting and one booked again at its time…" และ "names a cancelled card apart…" |
| 🟡6 "Checking" ไม่มีใน SPEC 4.3 | Lead ตัดสินแล้ว: รับ | ผู้ใช้รับผ่าน Lead และ Lead เติม SPEC 4.3 (บรรทัด 170) แล้ว ไม่ต้องแก้โค้ด · เดิม: ใส่เพราะ `frontend/CLAUDE.md` ให้สถานะมีข้อความ และระหว่างนี้ตัวเลือกถูกปิด ถ้า Lead ไม่รับ จะเอาออกแล้วใช้แค่ loading ของ Select | – |
| 🟡7 ไม่มี test ของ POP ไปรายการที่มี `TO_CLOSED` | แก้แล้ว | เพิ่ม test ตามกรณีของผู้ตรวจ: reload ตอบว่าปิดผล ไปหน้า next round แล้วผู้สมัครถูกเปิดผลกลับพอดี จากนั้น Back ต้องถาม | "R12: asks when Back goes to the form of one who was closed when picked and reopened just after" ผ่านกับโค้ดปัจจุบัน ลองตัด `historyAction === NavigationType.Push` แล้ว test ล้ม |

ผลหลังแก้: typecheck, lint, vitest 40 ไฟล์ 670 test, build (ไม่มี mock), `--list` 17 · smoke mock ใน Chrome ที่ 1280/768/360 dark ไม่มี error ใน console

รอบถัดไป: `audit-2026-12-18-layer2-fixes-r3.md` (ตรวจซ้ำเพราะแก้ `LeaveGuard` ที่ใช้ร่วมสามหน้า)
