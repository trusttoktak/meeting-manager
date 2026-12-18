# Audit: My Calendar (งานที่ 12) รอบ 1

ผู้ตรวจ: subagent ใหม่ (general-purpose) ไม่เคยเห็นบทสนทนา · วันที่ 2026-12-18
ส่งให้: SPEC 4, 4.8, 4.9, 8, 10, `openapi.yaml` (`/calendar`, `Meeting`, `ErrorResponse`), ภาพ `docs/design/10-calendar.svg` และ `dark/10-calendar.svg`, `frontend/CLAUDE.md`, diff ของ `src/components/AppHeader.tsx`, `src/routes.tsx`, `src/lib/dates.ts`, `src/mocks/meetings.ts`, `tests/mocks/handlers.test.ts` และไฟล์ใหม่ `src/pages/CalendarPage.tsx`, `src/features/calendar/{queries.ts,MonthCalendar.tsx,DayMeetings.tsx}`, `tests/pages/CalendarPage.test.tsx`

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ My Calendar (SPEC 4, 4.8, 4.9, 8, 10)

สรุป: พบ 🔴 4 ข้อ และ 🟡 3 ข้อ ส่วนที่เหลือตรง spec ตามหลักฐานด้านล่าง

### คำสั่งที่รัน (ในโฟลเดอร์ frontend ไม่มีคำสั่งไหนค้าง)
- `npm run typecheck`: ผ่าน (exit 0)
- `npm run lint`: ผ่าน (exit 0)
- `npx vitest run --maxWorkers=2 tests/pages/CalendarPage.test.tsx tests/mocks/handlers.test.ts`: 2 ไฟล์ 65 test ผ่าน
- `npx vitest run --maxWorkers=2 tests/components/AppHeader.test.tsx tests/lib/dates.test.ts tests/theme`: 5 ไฟล์ 39 test ผ่าน
- คำนวณค่า token จริงของ antd ด้วย `theme.getDesignToken` (ตั้ง seed, algorithm และ colorLink ตาม `src/theme/tokens.ts`) แล้วคำนวณ contrast แบบ WCAG ทุกอย่างเป็นการอ่านค่าอย่างเดียว สคริปต์อยู่ที่ `C:\Users\User\AppData\Local\Temp\claude\s\828033113696\scratchpad\tokens.mjs` และ `C:\Users\User\AppData\Local\Temp\claude\s\828033113696\scratchpad\contrast.mjs`

---

## ไล่ spec ทีละข้อ

### ข้อกำหนดร่วมของทุกหน้า (SPEC 4)
- ไอคอนอยู่ข้างปุ่มสลับธีมบนแถบเมนู: **ตรง** `AppHeader.tsx:143-144`
- ตัวอักษรทั้งสองธีมมี contrast อย่างน้อย 4.5:1: **ไม่ตรง** ดู 🔴1 และ 🔴2
- มีสถานะกำลังโหลด และ error ที่กด "Try again" ได้: **ตรง** `CalendarPage.tsx:55-56` และ `PageStatus.tsx:24-46`
- ใช้งานด้วยคีย์บอร์ด: **ตรงบางส่วน** ใช้ roving tabindex กับปุ่มลูกศรได้ (`MonthCalendar.tsx:17-60,77`) แต่ focus หายเมื่อเปลี่ยนเดือนด้วยปุ่ม ดู 🔴3
- Session หมดอายุ: **ตรง** จัดการรวมที่ `queryClient.ts` (`QueryCache onError`)
- ข้อความแจ้งเมื่อบันทึก, การกันกดซ้ำ, "Leave without saving?": ไม่เกี่ยวกับหน้านี้ เพราะไม่มีฟอร์มหรือการบันทึก

### 4.8 Responsive
- มือถือและแท็บเล็ตวางรายการใต้ปฏิทิน ส่วน desktop (992px ขึ้นไป) วางซ้ายขวา: **ตรงตามโค้ด** `CalendarPage.tsx:60-66` (`xs={24} lg={9}` และ `lg={15}`)
- บนมือถือ ปุ่มวันสูง 44px (`MonthCalendar.tsx:90-91`) และปุ่มหัวปฏิทินใช้ controlHeight 44: **ตรง**
- รายการ "My Calendar" อยู่ในเมนู ☰ บนมือถือ: **ตรง** `AppHeader.tsx:66`
- ไม่มี scroll แนวนอนที่ 360px: **ตรวจไม่ได้ในของจริง** จากการคำนวณ เหลือพื้นที่ราว 288px ต่อ 7 ช่อง ช่องละราว 41px และตารางของ antd เป็น `table-layout: fixed` จึงน่าจะไม่ล้น

