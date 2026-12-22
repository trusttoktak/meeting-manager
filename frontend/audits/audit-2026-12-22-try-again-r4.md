# Audit: ข้อความเมื่อ server ไม่ตอบ และ focus หลัง Try again (รอบ 4)

- วันที่: 2026-12-22
- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เห็นบทสนทนา ใช้ prompt กลางของ `CLAUDE.md`
- ขอบเขต: `git diff -- frontend/src frontend/tests` (เทียบ `e6e3fc2`) และไฟล์ใหม่ `useTryAgain` · SPEC 4 (รวม 4.2 ฉบับที่ Lead แก้ 22 ธ.ค.), 8, 10, `docs/openapi.yaml`, กติกาใน `frontend/CLAUDE.md` และข้อกำหนดเรื่อง focus ของงานนี้
- รอบที่เกิน 3 รอบตามกติกา: ผู้ใช้อนุมัติผ่าน Lead (08:05) เฉพาะรอบนี้ · ไฟล์หยุดแก้ตั้งแต่ 08:09 ผู้ตรวจยืนยัน sha1 ตรงทั้ง 27 ไฟล์

## ผลของผู้ตรวจ (คำต่อคำ)

# รายงานตรวจโค้ด: ปุ่ม "Try again" กับ focus และข้อความตอน server ตื่น (frontend)

## สรุป

- **🔴 1 ข้อ:** ถ้าผู้ใช้ใช้คีย์บอร์ดไปหยุดที่ปุ่ม "Try again" แต่ยังไม่กด แล้วหน้าโหลดใหม่เองจนปุ่มหายไป focus จะตกไปที่ `body` ซึ่งขัดกับข้อ "focus ต้องไม่ตกไปที่ body" ยืนยันด้วย test ชั่วคราวแล้ว (กรณี B)
- **🟡 4 ข้อ:**
  - หน้า Candidate มีกลไก focus เดิมแย่ง focus ไปที่แท็บแทนหัวข้อ
  - การแตะหรือลากแถบเลื่อนระหว่างโหลดทำให้ focus ไม่กลับไปที่ปุ่มเมื่อล้มเหลวอีก
  - My Calendar เปลี่ยนเดือนแล้วโหลดไม่สำเร็จ focus ตกไปที่ `body` (นอกขอบเขต Try again และเป็นของเดิม)
  - หลังลองโหลด session ใหม่สำเร็จ focus ไปอยู่ที่ `<main>` ไม่ใช่หัวข้อ
- ส่วนอื่นตรงตาม spec ได้แก่ ข้อความ "We couldn't reach the server. Please try again." หลังเลิกลอง (SPEC 10), การคงรายชื่อเดิมใน Team (SPEC 4.7) และชื่อปุ่ม Try again ของ Activity ที่แยกตามนัดหมาย
- typecheck, lint และ test ทั้งชุดผ่าน

หมายเหตุ: ในคำสั่งงานระบุว่า HEAD คือ `e6e3fc2` แต่ HEAD จริงคือ `d792766` ตรวจด้วย `git diff --stat e6e3fc2 HEAD -- frontend` แล้วไม่มีผลต่าง diff ที่ตรวจจึงเป็นชุดเดียวกัน ส่วน `docs/SPEC.md` ที่อ่านเป็นฉบับใน working tree ซึ่งมีการแก้ที่ยังไม่ commit

## สิ่งที่รันจริงพร้อมผล

