# Audit: ข้อความเมื่อ server ไม่ตอบ และ focus หลัง Try again (รอบ 1)

- วันที่: 2026-12-19
- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เห็นบทสนทนา ใช้ prompt กลางของ `CLAUDE.md`
- ขอบเขต: `git diff -- frontend/src frontend/tests` (HEAD `e6e3fc2`) และไฟล์ใหม่ `useTryAgain` · SPEC 4, 8, 10, `docs/openapi.yaml`, กติกาใน `frontend/CLAUDE.md` และข้อกำหนดเรื่อง focus ของงานนี้

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ

สรุป: ข้อความ "Waking up…" / "We couldn't reach the server…" ตรง spec ในทุกหน้าที่ส่งข้อมูล พบ 🔴 2 ข้อ ทั้งคู่เป็นเรื่อง focus หลังกด "Try again" และ 🟡 3 ข้อ

**สิ่งที่รันจริง**
- `npm run typecheck` ผ่าน
- `npm run lint` ผ่าน
- vitest 9 ไฟล์ ผ่านทั้งหมด 375 ข้อ
  - ชุดแรก 108 ข้อ: useTryAgain, useWaking, client, TeamPage
  - ชุดที่สอง 267 ข้อ: CandidatePage, CandidatePage.dialogs, DashboardPage, NewMeetingPage, SignUpPage
- ไม่ได้รัน test ทั้งชุด, build หรือเปิด browser
- 🔴 ทั้งสองข้อยืนยันจากการอ่านโค้ด ยังไม่ได้เขียน test ให้เกิดซ้ำ เพราะห้ามแก้ไฟล์ใน repo

---

### 🔴 ต้องแก้

**🔴1 focus ตกไปที่ body เมื่อโหลด session สำเร็จแล้วหน้าถูก redirect**
- หลักฐาน:
  - `frontend/src/features/auth/RequireAuth.tsx:11-22`
  - `frontend/src/pages/LoginPage.tsx:25-34`
  - `frontend/src/pages/SignUpPage.tsx:38-47`
  - `frontend/src/components/useTryAgain.ts:9, 29-30, 45`
- กรณีที่พัง:
  1. ผู้ใช้ที่ยังไม่ login เปิด `/` แล้ว `/auth/me` ล้มเหลว จึงเห็นหน้า error
  2. กด "Try again" ด้วยคีย์บอร์ด แล้ว server ตอบ `user: null`
  3. `RequireAuth` คืน `<Navigate to="/login">` ซึ่ง render เป็น `null` และ `<main>` ของ `StandalonePage` ถูกถอดไปพร้อม `PageStatus`
  4. cleanup ของ `useTryAgain` เรียก `startOfPage()` ตอนที่ยังไม่มี `main` จึงได้ `null` ไม่ย้าย focus และล้าง `place`
  5. หน้า Login ขึ้นมาโดยไม่มีอะไรรับ focus (ไม่มี autofocus) focus จึงอยู่ที่ body
- กรณีกลับกันพังแบบเดียวกัน: คนที่ login อยู่เปิด `/login` หรือ `/signup` แล้วกด "Try again" สำเร็จ จะถูกส่งไป `/`
- ขัดกับข้อกำหนด "focus ต้องไม่ตกไปที่ body" และ "ใช้วิธีเดียวกันทุกหน้า"
- Test ไม่จับ: `frontend/tests/components/useTryAgain.test.tsx:64-82` ทดสอบเฉพาะคนที่ login แล้วเปิดหน้าใน `RequireAuth` ส่วนแถว Login / Sign Up (บรรทัด 42-43) ทดสอบเฉพาะคนที่ยังไม่ login ไม่มีกรณีที่ผลลัพธ์คือ redirect

**🔴2 ช่อง Interviewers และ Candidate Name ไม่ใช้วิธีเดียวกับหน้าอื่น และเมื่อลองแล้วล้มเหลวซ้ำ focus ไม่อยู่ที่ปุ่ม**
- หลักฐาน:
  - `frontend/src/features/meetings/InterviewersField.tsx:56-61`
  - `frontend/src/features/candidates/CandidateNameInput.tsx:41-45, 97`