### 4.9 My Calendar
1. ทั้งสอง role เข้าได้: **ตรง** `routes.tsx:30` อยู่ใต้ RequireAuth และไม่มี RequirePermission มี test ที่ `CalendarPage.test.tsx:55-66`
2. ไอคอนปฏิทินมีชื่อสำหรับ screen reader และ tooltip "My Calendar": **ตรง** `AppHeader.tsx:70-81` แต่ tooltip ขึ้นเฉพาะตอน hover ดู 🟡2
3. บนมือถือเป็นรายการ "My Calendar" ในเมนู ☰: **ตรง** `AppHeader.tsx:66` มี test ที่ `:68-77`
4. ใช้ Calendar แบบ `fullscreen={false}` ทุกขนาดจอ: **ตรง** `MonthCalendar.tsx:122-125`
5. หัวหน้า, บรรทัดรอง และ timezone: **ตรง** `CalendarPage.tsx:47-53`
6. ส่วนหัวปฏิทินมี Previous month, ชื่อเดือน, Next month และ Today โดยไม่มีมุมมองรายปี: **ตรง** `MonthCalendar.tsx:128-141` ลำดับในโค้ดคือ Previous, Next, ชื่อเดือน, Today ซึ่งตรงกับภาพออกแบบ
7. ขอ `/calendar` ครอบคลุมทุกช่องของตารางตาม timezone ของ browser: **ตรง** `dates.ts:39-42` และ `CalendarPage.tsx:25-26` ตารางของ antd มี 6 แถวและเริ่มวันอาทิตย์ (`@rc-component/picker/es/utils/dateUtil.mjs:104-113`, DatePanel `rowNum: 6`) ซึ่งตรงกับ `monthGrid` มี test ที่ `:96-102`
8. แสดงจำนวนเป็นตัวเลขใต้วันที่ ชื่อสำหรับ screen reader เป็นแบบ "Dec 17, 2026, 2 meetings" และนับในวันที่เริ่ม: **ตรง** `MonthCalendar.tsx:78,98-115` และ `CalendarPage.tsx:29-37` แต่สีของตัวเลขในธีมมืดไม่ผ่าน ดู 🔴1
9. เปิดหน้าแล้วเลือกวันนี้, หัวข้อวัน, จำนวนด้านขวา ("1 meeting" หรือไม่แสดงเมื่อไม่มี), เรียงตามเวลา, title เป็นบรรทัดรอง, ป้าย Ended และกดแล้วไป Candidate Summary: **ตรง** `DayMeetings.tsx:28-33,55-91` การเรียงอาศัยลำดับจาก API ซึ่ง SPEC 8 กำหนดไว้
10. "No meetings on this day": **ตรง** `DayMeetings.tsx:37-40`
11. วันที่อยู่ใน URL เป็น `?date=` การเปลี่ยนเดือนเพิ่มประวัติ การเลือกวันในเดือนเดิมแทนที่ URL และค่าที่ไม่ถูกต้องใช้วันนี้โดยแทนที่ URL: **ตรง** `CalendarPage.tsx:20-23,41-42` และ `dates.ts:31-36`
12. เปลี่ยนเดือนด้วยปุ่มแล้วเลือกวันที่ 1 หรือวันนี้ และกดวันของเดือนอื่นแล้วไปเดือนนั้น: **ตรง** `MonthCalendar.tsx:62-65,81-85`
13. โหลดครั้งแรก, ระหว่างโหลดเดือนใหม่ไม่แสดงจำนวนของเดือนเดิมและมี Spin ทับทั้งปฏิทินและรายการ, error แสดงแทนทั้งสองส่วน: **ตรง** `CalendarPage.tsx:28,55-68` และ `queries.ts:11` (Spin ของ antd 6 รับ `aria-live="off"` ทับค่าเดิมได้จริง ดู `antd/es/spin/index.js:127-129`) แต่ไม่มีข้อความ waking ระหว่างโหลดเดือนใหม่ ดู 🔴4

