# Audit: ข้อความเมื่อ server ไม่ตอบ และ focus หลัง Try again (รอบ 3)

- วันที่: 2026-12-22
- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เห็นบทสนทนา ใช้ prompt กลางของ `CLAUDE.md`
- ขอบเขต: `git diff -- frontend/src frontend/tests` (HEAD `e6e3fc2`) และไฟล์ใหม่ `useTryAgain` · SPEC 4, 8, 10, `docs/openapi.yaml`, กติกาใน `frontend/CLAUDE.md` และข้อกำหนดเรื่อง focus ของงานนี้ · รวมชื่อปุ่ม Try again ของ Activity และ Waking ของ Logout ตามที่ Lead สั่ง
- ไฟล์หยุดแก้ตั้งแต่ 07:29 ก่อนเปิดผู้ตรวจ ผู้ตรวจยืนยัน sha1 ตรงทั้ง 26 ไฟล์

## ผลของผู้ตรวจ (คำต่อคำ)

# รายงานตรวจ: ปุ่ม "Try again" กับ focus และข้อความตอน server ตื่น (frontend)

## สรุป

- เกือบทุกข้อของ SPEC หัวข้อ 4, 8 และ 10 ที่ diff นี้แตะ ตรงตาม spec ได้แก่ ข้อความ "Waking up the server…" ที่ขึ้นเฉพาะตอนรอหรือตอนลองใหม่, ข้อความ "We couldn't reach the server. Please try again." หลังเลิกลองหรือบันทึกไม่สำเร็จ, Team ที่คงรายชื่อเดิมไว้ตอนโหลดซ้ำไม่สำเร็จ และชื่อปุ่ม Try again ของ Activity ที่บอกว่าเป็นของการ์ดใบไหน
- ทุกจุดที่มีปุ่ม Try again (9 จุด) ใช้ `useTryAgain` ตัวเดียวกัน
- **ข้อกำหนดเรื่อง focus ยังไม่ผ่าน 2 ข้อ (🔴)** ผมยืนยันด้วย test ชั่วคราวที่เขียนไว้นอก repo (รายละเอียดอยู่ในหัวข้อ "สิ่งที่รันจริง")
  1. หน้า My Calendar หลังเปลี่ยนเดือน และ Dashboard หลังค้นหา เปลี่ยนตัวกรอง หรือเปลี่ยนหน้า: ถ้ากด Try again แล้วยังล้มเหลว focus ค้างอยู่ที่หัวข้อของหน้า ไม่กลับมาที่ปุ่ม
  2. ระหว่างรอผล ถ้าผู้ใช้กดปุ่มใดก็ได้ (กด Enter ซ้ำบนปุ่มที่กำลังโหลด หรือกดลูกศรเพื่อเลื่อนหน้า) พอโหลดสำเร็จ focus จะตกไปที่ `body`
- 🟡 1 ข้อ: focus อยู่บนปุ่ม Try again โดยยังไม่ได้กด แล้วหน้าโหลดใหม่เอง ปุ่มหายไปและ focus ตกไปที่ `body`

## สิ่งที่รันจริงพร้อมผล

| คำสั่ง | ผล |
|---|---|
| ตรวจ sha1 8 ตัวแรกของ 26 ไฟล์ | ตรงกับรายการที่ให้มาทุกไฟล์ (HEAD `e6e3fc2`) |
| `npm run typecheck` (`tsc -b`) | exit 0 |
| `npm run lint` (`eslint . --max-warnings 0`) | exit 0 |
| `npx vitest run --maxWorkers=2` | 41 files, **742 passed**, 356 วินาที (มีบรรทัด jsdom "Not implemented: navigation to another Document" ใน output แต่ไม่ทำให้ test ล้ม) |
| Probe ชั่วคราว 6 ข้อ | **fail ทั้ง 6 ข้อตามที่คาดไว้** ทุกข้อเขียนตามข้อกำหนดเรื่อง focus ของผู้ใช้ (ผลอยู่ใต้ตาราง) |