- ทั้งสองที่ย้าย focus ไปช่องกรอกทันทีที่กด โดยไม่รอผล และไม่ใช้ `useTryAgain`
- กรณีที่พัง: `/interviewers` ตอบ 500 → กด "Try again" ด้วยคีย์บอร์ด → ตอบ 500 อีก → ปุ่มกลับมา แต่ focus ค้างอยู่ที่ช่อง Interviewers ช่องค้นหาผู้สมัครเป็นแบบเดียวกัน
- ขัดกับ "ถ้าลองแล้วยังไม่สำเร็จให้อยู่ที่ปุ่มเดิม" และ "ใช้วิธีเดียวกันทุกหน้า" ส่วนกรณีสำเร็จ การไปที่ช่องกรอกถือว่าเป็น "ที่ใกล้เคียงที่เหมาะสม"
- ผลข้างเคียง: โค้ดไม่แยกการกดด้วยคีย์บอร์ดกับการแตะ การแตะปุ่มบนมือถือจึงย้าย focus เข้าช่องกรอกด้วย และอาจเปิดแป้นพิมพ์บนจอ (ไม่ได้ลองบนเครื่องจริง)
- Test ไม่จับ: `frontend/tests/components/useTryAgain.test.tsx:198-209` และ `frontend/tests/pages/NewMeetingPage.test.tsx:643-652` ทดสอบเฉพาะรอบที่สำเร็จ

### 🟡 ควรปรับ

**🟡1 ส่วนย่อยของหน้า 3 จุดไม่แสดง "We couldn't reach the server. Please try again." หลังเลิกลอง**
- หลักฐาน:
  - `frontend/src/features/meetings/ActivityList.tsx:21`
  - `frontend/src/features/meetings/InterviewersField.tsx:61`
  - `frontend/src/features/candidates/CandidateNameInput.tsx:97`
- กรณี: server ตอบ 503 จนครบจำนวนครั้งที่ลอง ข้อความ "Waking up…" หายไป เหลือเพียง "Couldn't load interviewers" (หรือ "the activity" / "candidates") กับปุ่ม "Try again" ไม่ว่าสาเหตุจะเป็นอะไรก็ได้ข้อความเดิม
- ตามตัวอักษร **ไม่ตรง** SPEC หัวข้อ 10 ("ให้แสดง … แทน") และ `frontend/CLAUDE.md` ("เลือกข้อความ error จาก `error.code`")
- จัดเป็น 🟡 เพราะยังมีปุ่มบอกว่าต้องกดเอง ซึ่งเป็นเจตนาของข้อนี้ ถ้าตั้งใจให้ต่างควรแก้ SPEC ให้ตรง

**🟡2 ปุ่ม "Try again" ใน Activity ของแต่ละการ์ดมีชื่อซ้ำกัน**
- หลักฐาน: `frontend/src/components/RetryNote.tsx:13-15` ไม่มี `aria-label` ต่างจากปุ่มอื่นในการ์ดเดียวกันที่ `frontend/src/features/meetings/MeetingDetails.tsx:61-62`
- กรณี: เปิด Activity สองการ์ดแล้วโหลดไม่สำเร็จทั้งคู่ โปรแกรมอ่านหน้าจอได้ยิน "Try again" สองปุ่มที่แยกไม่ออก
- ไม่ตรง SPEC หัวข้อ 4 "ปุ่ม … ที่ซ้ำกันในแต่ละแถวหรือการ์ด ต้องมีชื่อ…" ปุ่มนี้ไม่มีชื่อเฉพาะมาก่อน diff นี้แล้ว

**🟡3 Logout ไม่แสดง "Waking up…" ทันทีเมื่อได้ 502/503/504**
- หลักฐาน: `frontend/src/components/AppHeader.tsx:26` เรียก `useWaking(logout.isPending)` โดยไม่มีสาเหตุ ส่วน `frontend/src/features/auth/session.ts:113-127` ตรวจ `/auth/me` ซ้ำโดยอัตโนมัติ
- กรณี: POST logout ได้ 503 แล้ว GET ตรวจ session ได้ 503 และกำลังลองใหม่ ผู้ใช้เห็นแค่ปุ่มหมุนจนครบ 5 วินาที ทั้งที่ SPEC ให้แสดงเมื่อได้รับ 502/503/504 ผลกระทบน้อย ช้าไม่เกิน 5 วินาที

---

### ไล่ spec ทีละข้อ

