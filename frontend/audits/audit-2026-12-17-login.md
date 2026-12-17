# รายงานตรวจโค้ด Frontend: Login, การกันหน้า, session, เมนู, Not Found, ข้อความรอ server

## สรุป

พบ 🔴 1 ข้อ และ 🟡 7 ข้อ เส้นทางหลักทำงานตรง spec ทั้งใน test และใน browser จริง ได้แก่ login, กลับหน้าเดิม, session หมดอายุ, logout, เมนู ☰ และ Not Found ข้อ 🔴 คือ Logout ไม่บอกผู้ใช้ตาม SPEC 10 เมื่อ server กำลังเริ่มทำงาน

**สิ่งที่รันจริง**
- `npm run typecheck` ผ่าน, `npm run lint` ผ่าน, `npm test` ผ่าน 103 test ใน 8 ไฟล์
- เปิด Chrome จริงกับ dev server mock ที่ 360, 767, 768, 992 และ 1280px ทั้งธีมสว่างและมืด
- จำลอง request ช้า, 502, 500 และ network หลุด โดยดัก `fetch` ใน browser
- คัดลอกโค้ดไปนอกโปรเจกต์ ลบโค้ดทีละจุด แล้วรัน `tests/features` เพื่อดูว่า test จับได้หรือไม่

## ไล่ spec ทีละข้อ

Path ย่อ: `src/` และ `tests/` อยู่ใน `frontend/`

### หัวข้อ 3

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ยังไม่ login เปิดหน้าอื่น → `/login` | ตรง | `src/features/auth/RequireAuth.tsx:19-22` |
| login แล้วกลับหน้าเดิม รวม query string | ตรง ยกเว้น path ที่ขึ้นต้นด้วย `//` (🟡 1) | `src/pages/LoginPage.tsx:19,25` ลองจริง: กลับไป `/candidates/abc?x=1` |
| Path `/login`, `/` | ตรง | `src/routes.tsx:13,20` (`/` เป็นหน้าชั่วคราวตามขอบเขต) |
| `/signup`, `/team`, `/meetings/*`, `/candidates/:id` และการเปลี่ยนเส้นทางตาม role | ตรวจไม่ได้ | เป็นงานชิ้นถัดไป ตอนนี้เข้า `*` ทั้งหมด |

### หัวข้อ 4.1 Login และ R10

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| รหัสผิดและไม่พบอีเมล แสดง "Incorrect email or password" เหมือนกัน | ตรง | `src/api/errors.ts:9`, `tests/features/auth/auth.test.tsx:49-50` |
| บัญชีรออนุมัติหรือถูกปิด แจ้งตามจริง | ตรง | `src/api/errors.ts:11-12`, `src/pages/LoginPage.tsx:39,55` |
| R10: ถูกปิดใช้งานระหว่าง session → 401 → กลับ Login | ตรง | `src/features/auth/session.ts:14-22` ใช้เส้นทางเดียวกับ session หมดอายุ |
| ปุ่ม Show / Hide ที่หน้า Login (SPEC 4.6) | ตรง | `src/components/PasswordInput.tsx:14-22` กด Tab ถึงได้ |
| หน้า Login ไม่ตรวจรูปแบบรหัสผ่าน (หัวข้อ 9) | ตรง | `src/pages/LoginPage.tsx:72` ตรวจแค่ว่าไม่ว่าง |
| หน้าตาเทียบ `1-login.svg` และ `8-mobile.svg` | ตรง ยกเว้นบรรทัด "No account? Sign up" | ยังไม่มีลิงก์ใน `src/pages/LoginPage.tsx` ถือเป็นส่วนของงาน Sign Up และต้องเติมในชิ้นนั้น |

