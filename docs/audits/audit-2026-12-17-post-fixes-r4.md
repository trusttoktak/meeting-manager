# ผลตรวจ: Login, session และเมนูมือถือ (frontend)

**สรุป:** ไม่พบ 🔴 · พบ 🟡 3 ข้อ · ข้อที่ตรวจได้จากโค้ดตรงกับ spec ยกเว้นกรณีขอบใน 🟡1

## คำสั่งที่รันจริง (ใน `frontend/`)

| คำสั่ง | ผล |
|---|---|
| `npm run typecheck` | ผ่าน (exit 0) |
| `npm run lint` | ผ่าน (exit 0) |
| `npm test` | ผ่าน 13 ไฟล์, 138 test |
| `npx vitest run tests/features/auth tests/pages tests/components` | ผ่าน 8 ไฟล์, 66 test |

ไม่ได้รัน `build` และไม่ได้เปิด browser เพราะอยู่นอกคำสั่งที่อนุญาต ใช้ `docs/SPEC.md` ฉบับใน working tree ซึ่งมีการแก้ที่ยังไม่ commit ข้อ 🟡 ทุกข้อมาจากการอ่านโค้ดของโปรเจกต์และของ library ไม่ได้รันให้เกิดซ้ำ

## ไล่ตาม spec

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| §3 ยังไม่ login เปิดหน้าอื่น ไปที่ `/login` | ตรง | `frontend/src/features/auth/RequireAuth.tsx:22`, test `RequireAuth.test.tsx:17` |
| §3 login สำเร็จไป Dashboard เสมอ ไม่จำหน้าเดิม | ตรง | `frontend/src/pages/LoginPage.tsx:33` ไม่มีการส่งหน้าเดิมไปกับ redirect, test `session.test.tsx:136-189` (logout, หมดอายุ, คำตอบ logout หาย), `RequireAuth.test.tsx:17` (เปิดลิงก์ตรง) |
| §4 session หมดอายุ ไป Login พร้อม "Your session has expired" | ตรง ยกเว้นกรณีใน 🟡1 | `session.ts:42-50`, `LoginPage.tsx:62`, ครอบทั้ง query และ mutation ที่ `frontend/src/api/queryClient.ts:10-13` |
| §4 login อยู่แล้วเปิด `/login` ไป `/` | ตรง (`/signup` อยู่นอกขอบเขต) | `LoginPage.tsx:33`, test `LoginPage.test.tsx:19` |
| §4 สถานะกำลังโหลด และ error ที่กดลองใหม่ได้ | ตรง | `RequireAuth.tsx:11-18`, `LoginPage.tsx:24-32`, `frontend/src/components/PageStatus.tsx:18-39` |
| §4 ระหว่างส่งกดซ้ำไม่ได้ | ตรง | `LoginPage.tsx:37,80`, `AppHeader.tsx:46`, test `LoginPage.test.tsx:138,152`, `AppHeader.test.tsx:67` |
| §4 ใช้คีย์บอร์ดได้ | ตรงเท่าที่ test ครอบ | `LoginPage.test.tsx:173`, Esc ปิดเมนู `AppHeader.test.tsx:50` |
| §4 ปุ่มธีมมุมขวาบนของ Login และในเมนู ☰ บนมือถือ | ตรง (ตำแหน่งดูจากโค้ด) | `StandalonePage.tsx:10-12`, `AppHeader.tsx:139` |
| §4.1 รหัสผิดและไม่พบอีเมล แสดงข้อความเดียวกัน | ตรง | `frontend/src/api/errors.ts:9`, test `LoginPage.test.tsx:26-28` |
| §4.1 บัญชีรออนุมัติหรือถูกปิด แจ้งตามจริง | ตรง | `errors.ts:11-12`, test `LoginPage.test.tsx:29,38` |
| §4.6 ช่องรหัสผ่านหน้า Login มี Show / Hide | ตรง | `PasswordInput.tsx:13-23`, test `LoginPage.test.tsx:127` |
| §4.8 เมนู ☰ ต่ำกว่า 768px มีชื่อผู้ใช้และ Logout, ตั้งแต่ 768px แสดงครบ | ตรง (ยังไม่มีเมนู Team ซึ่งอยู่นอกขอบเขต) | `AppHeader.tsx:88-145`, `useMediaQuery.ts:16`, test `AppHeader.test.tsx:13,33` |
| §4.8 ปุ่มสูง 44px และตัวอักษรในช่องกรอก 16px บนมือถือ | ค่าที่ตั้งไว้ตรง ขนาดจริงตรวจไม่ได้ | `frontend/src/theme/tokens.ts:119-121`, `AppHeader.tsx:33` |
| §4.8 ไม่เลื่อนแนวนอนที่ 360px และ contrast 4.5:1 บนหน้าจอจริง | ตรวจไม่ได้ | ต้องเปิด browser |
| openapi `/auth/login` | ตรง | body มีแค่ `email`, `password`, `maxLength` 254 และ 128 ที่ `LoginPage.tsx:75,78`, `details` แสดงใต้ช่องที่ `:41-43` อีเมลที่มีช่องว่างหัวท้ายถูกส่งไปทั้งอย่างนั้น ซึ่ง contract ระบุว่า server เป็นผู้ตัด (`docs/openapi.yaml:11`) |
| openapi `/auth/logout` | ตรง | `session.ts:75-93` ถ้าไม่ได้คำตอบที่ใช้ได้ จะถาม `/auth/me` ก่อนบอกผล |
| openapi `/auth/me` | ตรง | `session.ts:20-28` ถือว่า 401 `UNAUTHENTICATED` คือยังไม่ login ไม่ใช่ error |
| กติกา `CLAUDE.md`, `frontend/CLAUDE.md` | ตรง | ในไฟล์ที่ตรวจไม่พบ `any`, รหัสสี, `localStorage` หรือการเทียบชื่อ role, type ของ API มาจาก schema และ test อยู่ใน `tests/` ตาม path ของ source ส่วนลำดับ "test ก่อนโค้ด" ตรวจไม่ได้ |