### SPEC 8 และ openapi `/calendar`
- `from` และ `to` ส่งด้วย `toISOString()` จึงมี `Z` ช่วงเวลา 42 วัน (คลาดได้ ±1 ชม. เพราะ DST) ไม่เกิน 45 วัน: **ตรง**
- Response เป็น `{ data: Meeting[] }` ใช้ type จาก openapi และ typecheck ผ่าน: **ตรง**
- Mock กรองเฉพาะนัดที่ผู้ใช้เป็นผู้สัมภาษณ์, ไม่รวมนัดที่ยกเลิก, คาบเกี่ยวแบบไม่นับขอบ, เรียงตาม startAt แล้ว id และคืน 400 เมื่อช่วงผิด: **ตรง** `mocks/meetings.ts:22-25,148-166,332`
- Query key อยู่ใต้ `'meetings'` จึงโหลดใหม่หลังแก้นัดหมายหรือผู้สมัคร: **ตรง** `calendar/queries.ts:8`, `meetings/queries.ts:127` และ `candidates/queries.ts:28`

### SPEC 10 (backend แผนฟรีที่หลับ)
- โหลดครั้งแรก: **ตรง** PageStatus ใช้ useWaking
- ลองใหม่อัตโนมัติเฉพาะ GET: **ตรง** `queryClient.ts`
- โหลดเดือนใหม่และ refetch เบื้องหลัง: **ไม่ตรง** ดู 🔴4

---

## 🔴 ต้องแก้

**🔴1 ตัวเลขจำนวนนัดในธีมมืดมี contrast เพียง 2.24:1**
- ที่ `MonthCalendar.tsx:109-110` วันในเดือนใช้ตัวอักษร `token.colorPrimary` บนพื้น `token.colorPrimaryBg`
- ในธีมมืด token ทั่วไปได้ colorPrimary `#2b61b9` บนพื้น `#1c2f4e` ได้ **2.24:1** ส่วนธีมสว่างได้ 5.93:1 ซึ่งผ่าน
- ภาพ `docs/design/dark/10-calendar.svg` ใช้ `#8ab8ff` ซึ่งเป็น colorLink และ `tokens.ts` เองก็เขียน comment ไว้ว่าสี primary ในธีมมืดอ่านไม่ออก
- คู่สีนี้ไม่อยู่ใน test contrast ของ `tests/theme/tokens.test.ts:45-94` จึงหลุดมาได้
- กรณีที่พัง: ผู้ใช้ธีมมืดเกือบมองไม่เห็นจำนวนนัด ซึ่งเป็นข้อมูลหลักของหน้า

**🔴2 วันของเดือนก่อนและเดือนถัดไปมี contrast ต่ำกว่า 4.5:1**
- ตัวเลขวันที่ใช้ `colorTextQuaternary` (`MonthCalendar.tsx:72`) ได้ **1.84:1** ในธีมสว่าง และ **2.28:1** ในธีมมืด
- ป้ายจำนวนใช้ `colorTextTertiary` บน `colorFillSecondary` (`:109-110`) ได้ 3.28:1 ในธีมสว่าง และ 3.66:1 ในธีมมืด
- วันเหล่านี้เป็นปุ่มที่กดได้จริง (SPEC 4.9 ให้กดแล้วไปเดือนนั้น) และ SPEC 4 กำหนดให้ตัวอักษรต้องได้อย่างน้อย 4.5:1
- ข้อสังเกต: ภาพออกแบบธีมสว่างก็ใช้ `#a3abb6` ซึ่งได้ 2.32:1 ภาพจึงขัดกับ SPEC เอง ตามลำดับต้องยึด SPEC แต่การเลือกสีใหม่อาจต้องให้ผู้ใช้ตัดสิน

**🔴3 Focus หายทุกครั้งที่เปลี่ยนเดือนด้วยปุ่ม**
- ที่ `MonthCalendar.tsx:124` มี `key={date.format('YYYY-MM')}` ทำให้ Calendar ทั้งก้อน remount รวมถึงปุ่มใน `headerRender` (`:131-139`)
- กด Enter ที่ "Next month", "Previous month" หรือ "Today" (จากเดือนอื่น) แล้วปุ่มที่มี focus อยู่จะถูกลบออกจาก DOM focus จึงตกไปที่ `body` ผู้ใช้คีย์บอร์ดต้องกด Tab ไล่จากต้นหน้าใหม่ทุกเดือน
- การกดวันของเดือนอื่นผ่าน screen reader ก็เป็นแบบเดียวกัน
- หัวข้อเดือน `aria-live="polite"` (`:134`) ถูกสร้างใหม่ทุกครั้ง โดยทั่วไป screen reader จะไม่อ่าน live region ที่เพิ่งใส่เข้ามา คำอธิบาย "Read out when the month changes" จึงไม่เป็นจริง
- Test ไม่จับปัญหานี้ เพราะ `CalendarPage.test.tsx:241` ตรวจแค่ว่ามี attribute และ `:175-195` หาปุ่มใหม่ทุกครั้งแทนการตรวจ focus