**ข้อสังเกตเรื่องวิธีตรวจ:** probe เขียนเป็นไฟล์ชั่วคราวในโฟลเดอร์ temp นอก repo และรันด้วย vitest config แยก ที่ใช้ `frontend/tests/setup.ts` และ `frontend/tests/render-app.tsx` ของ repo ไม่ได้แก้หรือเพิ่มไฟล์ใน repo เลย (`git status` เหมือนเดิม และ sha1 ไม่เปลี่ยน) ถ้าเห็นว่าเกินขอบเขต "รันได้แค่ test" ให้ถือว่า 🔴 ทั้งสองข้อมาจากการอ่านโค้ด ซึ่งให้ข้อสรุปเดียวกัน

ผลจาก probe (ตำแหน่ง `document.activeElement` ณ จุดสุดท้ายของแต่ละข้อ):

```
calendar: เปลี่ยนเดือนแล้วล้ม → Try again → ล้มอีก          : H3 aria-level=1 "My Calendar"        (ควรเป็นปุ่ม)
dashboard: ค้นหา "Hiro" แล้วล้ม → Try again → ล้มอีก        : H3 aria-level=1 "Upcoming Meetings"  (ควรเป็นปุ่ม)
team: โหลดซ้ำล้ม → Try again → กด Enter ซ้ำระหว่างโหลด → สำเร็จ : BODY
candidate: โหลดซ้ำล้ม → Try again → ArrowDown ระหว่างโหลด → สำเร็จ : BODY
session (/candidates/:id, /auth/me ล้ม) → Try again → Enter → สำเร็จ : BODY
team: โหลดครั้งแรกล้ม → focus บนปุ่มแต่ไม่กด → หน้าโหลดใหม่เอง   : BODY
```

