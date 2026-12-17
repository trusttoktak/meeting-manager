# ผลตรวจหน้า Dashboard (งานที่ 4) เทียบ SPEC 3, 4, 4.2, 4.8, 5, 8, 10 และ `openapi.yaml` GET /meetings

**สรุป:** ไม่พบ 🔴 พบ 🟡 4 ข้อ ข้อที่ควรดูก่อนคือ 🟡1 และ 🟡2 เพราะไม่ตรงตัวอักษรของ SPEC ในบางจังหวะ

**สิ่งที่รันจริง** (ใน `frontend/`)
- `npm run typecheck` ผ่าน
- `npm run lint` ผ่าน
- `npm test` ผ่าน 18 ไฟล์ 200 tests

**สิ่งที่ไม่ได้ทำ:** ไม่ได้เปิด browser เพราะขอบเขตให้รันได้แค่ typecheck, lint, test และคำสั่งอ่าน เรื่องการจัดวางจึงตัดสินจากโค้ด, token และพิกัดใน SVG

path ด้านล่างนับจาก `frontend/`

## 1. ไล่ SPEC ทีละข้อ

### หัวข้อ 3 (ขั้นตอนและสถานะ)

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| `/` เข้าได้ทั้งสอง role ต้อง login ก่อน | ตรง | `src/routes.tsx:15-20`, `src/features/auth/RequireAuth.tsx:22` |
| login สำเร็จไป Dashboard เสมอ | ตรง | `tests/auth-steps.ts:20-23` ใช้ใน test ของ Login, RequireAuth และ session |
| "View Details" ไป Candidate Summary | ตรง (ลิงก์ถูก หน้าปลายทางเป็นงานถัดไป) | `src/features/meetings/MeetingCard.tsx:49` |
| "+ Schedule Meeting" ไป Booking Form | ตรง (เช่นเดียวกัน) | `src/pages/DashboardPage.tsx`, `src/features/meetings/NoMeetings.tsx:38` |
| นิยาม Upcoming / History | ตรง ให้ API ตัดสินผ่าน `view` ไม่คำนวณซ้ำเอง | `src/features/meetings/queries.ts:6-9` |

### หัวข้อ 4.2 (Dashboard)

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| Upcoming ใกล้สุดก่อน, History ล่าสุดก่อน | ตรง แสดงตามลำดับที่ API ส่งมา | `DashboardPage.tsx` (`data.data.map`), `tests/pages/DashboardPage.test.tsx:39-56` |
| หัวการ์ด "ชื่อ – ตำแหน่ง" เสมอ และแสดง title เป็นบรรทัดรองเมื่อต่างกัน | ตรง | `MeetingCard.tsx:25,33-39`, `src/features/candidates/labels.ts:3-13` |
| ชื่อผู้สัมภาษณ์ / "No interviewer yet" / ไม่แสดงอีเมล | ตรง | `MeetingCard.tsx:44`, `tests/features/meetings/MeetingCard.test.tsx:32-56` |
| ค่าเริ่มต้นของ "My interviews only" มาจากสิทธิ์ `meeting:create` ไม่ใช่ชื่อ role | ตรง | `src/features/meetings/filters.ts:43` |
| "+ Schedule Meeting" เฉพาะผู้มีสิทธิ์ | ตรง ทั้งปุ่มหัวหน้าจอและปุ่มในหน้าว่าง | `DashboardPage.tsx` (`<Can>`), `NoMeetings.tsx:15,38` |
| URL ระบุ `mine=true/false` เสมอ และแทนที่ URL เดิม | ตรง | `filters.ts:31,56`, `DashboardPage.tsx` (`<Navigate replace>`), test บรรทัด 58-68 |
| แท็บ คำค้น ตัวกรอง เลขหน้าอยู่ใน URL | ตรง | `filters.ts:12-34`, test บรรทัด 88-94 |
| เปลี่ยนแท็บ คำค้น หรือตัวกรองแล้วกลับหน้า 1 | ตรง | `filters.ts:47-48`, test บรรทัด 127-145 |
| เลขหน้าเกินจริง ให้แสดงหน้าสุดท้าย | ตรง รวมเลขที่ใหญ่มาก | `DashboardPage.tsx` (`<Navigate … totalPages>`), `filters.ts:21`, test บรรทัด 187-192 |
| หัวหน้า "Upcoming Meetings" / "Meeting History" | ตรง | `DashboardPage.tsx` (`views`) |
| หน้าว่างของ Recruiter, Interviewer และ History | ตรงทุกข้อความ | `NoMeetings.tsx:27-39`, test บรรทัด 203-217 |
| "No meetings match your search" + "Clear filters" คืนค่าเริ่มต้นตาม role และค่าเริ่มต้นไม่นับเป็นการกรอง | ตรง | `NoMeetings.tsx:16-25`, `filters.ts:36-37,53`, test บรรทัด 219-242 |
| ตัวเลือกสถานะเหมือนกันทั้งสองแท็บ, Cancelled ใน Upcoming แสดงแบบค้นไม่พบ | ตรง | `src/features/meetings/MeetingFilterBar.tsx:18-22`, test บรรทัด 222 |
| แท็บ สถานะ mine และเลขหน้าเพิ่มประวัติ ส่วนคำค้นแทนที่ | ตรง | `filters.ts:47`, `DashboardPage.tsx` (`{ replace: true }`), test บรรทัด 98-138 |