| คำสั่ง | ผล |
|---|---|
| ตรวจ sha1 ของ 27 ไฟล์ตอนเริ่ม | ตรงทุกไฟล์ ตอนจบตรวจซ้ำ 4 ไฟล์หลัก (`useTryAgain.ts`, `useTryAgain.test.tsx`, `CandidatePage.tsx`, `TeamPage.tsx`) ยังเหมือนเดิม |
| `npm run typecheck` | ผ่าน (exit 0) |
| `npm run lint` | ผ่าน (exit 0, `--max-warnings 0`) |
| `npx vitest run --maxWorkers=2` (ทั้งชุด รันชุดเดียว) | **41 files, 748 tests ผ่านทั้งหมด** ใช้ 319 วินาที มีข้อความของ jsdom "Not implemented: navigation to another Document" แต่ไม่มี test ล้ม |
| test ชั่วคราว 4 กรณี | รันในสำเนา `frontend/` นอก repo (ใช้ junction ไปที่ `node_modules`) ตั้งใจเขียน assertion ตามกติกา focus ผลออกมาตามที่สงสัยทั้ง 4 กรณี (A–D ด้านล่าง) ลบสำเนาและ junction แล้ว |
| ไล่ grep หา `any`, `.skip`, `.only`, `eslint-disable` ใน diff และไฟล์ใหม่ | ไม่พบ |
| `git status` ของ `frontend/` ตอนจบ | เหมือนตอนเริ่ม ระหว่างตรวจมีไฟล์ `docs/audits/audit-2026-12-22-layer2-docs.md` โผล่ขึ้นมา ซึ่งไม่ได้มาจากผู้ตรวจ และไม่ได้เปิดอ่าน |

ผลของ test ชั่วคราว (`document.activeElement` ตอนท้าย):

- **A** หน้า Candidate กด Try again สำเร็จ หลังจากเคยเปิด dialog จากปุ่มที่หายไปหลังโหลดใหม่ → `DIV role=tab "Meeting Info (1)"` คาดว่าจะเป็นหัวข้อ "Alice"
- **B** หน้า Team ปุ่ม Try again มี focus แต่ไม่ได้กด แล้วกลับมาที่หน้าต่าง (refetch on window focus) → `BODY`
- **C** หน้า Team ที่ไม่มีข้อมูล กด Try again ระหว่างโหลดมี `pointerdown` ที่ `<html>` แล้วล้มเหลวอีก → `H3 "Team"` คาดว่าจะเป็นปุ่ม
- **D** My Calendar กด Next month แล้วเดือนนั้นโหลดไม่สำเร็จ → `BODY`

