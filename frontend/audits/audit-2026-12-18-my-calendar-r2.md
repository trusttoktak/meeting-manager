# Audit: My Calendar (งานที่ 12) รอบ 2

ผู้ตรวจ: subagent ใหม่ (general-purpose) ไม่เคยเห็นบทสนทนาและผลรอบก่อน · วันที่ 2026-12-18
ส่งให้: prompt และขอบเขตเดียวกับรอบ 1 เพิ่ม diff ของ `tests/theme/tokens.test.ts` และให้เขียนสคริปต์ช่วยคำนวณไว้นอกโฟลเดอร์โปรเจกต์เท่านั้น

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ My Calendar (SPEC 4.9) เทียบ spec

**สรุป:** ไม่พบ 🔴 พบ 🟡 5 ข้อ ข้อที่ควรแก้ก่อนคือข้อ 1 (focus กระโดดผิดที่) และข้อ 2 (กดปฏิทินด้วยเมาส์หรือนิ้วไม่ได้ระหว่างโหลดเดือนใหม่)

### คำสั่งที่รัน
- `npm run typecheck` ผ่าน (exit 0)
- `npm run lint` ผ่าน (exit 0)
- `npx vitest run --maxWorkers=2` กับ 3 ไฟล์ในขอบเขต (`CalendarPage`, `handlers`, `tokens`): 87/87 ผ่าน
- `npx vitest run --maxWorkers=2` กับ test เดิมที่เกี่ยวข้อง (`AppHeader`, `dates`, `TeamPage`, `ThemeProvider`): 51/51 ผ่าน
- ไม่มีคำสั่งไหนค้าง
- แปลงภาพออกแบบ 10-calendar.svg ทั้งธีมสว่างและมืดเป็น PNG ด้วย headless Chromium เพื่อเปิดดู (ไฟล์อยู่ที่ `C:\Users\User\AppData\Local\Temp\claude\s\828033113696\scratchpad\cal-light.png` และ `C:\Users\User\AppData\Local\Temp\claude\s\828033113696\scratchpad\cal-dark.png`)
- รันสคริปต์ตรวจช่วงวันของตารางเมื่อมี DST ที่ `C:\Users\User\AppData\Local\Temp\claude\s\828033113696\scratchpad\audit-cal-r1\grid.cjs`

### ไล่ spec ทีละข้อ