**SPEC หัวข้อ 10**

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| รอเกิน 5 วินาทีแสดง "Waking up…" | ตรง | `frontend/src/components/useWaking.ts:5-18` |
| ได้ 502/503/504 ที่ไม่ใช่ error ตาม contract แสดง "Waking up…" | ตรง ยกเว้น Logout (🟡3) | `frontend/src/api/errors.ts:65-67` |
| ลองใหม่อัตโนมัติเฉพาะ GET | ตรง | `frontend/src/api/queryClient.ts:9-25` mutation ตั้ง `retry: false` ยกเว้น .ics และการโหลดผู้สมัครซ้ำ ซึ่งเป็น GET |
| GET หลุดหลังรอเกิน 5 วินาทีลองใหม่ หลุดก่อนนั้นแสดง error พร้อมปุ่ม | ตรง | `frontend/src/api/client.ts` (`fetchWhole`), `errors.ts:65-67`, `frontend/src/components/PageStatus.tsx:46-47` |
| "Waking up…" แสดงเฉพาะระหว่างรอหรือกำลังลองใหม่ | ตรง | `useWaking.ts:17` ต้อง pending เสมอ และ `errorMessage` ไม่คืนข้อความนี้แล้ว (`errors.ts:83-87`) |
| เลิกลองแล้วแสดง "We couldn't reach…" | ตรงใน `PageStatus`, Dashboard, Candidate, Team, My Calendar / **ไม่ตรง** 3 จุด (🟡1) | `PageStatus.tsx:46`, `DashboardPage.tsx:127-136`, `CandidatePage.tsx:50-60`, `TeamPage.tsx:65-75` |

**ข้อความเมื่อส่งข้อมูลไม่สำเร็จ**

| จุด | ผล | หลักฐาน |
|---|---|---|
| Login | ตรง | `frontend/src/pages/LoginPage.tsx:60-61, 82-84` |
| Sign Up | ตรง | `frontend/src/pages/SignUpPage.tsx:100-102, 164-166` |
| Logout | ตรง (เว้น 🟡3) | `frontend/src/components/AppHeader.tsx:104-110` |
| ฟอร์มนัด | ตรง | `frontend/src/features/meetings/MeetingForm.tsx:79-81, 287-292` |
| Dialog ทุกตัว (Cancel, Delete, Feedback, Edit Candidate, Reject, Disable) | ตรง | ใช้ `frontend/src/components/DialogStatus.tsx:8-14` ร่วมกัน |
| Interview Notes | ตรง | `frontend/src/features/candidates/InterviewNotes.tsx:60, 64-66` |
| Outcome | ตรง | `frontend/src/features/candidates/OutcomeSelect.tsx:51-58` |
| Team (Approve, Enable, เปลี่ยน role) | ตรง | `frontend/src/pages/TeamPage.tsx:135, 222-225` |
| ไฟล์ .ics | ตรง รวม 401, 404, 409 และกันกดซ้ำ | `frontend/src/features/meetings/queries.ts:99-116`, `MeetingDetails.tsx:46-51, 104` |

**SPEC หัวข้อ 4 และ 8**

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| 4.2 โหลดซ้ำไม่สำเร็จ คงรายการเดิม พร้อม "Couldn't load meetings" และ "Try again" | ตรง | `DashboardPage.tsx:127-137` |
| 4.7 โหลดซ้ำไม่สำเร็จ คงรายชื่อเดิม พร้อม "Couldn't load the team" และ "Try again" | ตรง | `TeamPage.tsx:65-76` |
| 4.9 โหลดไม่สำเร็จแสดง "Couldn't load your calendar" แทนทั้งปฏิทินและรายการ | ตรง | `frontend/src/pages/CalendarPage.tsx:30, 63-64` |
| 4.4 ปุ่มตามสิทธิ์และสถานะ | ตรง | `MeetingDetails.tsx:102-118`, `CandidatePage.tsx` ใช้ `<Can>` ไม่เทียบชื่อ role |
| 4.4 Passed / Rejected เลือกไม่ได้เมื่อยังมีนัดที่ไม่สิ้นสุด | ตรง | `OutcomeSelect.tsx:32` |
| 4.5 ข้อความ dialog Reject / Disable | ตรง | `TeamPage.tsx` (`dialogTexts`) |
| บันทึกไม่สำเร็จ ข้อมูลที่กรอกไม่หาย และกดซ้ำระหว่างส่งไม่ได้ | ตรง | `FormDialog.tsx`, `ConfirmDialog.tsx`, `InterviewNotes.tsx`, `LoginPage.tsx:38`, `SignUpPage.tsx` |
| ชื่อปุ่มที่ซ้ำกันในแต่ละการ์ด | ไม่ตรง 1 จุด (🟡2) | `RetryNote.tsx:13-15` |
| Timezone | ตรงในส่วนที่ diff แตะ | วันที่ผ่าน `frontend/src/lib/dates` ทั้งหมด diff ไม่เปลี่ยนการแปลงเวลา |
| 4.8 ปุ่มบนมือถือสูง 44px | ตรงจากค่า token | `frontend/src/theme/tokens.ts:124-125` ครอบปุ่ม `size="small"` ด้วย |
| 4.8 การจัดวางที่ 360 / 768 / 1280px รวมปุ่ม dialog ที่ขึ้นแถวใหม่ (`ThemeProvider.tsx:17`) และ contrast | ตรวจไม่ได้ | ไม่ได้เปิด browser |
| 8 ข้อความจาก `error.code` ไม่แสดงข้อความดิบ | ตรง | `errors.ts` (`messages`) ครบทุก `ErrorCode` ตาม type |
| `schema.d.ts` ตรงกับ `docs/openapi.yaml` ล่าสุด | ตรวจไม่ได้ | ไม่ได้รัน `api:types` เพราะเขียนทับไฟล์ |