### ข้อกำหนดร่วมของทุกหน้า

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ปุ่มธีมบนแถบเมนู, มุมขวาบนของ Login, ในเมนู ☰ บนมือถือ | ตรง | `src/components/AppHeader.tsx:77,108`, `src/pages/LoginPage.tsx:43-45` ขณะ `/login` โหลดหรือ error จะไม่มีปุ่มนี้ เพราะ `PageStatus` แสดงแทนทั้งหน้า |
| ธีมแรกตามอุปกรณ์, จำที่เลือก, ไม่กะพริบ | ตรงจากการอ่านโค้ด | `index.html` (inline script), `src/theme/ThemeProvider.tsx:13-38` ไม่ได้วัดการกะพริบทีละเฟรม |
| Contrast 4.5:1 | ตรงในระดับ token | `tests/theme/tokens.test.ts` ไม่ได้วัดจาก pixel |
| สถานะกำลังโหลด และ error ที่ลองใหม่ได้ | ตรง | `src/components/PageStatus.tsx:20-36` ข้อความมีปัญหา (🟡 3) |
| ใช้คีย์บอร์ดได้ | ตรง | ลำดับ Tab: ธีม → Email → Password → Show → Login ส่วนเมนู ☰ ปิดด้วย Esc แล้ว focus กลับที่ปุ่ม |
| กดปุ่มซ้ำระหว่างส่งไม่ได้ | ตรง | `src/pages/LoginPage.tsx:29,75`, `src/components/AppHeader.tsx:45` กด Enter 3 ครั้งใน browser ส่ง request เดียว |
| Session หมดอายุ → Login พร้อม "Your session has expired" → กลับหน้าเดิม | ตรง | `src/features/auth/session.ts:16-22`, `src/pages/LoginPage.tsx:57` ลองจริงครบรอบ |
| login อยู่แล้วเปิด `/login` → `/` | ตรง | `src/pages/LoginPage.tsx:25` ส่วน `/signup` เป็นงานถัดไป |
| Path ที่ไม่มีอยู่ → Not Found พร้อมปุ่มกลับ Dashboard | ตรง ยกเว้น path `//` (🟡 1) | `src/routes.tsx:21`, `src/pages/NotFoundPage.tsx` กรณีผู้สมัครหรือนัดถูกลบเป็นงานถัดไป |
| แจ้งเตือนฟอร์มที่ยังไม่บันทึก, ข้อความบันทึกสำเร็จ | ตรวจไม่ได้ | ยังไม่มีฟอร์มประเภทนี้ |

### หัวข้อ 4.8 Responsive

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ต่ำกว่า 768px มี ☰ ที่มีชื่อผู้ใช้และ Logout ส่วน 768px ขึ้นไปแสดงครบ | ตรง | `src/components/AppHeader.tsx:62-111` ลองที่ 767 และ 768px |
| ไม่มี scroll แนวนอนตั้งแต่ 360px | ตรง | วัดได้ส่วนเกิน 0px ทุกขนาด รวมชื่อยาว 100 ตัวและอีเมลยาว 200 ตัว |
| มือถือ: ส่วนที่กดได้สูง 44px, ตัวอักษรในช่องกรอก 16px | ตรง | วัดได้ 44px และ 16px ทุกปุ่ม ช่อง และลิงก์เมนู |
| เนื้อหาอยู่กลาง กว้างไม่เกิน 1120px | ตรง | `src/components/PageContainer.tsx:10` |
| เมนู Team | ตรวจไม่ได้ | เป็นงานถัดไป |

### หัวข้อ 8 และ openapi `/auth`

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| Method, path และ type ของ login / logout / me | ตรง | `src/features/auth/session.ts:30,51,59` type มาจาก `schema.d.ts` |
| เลือกข้อความจาก `error.code` ไม่แสดงข้อความดิบ | ตรงที่ Login และ Logout แต่ `PageStatus` ไม่ได้ใช้ (🟡 3) | `src/api/errors.ts:6-27,69-74` |
| แสดง `details` ใต้ช่อง | ตรง | `src/pages/LoginPage.tsx:33-35` ถ้าช่องเดียวมีหลายข้อความจะเหลือเฉพาะข้อความสุดท้าย |
| 429 | ตรงจากการอ่านโค้ด | `src/api/errors.ts:24` ไม่มี test และไม่ได้ลองจริง |