## ตารางไล่ spec

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| Focus 1: กดแล้วสำเร็จ → หัวข้อหรือที่ใกล้เคียง | ตรงเกือบทุกที่ / ไม่ตรงบางกรณี (🟡 A, 🟡 E) | `frontend/src/components/useTryAgain.ts:91,93-100`. ใช้ `startOfPage` `:12` และ `part` สำหรับช่องกรอกกับ Activity (`CandidateNameInput.tsx:43`, `InterviewersField.tsx:57-60`, `ActivityList.tsx:16-19`). test `frontend/tests/components/useTryAgain.test.tsx:46-62,160-172,283-301,351-362` |
| Focus 2: ลองแล้วยังไม่สำเร็จ → ปุ่มเดิม | ตรง ยกเว้นกรณี pointerdown ระหว่างโหลด (🟡 C) | `useTryAgain.ts:38-40` (ยังติดตามปุ่มต่อ). test `:56,165-168,186,295,357,364-379` |
| Focus 3: ผู้ใช้ย้ายไปที่อื่น → ห้ามแย่ง | ตรง | `useTryAgain.ts:33-36` (ดู activeElement), `:68-78` (คีย์หรือ pointer นอกจุดที่ติดตาม). test `:189-199,222-240,258-271,381-403` |
| Focus 4: ห้ามตกไปที่ body | **ไม่ตรง** (🔴 B) และกรณีนอกขอบเขต (🟡 D) | `useTryAgain.ts:32,106-109`: เริ่มติดตามเฉพาะตอน `onClick` ที่ปุ่มมี focus |
| Focus 5: วิธีเดียวกันทุกปุ่ม | ตรงด้านโครงสร้าง มีกลไกอื่นมาชนในหน้า Candidate (🟡 A) | ทุกปุ่มใช้ `useTryAgain`: `PageStatus.tsx:29-30,53`, `DashboardPage.tsx:44,79,134`, `CandidatePage.tsx:41,57`, `TeamPage.tsx:34,72`, `CalendarPage.tsx:35,67`, `RetryNote.tsx:9,16` ผ่าน `CandidateNameInput.tsx:95`, `InterviewersField.tsx:61`, `ActivityList.tsx:21`. grep แล้วไม่มีปุ่ม Try again อื่น |
| SPEC 4 ข้อร่วม: มีสถานะกำลังโหลด, error ที่กดลองใหม่ได้ และใช้คีย์บอร์ดได้ | ตรง | `frontend/src/components/PageStatus.tsx:32-55` |
| SPEC 4 ข้อร่วม: ปุ่มซ้ำในการ์ดมีชื่อที่ขึ้นต้นด้วยข้อความที่เห็น (WCAG 2.5.3) | ตรง | `RetryNote.tsx:16` (`Try again: ${of}`), `MeetingDetails.tsx:61,130`. test `frontend/tests/pages/CandidatePage.test.tsx:179-190` |
| SPEC 4.2: โหลดซ้ำไม่สำเร็จ คงรายการเดิม + "Couldn't load meetings" + "Try again" / เงื่อนไขใหม่ไม่สำเร็จแสดงแทนรายการ | ตรง | `DashboardPage.tsx:77-79,128-137`. test `frontend/tests/pages/DashboardPage.test.tsx:229-240` |
| SPEC 4.2: ระหว่างรอผลใหม่ให้คงรายการเดิม (รวมตอนกด Try again ของคำค้นใหม่) | ตรง | placeholderData ใน `frontend/src/features/meetings/queries.ts:10-21` และ `DashboardPage.tsx:78-79` ส่ง hook ระดับหน้าให้ `PageStatus`. test `useTryAgain.test.tsx:99-121` |
| SPEC 4.4: Activity โหลดเมื่อกด, ลองใหม่ได้ และชื่อปุ่มแยกตามนัด | ตรง | `ActivityList.tsx:21`, test `CandidatePage.test.tsx:579-583` |
| SPEC 4.7: โหลดรายชื่อซ้ำไม่สำเร็จ คงรายชื่อเดิม + "Couldn't load the team" + "Try again" เช่นเดียวกับ Dashboard | ตรง | `frontend/src/pages/TeamPage.tsx:17,63-76`. test `frontend/tests/pages/TeamPage.test.tsx:494-539` |
| SPEC 4.8: ปุ่มสูง 44px บนมือถือ (ปุ่ม `size="small"` ใน Alert) | ตรง (ดูจากโค้ด) | `frontend/src/theme/tokens.ts:125` (`controlHeightSM: mobile ? 44 : 30`) |
| SPEC 4.8: ปุ่มใน dialog ขึ้นแถวใหม่ได้บนจอแคบ | ตรวจไม่ได้ (ห้ามเปิด browser) | `frontend/src/theme/ThemeProvider.tsx:13-19` ตั้งผ่าน ConfigProvider ตามกติกา ไม่ทับ `.ant-*` |
| SPEC 4.9: โหลดไม่สำเร็จแสดง "Couldn't load your calendar" + "Try again" แทนทั้งปฏิทินและรายการ | ตรง | `CalendarPage.tsx:31,66-67`. test `useTryAgain.test.tsx:99-121` |
| SPEC 10: แสดง Waking เฉพาะระหว่างรอหรือกำลังลองใหม่ เลิกลองแล้วแสดง "We couldn't reach the server. Please try again." | ตรง | `frontend/src/api/errors.ts:79-87`, `PageStatus.tsx:52`. test `frontend/tests/api/client.test.ts` (502/503/504 และหลุดหลังรอนาน), `useWaking.test.tsx:108-112,131-134`, `CandidatePage.test.tsx:161-171`, `TeamPage.test.tsx:482-492` |
| SPEC 10: บันทึกล้มเหลวด้วย 502/503 แสดงข้อความเดียวกันและไม่ส่งซ้ำเอง | ตรง | `LoginPage.tsx:61`, `SignUpPage.tsx:101`, `features/meetings/queries.ts:111`. test `SignUpPage.test.tsx:314-325`, `NewMeetingPage.test.tsx:253-264`, `CandidatePage.dialogs.test.tsx:126-133,143-150`, `CandidatePage.test.tsx:208-216`, `TeamPage.test.tsx:410-427` |
| SPEC 10: ได้ 502/503/504 ต้องแสดง Waking ทันที (Logout) | ตรง | `frontend/src/features/auth/session.ts:114-141`, `AppHeader.tsx:26,104`. test `useWaking.test.tsx` สองเคสใหม่ (`explains a 502 at once…`) |
| SPEC 10: รอเกิน 5 วินาทีแสดง Waking (เปลี่ยนบัญชีใน Team, โหลดรายชื่อซ้ำ) | ตรง | `TeamPage.tsx:33,64,135,223-225`. test `TeamPage.test.tsx:375-408,451-480` |
| SPEC 10: ส่วนย่อย (Interviewers, Candidate Name, Activity) แสดงแค่ "Couldn't load …" + "Try again" | ตรง | `InterviewersField.tsx:61,76`, `CandidateNameInput.tsx:95`, `ActivityList.tsx:21`. Waking แยกตามคำขอ `InterviewersField.tsx:30-32`, test `NewMeetingPage.test.tsx:266-301` |
| SPEC 8 / `openapi.yaml` | ตรง (ไม่มีการเปลี่ยน contract) | ไม่มี endpoint ใหม่ และ `src/api/types.ts` ไม่ถูกแก้ |
| `frontend/CLAUDE.md`: ไม่ใช้ `any`, เลือกข้อความจาก `error.code`, ไฟล์ test วางคู่กับ source, ตั้งค่าผ่าน ConfigProvider, หา element ด้วย role | ตรง | grep ไม่พบ `any`, `tests/components/useTryAgain.test.tsx` คู่กับ `src/components/useTryAgain.ts`. type `Query`/`Place` เป็นของภายในไฟล์ จึงไม่ต้องย้ายไป `types.ts` |