## ตารางไล่ spec

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| SPEC 4 ข้อกำหนดร่วม: มีสถานะกำลังโหลดและ error ที่กดลองใหม่ได้ และใช้คีย์บอร์ดได้ | ตรง | `frontend/src/components/PageStatus.tsx:26-49`, `frontend/src/components/RetryNote.tsx:9-19` |
| SPEC 4 ข้อกำหนดร่วม: ปุ่มที่ซ้ำกันในแต่ละการ์ดมีชื่อบอกว่าเป็นของรายการใด และขึ้นต้นด้วยข้อความที่เห็น (WCAG 2.5.3) | ตรง | `frontend/src/components/RetryNote.tsx:16` (`Try again: ${of}`), `frontend/src/features/meetings/ActivityList.tsx:12,21`, `frontend/src/features/meetings/MeetingDetails.tsx:61,130`; test `frontend/tests/pages/CandidatePage.test.tsx` "names apart the buttons that load the activity…" |
| SPEC 4 ข้อกำหนดร่วม: ระหว่างส่งข้อมูลกดปุ่มซ้ำไม่ได้ | ตรง | ปุ่มใน Alert ใช้ `loading={isFetching}` (`frontend/src/pages/DashboardPage.tsx:133`, `frontend/src/pages/TeamPage.tsx:72`, `frontend/src/pages/CandidatePage.tsx:57`) ส่วนปุ่มของ PageStatus และ RetryNote หายไประหว่างโหลด (test "asks only once…" ใน `frontend/tests/components/useTryAgain.test.tsx:312-327`) |
| 4.2: โหลดรายการซ้ำไม่สำเร็จ ให้คงรายการเดิมไว้ พร้อม "Couldn't load meetings" และ "Try again" | ตรง (เมื่อโหลดรายการเดิมซ้ำ) | `frontend/src/pages/DashboardPage.tsx:127-136`; test "says that the server cannot be reached once it has stopped asking" ใน `frontend/tests/pages/DashboardPage.test.tsx` (ดูหัวข้อ "ตรวจไม่ได้" สำหรับกรณีค้นหาใหม่) |
| 4.3: ช่อง Interviewers และ Candidate Name แสดงเพียงสิ่งที่โหลดไม่สำเร็จพร้อม Try again | ตรง | `frontend/src/features/meetings/InterviewersField.tsx:56-61,76`, `frontend/src/features/candidates/CandidateNameInput.tsx:95` |
| 4.3 กับ 10: Interviewers คิดเรื่อง server ตื่นแยกตาม query | ตรง | `frontend/src/features/meetings/InterviewersField.tsx:29-32`; test 2 ข้อใหม่ใน `frontend/tests/pages/NewMeetingPage.test.tsx` |
| 4.4: Activity โหลดเมื่อผู้ใช้กด และโหลดไม่สำเร็จมี Try again | ตรง | `frontend/src/features/meetings/ActivityList.tsx:12-41` |
| 4.7: โหลดรายชื่อซ้ำไม่สำเร็จ ให้คงรายชื่อเดิมไว้ พร้อม "Couldn't load the team" และ "Try again" | ตรง | `frontend/src/pages/TeamPage.tsx:16,64-77`; describe "loading the open list again" ใน `frontend/tests/pages/TeamPage.test.tsx` |
| 4.8: ปุ่มใน dialog บนมือถือ | ตรวจไม่ได้ | `frontend/src/theme/ThemeProvider.tsx:12-18` (flex-wrap ของ footer) เป็นเรื่อง layout ซึ่ง jsdom ไม่มี |
| 4.9: โหลดไม่สำเร็จแสดง "Couldn't load your calendar" พร้อม Try again แทนทั้งปฏิทินและรายการ | ตรง (ข้อความ) / **ไม่ตรงเรื่อง focus (🔴-1)** | `frontend/src/pages/CalendarPage.tsx:30,63-64` |
| 8: ข้อความ error เลือกจาก `error.code` และไม่แสดงข้อความดิบ | ตรง | `frontend/src/api/errors.ts:83-87`; diff ไม่ได้เปลี่ยน API และไม่ได้เรียก endpoint ใหม่ จึงไม่มีอะไรขัดกับ `docs/openapi.yaml` |
| 10: "Waking up the server…" แสดงเฉพาะตอนยังรอคำตอบหรือกำลังลองใหม่ | ตรง | `frontend/src/api/errors.ts:3,79-87` (ตัด `WAKING_MESSAGE` และ `lastErrorMessage` ออกจาก `errorMessage`), `frontend/src/components/useWaking.ts` |
| 10: เลิกลองแล้ว หรือบันทึกล้มเหลวด้วย 502/503/504 หรือการเชื่อมต่อหลุดหลังรอนาน ให้แสดง "We couldn't reach the server. Please try again." | ตรง | `frontend/src/components/PageStatus.tsx:46`, `frontend/src/pages/LoginPage.tsx:61`, `frontend/src/pages/SignUpPage.tsx:101`, `frontend/src/features/meetings/queries.ts:111`, `frontend/src/pages/TeamPage.tsx:222`; test ใหม่ใน `frontend/tests/api/client.test.ts`, `frontend/tests/components/useWaking.test.tsx`, `CandidatePage(.dialogs).test.tsx`, `SignUpPage.test.tsx` และ `TeamPage.test.tsx` |
| 10: ได้ 502/503/504 ให้บอกทันทีโดยไม่ต้องรอ 5 วินาที (รวมขั้นตรวจหลัง Logout) | ตรง | `frontend/src/features/auth/session.ts:114-140`, `frontend/src/components/AppHeader.tsx:26`; test 2 ข้อใหม่ใน `frontend/tests/components/useWaking.test.tsx` |
| 10: รอเกิน 5 วินาทีระหว่างบันทึก ให้แสดงข้อความ (Team) | ตรง | `frontend/src/pages/TeamPage.tsx:135,223-225` |
| 10: ลองใหม่อัตโนมัติเฉพาะ GET | ตรง | `frontend/src/api/queryClient.ts` (diff ไม่ได้แก้); test ตรวจ `calls === 1` ใน `TeamPage.test.tsx` และ `NewMeetingPage.test.tsx` |
| 10: การเชื่อมต่อหลุดก่อน 5 วินาที ให้แสดงหน้า error พร้อมปุ่มลองใหม่ | ตรง | `frontend/src/components/PageStatus.tsx:46` ("Check your connection and try again.") |
| 10: ส่วนย่อยของหน้าแสดงเพียง "Couldn't load …" | ตรง | การใช้ RetryNote ทั้ง 3 จุด |
| Focus 1: โหลดสำเร็จ focus ไปที่หัวข้อของหน้าหรือที่ใกล้เคียง | ตรงในกรณีที่ test ครอบ / **ไม่ตรงเมื่อผู้ใช้กดปุ่มใดระหว่างรอ (🔴-2)** | `frontend/src/components/useTryAgain.ts:12,83-92` |
| Focus 2: ลองแล้วยังไม่สำเร็จ focus อยู่ที่ปุ่มเดิม | **ไม่ตรง** สำหรับ My Calendar หลังเปลี่ยนเดือน และ Dashboard หลังค้นหา เปลี่ยนตัวกรอง หรือเปลี่ยนหน้า (🔴-1) | ดู 🔴-1 |
| Focus 3: ผู้ใช้ย้ายไปที่อื่นแล้ว ห้ามแย่ง focus | ตรง | `frontend/src/components/useTryAgain.ts:31-37,62-70`; test "stays where the user has gone…", "lets go once…" และ "stays in the field…" |
| Focus 4: focus ต้องไม่ตกไปที่ body | **ไม่ตรง** (🔴-2, 🟡-1) | ดูด้านล่าง |
| Focus 5: ใช้วิธีเดียวกันทุกที่ที่มี Try again | ตรง | `PageStatus.tsx:24`, `DashboardPage.tsx:44`, `TeamPage.tsx:34`, `CandidatePage.tsx:41`, `ActivityList.tsx:17`, `InterviewersField.tsx:57`, `CandidateNameInput.tsx:43` (PageStatus ใช้ใน RequireAuth, Login, Sign Up, Calendar, Edit Meeting, the next round, Candidate, Dashboard, Team) |
| `frontend/CLAUDE.md`: ไม่ใช้ `any`, test อยู่ใน path ที่ตรงกับ source, ไม่เขียน CSS ทับ `.ant-*`, ตั้งค่าใน ConfigProvider, กำหนดเวลาและ timezone ของ test ตายตัว | ตรง | `frontend/tests/components/useTryAgain.test.tsx` ↔ `frontend/src/components/useTryAgain.ts`; `frontend/tests/setup.ts` |