### หัวข้อ 10 Backend กำลังเริ่มทำงาน

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| รอเกิน 5 วินาที แสดง "Waking up the server…" | ตรงที่การโหลดหน้าและ Login **ไม่ตรงที่ Logout (🔴 1)** | `src/components/useWaking.ts`, `src/components/PageStatus.tsx:24`, `src/pages/LoginPage.tsx:79` |
| 502/503/504 ที่ไม่ใช่ contract error แสดงข้อความเดียวกัน | ตรงที่การโหลดหน้าและ Login ส่วน Logout เป็น toast สีแดงที่หายเอง (🔴 1) | `src/api/errors.ts:58-59` |
| ลองใหม่อัตโนมัติเฉพาะ GET | ตรง | `src/api/queryClient.ts:18-22` ลองใหม่ 20 ครั้ง ห่างกัน 5 วินาที ส่วนกรณีรอนานแล้วสายหลุด ดู 🟡 2 |

### สิทธิ์ และ timezone

- **สิทธิ์:** ชิ้นนี้ไม่มีปุ่มที่ขึ้นกับ permission จึงตรวจพฤติกรรมไม่ได้ `can()` ใน `src/features/auth/AuthProvider.tsx:7` ตรวจจาก permission ไม่ใช่ชื่อ role ตรงตาม spec ส่วน `<Can>` ที่ `frontend/CLAUDE.md` กำหนดยังไม่มี
- **Timezone:** ชิ้นนี้ไม่แสดงวันเวลา จึงตรวจไม่ได้ ตัว test กำหนด timezone และเวลาไว้ตายตัวแล้ว (`vite.config.ts`, `tests/setup.ts`)
- **กติกาโค้ด:** ไม่พบ `any`, รหัสสีในหน้าจอ, CSS ทับ `.ant-*`, domain ของ backend หรือข้อมูล login ใน `localStorage`

## 🔴 ต้องแก้

### 🔴 1. Logout ไม่แสดงข้อความรอเมื่อ server กำลังเริ่มทำงาน
`src/components/AppHeader.tsx:41-50`

SPEC 10 กำหนดว่าหากรอเกิน 5 วินาที หน้าเว็บต้องแสดง "Waking up the server, this can take about a minute" แต่ `AppHeader` ไม่ได้ใช้ `useWaking`

**กรณีที่พัง:** ผู้ใช้เปิดหน้าทิ้งไว้เกิน 15 นาที backend แผนฟรีจึงหยุด แล้วกลับมากด Logout
- หน่วง `/auth/logout` แล้วดูที่ 8 วินาที: มีแค่ปุ่มหมุน ไม่มีข้อความใด ผู้ใช้อาจรอแบบนี้ราว 1 นาที หรือปิดแท็บไปโดยที่ cookie อาจยังไม่ถูกล้าง
- ตอบ 502: ขึ้น toast สีแดง "Waking up the server…" แล้วหายไปภายในประมาณ 5 วินาที ไม่ได้บอกว่า logout ไม่สำเร็จและต้องกดใหม่ ข้อความทำให้เข้าใจว่าระบบกำลังทำต่อให้ ทั้งที่ไม่มีการลองใหม่

ผลกระทบไม่ถึงขั้นข้อมูลเสีย จัดเป็น 🔴 เพราะขัดกับข้อบังคับใน spec โดยตรง และเกิดได้ในการใช้งานปกติของระบบที่ deploy

## 🟡 ควรปรับ

### 🟡 1. Path ที่ขึ้นต้นด้วย `//` ทำให้ติดหน้า error วนหลัง login
`src/pages/LoginPage.tsx:25`

**กรณีที่พัง:** ยังไม่ login เปิด `http://localhost:5173//evil.example/x` ระบบพาไป Login ตามปกติ แต่เมื่อ login สำเร็จ React Router โยน `External navigation is not allowed` แล้วขึ้นหน้า "Something went wrong" กด Reload ก็กลับมาหน้าเดิม เพราะ `from` ยังอยู่ใน history state ผู้ใช้ต้องแก้ URL เอง ตาม spec ควรได้หน้า Not Found

ไม่ใช่ open redirect เพราะ router ไม่ยอมพาออกนอกเว็บ ลองกับ dev server เท่านั้น ยังไม่รู้ว่า nginx หรือ Render จะยุบ `//` ก่อนถึงแอปหรือไม่