## 🔴 ต้องแก้

**🔴 B: ปุ่ม Try again ที่มี focus แต่ยังไม่ได้กด หายไปเพราะหน้าโหลดใหม่เอง แล้ว focus ตกไปที่ `body`**

- **สาเหตุ:** `frontend/src/components/useTryAgain.ts:106-109` เริ่มติดตาม focus (`place.current`) เฉพาะใน `onClick` ถ้าไม่ได้กด `follow()` จะออกทันทีที่ `:32`
- **กรณีที่พัง:**
  1. ผู้ใช้กด Tab ไปที่ "Try again" ของ "Couldn't load the team" แต่ยังไม่กด
  2. สลับไปหน้าต่างอื่น เช่น ไปดูการเชื่อมต่อ แล้วกลับมา
  3. TanStack refetch on window focus ทำงาน เมื่อโหลดสำเร็จ Alert หายไปพร้อมปุ่ม และ focus ตกไปที่ `body`
- กรณีนี้เกิดกับทุกปุ่มที่ใช้ hook นี้ เช่น `PageStatus` ที่ซ่อนปุ่มระหว่างแสดง skeleton และ Alert ที่ซ่อนระหว่าง waking
- **หลักฐาน:** test ชั่วคราว B ได้ `BODY`
- test ในชุด `'does not move when the button was not used'` (`useTryAgain.test.tsx:201-207`) ตรวจเฉพาะกรณีที่ focus อยู่ที่ body ตั้งแต่แรก จึงยังผ่านแม้จะมีปัญหานี้อยู่
- **ข้อควรรู้เรื่องการตีความ:** ข้อ "focus ต้องไม่ตกไปที่ body" ไม่ได้จำกัดว่าต้องเป็นหลังกดปุ่ม ถ้าผู้ใช้ตั้งใจให้กติกาใช้เฉพาะหลังกดปุ่ม ให้ผู้ใช้เป็นคนตัดสิน ห้ามปิดข้อนี้เอง

