# ผลตรวจ: Frontend ชุด A งานที่ 1 (ตั้งโปรเจกต์, type, API client, MSW, ธีม)

**สรุป:** 🔴 1 ข้อ · 🟡 6 ข้อ ส่วนที่เหลือในขอบเขตตรงกับ spec

**สิ่งที่รันจริง**
- `typecheck` ผ่าน, `lint` ผ่าน, `test` ผ่าน 54/54 (5 ไฟล์)
- สร้าง type จาก `docs/openapi.yaml` ออก stdout แล้ว diff กับ `src/api/schema.d.ts`: ไม่ต่างกัน
- คำนวณสีและ contrast จาก `getThemeConfig` ด้วย `theme.getDesignToken` ของ antd ที่ติดตั้งอยู่ (สคริปต์อยู่นอกโปรเจกต์)
- ไม่ได้รัน `build`, `dev`, `dev:mock` และไม่ได้เปิด browser เพราะอยู่นอกสิ่งที่อนุญาต

path ด้านล่างนับจาก `frontend/` ยกเว้นที่ขึ้นต้นด้วย `docs/`

## ไล่ตาม spec

| ข้อกำหนด | ผล | หลักฐาน |
|---|---|---|
| script ครบ 7 ตัวตาม `frontend/CLAUDE.md` | ตรง | `package.json:9-17` |
| type สร้างจาก `openapi.yaml` ไม่พิมพ์เอง | ตรง | `src/api/types.ts:1-19`, diff ว่าง |
| build ไม่อ่านไฟล์นอก `frontend/` | ตรง (จากการอ่าน ไม่ได้ build ใน Docker) | `package.json:16` มีแค่ `api:types` (บรรทัด 12) ที่อ่าน `../docs` และไม่อยู่ใน `build` |
| commit type ที่สร้างไว้ด้วย | ตรวจไม่ได้ | ยังไม่มี commit แต่ `.gitignore` ไม่ได้กันไฟล์นี้ |
| เรียก `/api` แบบ path สั้น ไม่มี domain backend | ตรง | `src/api/client.ts:35`, proxy ไป 3000 ที่ `vite.config.ts:14` |
| ข้อความ error เลือกจาก `error.code` ไม่แสดงข้อความดิบ | ตรง ครบ 20 code | `src/api/errors.ts:4-25, 63-67` |
| SPEC 10: แยก 502/503/504 ที่ไม่ใช่ error ตาม contract ได้ | ตรง (ชั้น client) | `src/api/client.ts:71-79` ส่วนข้อความ "Waking up…" เป็นงานที่ 3 |
| production ไม่มี mock | ตรง | `src/main.tsx:9` และไม่พบรหัสผ่านหรือโค้ด mock ใน `dist/` ที่มีอยู่แล้ว (ไม่ได้ build เอง) |
| MSW ครบทุก endpoint ใน contract | ตรง | `src/mocks/handlers.ts:114-129`, `src/mocks/meetings.ts:279-291` |
| สิทธิ์ของสอง role (SPEC 5) | ตรง | `src/mocks/http.ts:7-22` |
| กติกา R1–R14 ใน mock | ตรง จากการอ่านโค้ด | `src/mocks/meetings.ts`, `src/mocks/handlers.ts` |
| คนในข้อมูลจำลองชุดเดียวกับ SPEC 7, นัด 25 รายการ, ครบทุกสถานะและทุกผล | ตรง | `src/mocks/db.ts:55-107, 121-127, 176-184` |
| เปิดครั้งแรกใช้ธีมตามเครื่อง, เลือกแล้วจำ | ตรง | `src/theme/ThemeProvider.tsx:10-47` |
| ไม่กะพริบตอนโหลด | ตรงตามโค้ด ยังไม่ได้ดูใน browser | script ใน head ตั้ง `data-theme` ก่อน React: `index.html:12-25` |
| สีพื้นฐานธีมสว่างตรง `0-style.svg` | ตรง | `src/theme/tokens.ts:7-35` |
| สีธีมมืดตรง `dark/0-style.svg` | ตรงบางส่วน | ดู 🔴 1 และ 🟡 1 |
| ตัวหนังสือ contrast อย่างน้อย 4.5:1 ทั้งสองธีม | **ไม่ตรง** ในธีมมืด | ดู 🔴 1 |
| มือถือ: ปุ่มและช่องสูง 44px, ตัวอักษร 16px | ตรงที่ระดับ token | `src/theme/tokens.ts:103-105` |
| ไม่มีรหัสสีใน component, ไม่ทับ `.ant-*`, ไม่มี `any` | ตรง | ค้นใน `src/` ไม่พบ |
| library ตาม SPEC 6 | ตรง | `package.json:18-27` |