## 🔴 ต้องแก้

### 🔴-1 My Calendar หลังเปลี่ยนเดือน และ Dashboard หลังค้นหา เปลี่ยนตัวกรอง หรือเปลี่ยนหน้า: Try again แล้วล้มอีก focus ไม่กลับมาที่ปุ่ม

**กรณีที่พัง:**
1. เปิด `/calendar` แล้วกด "Next month" ขณะที่ `/api/calendar` ล้มเหลว
2. กด Enter ที่ "Try again" แล้วยังล้มเหลว
3. ผล: focus ค้างที่หัวข้อ "My Calendar" ไม่กลับไปที่ปุ่ม Dashboard เป็นแบบเดียวกัน เมื่อพิมพ์คำค้นแล้วโหลดล้ม (ค้างที่ "Upcoming Meetings")

**สาเหตุ:**
- ตำแหน่งที่กำลังตามอยู่เก็บใน `useTryAgain` ของ `PageStatus` เอง (`frontend/src/components/PageStatus.tsx:24`)
- พอกด Try again แล้ว query ที่ยังไม่มีข้อมูลจะกลับเป็น pending ทำให้ placeholder ของเดือนหรือคำค้นก่อนหน้าแสดงขึ้นมา (`frontend/src/features/calendar/queries.ts:11`, `frontend/src/features/meetings/queries.ts:17-20`)
- ผลคือ `showsStatus` เป็น false (`frontend/src/pages/CalendarPage.tsx:30`) และ `!data` เป็น false (`frontend/src/pages/DashboardPage.tsx:77`) `PageStatus` จึงถูก unmount
- ตอน unmount, cleanup ย้าย focus ไปที่หัวข้อแล้วตั้ง `place.current = null` (`frontend/src/components/useTryAgain.ts:85-90` ส่ง `isOver = true` ไปที่บรรทัด 40)
- เมื่อล้มอีก `PageStatus` ตัวใหม่ mount ขึ้นมาพร้อม hook ใหม่ที่ไม่ได้ตามอะไรอยู่ focus จึงไม่ย้าย