## 🟡 ควรปรับ

**🟡 A: หน้า Candidate กด Try again สำเร็จแล้ว focus ไปอยู่ที่แท็บ "Meeting Info" แทนหัวข้อ**

- `frontend/src/pages/CandidatePage.tsx:82-88,100-104` จำปุ่มที่เปิด dialog หรือ Add to Calendar ไว้ใน `opener` และไม่ล้างค่าถ้าปุ่มยังอยู่ เช่น ปิด dialog ด้วย Keep Meeting
- เมื่อกด Try again ของ Alert แล้วข้อมูลใหม่ทำให้ปุ่มนั้นหายไป (นัดถูกยกเลิกหรือสิ้นสุด) effect ของ `CandidateSummary` ซึ่งเป็น child จะทำงานก่อน effect ของ `useTryAgain` ใน `CandidateLoader` มันเห็นว่า focus อยู่ที่ body (เพราะปุ่ม Try again เพิ่งหายไป) จึงย้าย focus ไปที่แท็บ
- จากนั้น `follow()` เห็นว่า focus อยู่ที่อื่นแล้วจึงปล่อย (`useTryAgain.ts:34-36`)
- ผลคือขัดกับ "focus ไปที่หัวข้อ" และ "วิธีเดียวกันทุกที่" แต่ focus ไม่ได้ตกไปที่ body
- **หลักฐาน:** test ชั่วคราว A

**🟡 C: แตะหน้าจอเพื่อเลื่อน หรือคลิกแถบเลื่อนระหว่างโหลด แล้ว focus ไม่กลับไปที่ปุ่มเมื่อล้มเหลวอีก**

- `useTryAgain.ts:70-74` นับ `pointerdown` ทุกที่นอกจุดที่ติดตามว่าเป็น "ผู้ใช้ทำอย่างอื่น" ซึ่งรวมถึงการแตะเพื่อเลื่อน และการคลิกแถบเลื่อนของ Chrome ที่ส่งไปที่ `<html>`
- ผู้ใช้ไม่ได้ย้าย focus แต่เมื่อโหลดล้มเหลวอีก focus ค้างที่หัวข้อแทนที่จะกลับไปที่ปุ่ม (ขัดกับ Focus 2)
- **หลักฐาน:** test ชั่วคราว C ได้ `H3 "Team"`

**🟡 D (นอกขอบเขตปุ่ม Try again และเป็นของเดิม): My Calendar เปลี่ยนเดือนแล้วโหลดไม่สำเร็จ focus ตกไปที่ `body`**

- `CalendarPage.tsx:66-67` แสดง `PageStatus` แทนทั้งปฏิทินตาม SPEC 4.9 ปุ่ม "Next month" ที่มี focus อยู่จึงหายไป
- **หลักฐาน:** test ชั่วคราว D ได้ `BODY`
- test ในชุด `useTryAgain.test.tsx:99-121` ข้ามจุดนี้ไป เพราะสั่ง focus ปุ่ม Try again เองใน `pressTryAgain`

**🟡 E: หลังลองโหลด session ใหม่สำเร็จ focus ไปอยู่ที่ `<main>` แม้หัวข้อของหน้าจะแสดงแล้ว**