| ข้อกำหนด | ผล | หลักฐาน |
|---|---|---|
| 4.9 ไอคอนปฏิทินข้างปุ่มสลับธีม มีชื่อสำหรับ screen reader และ tooltip "My Calendar" (tooltip ขึ้นทั้งตอน hover และ focus) | ตรง | AppHeader.tsx:69-82, 144 |
| 4.9 บนมือถืออยู่ในเมนู ☰ เป็นรายการ "My Calendar" | ตรง | AppHeader.tsx:66 |
| §3 ทั้งสอง role เข้า `/calendar` ได้ | ตรง | routes.tsx:30 อยู่ใต้ RequireAuth และไม่มี RequirePermission |
| ใช้ Calendar `fullscreen={false}` และไม่มีมุมมองรายปี | ตรง | MonthCalendar.tsx:143-150 (`headerRender={() => null}`) |
| หัวหน้า "My Calendar", บรรทัดรอง และ timezone | ตรง | CalendarPage.tsx:51-57 |
| ปุ่ม Previous month / ชื่อเดือน / Next month / Today | ตรง (หมายเหตุ) | MonthCalendar.tsx:134-141 เรียงเป็น `< > December 2026 Today` ตามภาพออกแบบ ส่วน SPEC เขียนลำดับ Previous, ชื่อเดือน, Next ถ้าถือว่า SPEC กำหนดลำดับด้วย จะไม่ตรง ควรให้ Lead ยืนยัน |
| ขอ `GET /calendar` ครอบคลุมทุกช่องของตาราง ตาม timezone ของ browser | ตรง | dates.ts:39-42 กับ CalendarPage.tsx:27-28 เริ่มที่วันอาทิตย์ก่อนหรือตรงวันที่ 1 แล้วต่อไป 6 สัปดาห์ ตรงกับ `@rc-component/picker` (`getWeekStartDate` และ `rowNum: 6`) สคริปต์ยืนยันว่าขอบเขตเป็นเที่ยงคืนของเครื่องเสมอ ได้ช่วง 41.96–42.04 วันใน New York, London และ Santiago จึงไม่เกิน 45 วัน |
| จำนวนนัดเป็นตัวเลขใต้วันที่ และชื่อสำหรับ screen reader เช่น "Dec 17, 2026, 2 meetings" | ตรง | MonthCalendar.tsx:86, 106-124 |
| นับนัดในวันที่เริ่มต้น | ตรง | CalendarPage.tsx:36-38 และ test ที่ CalendarPage.test.tsx:113-123 |
| เปิดหน้าแล้วเลือกวันนี้ หัวข้อวัน "Thu, Dec 17, 2026" และจำนวน "1 meeting"/"n meetings" (ไม่แสดงเมื่อไม่มีนัด) | ตรง | CalendarPage.tsx:17-20, dates.ts:18, DayMeetings.tsx:29-32 |
| รายการเรียงตามเวลาเริ่ม แสดงเวลา, ชื่อผู้สมัคร – ตำแหน่ง, title เมื่อต่างจากหัวรายการ, ป้าย Ended และกดแล้วไป Candidate Summary | ตรง | DayMeetings.tsx:60-64, 85 ส่วนการเรียงใช้ลำดับที่ API ส่งมาตาม SPEC 8 |
| วันที่ไม่มีนัดแสดง "No meetings on this day" | ตรง | DayMeetings.tsx:37-40 |
| `?date=` อยู่ใน URL: เปลี่ยนเดือนเพิ่มประวัติ, เปลี่ยนวันในเดือนเดิมแทนที่ URL, ค่าผิดหรือไม่มีค่าใช้วันนี้แบบแทนที่ | ตรง | CalendarPage.tsx:22-25, 45-46 และ dates.ts:31-36 |
| เปลี่ยนเดือนด้วยปุ่มแล้วเลือกวันที่ 1 หรือวันนี้ถ้าเป็นเดือนปัจจุบัน และกดวันของเดือนอื่นในตารางแล้วไปเดือนนั้น | ตรง | MonthCalendar.tsx:69-72, 89-93 (PageUp/PageDown เลื่อนไปวันเดียวกันของเดือนถัดไป ตามแบบ date grid ทั่วไป ไม่ได้ขัดกับข้อ "ด้วยปุ่ม") |
| โหลดครั้งแรกแสดงสัญลักษณ์กำลังโหลด | ตรง | CalendarPage.tsx:61-62 ผ่าน PageStatus |
| ระหว่างโหลดเดือนใหม่: แสดงตารางใหม่โดยไม่มีจำนวนของเดือนเดิม พร้อมตัวหมุนทับปฏิทินและรายการ | ตรง | CalendarPage.tsx:32, 65 แต่ดู 🟡 ข้อ 2 |
| โหลดไม่สำเร็จแสดง "Couldn't load your calendar" และ "Try again" แทนทั้งปฏิทินและรายการ | ตรง | CalendarPage.tsx:61-62 ข้อความมาจาก error code (PageStatus.tsx:44) ไม่ใช่ข้อความดิบ |
| §10 server หลับ: แสดง "Waking up the server…" และลองใหม่อัตโนมัติเฉพาะ GET | ตรง | CalendarPage.tsx:30, 59 กับ queryClient.ts มี test ที่ CalendarPage.test.tsx:357-380 |
| §8 `GET /calendar` (MSW): เฉพาะนัดที่ผู้ใช้เป็นผู้สัมภาษณ์ ไม่รวมนัดที่ยกเลิก, คาบเกี่ยวแบบ `[)`, เรียงตาม startAt แล้ว id, ช่วงไม่เกิน 45 วัน, ผิดได้ 400 | ตรง | mocks/meetings.ts:147-166, 332 (หมายเหตุ: mock ยอมรับวันเวลาที่ไม่มี timezone ขัดกับ SPEC 8 เล็กน้อย แต่ frontend ส่ง `toISOString()` เสมอจึงไม่กระทบ) |
| 4.8 มือถือและแท็บเล็ต: รายการอยู่ใต้ปฏิทิน / desktop: ปฏิทินซ้ายรายการขวา | ตรงตามโค้ด | CalendarPage.tsx:67-70 ใช้ `xs=24 lg=9/15` |
| 4.8 แตะได้สูงอย่างน้อย 44px | ตรงตามโค้ด | ปุ่มวันสูง 44 (MonthCalendar.tsx:98-99) และ `controlHeight` บนมือถือ 44 (tokens.ts) |
| 4.8 ไม่มี scroll แนวนอนที่ 360px, แสดงผลจริงทั้งสองธีม | ตรวจไม่ได้ | ไม่ได้รับอนุญาตให้เปิดเบราว์เซอร์กับแอป ดูได้แค่โค้ด ซึ่ง antd Calendar ตั้ง `width: auto/100%` จึงไม่บังคับความกว้าง 462px |
| §4 contrast 4.5:1 | ตรง (คำนวณเอง) | ตัวเลขในเดือนเดียวกันมี test ที่ tokens.test.ts:90 ส่วนวันที่เลือกได้ 6.4:1 (สว่าง) / 6.0:1 (มืด) และวันของเดือนอื่นได้ ~5.6:1 / ~5.3:1 |
| §4 ใช้คีย์บอร์ดได้ | ตรง แต่มีข้อบกพร่อง | roving tabindex, ปุ่มลูกศร, Home/End, PageUp/PageDown (MonthCalendar.tsx:18-27, 60-67, 85) ดู 🟡 ข้อ 1 |