Test ที่มีอยู่ครอบเฉพาะการโหลดครั้งแรก (`useTryAgain.test.tsx:35-62`) และการโหลด key เดิมซ้ำ (`:100-189`) จึงไม่เจอกรณีนี้

**แนวทาง:**
- ให้การตามอยู่ได้นานกว่า `PageStatus` เช่น ให้หน้า Calendar และ Dashboard ส่ง `tryAgain` ของตัวเองลงไปให้ `PageStatus`
- หรือไม่ใช้ placeholder ระหว่างลองใหม่หลัง error

### 🔴-2 กดปุ่มใดก็ได้ระหว่างรอ การตามจะหยุด แล้ว focus ตกไปที่ body เมื่อโหลดสำเร็จ

**สาเหตุ:**
- `letGoOnUse` เลิกตามเมื่อมี `keydown` หรือ `pointerdown` ใด ๆ ในหน้า (`frontend/src/components/useTryAgain.ts:62-70`) รวมถึง Enter หรือ Space บนปุ่มเดิม
- ปุ่มใน Alert อยู่ในสถานะ `loading` ระหว่างโหลด antd จึงไม่เรียก `onClick` และ `onClick` (`:96-101`) ไม่ได้เริ่มตามใหม่
- เมื่อโหลดสำเร็จ Alert หายไปพร้อมปุ่ม focus จึงตกไปที่ `body`

**กรณีที่พังและยืนยันแล้ว:**
- Team: โหลดซ้ำไม่สำเร็จ → Enter ที่ Try again → **Enter อีกครั้ง** (ผู้ใช้ใจร้อน ปุ่มยังหมุนอยู่) → สำเร็จ → `BODY`
- Candidate Summary: แบบเดียวกัน แต่กด **ArrowDown** เพื่อเลื่อนหน้าระหว่างรอ → `BODY`
- Session (RequireAuth): `/auth/me` ล้ม → Try again → focus ย้ายไป `<main>` ของ StandalonePage → กด Enter อีกครั้ง → สำเร็จ → `<main>` นั้นถูกแทนด้วยของ AppLayout → `BODY`

**ขอบเขต:**
- ใช้กับ Alert โหลดซ้ำทั้ง 3 หน้า (`frontend/src/pages/DashboardPage.tsx:127-136`, `frontend/src/pages/TeamPage.tsx:65-75`, `frontend/src/pages/CandidatePage.tsx:50-59`)
- และ PageStatus ในกรณีที่โหลดสำเร็จแล้วต้องเปลี่ยนไปอีกหน้า (RequireAuth, Login และ Sign Up เมื่อผู้ใช้ login อยู่แล้ว)
- การกด Alt+Tab ออกไปแล้วกลับมาก็ทำให้หยุดตามเช่นกัน

ผลนี้ขัดกับ focus ข้อ 1 และข้อ 4 ทั้งที่ผู้ใช้ไม่ได้ย้ายไปที่อื่น (ขัดเจตนาของข้อ 3 ด้วย)