### ข้อกำหนดร่วมของทุกหน้า

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| contrast อย่างน้อย 4.5:1 ทั้งสองธีม | ตรงในสภาพปกติ **ไม่ตรงระหว่างโหลดหน้าใหม่** (🟡2) | `tests/theme/tokens.test.ts`, `DashboardPage.tsx` (`opacity: 0.6`) |
| สถานะกำลังโหลด | ตรง | `src/components/PageStatus.tsx:24-36` |
| error ที่กดลองใหม่ได้ | ตรงเมื่อยังไม่มีข้อมูล **ไม่ครบเมื่อมีข้อมูลเก่าอยู่** (🟡1) | `PageStatus.tsx:37-47` |
| ข้อความ error มาจาก `error.code` ไม่แสดงข้อความดิบ | ตรง | `PageStatus.tsx:44`, `src/api/errors.ts:6-27` |
| ใช้คีย์บอร์ดได้ | ตรงจากโค้ด ใช้ปุ่ม ลิงก์ input และ Tabs ของ antd ทั้งหมด | `Pager.tsx`, `MeetingFilterBar.tsx`, `LinkButton.tsx` |
| session หมดอายุแล้วไป Login | ตรง ผ่าน `QueryCache.onError` | `src/api/queryClient.ts:10-13` |

### หัวข้อ 4.8 (Responsive)

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| มือถือ: การ์ดแนวตั้ง, ปุ่มเต็มความกว้าง | ตรง | `MeetingCard.tsx:30,49`, `DashboardPage.tsx` (`align: stretch`) |
| มือถือ: ช่องค้นหากับตัวกรองอยู่คนละแถว | ตรงตามการคำนวณ ช่องค้นหา `flex: 1 1 300px` ในพื้นที่ 328px | `MeetingFilterBar.tsx:27,36` |
| ช่องและปุ่มสูงอย่างน้อย 44px, ตัวอักษรในช่องกรอกอย่างน้อย 16px | ตรง รวม checkbox ที่ตั้ง `minHeight` เอง | `src/theme/tokens.ts:111-113`, `MeetingFilterBar.tsx:50` |
| กว้างไม่เกิน 1120px อยู่กึ่งกลาง | ตรง | `src/components/PageContainer.tsx:10` |
| ชื่อหรือ title ยาวต้องตัดบรรทัด | ตรงจากโค้ด | `MeetingCard.tsx:16,31` |
| ไม่มี scroll แนวนอนที่ 360 / 768 / 1280px ทั้งสองธีม | ตรวจไม่ได้ ต้องเปิด browser | – |