## 🔴 ต้องแก้

### 1. ธีมมืด: ข้อความที่ antd ใช้สี primary อ่านไม่ออก และไม่ตรงกับ design
`src/theme/tokens.ts:75-110`

SPEC 4 กำหนดอย่างน้อย 4.5:1 และ `docs/design/dark/0-style.svg` กำหนดสี Link `#8AB8FF` ไว้สำหรับ "Links, current tab" แต่ธีมตั้งค่านี้ให้เฉพาะ `colorLink` ส่วน component อื่นของ antd ใช้ `colorPrimary` เป็นสีตัวหนังสือ ซึ่งในธีมมืดเป็นสีน้ำเงินเข้ม

| ข้อความในธีมมืด | สีที่ได้ | contrast บน `#18202A` |
|---|---|---|
| ปุ่ม default ตอน hover | `#2F6FD6` | 3.41 |
| ปุ่ม default ตอนกด | `#244F99` | 2.07 |
| แท็บที่เลือก (`Tabs`), เมนูที่เลือก (`Menu`), เลขหน้าปัจจุบัน (`Pagination`) | `#2B61B9` | 2.75 |

- **หลักฐานฝั่ง antd:** `node_modules/antd/lib/button/style/token.js:73,76`, `tabs/style/index.js:895-897`, `menu/style/index.js:399-402`, `pagination/style/index.js:584-585`
- **กรณีที่พัง:** เปิดธีมมืดแล้วชี้ปุ่มแบบ "View Details" หรือใช้ `Tabs` แสดง Upcoming / History ตัวหนังสือจะจมกับพื้นหลัง ขณะที่ `docs/design/dark/2-dashboard.svg` ใช้ `#8AB8FF` กับแท็บและเมนูที่เลือก
- **ผลตอนนี้:** ยังไม่มีผู้ใช้เห็น เพราะ `src/App.tsx` มีแค่ปุ่มสลับธีมแบบ `text` แต่จะเกิดทันทีที่งานที่ 3–4 ใช้ component เหล่านี้
- **test ไม่จับ:** `tests/theme/tokens.test.ts` (test "text is at least 4.5:1…") ตรวจเฉพาะคู่สีที่เขียนรายชื่อไว้ และไม่มีคู่เหล่านี้

## 🟡 ควรปรับ

### 1. สีบางจุดในธีมมืดไม่ตรงภาพ
- **Logo:** `src/components/Logo.tsx:8` ใช้ `token.colorPrimary` ซึ่งในธีมมืดเป็น `#2B61B9` แต่ทุกภาพใน `docs/design/dark/` ใช้ `#2F6FD6` จุดนี้เห็นได้แล้วตอนนี้
- **ข้อความ error และเครื่องหมาย `*` ในฟอร์ม:** antd ใช้ `colorError` ซึ่งได้ `#DC7D77` แต่ design ใช้ `#FF8F89` (`3-booking`, `5-dialogs`, `6-signup`, `9-states`) ยังอ่านออกที่ 5.66:1 จึงเป็นเรื่องสีไม่ตรงเท่านั้น

### 2. `engines` กว้างกว่าที่ dependency รองรับ
`package.json:6-8` ระบุ `>=22.12` แต่ `react-router` ต้องการ `>=22.22.0`, `jsdom` ต้องการ `^22.22.2 || ^24.15.0 || >=26` และ `eslint` ต้องการ `^22.13 || >=24`

**กรณีที่พัง:** CI หรือ Docker ใช้ Node 22.12–22.21 จะผ่านเงื่อนไขของโปรเจกต์ แต่อยู่นอกช่วงที่ library รองรับ อาจติดตั้งหรือรัน test ไม่ได้

### 3. เรียก endpoint `.ics` ผ่าน `request()` แล้วได้ error เสมอ ทั้งที่ type ยอมให้เรียก
`src/api/client.ts:12, 71-76`: `request('get', '/meetings/{id}/ics', …)` คอมไพล์ผ่านและบอกว่าคืน `undefined` แต่ตอนรันจริงจะเอา `text/calendar` ไป `JSON.parse` แล้วโยน `UnreachableError(200)`

**กรณีที่พัง:** งานที่ 10 เรียกผ่าน client นี้ ผู้ใช้จะเห็น "We couldn't reach the server" ทั้งที่ server ตอบถูก ควรกันที่ type หรือรองรับ response ที่ไม่ใช่ JSON