### 🟡 2. GET ที่รอเกิน 5 วินาทีแล้วสายหลุด ไม่ถูกลองใหม่
`src/api/errors.ts:58-59`, `src/api/queryClient.ts:18`

SPEC 10 เขียนว่า "หากรอเกิน 5 วินาที **หรือ**ได้รับ 502/503/504 … ต้องแสดง … และลองใหม่โดยอัตโนมัติเฉพาะ GET" โค้ดลองใหม่เฉพาะเมื่อมี status 502/503/504

**กรณีที่พัง:** proxy ตัดสายระหว่างรอ server ตื่น ลองจริงโดยให้ `/auth/me` หลุดที่วินาทีที่ 7: หน้าจอเปลี่ยนจาก "Waking up the server…" เป็น "Couldn't load the page / Check your connection" ทันที ผู้ใช้ต้องกดเอง ข้อความใน spec ตีความได้สองทาง ควรให้ Lead ยืนยัน

### 🟡 3. `PageStatus` บอก "Check your connection" กับ error ทุกชนิด
`src/components/PageStatus.tsx:28-35`

**กรณีที่พัง:** `/auth/me` ตอบ 500 `INTERNAL_ERROR` หน้าจอยังบอกให้ตรวจการเชื่อมต่อ ทั้งที่ server ตอบกลับมาแล้ว ขัดกับ `frontend/CLAUDE.md` ที่ให้เลือกข้อความจาก `error.code` ข้อความนี้ตรงกับ `9-states.svg` ซึ่งวาดไว้แบบเดียวโดยไม่แยกชนิด error

### 🟡 4. ข้อความรอ server อาจไม่ถูก screen reader อ่าน
`src/components/PageStatus.tsx:21-25`

`role="status"` อยู่ภายใน `Card` ที่มี `aria-busy="true"` (ยืนยันจาก DOM จริง) ตามความหมายของ ARIA เครื่องอ่านอาจรอจนส่วนนั้นเลิก busy ก่อนจึงประกาศ ผู้ใช้ screen reader จึงอาจไม่รู้ว่าต้องรอราว 1 นาที ไม่ได้ลองกับ screen reader จริง

นอกจากนี้ หน้าโหลดและหน้า error ชุดนี้ไม่มี `<main>` และ Not Found เริ่มหัวข้อที่ระดับ 2 โดยไม่มีระดับ 1 (`src/components/StateCard.tsx:22`)

### 🟡 5. ไม่มี test ว่า 401 จากการบันทึกพาไป Login
`src/api/queryClient.ts:13`

ลบ `mutationCache: new MutationCache({ onError })` ออก test ใน `tests/features` ยังผ่านทั้ง 29 ข้อ test ที่มีใช้แต่ GET (`auth.test.tsx:127`) หน้าฟอร์มในงานถัดไปจะพึ่งบรรทัดนี้ ถ้าหลุดหายไป ผู้ใช้ที่ session หมดอายุตอนกดบันทึกจะไม่ถูกพาไป Login และไม่มี test ใดเตือน

### 🟡 6. Test "asks a visitor to log in" ไม่ได้พิสูจน์ว่าผู้มาใหม่ไม่เห็นข้อความหมดอายุ
`tests/features/auth/auth.test.tsx:31`

Test ตรวจว่าไม่มี "Your session has expired" **หลัง** login สำเร็จ ซึ่งออกจากหน้า Login ไปแล้ว จึงผ่านเสมอ เมื่อแก้ `RequireAuth.tsx:21` ให้ `expired: true` ตลอด test ยังผ่านครบ 29 ข้อ ควรตรวจก่อนกรอกฟอร์ม โค้ดปัจจุบันทำงานถูก