**🔴4 ไม่มีข้อความ "Waking up the server, this can take about a minute" ระหว่างโหลดเดือนใหม่หรือ refetch เบื้องหลัง**
- ที่ `CalendarPage.tsx:55-59` จะแสดง PageStatus (ซึ่งมี useWaking) เฉพาะตอนที่ยังไม่มีข้อมูล ตอนเปลี่ยนเดือน (`isPlaceholderData`) มีแค่ Spin และตอน refetch เบื้องหลังไม่มีอะไรเลย
- SPEC 10 บังคับให้แสดงข้อความเมื่อรอเกิน 5 วินาที หรือได้ 502/503/504 ส่วน Dashboard ทำไว้แล้วที่ `DashboardPage.tsx:41,60`
- กรณีที่พัง: เปิดปฏิทินค้างไว้เกิน 15 นาทีจน backend หลับ แล้วกด Next month จะเห็นแค่ spinner ราว 1 นาทีโดยไม่มีคำอธิบาย ระหว่างนั้นการลองใหม่อัตโนมัติ (20 ครั้ง ครั้งละ 5 วินาที) ก็เงียบด้วย

## 🟡 ควรปรับ

**🟡1 ปุ่มลูกศรไม่ตรวจ modifier key**
- ที่ `MonthCalendar.tsx:54-59` เมื่อ focus อยู่ที่วัน การกด Alt+ArrowLeft (Back ของ browser บน Windows) ถูก `preventDefault` และกลายเป็นเลื่อนวันแทน Ctrl+Arrow และ Shift+Arrow ก็ถูกดักแบบเดียวกัน

**🟡2 Tooltip "My Calendar" ขึ้นเฉพาะตอน hover**
- ที่ `AppHeader.tsx:71` Tooltip ใช้ trigger ค่าเริ่มต้น `'hover'` (`antd/es/tooltip/index.js:80`) และ trigger จะผูก onFocus เฉพาะเมื่อตั้ง `'focus'` ไว้ (`@rc-component/trigger/es/index.js:426`)
- ผู้ใช้คีย์บอร์ดที่มองเห็นจึงเห็นแค่ไอคอนที่ไม่มีคำอธิบาย ส่วนชื่อสำหรับ screen reader ยังใช้ได้

**🟡3 Test ที่ขาดหรือไม่ได้พิสูจน์จริง**
- ไม่มี test ข้อความ waking ระหว่างเปลี่ยนเดือน
- `tokens.test.ts` ไม่มีคู่สีของปฏิทิน ทั้งจำนวนนัดและวันนอกเดือน
- Test `aria-live` ตรวจแค่ attribute
- ไม่มี test ว่า focus อยู่ที่ไหนหลังกดปุ่มหัวปฏิทิน
- นัดที่คร่อมเที่ยงคืน (`CalendarPage.test.tsx:108`) ถูกใส่ไว้ แต่ไม่ได้ตรวจข้อความเวลาแบบ "11:30 PM – Dec 19, 2026 · 12:30 AM" ของ `formatTimes`

## ตรวจไม่ได้
- การแสดงผลจริงที่ 360, 768 และ 1280px ทั้งสองธีม, scroll แนวนอน และ error ใน console เพราะรันได้เฉพาะ typecheck, lint และ test
- การอ่านออกเสียงจริงของ screen reader
- `/calendar` ของ backend จริง (ตรวจเฉพาะ mock และ contract)