- `useTryAgain.ts:95-97` ร่วมกับ `:40`: ตอน PageStatus ของ `RequireAuth` หายไป หัวข้อยังไม่มี (Dashboard ยัง redirect ใส่ `mine=` หรือหน้า Candidate ยังโหลดอยู่) focus จึงไปที่ `<main>` แล้วหยุดติดตาม
- test ในชุดยืนยันพฤติกรรมนี้ (`useTryAgain.test.tsx:67-82`)
- กติกายอมให้ใช้ "ที่ใกล้เคียงที่เหมาะสม" ได้ แต่ focus บนกล่องใหญ่ทั้งหน้าอาจทำให้โปรแกรมอ่านหน้าจออ่านทั้งหน้า ทางแก้ที่ทำได้คือติดตามต่อไปจนหัวข้อขึ้น แบบที่ `followToNextPage` ทำอยู่แล้ว

## คุณภาพของ test

- **test ส่วนใหญ่พิสูจน์ได้จริง:** ถ้าเอา `useTryAgain` ออก test ที่ตรวจว่า focus กลับมาที่ปุ่มหลังปุ่มถูกถอดออก (`:56`), ไปที่หัวข้อเมื่อสำเร็จ (`:171`) และปล่อยเมื่อคลิกที่อื่น (`:222-240`) จะล้ม
- **test ที่มีแต่ไม่ได้กันปัญหา:** `'does not move when the button was not used'` (`:201-207`) คาดว่า focus อยู่ที่ body ซึ่งผ่านได้แม้มีปัญหา 🔴 B
- **กรณีที่ยังไม่มี test:**
  - 🔴 B
  - กลไก `opener` ของหน้า Candidate ทำงานชนกับ hook (🟡 A)
  - การ Tab ออกจากจุดที่ติดตามด้วยคีย์จริงระหว่างโหลด: `:194-195` และ `:266-267` ใช้ `focus()` แบบสั่งโดยตรง จึงตรวจแค่การเช็ค activeElement ส่วนเส้นทาง keydown บนจุดที่ติดตามตรวจที่ `:209-220`
  - กรณีกดด้วยเมาส์
  - กรณี "ผู้ใช้ย้ายไปที่อื่น" ของ Calendar, Edit Meeting และ next round
- **assertion ที่หลวม:** `:135-136` ยอมได้ทั้งหัวข้อและ `main` ส่วน `:324` ยอมได้ทั้งช่องกรอกและปุ่ม แต่มี assertion ที่เข้มกว่าตามมาที่ `:327-328`
- **test เดิมที่ถูกเปลี่ยนผลที่คาดหวัง:**
  - `frontend/tests/api/client.test.ts` (502/503/504 จาก Waking เป็น "We couldn't reach the server…")
  - `frontend/tests/components/useWaking.test.tsx` (login และ logout หลังล้มเหลว)
  - ผลใหม่ตรงกับ SPEC 10 ("เมื่อเลิกลองแล้วหรือการบันทึกล้มเหลวด้วยสาเหตุเหล่านี้ ให้แสดง…") จึงไม่ใช่การแก้ test ให้ตามโค้ด แต่ควรบันทึกเหตุผลไว้
- **อื่น ๆ:** ไม่พบ `.skip` หรือ `.only` และ timezone ถูกตรึงใน `frontend/vite.config.ts`

## ตรวจไม่ได้ / ไม่ได้ตรวจ

- **พฤติกรรมใน browser จริง (ห้ามเปิด browser):**
  - วงแสดง focus บนหัวข้อ, `<main>` และ div ของ Activity
  - สิ่งที่โปรแกรมอ่านหน้าจอประกาศเมื่อ focus ย้ายไปจุดเหล่านั้น
  - `preventScroll: true` (`useTryAgain.ts:27`) อาจทำให้หัวข้อที่ได้ focus อยู่นอกจอ ถ้าผู้ใช้เลื่อนหน้าระหว่างรอ
  - พฤติกรรมตอนออกจากหน้าต่าง ซึ่ง test จำลองด้วย `blur` เทียมที่ `:243-256`