### หัวข้อ 5, 8, 10 และ `openapi.yaml`

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ตรวจจาก permission ไม่ใช่ชื่อ role | ตรง ไม่พบการเทียบ role ในหน้าจอ | `src/features/auth/Can.tsx:7`, `filters.ts:43`, `NoMeetings.tsx:15` |
| เวลาแปลงตาม timezone ของ browser และแสดงชื่อ timezone | ตรง | `src/lib/dates.ts:9-15`, `DashboardPage.tsx` ("Times shown in …") |
| นัดที่คร่อมเที่ยงคืน | ตรง แสดงวันที่ทั้งสองวัน | `dates.ts:12`, `tests/lib/dates.test.ts:10-14` |
| query `view, status, q, mine, page` ตาม contract และ `q` ไม่เกิน 200 | ตรง ไม่ส่ง `pageSize` จึงได้ค่าเริ่มต้น 10 | `queries.ts:6-9`, `filters.ts:7,18`, `MeetingFilterBar.tsx:33` |
| type มาจาก contract | ตรง | `src/features/meetings/types.ts:1,10` |
| ข้อความ "Waking up the server…" เมื่อรอเกิน 5 วินาทีหรือได้ 502/503/504 | ตรงเมื่อโหลดครั้งแรกและเมื่อเปลี่ยนหน้า **ไม่ตรงเมื่อโหลดซ้ำโดยมีข้อมูลเก่า** (🟡1) | `DashboardPage.tsx` (`useWaking(isPlaceholderData, …)`) |
| ลองใหม่อัตโนมัติเฉพาะ GET | ตรง | `queryClient.ts:18-22` |

### เทียบภาพใน `docs/design/`

ข้อความ ไอคอน ลำดับข้อมูลในการ์ด สีของสถานะ "Page 1 of 3" / "1 of 3" และตำแหน่งบรรทัด timezone ตรงกับ `2-dashboard.svg`, `8-mobile.svg` และ `9-states.svg` ปุ่มใช้ไอคอนบวกแทนตัวอักษร "+" ซึ่งตรงกับ design

## 2. ปัญหาที่พบ

### 🔴 ต้องแก้

ไม่พบ

### 🟡 ควรปรับ

**🟡1 โหลดซ้ำโดยมีข้อมูลเก่าอยู่: ไม่บอกว่ารอเซิร์ฟเวอร์ และไม่บอกเมื่อล้มเหลว**
- ที่: `src/pages/DashboardPage.tsx` บรรทัด `const waking = useWaking(isPlaceholderData, failureReason)` และเงื่อนไข `!data ? <PageStatus …>`
- เหตุ: `isPlaceholderData` เป็นจริงเฉพาะตอนเปลี่ยน query ที่ยังไม่มีใน cache ถ้า query เดิมมีข้อมูลแล้ว TanStack Query จะโหลดซ้ำเบื้องหลัง (เมื่อกลับมาที่แท็บ browser หรือกลับไปแท็บ/หน้าที่เคยเปิด) โค้ดไม่ได้ใช้ `isFetching` หรือ `isError` ในกรณีนี้
- กรณีที่พัง: เปิด Dashboard ทิ้งไว้เกิน 15 นาทีจน backend บน Render หลับ แล้วกลับมาที่แท็บ หน้าจอแสดงรายการเก่าราว 1 นาทีโดยไม่มีข้อความใด และถ้าโหลดไม่สำเร็จ (เช่น 500 หรือเน็ตหลุด) ก็ไม่มี error หรือปุ่มลองใหม่ ผู้ใช้จึงเชื่อรายการที่อาจถูกเลื่อนหรือยกเลิกไปแล้ว
- SPEC 10 ใช้คำว่า "ต้องแสดง" โดยไม่ยกเว้นกรณีนี้ จัดเป็น 🟡 เพราะรายการเดิมยังใช้งานได้และมักแก้ตัวเองเมื่อ backend ตื่น
- ไม่มี test ครอบกรณีนี้ ข้อนี้สรุปจากการอ่านโค้ด ไม่ได้จำลองให้เกิดจริง