### 4. test ใช้เวลาจริงของเครื่อง
`frontend/CLAUDE.md` กำหนดให้ตรึงทั้ง timezone และเวลาปัจจุบัน timezone ตั้งไว้แล้ว (`vite.config.ts:6`) แต่ `tests/mocks/handlers.test.ts:18` และ `src/mocks/db.ts` ใช้ `Date.now()` / `new Date()` โดยไม่ตรึงเวลา ไล่ดูแล้วยังไม่พบเวลาที่ทำให้ test ชุดนี้ fail จึงเป็นเรื่องผิดกติกา ไม่ใช่บั๊กที่เกิดแล้ว

### 5. mock ไม่ตรวจความยาวและช่วงค่าตาม contract
`src/mocks/meetings.ts:57-64, 136-146, 239-243` ไม่ตรวจ title เกิน 200, ชื่อเกิน 100, Notes หรือ comment เกิน 5,000 และ `rating` นอกช่วง 1–5

**กรณีที่พัง:** ถ้าฟอร์มลืมจำกัดความยาว การลองกับ `dev:mock` จะบันทึกสำเร็จ แล้วไปเจอ 400 ครั้งแรกกับ backend จริง

### 6. กติกาใน mock บางข้อไม่มี test พิสูจน์
ใน `tests/mocks/handlers.test.ts`:
- **ตัวกรอง `status`:** ใช้แค่หยิบนัดมาแก้ (test "R2: an old meeting…") ถ้าลบตัวกรองออก รายการแรกของ History ก็ยังเป็นนัด `CONFIRMED` test จึงยังผ่าน
- **ไม่มี test:** R3/R8 และ R12 ตอน PATCH, R10 กรณีถูกปิดบัญชีระหว่างใช้งาน และ R9 กรณี Recruiter ให้ feedback นัดที่ตัวเองไม่ได้เข้า

อ่านโค้ดแล้วทุกข้อนี้ทำงานถูก ความเสี่ยงคือแก้ mock ทีหลังแล้วพังโดยไม่รู้

## ตรวจไม่ได้

- ธีมไม่กะพริบ, ปุ่มที่ 360/768/1280px และ console ว่าง: ต้องเปิด browser จริง
- `dev:mock` ใน browser รวมถึง session ที่อยู่ต่อหลัง refresh ผ่าน cookie ของ mock: test รันใน Node ซึ่งใช้ค่าใน `db` แทน cookie
- `npm run build` และการ build ใน Docker

## ความปลอดภัย

ไม่พบปัญหาในขอบเขตนี้ ไม่มีการเก็บ token หรือข้อมูล login ใน `localStorage` (โค้ดของแอปเก็บเฉพาะธีม) รหัสผ่านใน `src/mocks/db.ts:28` เป็นค่าเดียวกับค่าเริ่มต้นของบัญชี demo ใน `docker-compose.yml` ซึ่ง SPEC 9 ตั้งใจเปิดเผย และไม่พบใน `dist/`

---

# การแก้ไข (เขียนโดย Agent Frontend)

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🔴 1 สี primary ที่ใช้เป็นตัวหนังสือในธีมมืด | แก้แล้ว | ยืนยันจากโค้ดของ antd แล้วพบเพิ่มที่ `Select`, `Dropdown` และ `DatePicker` ตั้งสีของ component เหล่านี้ใน `src/theme/tokens.ts` เพิ่มคู่สีใน `tests/theme/tokens.test.ts` (fail ก่อนแก้ที่ 2.75:1) และดูสีจริงของ Button, Tabs, Menu, Pagination, Select และ Form ใน Chrome |
| 🟡 1 สีโลโก้และข้อความ error | แก้แล้ว | มี test ทั้งสองจุด |
| 🟡 2 `engines` | แก้แล้ว | `^22.22.2 \|\| ^24.15.0 \|\| >=26` |
| 🟡 3 `.ics` ผ่าน `request()` | แก้แล้ว | กันที่ type มีข้อตรวจใน `tests/api/client.types.ts` |
| 🟡 4 test ใช้เวลาจริง | แก้แล้ว | ตรึงเวลาใน `tests/setup.ts` |
| 🟡 5 mock ไม่ตรวจความยาวและช่วงค่า | แก้แล้ว | มี test ของ title, Notes ของนัด, ชื่อ, อีเมล, comment, rating และโน้ตผู้สมัคร |
| 🟡 6 กติกาที่ไม่มี test | แก้แล้ว | เพิ่ม test แล้วลองลบโค้ดของกติกาทีละข้อ 5 จุด test fail ทุกจุด |