- **Safari และ Firefox บน macOS และ iOS** ไม่ focus ปุ่มเมื่อคลิกหรือแตะ ทำให้ `isOnButton` เป็น false (`useTryAgain.ts:106`) และ hook ไม่ทำอะไร คาดจากโค้ดว่า focus จะอยู่ที่ body เหมือนก่อนกด ยังไม่ได้ยืนยัน
- **Responsive ที่ 360, 768 และ 1280px, ธีมมืด และปุ่มใน dialog ขึ้นแถวใหม่** (`ThemeProvider.tsx:13-19`) ยังไม่ได้ดูด้วยตา
- **E2E** ไม่ได้รันตามข้อห้าม

## การจัดการ

รอบ 4 ยังเหลือ 🔴 1 ข้อ ตามที่ผู้ใช้สั่งผ่าน Lead จึงหยุดแก้และแจ้ง Lead (2026-12-22 08:40) ไม่ได้แก้ข้อใดในรอบนี้

| ข้อ | ผล | เหตุผล |
|---|---|---|
| 🔴 B focus อยู่บนปุ่ม Try again โดยยังไม่ได้กด แล้วหน้าโหลดเองจนปุ่มหาย focus ตกไปที่ body | **ไม่แก้โค้ด** (ผู้ใช้ตัดสิน 2026-12-22 08:50) | ยืนยันจากโค้ดแล้วว่าเกิดจริง: `useTryAgain` เริ่มตาม focus เฉพาะใน `onClick` (ข้อเดียวกับ 🟡-1 ของ r3) · ผู้ใช้ตีความว่ากติกา focus ใช้เฉพาะหลังกด Try again และ Lead เขียนขอบเขตนี้ลง SPEC 4 ข้อกำหนดร่วมของทุกหน้าแล้ว: "กติกานี้ใช้เฉพาะหลังกดปุ่ม หากหน้าโหลดซ้ำเองขณะที่ focus อยู่บนปุ่มโดยยังไม่ได้กด ไม่อยู่ในขอบเขต" |
| 🟡 A Candidate: ปุ่มที่เคยเปิด dialog หายไปหลัง Try again focus ไปที่แท็บแทนหัวข้อ | ไม่แก้ | ต้องเปิด dialog แล้วปิดโดยไม่บันทึก จากนั้นโหลดซ้ำล้ม แล้ว Try again ได้ข้อมูลที่ทำให้ปุ่มนั้นหาย · focus ไม่ตกไปที่ body และยังอยู่ใกล้หัวข้อ · แก้ต้องเปลี่ยนกลไก `opener` เดิมของหน้า Candidate |
| 🟡 C แตะเพื่อเลื่อน หรือคลิกแถบเลื่อนระหว่างโหลด แล้วล้มอีก focus ค้างที่หัวข้อแทนปุ่ม | ไม่แก้ | การคลิกที่ว่างต้องเลิกตาม (r2 🟡2) ถ้าแยกการคลิกแถบเลื่อนกับการแตะเพื่อเลื่อนออกมา ต้องดู event ชนิดอื่นเพิ่ม · focus ไม่ตกไปที่ body |
| 🟡 D My Calendar เปลี่ยนเดือนแล้วโหลดไม่สำเร็จ focus ตกไปที่ body | ไม่แก้ | นอกขอบเขตของ Try again และมีมาก่อนงานนี้ |
| 🟡 E โหลด session ใหม่สำเร็จแล้ว focus อยู่ที่ `<main>` ไม่ใช่หัวข้อ | ไม่แก้ | ตรงกับข้อกำหนด "ที่ใกล้เคียงที่เหมาะสม" ตามที่ผู้ตรวจ r1–r3 ยอมรับ |
| test เดิมที่เปลี่ยนผลที่คาดหวัง (`client.test.ts`, `useWaking.test.tsx`) | บันทึกเหตุผลแล้ว | เปลี่ยนเมื่อ 19 ธ.ค. ตาม SPEC 10 ฉบับใหม่ ("เมื่อเลิกลองแล้วหรือการบันทึกล้มเหลว … ให้แสดง 'We couldn't reach the server. Please try again.'") |