### 🔴 ต้องแก้
ไม่พบ

### 🟡 ควรปรับ

1. **Focus หลุดเข้าตารางเมื่อกดปุ่มเปลี่ยนเดือน** (MonthCalendar.tsx:40, 49-58)
   - `chooseDay` ตั้ง `follow.current = true` แต่ค่านี้ถูกล้างใน effect ที่ผูกกับ `[key]` เท่านั้น
   - ถ้าวันที่เลือกเป็นวันเดิม `key` จะไม่เปลี่ยน effect จึงไม่ทำงาน และ `follow` ค้างเป็น true
   - กรณีที่ทำให้พัง: focus อยู่ที่วันที่เลือก แล้วกด Enter หรือ Space (ซึ่งผู้ใช้คีย์บอร์ดทำกันเป็นปกติ) หรือคลิกวันเดิม หรือกด Home ตอนอยู่วันอาทิตย์ หรือ End ตอนอยู่วันเสาร์ จากนั้นกด "Next month", "Previous month" หรือ "Today" focus จะย้ายจากปุ่มไปอยู่ในช่องวัน ซึ่งขัดกับที่ test CalendarPage.test.tsx:309-321 ตั้งใจไว้ (test นั้นไม่ได้ครอบลำดับนี้)
   - แนวทางแก้: ตั้ง `follow` เฉพาะเมื่อวันเปลี่ยนจริง หรือล้างค่าใน `goToMonth` และปุ่ม Today แล้วเพิ่ม test ลำดับ "Enter ที่วัน แล้วกด Next month"

2. **ระหว่างโหลดเดือนใหม่ กดปฏิทินด้วยเมาส์หรือนิ้วไม่ได้เลย** (CalendarPage.tsx:65)
   - antd 6.7.4 Spin แบบห่อเนื้อหา ตั้ง `pointer-events: none` ให้เนื้อหาข้างใน และวางชั้น `::after` ที่รับการคลิกไว้ทับ (node_modules/antd/es/spin/style/index.js:78-86)
   - ปุ่ม Prev/Next/Today, ปุ่มวันทุกปุ่ม และลิงก์นัดอยู่ใน Spin ทั้งหมด
   - กรณีที่ทำให้พัง: ดับเบิลคลิก Next month แล้วเลื่อนได้แค่เดือนเดียว และเมื่อ backend บน Render หลับ (ลองใหม่สูงสุด 20 ครั้ง × 5 วินาที) ผู้ใช้เมาส์หรือมือถือจะเปลี่ยนเดือนหรือย้อนกลับด้วยปุ่มไม่ได้ราว 1–2 นาที เหลือแค่ปุ่ม Back ของ browser ขณะที่คีย์บอร์ดยังใช้ได้ พฤติกรรมจึงไม่สม่ำเสมอ
   - ระหว่างนั้นตัวอักษรถูกทำจาง (opacity 0.5) ทำให้ contrast ต่ำกว่า 4.5:1 ชั่วคราว
   - แนวทางแก้: ย้ายแถบหัวปฏิทินออกนอก Spin หรือใช้ตัวบอกการโหลดที่ไม่ปิดการคลิก

