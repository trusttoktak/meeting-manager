# Audit รอบ 1: แท็บหน้า Candidate, Last saved และผู้สมัครที่ปิดผลในฟอร์ม (17 ธ.ค. 2026)

ผลของผู้ตรวจคนนอก คำต่อคำ

---

## ผลตรวจ: diff ฝั่ง frontend เทียบ SPEC 4.3, 4.4, ข้อกำหนดร่วม, 4.8, R12 และ R14

**สรุป:** พบ 🔴 1 ข้อและ 🟡 2 ข้อ ส่วนข้ออื่นตรงกับ spec

**คำสั่งที่รันจริง (ที่ `frontend/`)**
- `npm run typecheck` ผ่าน (exit 0)
- `npm run lint` ผ่าน (exit 0)
- `npx vitest run --maxWorkers=2` กับ `tests/pages/CandidatePage.test.tsx`, `CandidatePage.dialogs.test.tsx` และ `NewMeetingPage.test.tsx` ผ่าน 142/142
- `npx vitest run --maxWorkers=2` กับ `EditMeetingPage.test.tsx`, `DashboardPage.test.tsx`, `features/meetings/form.test.ts` และ `lib/dates.test.ts` ผ่าน 90/90
- ไม่ได้เปิด browser จึงยังไม่ได้ดูหน้าจอจริงที่ 360, 768 และ 1280px

---

### ไล่ spec ทีละข้อ

**4.3 Booking Form**

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ผู้สมัครที่ปิดผลแล้วอยู่ในรายการ พร้อม Passed / Rejected และ "Reopen to schedule" | ตรง | `src/features/candidates/CandidateNameInput.tsx:47` (label), `:84-89` (Tag + ข้อความ), test `NewMeetingPage.test.tsx` `R12: opens the page of %s…` |
| เลือกแล้วไปหน้า Candidate Summary พร้อม "Reopen this candidate to schedule a meeting" โดยไม่เลือกคนนั้นในฟอร์ม | ตรง | `CandidateNameInput.tsx:74-78` (ไม่ส่ง onChange สำหรับคนที่ปิดผล และเรียก onPickClosed), `MeetingForm.tsx:97` ไปที่ `/meetings/new?candidateId=…` จากนั้น `NewMeetingPage.tsx:20-21` ใช้ `RedirectWithMessage` แบบ replace |
| เตือน "Leave without saving?" ถ้ามีข้อมูลค้าง แต่ไม่นับ Candidate Name, Email และ Position | ตรง (มี 🟡 ข้อ 3) | `MeetingForm.tsx:162`, `form.ts:47-58` (`hasMeetingChanges` ไม่นับช่องผู้สมัคร), test `R12: does not ask about the fields…` และ `R12: asks first…keeps it all on Stay` |
| อีเมลซ้ำกับคนที่ปิดผลแล้ว: แสดงผลการสัมภาษณ์ และปุ่ม "View candidate" แทน "Use this candidate" ซึ่งไปปลายทางเดียวกับการเลือกจากรายการ | ตรง | `MeetingForm.tsx:205-217`, test `R14: opens the page of the closed candidate…` |
| Schedule Next Round ของผู้สมัครที่ปิดผลแล้วพาไป Candidate Summary พร้อมข้อความ | ตรง (โค้ดนี้ไม่ได้แก้) | `NewMeetingPage.tsx:20-21` |