**แนวทาง:**
- ไม่นับ event ที่เกิดบนองค์ประกอบที่กำลังตามอยู่ (ปุ่มเดิม หรือหัวข้อ / `main` ที่ย้าย focus ไป) ว่าเป็นการเลิกตาม
- หรือเลิกตามเฉพาะเมื่อ focus ย้ายไปที่อื่นจริง ซึ่ง `follow` ตรวจไว้แล้วที่ `:34-37` ส่วนกรณีพิมพ์ในช่องที่ย้าย focus ไปให้ (test "stays in the field when the user types there…") ยังต้องเลิกตามเหมือนเดิม

## 🟡 ควรปรับ

### 🟡-1 focus อยู่บนปุ่ม Try again (ยังไม่ได้กด) แล้วหน้าโหลดใหม่เอง: focus ตกไปที่ body

**กรณีที่พัง:**
1. Team โหลดครั้งแรกไม่สำเร็จ
2. ผู้ใช้กด Tab มาที่ "Try again" แล้วสลับไปหน้าต่างอื่น
3. กลับมาที่แท็บ หน้าโหลดใหม่เอง (refetch on window focus)
4. ผล: ปุ่มหายแล้ว focus ตกไปที่ `BODY` (probe ยืนยันแล้ว)

**สาเหตุ:** hook เริ่มตามเฉพาะใน `onClick` (`frontend/src/components/useTryAgain.ts:96-101`)

ข้อกำหนดข้อ 4 เขียนไว้กว้าง ๆ ว่า focus ต้องไม่ตกไปที่ body แต่กรณีนี้ผู้ใช้ไม่ได้กดปุ่ม จึงจัดเป็น 🟡 test "does not move when the button was not used" (`frontend/tests/components/useTryAgain.test.tsx:162-168`) เริ่มจาก focus ที่ body อยู่แล้ว จึงไม่ครอบกรณีนี้

## คุณภาพของ test

**ส่วนที่พิสูจน์ได้จริง:**
- `frontend/tests/components/useTryAgain.test.tsx` ครอบ 8 หน้าในการโหลดครั้งแรก, Alert โหลดซ้ำ 3 หน้า, ช่วง server ตื่นที่ปุ่มหายไป, ผู้ใช้ย้ายไปที่อื่น, ไม่ได้กดปุ่ม, คลิกที่อื่น, ออกจากหน้าต่าง, Activity, Candidate Name และ Interviewers
- Test แต่ละข้อเปิดดู `activeElement` จริงหลังได้คำตอบ ไม่ได้ตรวจแค่ว่า mock ถูกเรียก
- Test ใหม่เรื่อง SPEC 10 แยกถูกกับผิดได้จริง ถ้าเอาโค้ดเดิมกลับมา test เหล่านี้จะ fail ได้แก่ logout ที่ได้ 502 ภายใน 1 วินาที, Interviewers ที่ใช้ reason ของคนละ query และ `errorMessage` ที่เคยคืน `WAKING_MESSAGE`

**ช่องว่าง:**
- ไม่มี test ที่โหลดไม่สำเร็จหลังเปลี่ยนเดือนหรือเปลี่ยนคำค้น จึงไม่เจอ 🔴-1
- ไม่มี test ที่กดปุ่มระหว่างรอ (Enter ซ้ำ หรือลูกศร) จึงไม่เจอ 🔴-2
- ไม่มี test ที่ focus อยู่บนปุ่มโดยไม่ได้กดแล้วหน้าโหลดเอง (🟡-1)

**จุดที่ตรวจหลวมหรือผูกกับโครงสร้าง:**
- `useTryAgain.test.tsx:97` ยอมให้ focus อยู่ที่หัวข้อหรือ `main` ก็ได้ จึงไม่ได้กำหนดว่าต้องไปที่ไหน
- Test "keeps the title for the keyboard while the user is in another tab or window" (`:191-204`) ตรวจ attribute `tabindex` ซึ่งเป็นรายละเอียดภายใน แต่มีเหตุผลเขียนกำกับไว้แล้ว
- `frontend/tests/pages/TeamPage.test.tsx` ใช้ `.closest('li')` และ `.closest('[role="status"]')` ซึ่งผูกกับโครงสร้าง DOM เล็กน้อย (`frontend/CLAUDE.md` ให้หา element ด้วย role หรือ label) แต่ใช้แค่แบ่งขอบเขต ไม่ใช่ตัวตัดสินผล