3. **ข้อความ "Waking up…" ซ้ำสองที่** (CalendarPage.tsx:30, 59, 61-62 ร่วมกับ PageStatus.tsx:22, 31-33)
   - เกิดเมื่อ query อยู่ในสถานะ error แต่ยังมี data เดิม เช่น เดือนที่โหลดแล้ว แต่ตอนโหลดซ้ำเมื่อกลับมาที่แท็บ เน็ตหลุดเร็ว
   - ถ้าผู้ใช้กด Try again ตอน server หลับ `isError` ยังเป็น true จึงแสดง PageStatus ที่มีข้อความ waking ของตัวเอง และเพราะ `data !== undefined` จึงแสดง Alert ที่หัวหน้าด้วย ได้สอง role=status ที่อ่านออกเสียงซ้ำ (เป็นกรณีขอบ)

4. **Test ที่ยังไม่ได้พิสูจน์บางเรื่อง**
   - tokens.test.ts:90 ตรวจเฉพาะคู่สีของตัวเลขในเดือนเดียวกัน ไม่ได้ตรวจตัวเลขของวันที่เลือก (`colorPrimary` บน `colorWhite`) และของวันในเดือนอื่น (`colorTextSecondary` บน `colorFillSecondary`) ที่ MonthCalendar.tsx:117-119 ตอนนี้ผ่าน แต่ไม่มีอะไรกันถ้าสีเปลี่ยน ส่วนคอมเมนต์ที่บรรทัด 79 ก็อ้าง 4.5:1 ไว้แบบยังไม่มีใครพิสูจน์
   - CalendarPage.test.tsx:388-396 ส่ง `message: 'stack trace'` แต่ไม่ได้ assert ว่าข้อความดิบนั้นไม่ขึ้นบนจอ
   - Home/End/PageUp/PageDown (MonthCalendar.tsx:23-26) ไม่มี test
   - test ตั้ง TZ เป็น Asia/Bangkok ซึ่งไม่มี DST (vite.config.ts:6) จึงไม่ครอบกรณี DST (ผมตรวจด้วยสคริปต์แล้วว่าถูกต้อง)
   - `parseDateParam`, `monthGrid` และ `formatTimes` ไม่มี unit test ตรง แต่ถูกครอบผ่าน test ของหน้าแล้ว

5. **กติกาฝั่ง frontend เรื่องวันเวลาและขนาด**
   - frontend/CLAUDE.md ให้ "แปลงวันเวลาผ่าน `src/lib/` ที่เดียว" แต่มีการ format ในหน้าจอ: MonthCalendar.tsx:137 (`'MMMM YYYY'`), :86 และ CalendarPage.tsx:37 (แปลง UTC เป็นวันของเครื่อง)
   - กติกาให้ตั้งขนาด มุมโค้ง และฟอนต์ใน ConfigProvider แต่มีค่าเขียนตายตัว เช่น `fontSize` 11/15/16 และ `borderRadius: 8` (MonthCalendar.tsx:110-114, 136; DayMeetings.tsx:29, 81) ทั้งนี้โค้ดเดิมก็ทำแบบนี้อยู่แล้ว เช่น AppHeader.tsx:124 และ PillTag

### ตรวจไม่ได้
- Responsive ที่ 360/768/1280px ทั้งสองธีมในเบราว์เซอร์จริง และ console error เพราะไม่ได้รับอนุญาตให้รัน dev server
- การอ่านออกเสียงจริงของหัวเดือนที่มี `aria-live` เพราะอยู่ใต้ wrapper ของ Spin ที่ตั้ง `aria-busy="true"` ขณะเปลี่ยนเดือน Chrome ตรวจ busy เฉพาะที่ตัว live region เองจึงน่าจะอ่านได้ แต่ screen reader ตัวอื่นยังไม่แน่ ควรลองกับ screen reader จริง
- พฤติกรรมของ backend `/calendar` จริง (ตรวจเฉพาะ MSW)