**4.4 Candidate Summary**

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| แท็บ "Meeting Info (n)" / "History (n)" อยู่ต่อจากส่วนหัว และ n เท่ากับจำนวนนัดในแท็บ | ตรง | `src/pages/CandidatePage.tsx:97-100`, `:157-163` |
| เปิดหน้าแล้วเลือก Meeting Info ถ้ามีนัดที่ยังไม่สิ้นสุด มิฉะนั้นเลือก History | **ไม่ตรง** เมื่อหน้ามีข้อมูลเก่าใน cache (🔴 ข้อ 1) | `CandidatePage.tsx:67` |
| หลังจากนั้นระบบไม่สลับแท็บเอง | ตรง | `:67` ตั้งค่าครั้งเดียวด้วย `useState`, test `does not change the tab by itself…` สองตัว |
| แท็บไม่อยู่ใน URL และการเปลี่ยนแท็บไม่เพิ่มประวัติ browser | ตรง | `:160`, test ตรวจ `router.state.location.key` ไม่เปลี่ยน (ขัดกับกฎทั่วไปใน `frontend/CLAUDE.md` ที่ให้แท็บอยู่ใน URL แต่ SPEC 4.4 ระบุเฉพาะหน้านี้ไว้ จึงยึด SPEC) |
| refresh, Back และ Forward เลือกแท็บใหม่ตามกติกา | ตรงบางส่วน | Back ข้ามไปหน้าอื่นทำงานถูก (test `chooses the tab by the same rule again…`) แต่ Back ระหว่าง entry ที่เป็น `/candidates/X` ทั้งคู่ไม่เลือกใหม่ (🟡 ข้อ 2) |
| ข้อความ "No upcoming meetings" / "No past meetings" | ตรง | `:98-99` |
| Interview Notes อยู่ต่อจากแท็บและแสดงเสมอ | ตรง | `:164-166`, test `shows the notes with either tab` |
| "Last saved" พร้อมวันเวลาข้างปุ่ม Save Notes ในรูปแบบ "Last saved Dec 17, 2026 · 8:30 PM" และไม่แสดงโน้ตของตัวเองซ้ำในรายการของคนอื่น | ตรง | `src/features/candidates/InterviewNotes.tsx:24-26`, `:57`, `src/lib/dates.ts:18`, test `says when the notes of the user were saved last` |
| ไม่มีโน้ตของตัวเองแล้ว (ยังไม่เคยเขียน หรือลบแล้ว) ต้องไม่แสดง "Last saved" | ตรง | `:57` (`own &&`), test `says nothing about saving…` และ `deletes the notes…` |
| Focus หลังปิด dialog เมื่อปุ่มที่เปิด dialog หายไป | ตรง | `CandidatePage.tsx:76-95` ย้าย focus ไปที่แท็บที่เลือกอยู่, test ใน `CandidatePage.dialogs.test.tsx` (cancel และกรณี server ตอบช้า) |

**ข้อกำหนดร่วม "Leave without saving?"**
- ตรง: ข้อความและปุ่ม Stay / Leave ไม่ได้แก้ (`src/components/LeaveGuard.tsx:33-46`)
- ตรง: เมื่อไม่ส่ง `isFreeTo` จะทำงานเหมือนเดิม (`:7` คืนค่าเป็น `when && true`)

**4.8 Responsive**
- ตรง: ใช้แท็บชุดเดียวกันทุกขนาดจอ ไม่แยก component มือถือ
- ตรง: แถวตัวเลือกในรายการผู้สมัครขึ้นบรรทัดใหม่ได้ (`CandidateNameInput.tsx:80` `wrap`)
- ตรวจไม่ได้: ความสูงของแท็บบนมือถือ คำนวณจาก theme ได้ราว 48px (fontSize 16 กับ padding 12px ใน `theme/tokens.ts:125-127`) แต่ไม่ได้วัดใน browser จริง

**กติกา**
- R12 ตรงฝั่ง frontend: เลือกผู้สมัครที่ปิดผลลงฟอร์มไม่ได้อีกแล้ว
- R14 ตรง: แสดงเจ้าของอีเมลพร้อมผลการสัมภาษณ์

**กติกาใน `frontend/CLAUDE.md`**
- ไม่มี `any` ตรวจ option ด้วย `unknown` (`CandidateNameInput.tsx:25`, `:74`)
- ไม่มีรหัสสี
- แปลงวันเวลาผ่าน `src/lib/dates.ts`
- `FeedbackValues` ย้ายไปอยู่ใน `features/meetings/types.ts:33-34` ตามกฎ
- Test หา element ด้วย role และ label

---

### ปัญหา