**ตัวอย่าง test สำหรับ 🔴** (ใช้ helper `hold`, `pressTryAgain`, `tryAgain` และ `serverError` ที่มีอยู่แล้วใน `useTryAgain.test.tsx`):

```ts
// 🔴-1 Calendar (Dashboard ให้เปลี่ยนเป็นพิมพ์ในช่อง searchbox 'Search candidate or title')
signInAs(ids.recruiter);
const app = renderApp('/calendar?date=2026-12-16');
await screen.findByRole('heading', { name: 'My Calendar', level: 1 });
await waitFor(() => expect(app.queryClient.isFetching()).toBe(0));
server.use(http.get('/api/calendar', serverError));
await userEvent.click(screen.getByRole('button', { name: 'Next month' }));
await screen.findByRole('button', { name: /Try again$/ });
const again = hold('/api/calendar', serverError);
await pressTryAgain();
await waitFor(() => expect(again.asked).toBe(1));
again.letGo();
await screen.findByRole('button', { name: /Try again$/ });
expect(tryAgain()).toHaveFocus(); // ได้ heading "My Calendar"

// 🔴-2 Team (หรือ Candidate Summary โดยกด '{ArrowDown}' แทน)
// openWithFailedReload(Team) แล้วตามด้วย
const again = hold('/api/users', () => HttpResponse.json({ data: db.users }));
await pressTryAgain();
await waitFor(() => expect(again.asked).toBe(1));
await userEvent.keyboard('{Enter}');
again.letGo();
await waitFor(() => expect(screen.queryByRole('button', { name: /Try again$/ })).not.toBeInTheDocument());
expect(document.body).not.toHaveFocus(); // ได้ body
```

## ตรวจไม่ได้ / ไม่ได้ตรวจ

**ต้องใช้ browser หรือ screen reader จริง (jsdom ทำแทนไม่ได้):**
- `useTryAgain` เริ่มตามเฉพาะเมื่อ `document.activeElement` เป็นปุ่ม (`frontend/src/components/useTryAgain.ts:98`)
  - ถ้าผู้ใช้กดผ่าน virtual cursor ของ NVDA หรือ JAWS ที่ไม่ได้ย้าย system focus ไปที่ปุ่ม จะไม่มีการตาม และ focus อาจหายไปเมื่อปุ่มหาย
  - Safari ไม่ focus ปุ่มเมื่อคลิกด้วยเมาส์ จึงไม่มีการตามเช่นกัน
- พฤติกรรม `blur` ตอนออกจากหน้าต่าง test จำลองด้วย `dispatchEvent` เท่านั้น
- `preventScroll: true` (`useTryAgain.ts:27`) อาจย้าย focus ไปที่องค์ประกอบที่อยู่นอกจอ ยังไม่ได้ดูด้วยตา
- การขึ้นบรรทัดใหม่ของปุ่มใน footer ของ dialog (`frontend/src/theme/ThemeProvider.tsx:12-18`, SPEC 4.8) เป็นเรื่อง layout

**นอก diff แต่เกี่ยวกับ SPEC 4.2:** หลังค้นหา เปลี่ยนตัวกรอง หรือเปลี่ยนหน้าแล้วโหลดไม่สำเร็จ รายการเดิมจะถูกแทนด้วย `PageStatus` (`frontend/src/pages/DashboardPage.tsx:77-78`, probe ยืนยันว่ารายการไม่อยู่ในหน้า) ไม่ได้ถูกคงไว้ SPEC 4.2 เขียนว่า "โหลดรายการซ้ำไม่สำเร็จ" ซึ่งไม่ชัดว่ารวมคำค้นใหม่ด้วยหรือไม่ ควรให้ Lead หรือผู้ใช้ตัดสิน และข้อนี้เกี่ยวกับ 🔴-1 โดยตรง เพราะเป็นเหตุให้หน้าสลับระหว่าง PageStatus กับรายการระหว่างลองใหม่