**🟡2 ระหว่างรอหน้าใหม่ ตัวอักษรในการ์ดจางจนต่ำกว่า 4.5:1**
- ที่: `src/pages/DashboardPage.tsx` (`opacity: isPlaceholderData ? 0.6 : 1`)
- คำนวณจากสีใน `tokens.ts` ซ้อนบนพื้นหลังของหน้า:

| ข้อความ | สว่าง ปกติ → จาง | มืด ปกติ → จาง |
|---|---|---|
| หัวการ์ด | 15.65 → 4.31 | 13.71 → 5.73 |
| รายละเอียด | 6.38 → 2.68 | 7.63 → 3.59 |
| Pending | 4.69 → 2.42 | 8.24 → 3.89 |
| Confirmed | 4.51 → 2.33 | 5.59 → 2.92 |

- กรณีที่พัง: กด Next ตอน backend หลับ รายการจะจางอยู่ได้ราว 1 นาที ทั้งที่ตั้งใจให้ผู้ใช้อ่านต่อได้ระหว่างรอ ถ้าโหลดเร็วจะเห็นเพียงชั่วครู่
- `tests/theme/tokens.test.ts` ตรวจเฉพาะ token จึงจับไม่ได้

**🟡3 โปรแกรมอ่านหน้าจออาจไม่ได้รับแจ้งเมื่อผลลัพธ์เปลี่ยน**
- ที่: `src/pages/DashboardPage.tsx` (`{waking && <Typography.Text role="status">…}`) และ `src/features/meetings/NoMeetings.tsx:16-25`
- เหตุ: กล่อง `role="status"` ถูกสร้างพร้อมข้อความ ซึ่งโปรแกรมอ่านหน้าจอหลายตัวไม่อ่าน ต่างจาก `PageStatus.tsx:31-33` ที่วางกล่องไว้ก่อนแล้วค่อยใส่ข้อความ ส่วนผลค้นหาที่เปลี่ยนเป็น "No meetings match your search" ไม่มี live region เลย
- กรณีที่พัง: ผู้ใช้ที่มองไม่เห็นจอพิมพ์คำค้นแล้วไม่พบผล โฟกัสยังอยู่ในช่องค้นหาและไม่มีเสียงบอกว่าผลว่าง
- SPEC ไม่ได้ระบุเรื่องนี้ตรง ๆ และไม่ได้ทดสอบกับโปรแกรมอ่านหน้าจอจริง

**🟡4 test ยังไม่ครอบบางกรณีของการรอและ error บนหน้านี้**
- `tests/pages/DashboardPage.test.tsx:274-281` ชื่อ "explains a long wait" แต่จำลอง 503 ที่ตอบทันที ไม่ได้ทดสอบการรอเกิน 5 วินาทีขณะรายการเดิมยังอยู่ (ตัว hook มี test แยกใน `tests/components/useWaking.test.tsx` ผ่านหน้า session)
- `tests/pages/DashboardPage.test.tsx:246-258` ทดสอบเฉพาะเน็ตหลุด ไม่มีกรณี API ตอบ error ตาม contract เช่น 500 `INTERNAL_ERROR` จาก `/meetings`
- กรณีที่หลุด: ถ้ามีคนเปลี่ยน `useWaking(isPlaceholderData, …)` ให้ดูเฉพาะ `failureReason` test ของหน้านี้ยังผ่านทั้งหมด

## 3. คุณภาพของ test โดยรวม

- test ส่วนใหญ่ตรวจสิ่งที่ผู้ใช้เห็น, URL และ query ที่ถึง API จริง ไม่พบ test ที่ตรวจแค่ว่า mock ถูกเรียก
- timezone (`Asia/Bangkok`) และเวลาปัจจุบันถูกกำหนดตายตัว (`vite.config.ts:6`, `tests/setup.ts:6-9`)
- การแก้ test เดิมจาก `toBe('/')` เป็น `expectDashboard` สอดคล้องกับ SPEC 4.2 ที่บังคับให้มี `mine` ใน URL ไม่ใช่การลดเงื่อนไขเพื่อให้ผ่าน ตัว helper รับทั้ง `true` และ `false` แต่ค่าที่ถูกตาม role มี test แยกที่ `DashboardPage.test.tsx:58-68`

