# ผลตรวจ: Frontend ชุด A งานที่ 1 (ตั้งโปรเจกต์, type, API client, MSW, ธีม)

**สรุป: ไม่พบ 🔴 · พบ 🟡 5 ข้อ** ข้อ 1 และ 2 ยังไม่แสดงอาการเพราะยังไม่มีหน้าที่ใช้ component เหล่านั้น แต่จะผิด SPEC ทันทีที่ใช้ ควรแก้ก่อนถึงงานที่ 3 และ 5

**สิ่งที่รันจริง**
- `npm run typecheck` ผ่าน, `npm run lint` ผ่าน, `npm test` ผ่าน 67 จาก 67 (6 ไฟล์)
- สร้าง type จาก `docs/openapi.yaml` ออกหน้าจอแล้ว diff กับ `src/api/schema.d.ts`: เหมือนกันทุกบรรทัด
- คำนวณ token ของ antd จาก `getThemeConfig` ทั้ง 2 ธีม ทั้ง desktop และมือถือ ด้วยสคริปต์ชั่วคราวนอกโปรเจกต์ ไม่ได้แก้ไฟล์ในโปรเจกต์

## ไล่ตาม spec

| ข้อกำหนด | ผล | หลักฐาน |
|---|---|---|
| script ครบตาม `frontend/CLAUDE.md` | ตรง | `package.json:9-17` |
| type สร้างจาก `openapi.yaml` และเก็บใน `src/api/` | ตรง | `package.json:12`, `src/api/schema.d.ts` |
| ห้ามพิมพ์ type ของ API เอง | ไม่ตรงบางจุด (ใน mock) | 🟡 ข้อ 5 |
| build ไม่อ่านไฟล์นอก `frontend/` | ตรง (จากการอ่านโค้ด) | `package.json:16`, `tsconfig.app.json`; มีแค่ `api:types` ที่อ่าน `../docs` และไม่ได้อยู่ใน `build` |
| เรียก `/api` แบบสั้น ไม่มี domain ของ backend | ตรง | `src/api/client.ts:40`; `localhost:3000` อยู่ใน proxy ของ dev เท่านั้น `vite.config.ts:14` |
| ข้อความ error เลือกจาก `error.code` ไม่แสดงข้อความดิบ | ตรง | `src/api/errors.ts:4-25, 63-67` |
| แยก 502/503/504 ที่ไม่ใช่ error ตาม contract (SPEC 10) | ตรงในส่วน client | `src/api/client.ts:77-85` ส่วนข้อความ "Waking up" และการลองใหม่เป็นงานที่ 3 |
| production ไม่มี mock ติดไป | ตรง | `src/main.tsx:9`, `vite.config.ts:10`; ค้น `dist/` ที่มีอยู่แล้วไม่พบรหัสผ่านของ mock |
| ข้อมูลจำลองใช้คนชุดเดียวกับ SPEC 7 | ตรง | `src/mocks/db.ts:127-133`; นัดหมาย 25 รายการ ครบทุกสถานะและทุกผล |
| R1–R14 ใน mock | ตรง | `src/mocks/meetings.ts:81-115, 208-273`, `src/mocks/handlers.ts:33-42, 80-88, 108-114` |
| ตารางสิทธิ์ (SPEC 5) | ตรง | `src/mocks/http.ts:7-22` |
| field นอก contract ต้องได้ 400 (SPEC 8) | mock ไม่ตรวจ | มี comment บอกไว้ที่ `src/mocks/http.ts:46`; client ที่มี type กันไว้ส่วนใหญ่ |
| สีตาม `0-style.svg` ทั้งสองธีม | ตรง | `src/theme/tokens.ts:6-63`; ปุ่มหลักธีมมืดได้ `#2b61b9` ตรงกับภาพ |
| ขนาดตัวอักษรตาม `0-style.svg` | ไม่ตรงบางส่วน | 🟡 ข้อ 4 |
| ฟอนต์ Inter เก็บในแอป | ตรง | `src/main.tsx:1` |
| เปิดครั้งแรกตามอุปกรณ์ เลือกแล้วจำค่า | ตรง | `src/theme/ThemeProvider.tsx:28-47` |
| ไม่แสดงอีกธีมแทรกระหว่างโหลด | ตรงตามโค้ด | `index.html:11-24` ทำงานก่อนสคริปต์ของแอป แต่ test ไม่ได้กันไว้จริง (🟡 ข้อ 3) |
| contrast ตัวอักษรอย่างน้อย 4.5:1 | ไม่ครบทุก component | 🟡 ข้อ 2 |
| มือถือ: สูง 44px, ตัวอักษรในช่องกรอก 16px | ตรงที่ระดับ token | `src/theme/tokens.ts:107-109` แต่มีผลข้างเคียง (🟡 ข้อ 1) |
| ไม่เลื่อนแนวนอนที่ 360px | จะไม่ตรงเมื่อใช้ DatePicker | 🟡 ข้อ 1 |
| library ตาม SPEC 6, ไม่มี `any`, TypeScript strict | ตรง | `package.json:18-48`, `tsconfig.app.json` |