## 🔴 ต้องแก้

ไม่พบ

## 🟡 ควรปรับ

**🟡1 ข้อความ error ของการ login ครั้งเก่าบังข้อความ session หมดอายุได้** (`frontend/src/features/auth/session.ts:71-72`, `frontend/src/pages/LoginPage.tsx:59-63`)

- **สาเหตุ:** error อ่านจาก login ครั้งล่าสุดใน mutation cache ซึ่งอยู่ต่ออีก 5 นาทีหลังออกจากหน้า (ค่าเริ่มต้นของ library) และหน้า Login แสดง `login.error` ก่อน `expired` เสมอ `dropDataOfOthers` (`session.ts:31-37`) ล้างเฉพาะ query
- **กรณีที่พัง:** แท็บ A ใส่รหัสผิด → login สำเร็จในแท็บ B → กลับมาแท็บ A ซึ่งพาไป Dashboard เอง → ภายใน 5 นาที session สิ้นสุดหรือบัญชีถูกปิด แท็บ A แสดง "Incorrect email or password" แทน "Your session has expired" ถ้ากด Logout ก็เห็นข้อความนี้เช่นกัน
- **ผลต่องานถัดไป:** เมื่อมีหน้า Sign Up การใส่รหัสผิด ไปหน้า Sign Up แล้วกลับมา จะเห็น error เดิมบนฟอร์มว่าง
- **เรื่องเดียวกัน:** รหัสผ่านที่กรอกค้างใน `variables` ของ mutation ในหน่วยความจำนานเท่ากัน แม้ login สำเร็จหรือ logout แล้ว
- **แนวทาง:** ล้าง mutation ของ login ที่จบแล้วเมื่อ session เปลี่ยน และเพิ่ม test ของกรณีนี้