## การจัดการ

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| หมายเหตุลำดับปุ่มหัวปฏิทิน | ไม่แก้ ถาม Lead | SPEC 4.9 เขียนรายการปุ่มแต่ไม่ได้บอกชัดว่าเป็นลำดับ ส่วนภาพที่ผู้ใช้อนุมัติเรียง `< > December 2026 Today` จึงคงตามภาพไว้และถาม Lead ในรายงาน |
| 🟡1 focus กระโดดเข้าตารางหลังกดวันเดิม | แก้แล้ว | `chooseDay` ตั้ง `follow` เฉพาะเมื่อวันเปลี่ยนจริง จึงไม่ค้างไว้ให้การเปลี่ยนเดือนครั้งถัดไป · test ใหม่ "keeps the focus on Next month after the chosen day is pressed again" เห็น fail ก่อนแก้ · mutant ตั้ง `follow` ทุกครั้ง test จับได้ |
| 🟡2 กดหัวปฏิทินไม่ได้ระหว่างโหลดเดือนใหม่ | แก้แล้ว | ย้าย Spin เข้าไปทับเฉพาะตารางวัน (ใน `MonthCalendar`) และรายการ (ใน `DayMeetings`) แถบหัวปฏิทินอยู่นอก Spin จึงไม่จางและกดได้ · test ใหม่ "can go on to another month while one loads" (user-event ตรวจ `pointer-events: none`) เห็น fail ก่อนแก้ · mutant เอาหัวกลับเข้า Spin test จับได้ · smoke คลิก Previous month ซ้ำระหว่างโหลดใน Chrome ทั้ง 6 แบบ · ตัวอักษรจางระหว่างโหลดยังเหลือเฉพาะตารางและรายการที่ยังไม่มีข้อมูล ไม่แก้ เพราะเป็นสถานะโหลดที่ Lead กำหนดให้มี Spin ทับ |
| 🟡3 ข้อความ waking ซ้ำสองที่ | แก้แล้ว | Alert ที่หัวหน้าแสดงเฉพาะเมื่อไม่ได้แสดง PageStatus (`showsStatus`) · test ใหม่ (ข้อมูลเดิมโหลดซ้ำไม่สำเร็จ แล้ว Try again ตอนได้ 503: ข้อความขึ้นครั้งเดียว) เห็น fail ก่อนแก้ · mutant test จับได้ |
| 🟡4 test ที่ยังไม่ได้พิสูจน์ | แก้แล้วบางส่วน | เพิ่มคู่สี `calendarChosenCount` ใน tokens test · test error ตรวจว่า "stack trace" ไม่ขึ้นจอ · test Home/End/PageUp/PageDown · ทั้งสามผ่านทันทีเพราะโค้ดมีอยู่แล้ว (เป็นตัวกันถอยหลัง) · ป้ายจำนวนวันนอกเดือนอยู่บนสีโปร่งใสซึ่ง helper ของ tokens test รับไม่ได้ จึงวัดใน smoke แทน (5.58 / 5.28) · DST: ไม่เพิ่ม เพราะ TZ ของ test ตั้งตายตัวตามกติกา และผู้ตรวจยืนยันด้วยสคริปต์แล้ว · unit test ตรงของ `parseDateParam`/`monthGrid`/`formatTimes`: ไม่เพิ่ม ครอบผ่าน test ของหน้าแล้วตามที่ผู้ตรวจระบุ |
| 🟡5 วันเวลาและขนาด | แก้แล้วบางส่วน | ย้ายการ format ไป `src/lib/dates.ts` (`formatMonth`, `toDateParam`, `formatDay` รับ Dayjs) ไม่มี `.format(` ในหน้าปฏิทินแล้ว · มุมโค้งป้ายจำนวนใช้ `token.borderRadius` · ขนาดฟอนต์ 11/15/16 ไม่แก้ เพราะเป็นขนาดเฉพาะของภาพออกแบบที่ไม่มีใน token และโค้ดเดิมทำแบบเดียวกัน (AppHeader, PillTag) |

หลังแก้: typecheck, lint ผ่าน · test ทั้งชุด 541 ผ่าน · build ผ่าน ไม่มี mock ใน dist · smoke Chrome 360/768/1280 สองธีมผ่าน ไม่มี error ใน console
ไม่มี 🔴 จึงไม่เปิดผู้ตรวจรอบ 3 (🟡 ที่แก้รอบนี้ไม่บังคับตรวจซ้ำ)