## 🔴 ต้องแก้

ไม่พบ

## 🟡 ควรปรับ

**1. ปฏิทินของ DatePicker กว้างเกินจอมือถือ** · `src/theme/tokens.ts:108`
- `controlHeightSM` เป็น 44 บนมือถือ แต่ antd ใช้ค่านี้คำนวณช่องวันที่ (`cellWidth = controlHeightSM * 1.5` ใน `antd/es/date-picker/style/token.js:54`)
- ได้ช่องละ 66px × 7 = 462px ยังไม่รวม padding และ style ของ DatePicker ใน antd ไม่มี media query มาลดขนาด
- **กรณีที่พัง:** เปิดช่อง Date ใน Booking Form ที่ 360px ปฏิทินล้นจอ ขัดกับ SPEC 4.8
- **แนวทาง:** กำหนด `cellWidth` และ `cellHeight` ของ `DatePicker` แยกสำหรับมือถือ แล้วดูจริงที่ 360px

**2. ธีมมืด: บาง component ยังใช้สี primary เป็นสีตัวอักษร** · `src/theme/tokens.ts:68-70, 111-137`
- comment บอกว่าทุก component ที่ใช้ primary เป็นตัวอักษรได้สี link แทนแล้ว แต่ยังขาดอย่างน้อย 2 ตัว
  - `Spin`: ข้อความประกอบรับ `colorPrimary` มา (`antd/es/spin/style/index.js`)
  - `Radio.Button`: ตัวอักษรตอน hover ทุกแบบ และตอนเลือกแบบ outline (`antd/es/radio/style/index.js`)
- `#2b61b9` บนพื้น `#18202a` ได้ **2.75:1** ต่ำกว่า 4.5:1
- **กรณีที่พัง:** ใช้ `Spin` พร้อมข้อความ "Waking up the server…" หรือใช้ `Radio.Button` เป็นคะแนน 1–5 ในธีมมืด จะอ่านยาก
- test contrast (`tests/theme/tokens.test.ts:42-76`) ตรวจเฉพาะรายการที่เขียนไว้ จึงไม่เจอ
- สี `colorInfo` ยังเป็นค่าเริ่มต้นของ antd ซึ่งไม่มีใน design ถ้าใช้เป็นตัวอักษร เช่น `Tag` แบบ processing จะได้ 3.66:1 (สว่าง) และ 3.35:1 (มืด)

**3. ไม่มี test กันการกะพริบเมื่อชื่อ key ไม่ตรงกัน** · `index.html:9-10`, `src/theme/ThemeProvider.tsx:8`
- `index.html` บอกว่า test ตรวจทั้งชื่อ key และสี แต่ test ตรวจแค่สี
- `boot.test.ts:32` ใส่ key `'theme'` เอง ส่วน `ThemeProvider.test.tsx:32-34` เขียนและอ่านผ่าน `ThemeProvider` ทั้งคู่ จึงไม่มี test ไหนเชื่อมสองฝั่ง
- **กรณีที่พัง:** เปลี่ยน `STORAGE_KEY` ที่เดียว ผู้ใช้ที่เลือกธีมต่างจากอุปกรณ์จะเห็นจอกะพริบทุกครั้งที่ refresh แต่ test ยังผ่านหมด ซึ่งเป็นเกณฑ์เสร็จของงานนี้โดยตรง (สรุปจากการอ่าน ไม่ได้ลองแก้โค้ด)
- **แนวทาง:** เพิ่ม test ที่กดสลับธีมผ่าน `ThemeToggle` แล้วรันสคริปต์ใน `index.html` ต่อ