🔴 **1. แท็บแรกเลือกจากข้อมูลเก่าใน cache ทำให้หลังจองรอบถัดไป ผู้ใช้ไปตกที่แท็บ History และไม่เห็นนัดที่เพิ่งจอง**
- **สาเหตุ:**
  - `CandidatePage.tsx:67` เลือกแท็บด้วย `useState(() => upcomingMeetings.length > 0 ? …)` จากข้อมูลชุดแรกที่ได้มา
  - `CandidateLoader` (`:35-39`) แสดง summary ทันทีเมื่อมี `data` แม้จะเป็นข้อมูลเก่าใน cache
  - `useCandidate` (`features/candidates/queries.ts:9-14`) ไม่ได้ตั้ง `staleTime` และ query client ใช้ gcTime ค่าเริ่มต้น 5 นาที
  - `useSaveMeeting.onSuccess` (`features/meetings/queries.ts:98-101`) แค่ invalidate ซึ่งไม่ทำให้ query ที่ไม่ได้ active อยู่โหลดใหม่ทันที
- **กรณีที่ทำให้พัง:** เป็น flow หลักใน SPEC 3 "การสัมภาษณ์หลายรอบ" ข้อ 4
  1. ผู้สมัคร In progress ที่มีแต่นัดที่ผ่านไปแล้ว เช่น Grace ใน mock เปิดหน้ามาจะอยู่ที่แท็บ History ซึ่งถูกต้อง
  2. กด Schedule Next Round แล้ว Book Meeting
  3. `MeetingForm.tsx:83` พากลับ `/candidates/X` ข้อมูลใน cache ยังเป็น upcoming=0 ระบบจึงเลือก History
  4. เมื่อข้อมูลใหม่มาถึง แท็บเปลี่ยนเป็น "Meeting Info (1)" แต่ยังค้างที่ History เพราะห้ามสลับเอง นัดที่เพิ่งจองจึงไม่อยู่ในแท็บที่เห็น
- **กรณีที่คล้ายกัน:**
  - กด View Details หรือ Back กลับมาหาผู้สมัครที่เคยเปิดภายใน 5 นาที ขณะที่นัดเดิมสิ้นสุดหรือถูกยกเลิกไปแล้ว ระบบจะเลือก Meeting Info แล้วขึ้น "No upcoming meetings"
- **ยืนยันอย่างไร:** อ่านโค้ด (TanStack Query คืนข้อมูลใน cache ใน render แรก) แต่ยังไม่ได้รันพิสูจน์ เพราะห้ามเขียนไฟล์ test
- **Test ที่ขาด:** ทุก test ของแท็บเปิดหน้าด้วย query client ใหม่ จึงไม่มีกรณีใดที่มี cache อยู่ก่อน
- **แนวทางแก้:** เลือกแท็บจากข้อมูลที่โหลดใหม่ในการเข้าหน้าครั้งนี้เท่านั้น เช่น รอให้ refetch ตอน mount เสร็จก่อนจะเลือกแท็บ หรือใส่ข้อมูลผู้สมัครลง cache ตอนบันทึกสำเร็จ

🟡 **2. Back / Forward ระหว่าง entry ที่เป็นผู้สมัครคนเดียวกันไม่เลือกแท็บใหม่**
- **สาเหตุ:** `CandidatePage.tsx:31` ใช้ `key={id}` และ route ไม่ได้ remount ตาม `location.key` (`src/routes.tsx:25`)
- **กรณีที่ทำให้พัง:**
  - หลัง Save Changes หรือ Book Meeting (แบบ replace) ประวัติจะเป็น `[/candidates/X, /candidates/X]`
  - ผู้ใช้เปลี่ยนไปแท็บอื่นแล้วกด Back แท็บจะยังค้างเหมือนเดิม
  - SPEC 4.4 ระบุว่า "ทุกครั้งที่เข้าหน้านี้ รวมถึง … Back หรือ Forward … ให้เลือกแท็บตามกติกาใหม่"