**ข้อกำหนดเพิ่มเรื่อง focus หลัง "Try again"**

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| สำเร็จแล้วไปหัวข้อของหน้า (หรือ `main` / ส่วนที่โหลด) | ตรงใน Dashboard, Candidate, Team, My Calendar, Edit, Next Round, Login, Sign Up และ Activity / **ไม่ตรง** เมื่อจบด้วย redirect ข้าม layout (🔴1) | `useTryAgain.ts:22-46` |
| ล้มเหลวแล้วอยู่ที่ปุ่มเดิม | ตรงในจุดที่ใช้ `useTryAgain` / **ไม่ตรง** ใน Interviewers และ Candidate Name (🔴2) | `useTryAgain.ts:43` |
| ไม่แย่ง focus เมื่อผู้ใช้ย้ายไปที่อื่น | ตรง | `useTryAgain.ts:24-28` |
| ใช้วิธีเดียวกันทุกหน้า | **ไม่ตรง** (🔴2) | `InterviewersField.tsx:56-60`, `CandidateNameInput.tsx:41-45` |

### คุณภาพของ test
- Test ใหม่ที่อ่านตรวจสิ่งที่ผู้ใช้เห็นจริง (ข้อความ, focus, ค่าที่กรอกไว้, จำนวนครั้งที่ส่ง) ไม่พบข้อที่ผ่านโดยไม่พิสูจน์อะไร ช่องว่างที่พบคือกรณีใน 🔴1 และ 🔴2
- ไม่ได้อ่านทุก test เดิมในไฟล์ที่แก้ อ่านเฉพาะส่วนใน diff และส่วนที่เกี่ยวข้อง

### ความปลอดภัย
ไม่พบปัญหาใน diff นี้: ไม่มี secret ไม่เก็บข้อมูล login ใน `localStorage` และไม่มีการส่ง POST/PATCH/PUT/DELETE ซ้ำอัตโนมัติ

ไม่ได้แก้ไฟล์ source หรือ test ใดใน repo และไม่ได้เปิด `audits/`, `sessions/`, `STATUS.md` หรือ `.env.e2e`

## การจัดการ

| ข้อ | ผล | เหตุผล |
|---|---|---|
| 🔴1 focus ตกไปที่ body เมื่อโหลด session สำเร็จแล้วถูก redirect | แก้แล้ว | ยืนยันจากโค้ด: หน้าที่ redirect ไม่มี `main` ให้ไป · `useTryAgain` รอหน้าถัดไปแล้วค่อยย้าย focus · test "goes along to …" 3 ข้อ เห็น fail ก่อนแก้ |
| 🔴2 Interviewers และ Candidate Name ไม่กลับไปที่ปุ่มเมื่อล้มเหลวซ้ำ | แก้แล้ว | ใช้ `useTryAgain` เหมือนหน้าอื่น สำเร็จไปที่ช่องกรอก ล้มเหลวกลับที่ปุ่ม และไม่ดึงกลับถ้าผู้ใช้เริ่มพิมพ์ในช่องแล้ว · test "goes back to the button when it fails again…" ของทั้งสองช่อง เห็น fail ก่อนแก้ |
| 🟡1 สามส่วนย่อยไม่แสดง "We couldn't reach the server…" หลังเลิกลอง | ยังไม่แก้ แจ้ง Lead | มีแค่ "Couldn't load …" กับปุ่ม ต้องตัดสินว่า SPEC 10 ครอบส่วนย่อยของหน้าด้วยหรือไม่ |
| 🟡2 ปุ่ม "Try again" ของ Activity แต่ละการ์ดชื่อซ้ำกัน | ยังไม่แก้ แจ้ง Lead | มีมาก่อนงานนี้ อยู่นอกขอบเขตที่สั่ง |
| 🟡3 Logout ไม่แสดง "Waking up…" ทันทีเมื่อได้ 502/503/504 | ยังไม่แก้ แจ้ง Lead | มีมาก่อนงานนี้ ช้าไม่เกิน 5 วินาที |
| ตรวจไม่ได้: การจัดวางจริง | ตรวจแล้วโดยผู้แก้ ก่อนแก้ 🔴 | Chrome กับ `dev:mock` ที่ 360, 768 และ 1280px สองธีม ไม่มี scroll แนวนอนในหน้าที่วัด ไม่มี error จากแอปใน console |