**4. ขนาดหัวข้อยังไม่อยู่ในธีม** · `src/theme/tokens.ts:104-109`
- design กำหนดหัวข้อหน้า 24–26 และหัวข้อส่วน 17 ทั้ง desktop และมือถือ (`0-style.svg`, `8-mobile.svg`)
- ค่าที่ได้จริงของหัวข้อระดับ 3/4/5 คือ 24/20/16 บน desktop และ 28/22/18 บนมือถือ จึงไม่มีขนาด 17 และหัวข้อหน้าบนมือถือใหญ่กว่าแบบ
- **กรณีที่พัง:** แต่ละหน้าต้องใส่ขนาดเอง ขัดกับกติกาใน `frontend/CLAUDE.md` ที่ให้ตั้งขนาดใน `ConfigProvider` ที่เดียว
- ป้ายสถานะก็เช่นกัน: แบบใช้ตัวอักษร 13 และมุมโค้งแบบแคปซูล แต่ธีมตั้งไว้แค่สี (`tokens.ts:136`)

**5. mock พิมพ์ type ของ request เอง** · `src/mocks/handlers.ts:17, 34, 70, 109`, `src/mocks/meetings.ts:253`
- contract มี `RegisterInput`, `LoginInput`, `FeedbackInput` และ `UserUpdateInput` ให้ใช้อยู่แล้ว
- `handlers.ts:109` ใช้ `Pick<User, 'role' | 'status'>` ซึ่งยอมรับ `PENDING` ทั้งที่ contract รับแค่ `ACTIVE` กับ `DISABLED`
- **กรณีที่พัง:** contract เปลี่ยนชื่อ field แล้วรัน `api:types` ใหม่ typecheck จะไม่เตือนที่ mock

## ตรวจไม่ได้ในรอบนี้

- **ไม่ได้เปิด browser** เพราะขอบเขตให้รันได้แค่ typecheck, lint, test และคำสั่งอ่าน จึงยังไม่ได้เห็นกับตาเรื่องจอไม่กะพริบ, การแสดงผลที่ 360/768/1280px, error ใน console, `npm run dev:mock` และการจำ login ของ mock หลัง refresh
- **ไม่ได้รัน `npm run build`** ดูเฉพาะ `dist/` ที่มีอยู่แล้ว ซึ่งอาจไม่ตรงกับโค้ดล่าสุด
- ความกว้างปฏิทินในข้อ 1 คำนวณจาก source ของ antd ไม่ได้วัดจากหน้าจอจริง

---

# การแก้ไข (เขียนโดย Agent Frontend)

รอบนี้ไม่มี 🔴 จึงไม่ต้องตรวจซ้ำ ส่วน 🟡 ที่แก้จะถูกตรวจอีกครั้งพร้อมหน้าที่ใช้จริง

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡 1 ปฏิทินล้นจอมือถือ | แก้แล้ว | ช่องวันที่ 44px มี test และวัดใน Chrome ที่ 360px แล้ว ปฏิทินอยู่ที่ 16–360px ไม่มี scroll แนวนอน |
| 🟡 2 `Spin`, `Radio.Button` และ `colorInfo` | แก้แล้ว | เพิ่มคู่สีใน test (fail ก่อนแก้ที่ 2.75:1) และแก้ comment ไม่ให้อ้างว่าครบทุก component |
| 🟡 3 test ของชื่อ key | แก้แล้ว | ลองเปลี่ยนชื่อ key ฝั่งเดียวแล้ว test fail |
| 🟡 4 ขนาดหัวข้อ | แก้แล้ว | ระดับ 3/4/5 เป็น 24/21/17 ทุกขนาดจอ |
| 🟡 4 ป้ายสถานะแบบแคปซูล | ยังไม่แก้ | design มีป้ายสองแบบ จะทำเป็น component ป้ายสถานะในงานที่ 4 ไม่ใช่ตั้งให้ `Tag` ทุกตัว |
| 🟡 5 type ใน mock | แก้แล้ว | ใช้ type จาก contract |