- **Test ที่ขาด:** `chooses the tab by the same rule again…` ครอบเฉพาะ Back ที่ข้ามไปหน้าอื่น (`/`)

🟡 **3. ข้อยกเว้นของ LeaveGuard กว้างกว่าที่ spec ระบุ**
- **สาเหตุ:** `MeetingForm.tsx:44-47`, `:162` ปล่อยให้ผ่านโดยไม่เตือนทุกครั้งที่ปลายทางเป็น `/meetings/new?candidateId=…` (push หรือ POP ก็ได้) ไม่ได้จำกัดเฉพาะตอนเลือกผู้สมัครที่ปิดผลแล้วหรือกด View candidate ตามที่ SPEC 4.3 ยกเว้นไว้
- **กรณีที่ทำให้พัง:** ผู้ใช้กรอกผู้สมัครใหม่ (ชื่อ อีเมล ตำแหน่ง) แล้วกดค้างปุ่ม Back ของ browser เพื่อกระโดดข้ามหลาย entry ไปยังฟอร์ม next-round ที่เคยเปิด ข้อมูลผู้สมัครจะหายโดยไม่มีการเตือน
- **ผลกระทบ:** ต่ำ เพราะ header มีลิงก์ไปแค่ `/` (`AppHeader.tsx:27`) จึงเกิดได้เฉพาะเส้นทางที่ไม่น่าเกิดจริง

### Test ที่ไม่ได้พิสูจน์อะไร
ไม่พบ เมื่อนึกภาพว่าลบโค้ดที่ test แต่ละตัวครอบออก test นั้นจะ fail ทุกตัว ได้แก่ `isFreeTo`, การไม่ส่ง onChange ของ option ที่ปิดผล, "Last saved", การเลือกแท็บตอนเปิด และ focus ที่ย้ายไปแท็บ ช่องโหว่ของ test มีแค่ที่ระบุในข้อ 1 และ 2

---

## การจัดการ (Agent Frontend)

| ข้อ | ผล | เหตุผล / หลักฐาน |
|---|---|---|
| 🔴 1 | แก้แล้ว | เขียน test ก่อนแก้และเห็น fail 2 ข้อ: `opens Meeting Info with the next round, after it is booked (SPEC 3)` (ยกเลิกนัดที่ยังไม่จบของ Alice → Schedule Next Round → Book) และ `chooses by what the page has now, and not by what it had on the visit before` (Hiro ถูกยกเลิกนัดระหว่างอยู่ Dashboard แล้วกด Back) · แก้ที่ `CandidateLoader`: ถ้ากำลังโหลดและยังไม่ได้ข้อมูลใหม่ในการเข้าหน้าครั้งนี้ (`isFetching && !isFetchedAfterMount`) ให้แสดงสถานะกำลังโหลดแทนข้อมูลเก่าใน cache แท็บจึงเลือกจากข้อมูลล่าสุด ถ้าโหลดใหม่ไม่สำเร็จจะแสดงข้อมูลเดิมพร้อมกล่อง error เหมือนเดิม |
| 🟡 2 | แก้แล้ว | test `chooses again when Back goes to another visit of the same page` เห็น fail ก่อนแก้ · แก้โดยใส่ `location.key` ใน key ของ `CandidateLoader` แต่ละ entry ของประวัติจึงนับเป็นการเข้าหน้าใหม่ (ถ้ามีโน้ตหรือ dialog ที่ยังไม่บันทึก LeaveGuard ยังถามก่อนเหมือนเดิม) |
| 🟡 3 | แก้แล้ว | test `R12: asks about the fields of a candidate when Back goes to the form for a next round` เห็น fail ก่อนแก้ · แก้โดยปล่อยผ่านเฉพาะการไปที่มาจากการเลือกคนที่ปิดผลหรือกด View candidate เท่านั้น (ใส่ `state` ตอน navigate และต้องเป็น PUSH) เพิ่ม test `R12: asks when Back goes to the form of one who was reopened after being picked from the list` ซึ่ง fail เมื่อลบการเช็ก PUSH ออก |