## 4. ความปลอดภัย

ไม่พบปัญหาในขอบเขตนี้ ข้อความจาก API แสดงผ่าน React ตามปกติ ไม่มี `dangerouslySetInnerHTML` ค่าจาก URL ถูกตรวจก่อนใช้ (`filters.ts:12-23`) และ cache ของผู้ใช้คนก่อนถูกล้างเมื่อเปลี่ยนผู้ใช้ (`src/features/auth/session.ts:31-37`)

## 5. ตรวจไม่ได้ในรอบนี้

- scroll แนวนอน, การตัดบรรทัดจริง และ error ใน console ที่ 360, 768 และ 1280px ทั้งสองธีม
- ช่อง Status (`MeetingFilterBar.tsx:44`, `minWidth: 160`) แสดง "Status: Confirmed" และ "Status: Cancelled" ครบหรือถูกตัดท้ายบนมือถือที่ตัวอักษร 16px
- ที่ 360px checkbox "My interviews only" น่าจะตกไปอีกแถวหนึ่ง เพราะ Status กับ checkbox รวมกันกว้างเกิน 328px ไม่ขัด SPEC 4.8 แต่ต่างจากภาพ `8-mobile.svg` ที่อยู่แถวเดียวกัน
- การทำงานร่วมกับ backend จริง (ทดสอบผ่าน MSW เท่านั้น)

---

## ผลการแก้ (Agent Frontend)

ข้อความด้านบนเป็นของผู้ตรวจคำต่อคำ ส่วนนี้เขียนเพิ่มหลังแก้ ผู้ตรวจไม่ได้ตรวจส่วนที่แก้ซ้ำ เพราะรอบนี้ไม่มี 🔴

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 โหลดซ้ำแล้วไม่บอกว่ารอหรือล้มเหลว | แก้แล้ว | แสดงข้อความปลุก server ทุกครั้งที่รอโดยมีรายการอยู่ และแสดง "Couldn't load meetings" พร้อม Try again เหนือรายการเดิม มี test ที่เห็น fail ก่อนแก้ 2 ข้อ |
| 🟡2 ตัวอักษรจางต่ำกว่า 4.5:1 | แก้แล้ว | เลิกทำให้จาง ใช้ไอคอนหมุนในช่องค้นหาแทน ไม่มี test เฉพาะ เพราะเป็นเรื่องสี ดูใน Chrome แล้ว |
| 🟡3 โปรแกรมอ่านหน้าจอไม่ได้รับแจ้ง | แก้แล้ว | กล่อง `role="status"` อยู่ในหน้าตลอด ทั้งข้อความรอและผลว่าง มี test ที่เห็น fail ก่อนแก้ ยังไม่ได้ลองกับโปรแกรมอ่านหน้าจอจริง |
| 🟡4 test ไม่ครอบการรอเกิน 5 วินาทีและ 500 | แก้แล้ว | เพิ่ม test ทั้งสองกรณี ผ่านตั้งแต่แรกเพราะโค้ดถูกอยู่แล้ว และลองทำโค้ดให้ผิดแล้วเฉพาะข้อ 5 วินาที ซึ่ง test จับได้ |
| ที่ตรวจไม่ได้: scroll แนวนอน, console, ป้าย Status | ลองเองใน Chrome แล้ว | 360, 768, 1280px ทั้งสองธีม ไม่มี scroll แนวนอน ไม่มี error ใน console "Status: Confirmed" แสดงครบที่ 360px |
| ที่ตรวจไม่ได้: backend จริง | ยังไม่ได้ตรวจ | ลองกับ API จำลองเท่านั้น |