## การจัดการ

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| 🔴1 ตัวเลขจำนวนนัดในธีมมืด 2.24:1 | แก้แล้ว | เปิดโค้ดยืนยัน · ตัวเลขของวันในเดือนใช้ `colorLink` (ตรงกับ `#8ab8ff` ในภาพมืด) · สีตรวจหลังทำด้วย Playwright ตามกติกา: smoke วัด contrast จริงของทุกตัวเลขในตารางเทียบพื้นที่อยู่ข้างหลัง (รวมสีโปร่งใส) ทั้งสองธีม ต่ำสุดได้ 5.93 (สว่าง) / 6.63 (มืด) · ลองใส่ `colorPrimary` กลับ smoke fail ที่ 2.24 ในธีมมืด · เพิ่มคู่ `calendarCount` ใน `tests/theme/tokens.test.ts` กัน token เปลี่ยน |
| 🔴2 วันนอกเดือนต่ำกว่า 4.5:1 | แก้แล้ว (ต่างจากภาพ ต้องแจ้ง Lead) | SPEC 4 บรรทัด 266 ให้ตัวอักษรทุกตัว 4.5:1 ส่วนภาพใช้ `#a3abb6` (2.32:1) ตามคำสั่ง Lead ภาพกับ SPEC ต่างกันให้ยึด SPEC แล้วแจ้ง · ตัวเลขวันนอกเดือนใช้ `colorTextSecondary` และป้ายจำนวนนอกเดือนใช้ `colorTextSecondary` บน `colorFillSecondary` · smoke: ตัวเลขต่ำสุด 6.36 / 5.98, ป้ายจำนวนวันของเดือนถัดไป (recruiter, Jan 2) 5.58 / 5.28 · ใส่สีเดิมกลับ smoke fail ที่ 1.83 |
| 🔴3 focus หายเมื่อเปลี่ยนเดือนด้วยปุ่ม | แก้แล้ว | ย้ายหัวปฏิทิน (Previous, Next, ชื่อเดือน, Today) ออกนอก `Calendar` ที่มี `key` ต่อเดือน ปุ่มจึงไม่ถูกสร้างใหม่ และหัวข้อ `aria-live` เป็นตัวเดิม · กดวันของเดือนอื่น focus ตามไปวันใหม่ (`chooseDay`) · test ใหม่ 3 ข้อ (focus ค้างที่ปุ่มทั้งสามหลังกด Enter, หัวข้อเดือนเป็น element เดิม, กดวันของเดือนอื่นแล้ว focus อยู่ที่วันนั้น) เห็น fail ก่อนแก้ · mutant ให้หัวสร้างใหม่ทุกเดือน / ไม่ตาม focus test จับได้ · smoke ตรวจ focus ค้างที่ Next/Previous month ใน Chrome ทั้ง 6 แบบ |
| 🔴4 ไม่มีข้อความ waking ระหว่างโหลดเดือนใหม่ | แก้แล้ว | เปิด SPEC 10 ยืนยัน · `CalendarPage.tsx` ใช้ `useWaking(isFetching && มีข้อมูล, failureReason)` แบบเดียวกับ Dashboard แสดง Alert ใน `role="status"` ที่มีอยู่ตลอด (ว่างไม่กินที่) · test ใหม่ 2 ข้อ (รอเกิน 5 วินาที, 503 แล้วลองใหม่เองจนได้ข้อมูล) เห็น fail ก่อนแก้ · mutant ปิด waking เมื่อมีข้อมูล test จับได้ |
| 🟡1 ลูกศรไม่ตรวจ modifier | แก้แล้ว | Alt/Ctrl/Shift/Meta + ลูกศร ปล่อยให้ browser · test it.each 4 ปุ่ม เห็น fail ก่อนแก้ · mutant test จับได้ |
| 🟡2 tooltip ขึ้นเฉพาะ hover | แก้แล้ว | `trigger={['hover', 'focus']}` · test ใหม่เห็น fail ก่อนแก้ · mutant test จับได้ · smoke ตรวจ tooltip ขึ้นเมื่อ focus ใน Chrome |
| 🟡3 test ที่ขาด | แก้แล้ว | waking ระหว่างเปลี่ยนเดือน, aria-live (หัวข้อเป็นตัวเดิม), focus หลังกดปุ่มหัวปฏิทิน: เพิ่มตาม 🔴3/🔴4 · คู่สีปฏิทินใน tokens test (ป้ายนอกเดือนอยู่บนสีโปร่งใสซึ่ง helper ของ test รับไม่ได้ จึงวัดใน smoke แทน) · เวลาของนัดข้ามเที่ยงคืน "11:30 PM – Dec 19, 2026 · 12:30 AM": test ใหม่ผ่านทันทีเพราะโค้ดมีอยู่แล้ว (เป็นตัวกันถอยหลัง) mutant ตัดวันของเวลาจบ test จับได้ |

หลังแก้: typecheck, lint ผ่าน · test ทั้งชุด 537 ผ่าน · build ผ่าน ไม่มี mock ใน dist · smoke Chrome 360/768/1280 สองธีมผ่าน ไม่มี error ใน console
มี 🔴 จึงเปิดผู้ตรวจรอบ 2