### 🟡 7. โค้ดป้องกันอีกสามจุดที่ลบแล้ว test ยังผ่าน
- `src/pages/LoginPage.tsx:29` (`if (login.isPending) return`): test "cannot be sent twice" ผ่านได้ด้วย `loading` ของปุ่มอย่างเดียว จะ fail เมื่อลบทั้งสองจุดพร้อมกัน
- `src/components/AppHeader.tsx:45` (`loading` ของ Logout): ไม่มี test ว่ากด Logout ซ้ำไม่ได้
- `src/features/auth/session.ts:43` (`cancelQueries`): ไม่มี test ว่าคำตอบที่ค้างจาก session เก่าจะไม่ทับ session ใหม่

## ยังไม่ได้ตรวจ

- `npm run build` และการยืนยันว่า mock ไม่ติดไปใน production เพราะอยู่นอกคำสั่งที่อนุญาต จากการอ่าน `src/main.tsx:11` มีเงื่อนไข `import.meta.env.DEV` กันไว้
- การทำงานกับ backend จริง, cookie `HttpOnly` / `Secure` และพฤติกรรมจริงของ Render
- Safari, Firefox, iPhone จริง และ screen reader
- Console: พบเฉพาะ log ของ browser เรื่อง 401 จาก `/auth/me` และ `/auth/login` ซึ่งเป็นคำตอบตาม contract ไม่พบ error จาก React ในเส้นทางปกติ

---

# การแก้ไข (เขียนโดย Agent Frontend)

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🔴 1 Logout ไม่แสดงข้อความรอ | แก้แล้ว | รอเกิน 5 วินาทีแสดง "Waking up the server…" และถ้าไม่สำเร็จแสดง "You are still logged in" ค้างไว้จนกดใหม่ ไม่ใช่ toast มี test ทั้ง desktop และมือถือ (fail ก่อนแก้) และลองใน Chrome แล้ว |
| 🟡 1 Path `//` | แก้แล้ว | หลัง login ได้หน้า Not Found มี test (fail ก่อนแก้) และลองใน Chrome แล้ว |
| 🟡 2 GET ที่รอนานแล้วสายหลุด | ยังไม่แก้ | Spec ตีความได้สองทาง ถาม Lead ไว้ใน `STATUS.md` |
| 🟡 3 "Check your connection" กับทุก error | แก้แล้ว | ถ้า server ตอบ error ตาม contract ใช้ข้อความตาม `error.code` มี test (fail ก่อนแก้) |
| 🟡 4 Screen reader, `<main>` และระดับหัวข้อ | แก้แล้ว | ย้ายข้อความออกจากส่วนที่ `aria-busy`, ทุกหน้ามี `<main>` และหัวข้อของหน้า Not Found เป็นระดับ 1 ยังไม่ได้ลองกับ screen reader จริง |
| 🟡 5 ไม่มี test ของ 401 ตอนบันทึก | แก้แล้ว | เพิ่ม test และลบโค้ดแล้วเห็น fail |
| 🟡 6 Test ข้อความหมดอายุตรวจผิดจังหวะ | แก้แล้ว | ตรวจก่อนกรอกฟอร์ม |
| 🟡 7 ตัวกันของ Login | แก้แล้ว | ตัวกันเดิมไม่พอจริง: กด Enter 3 ครั้งห่างกันราว 10 มิลลิวินาทีใน Chrome ส่ง 3 request เปลี่ยนเป็นถามสถานะล่าสุดจาก TanStack Query แล้วส่งครั้งเดียว มี test ที่ fail กับโค้ดเดิม |
| 🟡 7 ตัวกันของ Logout | แก้แล้ว | เพิ่ม test และลบโค้ดแล้วเห็น fail |
| 🟡 7 `cancelQueries` | ตัดโค้ดออก | เพิ่ม test ของคำตอบเก่าที่มาช้าทั้งตอน login และ logout แล้วผ่านโดยไม่ต้องมีบรรทัดนี้ เพราะ library ยกเลิกให้อยู่แล้ว |

เรื่องที่รายงานพูดถึงแต่ไม่ได้จัดเป็นข้อ: ช่องเดียวมีหลายข้อความแล้วเหลือข้อความสุดท้าย จะแก้พร้อมฟอร์มในงานที่ 5 และ `<Can>` จะทำในงานที่ 4 ที่มีปุ่มตามสิทธิ์ตัวแรก