**ไม่ได้ทำตามที่สั่งห้าม:** ไม่ได้รัน E2E, ไม่ได้เปิด dev server หรือ browser, ไม่ได้อ่าน `.env.e2e`, `audits/`, `sessions/` และ `STATUS.md`

**ไม่ได้ไล่ละเอียด:** ส่วนของ `docs/openapi.yaml` ที่ diff ไม่ได้แตะ (diff ไม่มีการเปลี่ยน API) และการทำงานของ `ThemeProvider` นอกจาก footer ของ modal

## การจัดการ

รอบ 3 เป็นรอบสุดท้ายตามกติกา ยังเหลือ 🔴 จึงหยุดแก้และแจ้ง Lead (07:55) · 08:05 ผู้ใช้เลือกแก้ทั้งสองข้อผ่าน Lead และอนุมัติรอบ 4 เฉพาะครั้งนี้ ผลอยู่ใน `audit-2026-12-22-try-again-r4.md`

| ข้อ | ผล | เหตุผล |
|---|---|---|
| 🔴-1 Calendar หลังเปลี่ยนเดือน และ Dashboard หลังค้นหา/กรอง/เปลี่ยนหน้า: ล้มอีกแล้ว focus ไม่กลับที่ปุ่ม | แก้แล้ว | ยืนยันจากโค้ด: `placeholderData` ทำให้ `PageStatus` ถูกถอดระหว่างลองใหม่ ตัวตามจึงหายไปด้วย (มีมาตั้งแต่ 19 ธ.ค.) · Calendar และ Dashboard ใช้ `useTryAgain` ของหน้าเองแล้วส่งให้ `PageStatus` · test "goes back to the button of My Calendar… / the dashboard…" 2 ข้อ เห็น fail ก่อนแก้ (focus อยู่ที่ h3) · ลองใน Chrome แล้ว |
| 🔴-2 กดแป้นใดระหว่างรอ (Enter ซ้ำบนปุ่มที่หมุนอยู่, ลูกศร, Alt+Tab) แล้วสำเร็จ focus ตกไปที่ body | แก้แล้ว | ยืนยันจากโค้ด: `letGoOnUse` นับทุก keydown และปุ่ม antd ที่ `loading` ไม่ส่ง click (เกิดจากการแก้ 🟡 ของ r2 วันนี้) · ไม่นับแป้นหรือคลิกบนตัวที่กำลังตามอยู่ ยกเว้นช่องพิมพ์ · test "…also after keys…" 3 หน้า และ "…once the session works, also after a key…" เห็น fail ก่อนแก้ (focus อยู่ที่ body) · ลองใน Chrome แล้ว |
| 🟡-1 focus อยู่บนปุ่มโดยไม่ได้กด แล้วหน้าโหลดเอง focus ตกไปที่ body | ไม่แก้ (Lead รับทราบ) | ผู้ใช้ไม่ได้กด Try again อยู่นอกข้อกำหนดที่ผูกกับการกดปุ่ม |
| นอก diff: Dashboard ค้นหา/กรอง/เปลี่ยนหน้าแล้วโหลดไม่สำเร็จ รายการเดิมถูกแทนด้วย `PageStatus` | ไม่แก้โค้ด | ผู้ใช้ให้เขียน SPEC ตามที่ทำอยู่ Lead แก้ SPEC 4.2 แล้ว: เงื่อนไขเดิมล้ม → คงรายการ, เงื่อนไขใหม่ล้ม → แสดงข้อความและปุ่มแทนรายการ |