**🟡2 "Your session has expired" โผล่กลับมาระหว่างลอง login ซ้ำ** (`frontend/src/pages/LoginPage.tsx:59-63`)

- **กรณีที่พัง:** session หมดอายุ → ใส่รหัสผิด เห็น "Incorrect email or password" → กด Login อีกครั้ง ระหว่างรอ `login.error` เป็น null ข้อความหมดอายุจึงกลับมาแทน แล้วเปลี่ยนอีกครั้งเมื่อได้คำตอบ
- **ผล:** ข้อความสลับไปมา และเพราะเป็น `role="alert"` screen reader อาจอ่านซ้ำทุกครั้งที่ลอง

**🟡3 test สองข้อเรื่องคำตอบที่มาช้าอาจผ่านแม้โค้ดพัง** (`frontend/tests/features/auth/session.test.tsx:39-55` และ `:57-75`)

- **สาเหตุ:** ทั้งสองข้อรอ 50ms แล้วดูเฉพาะหน้าสุดท้าย แต่แอปเรียก `/auth/me` ใหม่ทุกครั้งที่เปลี่ยนหน้า จึงแก้ตัวเองกลับมาได้
- **กรณีแรก (หลัง logout):** ถ้าคำตอบเก่าทับ session จริง หน้าจะไป Dashboard → `/auth/me` ตอบ 401 → กลับมา Login ปุ่ม Login จึงยังอยู่ แต่มีข้อความหมดอายุที่ไม่ควรมี ซึ่ง test ไม่ได้ตรวจ
- **กรณีที่สอง (หลัง login):** คำตอบ 401 เก่าพาไป Login → `/auth/me` ตอบ 200 → กลับมา Dashboard และปุ่ม Logout ยังอยู่
- **หมายเหตุ:** ผลขึ้นกับว่าแก้ตัวเองทันใน 50ms หรือไม่ ไม่ได้ลองทำโค้ดให้พังเพื่อยืนยัน โค้ดปัจจุบันถูกต้อง เพราะส่ง `signal` และ query ถูกยกเลิกเมื่อออกจากหน้า
- **แนวทาง:** ตรวจเพิ่มว่าไม่มีข้อความหมดอายุ และ path ไม่เคยเปลี่ยนหลังคำตอบเก่ามาถึง

## ข้อสังเกต (ไม่มีผลต่อผู้ใช้ตอนนี้)

`LoginPage.tsx:72` เรียก `value.trim()` ขณะที่ค่าเป็น `undefined` เมื่อส่งฟอร์มโดยไม่เคยแตะช่อง Email ทำให้เกิด TypeError ที่ library กลืนไว้เงียบ ๆ ผู้ใช้ยังเห็น "Enter your email" จากกติกาแรกตามปกติ

## ยังไม่ได้ตรวจ

- การแสดงผลจริงที่ 360, 768 และ 1280px ทั้งสองธีม และ focus ของเมนูใน browser จริง
- การทำงานร่วมกับ backend และ cookie จริง เพราะ test ทั้งหมดใช้ MSW
- ผลของ `npm run build`

## ผลการแก้ (เขียนโดย Lead)

| ข้อ | สถานะ | เหตุผล |
|---|---|---|
| 🟡1 error เก่าบังข้อความหมดอายุ และรหัสผ่านค้างในหน่วยความจำ | เลื่อนไปงานที่ 7 | เกิดยากตอนนี้ แต่จะเห็นชัดเมื่อมีหน้า Sign Up จึงแก้พร้อมกัน |
| 🟡2 ข้อความหมดอายุสลับระหว่างลองซ้ำ | เลื่อนไปงานที่ 7 | แก้ที่จุดเดียวกับ 🟡1 |
| 🟡3 test คำตอบที่มาช้า | เลื่อนไปงานที่ 7 | โค้ดปัจจุบันถูกต้อง แก้ไฟล์เดียวกับ 🟡1 |
| ข้อสังเกต `value.trim()` | เลื่อนไปงานที่ 7 | ไม่มีผลต่อผู้ใช้ |
