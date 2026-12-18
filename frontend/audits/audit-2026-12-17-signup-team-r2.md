# Audit: Sign Up, Team, Login, Team menu (งานที่ 7) รอบ 2

ผู้ตรวจ: subagent ใหม่ (general-purpose) ไม่เคยเห็นบทสนทนาและผลรอบก่อน · วันที่ 2026-12-18
ส่งให้: prompt และขอบเขตเดียวกับรอบ 1 เพิ่มให้ใส่ timeout ทุกคำสั่ง (ผู้ตรวจรอบ 2 ตัวแรกค้างทั้งคืนเพราะเครื่องหลับ ยังไม่ได้เขียนรายงาน จึงหยุดแล้วเปิดตัวนี้แทน)

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ Sign Up, Team, Login และแถบเมนู เทียบ SPEC

ไม่พบ 🔴 ที่ต้องแก้ พบ 🟡 สองข้อ ทั้งสองเป็นเรื่อง accessibility และ focus

**คำสั่งที่รัน (ในโฟลเดอร์ frontend)**
- `npm run typecheck` ผ่าน (exit 0)
- `npm run lint` ผ่าน (exit 0, warning เป็น 0)
- `npx vitest run --maxWorkers=2` กับไฟล์ test ที่เกี่ยวข้อง 5 ไฟล์ (SignUpPage, TeamPage, rules, LoginPage, session) ผ่าน 93/93
- `npx vitest run --maxWorkers=2` ทั้งชุด ผ่าน 27 ไฟล์ 477 test
- ไม่มีคำสั่งไหนค้าง และไม่ได้เปิด browser จริง

### ไล่ spec ทีละข้อ

**หัวข้อ 3: route และ flow**
- `/signup` เปิดได้โดยไม่ต้อง login: **ตรง** (routes.tsx:20)
- `/team` เปิดได้เฉพาะผู้มี `user:manage` ส่วน Interviewer ถูกส่งไป `/`: **ตรง** (routes.tsx:37-40, RequirePermission.tsx:7, test TeamPage.test.tsx:72-75)
- ลงทะเบียนแล้วแสดง "Waiting for approval" โดยไม่ login ให้: **ตรง** (SignUpPage.tsx:43,72-74,168-187, test :72-88 ตรวจว่า `db.sessionUserId` เป็น null)
- เมนู Team แสดงจำนวนผู้รอ และ Approve ใช้ role เริ่มต้นเป็น Interviewer หรือเลือก Reject: **ตรง** (AppHeader.tsx:49-63, TeamPage.tsx:110,141,147-152)

**หัวข้อ 4: ข้อกำหนดร่วม**
- ปุ่มสลับธีมอยู่มุมขวาบนของ Sign Up (ใช้ StandalonePage): **ตรง** (SignUpPage.tsx:50)
- ผู้ที่ login อยู่แล้วเปิด `/signup` ถูกส่งไป `/`: **ตรง** (SignUpPage.tsx:42, test :65-70)
- มีสถานะกำลังโหลด และ error ที่มีปุ่ม Try again: **ตรง** (TeamPage.tsx:50, SignUpPage.tsx:33-41, test TeamPage :326-342)
- แสดงข้อความเมื่อสำเร็จ และกดซ้ำระหว่างส่งไม่ได้: **ตรง** (queries.ts:45, TeamPage.tsx:116, SignUpPage.tsx:70,153, ConfirmDialog)
- เตือนก่อนออกจากหน้าที่มีข้อมูลค้าง: **ตรง** (SignUpPage.tsx:101,163) และไม่เตือนหลังลงทะเบียนสำเร็จ (test :284-306)
- "Your session has expired": **ตรง** (LoginPage.tsx:62-65)

**4.1 Login**
- "Incorrect email or password" และแจ้งสถานะ ACCOUNT_PENDING / ACCOUNT_DISABLED ตามจริง: **ตรง** (errors.ts mapping, LoginPage.tsx:48,60-61)
- มีลิงก์ "No account? Sign up" ตาม wireframe: **ตรง** (LoginPage.tsx:86-88)
- ช่องอีเมลใช้กติกาเดียวกับ Sign Up: **ตรง** (LoginPage.tsx:72)

**4.5 Dialog Reject / Disable**
- หัวข้อ ข้อความ และปุ่ม "Keep Request/Reject" กับ "Keep Account/Disable" ตรงตามตารางทุกคำ: **ตรง** (TeamPage.tsx:201-214)
- ใช้ ConfirmDialog ตัวเดียวกับ Cancel Meeting: **ตรง** (MeetingDialogs.tsx:27, test :186-224)

**4.6 Sign Up**
- กติการหัสผ่านตรงกับ pattern ใน `openapi.yaml` และ `PASSWORD_PATTERN` ของ backend: **ตรง** (rules.ts:18-25)
- รายการเงื่อนไขอยู่ใต้ช่อง มีเครื่องหมาย "Met" / "Not met" ไม่ใช้สีอย่างเดียว และผูกกับช่องผ่าน aria-describedby ของ antd: **ตรง** (PasswordRules.tsx:10-24, SignUpPage.tsx:128)
- "This password is too easy to guess" แสดงจาก `details` ของ API ใต้ช่องรหัสผ่าน: **ตรง** (SignUpPage.tsx:78-80, backend fields.ts:38)
- วางข้อความจาก password manager ได้: **ตรง** (ไม่มีการบล็อก paste, test :207-218)
- Confirm Password ตรวจที่ frontend เท่านั้นและไม่ถูกส่งไป API: **ตรง** (SignUpPage.tsx:72,132-149, test :79 ตรวจ body ทั้งก้อน)
- มีปุ่ม Show / Hide ทุกช่องรหัสผ่าน: **ตรง** (PasswordInput `what`, test :220-229)
- อีเมลซ้ำแจ้งที่ช่อง Email: **ตรง** (SignUpPage.tsx:77)
- ตัวอักษรที่ไม่อนุญาตแจ้งทันที และ "Meet every rule below" แจ้งเมื่อกดส่ง: **ตรง** (SignUpPage.tsx:122-126)
- ข้อความเมื่อเว้นว่าง 5 ข้อความถูกต้อง: **ตรง** (:109,121,139, rules.ts:12-14)
- regex อีเมลตรงกับ regex ของ zod 4.6.7 ที่ backend ใช้: **ตรง** (เทียบกับ node_modules/zod/v4/core/regexes.js:34)
- ลงทะเบียนสำเร็จแล้วแสดง "Waiting for approval" ใน path เดิม มีปุ่ม Back to Login และเปิดใหม่ได้ฟอร์มว่าง: **ตรง** (:31,43,168-187)

**4.7 Team**
- แบ่งเป็นรายการรออนุมัติกับรายชื่อสมาชิก: **ตรง** (TeamPage.tsx:56-75)
- บัญชีของตนเองไม่มีปุ่มหรือช่องเปลี่ยนค่า: **ตรง** (:129-131)
- ผู้ถูก Reject กลายเป็น `DISABLED` ย้ายไปรายชื่อสมาชิก และ Enable ได้ภายหลัง: **ตรง** (labels.ts:28-30, TeamPage.tsx:57-58,154-157)
- เมนูแสดง "Team (n)" หรือ "Team" และ screen reader อ่านเป็น "Team, n waiting for approval": **ตรง** (AppHeader.tsx:53-61)
- จำนวนในเมนูอัปเดตเมื่อเปลี่ยนหน้า เมื่อกลับมาที่แท็บ และหลังแก้ไขบัญชี โดยไม่โหลดซ้ำเป็นระยะ: **ตรง** (queries.ts:24-35,44-51, queryClient ใช้ refetchOnWindowFocus ค่าเริ่มต้น)
- หัวข้อ "Waiting for approval (n)" แสดงเสมอ และมีข้อความเมื่อว่าง: **ตรง** (:61-68)
- role ของผู้รออนุมัติส่งไปพร้อม Approve ส่วน role ของสมาชิกบันทึกทันทีเมื่อเลือก: **ตรง** (:141,147)
- ข้อความเมื่อสำเร็จครบ 5 ข้อความ: **ตรง** (labels.ts:11-17)

**4.8 Responsive**
- บนมือถือ Role และปุ่มอยู่ใต้ชื่อกับอีเมล: **ตรง** ตามโค้ด (TeamPage.tsx:132,143,147-159,176)
- breakpoint 768px: **ตรง** (useMediaQuery.ts:16)
- ปุ่มสูง 44px และตัวอักษรในช่อง 16px บนมือถือ: **ตรง** (tokens.ts:124-126)
- ชื่อยาวตัดบรรทัด: **ตรง** (TeamPage.tsx:179,189)
- ไม่มีการเลื่อนแนวนอนที่ 360 / 768 / 1280px รวมถึงแถบเมนูที่ 768px หลังเพิ่ม "Team (n)": **ตรวจไม่ได้** เพราะไม่ได้เปิด browser แต่ชื่อแอปและชื่อผู้ใช้ในเมนูตัดด้วย ellipsis และมี minWidth 0 (AppHeader.tsx:105-110,126-130)

**หัวข้อ 5**
- R10: login ได้ 403 แสดงสถานะบัญชีตามจริงแบบ warning: **ตรง** (LoginPage.tsx:48,61)
- R11: ซ่อนการควบคุมบัญชีตนเอง และแปล 409 `CANNOT_CHANGE_SELF` เป็นข้อความของแอปเอง ไม่แสดงข้อความดิบ: **ตรง** (test :117-123,314-323)

**หัวข้อ 8 / `openapi.yaml`**
- POST `/auth/register` ส่งเฉพาะ `{name, email, password}` และจัดการ 400 `details`, 409 `EMAIL_TAKEN`, 429, 500 ครบ: **ตรง**
- PATCH `/users/{id}`: Approve/Enable ส่ง `ACTIVE`, Reject/Disable ส่ง `DISABLED`, เปลี่ยน role ส่ง `{role}`: **ตรง** (labels.ts:20-31)
- type ทั้งหมดมาจาก `api/types`, ไม่มีการเทียบชื่อ role, ไม่ใช้ `any`, ไม่ใส่รหัสสีในหน้าจอ: **ตรง**

**Timezone**
- วันที่ "Signed up" แปลงผ่าน `formatDay` ใน `src/lib` ตาม timezone ของ browser และ test ตั้ง TZ ตายตัว (vite.config.ts:6) โดยทดสอบกรณีคร่อมวัน UTC→Bangkok: **ตรง**
- หน้านี้แสดงแค่วันที่ ไม่มีชื่อ timezone ซึ่งตรงกับ wireframe จึงไม่นับเป็นปัญหา

### 🔴 ต้องแก้
ไม่พบ

### 🟡 ควรปรับ

**1. Sign Up: กด Sign Up แล้วมี error ผู้ใช้ screen reader และผู้ใช้มือถืออาจไม่รู้ตัว**
- ฟอร์มไม่ได้ตั้ง `scrollToFirstError` และไม่ย้าย focus ไปช่องที่ผิด (SignUpPage.tsx:97-108)
- error ใต้ช่องของ antd 6 ไม่ใช่ live region (node_modules/antd/es/form/ErrorList.js:98-108 ไม่มี role)
- เมื่อ error มาจากช่องใดช่องหนึ่ง Alert ด้านบนถูกซ่อน (SignUpPage.tsx:85,93)
- กรณีที่พัง:
  - อีเมลซ้ำ (`EMAIL_TAKEN`) หรือ "This password is too easy to guess" จาก API: ผู้ใช้ screen reader กด Sign Up แล้วไม่ได้ยินอะไรเลย ปุ่มแค่หยุดหมุน
  - บนมือถือที่คีย์บอร์ดเปิดอยู่ ช่อง Name หรือ Email ที่ผิดอาจอยู่นอกจอ
- โค้ดส่วนอื่นของโปรเจกต์จัดการเรื่องนี้แล้ว: MeetingForm.tsx:51,126-133,174 ใช้ `scrollToFirstError` พร้อม `focus: true`

**2. หน้า Team: focus อาจกระโดดไปที่แถวบัญชีเองในภายหลัง**
- `used.current` จะถูกล้างเฉพาะตอนที่ TeamPage render ใหม่หลัง mutation จบ (TeamPage.tsx:32-37)
- กรณีที่พัง:
  - เปิด Team จากเมนูขณะที่ข้อมูลอยู่ใน cache แล้ว แล้วเปลี่ยน role ของ Dan (สำเร็จหรือล้มเหลวก็ได้)
  - refetch ได้ข้อมูลเหมือนเดิม TeamPage จึงไม่ render ใหม่ (ไม่ได้ track `isFetching`) และ `used.current` ยังค้างเป็น Dan
  - ต่อมาผู้ใช้คลิกพื้นที่ว่างจน focus อยู่ที่ body แล้วกลับมาที่แท็บซึ่งมีข้อมูลเปลี่ยน
  - effect จะ focus แถวของ Dan และเลื่อนหน้าไปที่แถวนั้นเอง
- ผลกระทบต่ำ เกิดได้ไม่บ่อย

### คุณภาพของ test
ไม่พบ test ที่ไม่ได้พิสูจน์อะไรจริง มีข้อสังเกตเล็กน้อย:
- rules.test.ts ตรวจเพียงว่า `transform(undefined)` ไม่ throw ส่วนความตรงกันของ regex อีเมลกับ backend พิสูจน์ผ่านตัวอย่างแค่ 2 กรณี (`nina!@example.com`, `nina@example`)
- "is not asked for again and again" (TeamPage.test.tsx:364-378) รอแค่ 1.5 วินาที แล้วตรวจ `refetchInterval` จึงจับการโหลดซ้ำที่ทำด้วย `setInterval` เองใน effect ไม่ได้
- ยังไม่มี test เรื่อง layout มือถือของหน้า Team ตาม CLAUDE.md ข้อนี้ทำหลังโค้ดด้วย Playwright

### ยังไม่ได้ตรวจ
- การแสดงผลจริงที่ 360 / 768 / 1280px
- contrast ตามจริงทั้งสองธีม (ดูจาก palette ในโค้ดแล้ว `colorSuccess` #15803D บนพื้นขาวราว 5:1)
- console error ใน browser

## การจัดการ

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| 🟡1 Sign Up ไม่พา focus ไปช่องที่ผิด | แก้แล้ว | `SignUpPage.tsx`: `scrollToFirstError={intoView}` (`block: 'center', focus: true` แบบเดียวกับ MeetingForm) และหลัง API ตอบ error ของช่อง พาไปช่องแรกตามลำดับฟอร์ม · test เพิ่มการตรวจ focus ใน 3 ข้อเดิม (ส่งฟอร์มว่าง → Name, EMAIL_TAKEN → Email, too easy → Password) เห็น fail ก่อนแก้ · เอาแต่ละครึ่งของการแก้ออก test จับได้ทั้งสองครึ่ง · smoke Chrome 6 แบบ: focus อยู่ที่ช่องและอยู่ในจอ |
| 🟡2 Team: focus กระโดดไปแถวที่เคยแก้ในภายหลัง | แก้แล้ว | เกิดจริงเมื่อเปิด Team จากเมนู (ข้อมูลอยู่ใน cache) แล้วการบันทึกล้มเหลวทันที: pending→error จบก่อนหน้าได้ render ใหม่ จึงไม่ได้ล้างแถวที่จำไว้ · `TeamPage.tsx` ใช้ `useMutationState` ดู id และสถานะของทุกการบันทึกบัญชี หน้าจึง render ใหม่เมื่อการบันทึกจบเสมอ (ลอง `useIsMutating` ก่อน แต่ไม่พอเพราะนับได้ 0 ทั้งก่อนและหลัง) · test ใหม่ "does not take the keyboard to the account later on, after a change that fails at once" เห็น fail ก่อนแก้ · กรณีบันทึกสำเร็จ test ผ่านทั้งที่ไม่มีการแก้ (มี render หลังจบอยู่แล้ว) จึงไม่เก็บไว้ |
| ข้อสังเกต: regex อีเมลมีตัวอย่าง 2 กรณี | ไม่แก้ | regex คัดลอกจาก zod 4.6.7 ทั้งตัว ตัวอย่างใน test ครอบกรณีที่ต่างจาก pattern เดิม (`!` ก่อน `@`, ไม่มีจุดหลัง `@`) |
| ข้อสังเกต: test "not asked for again and again" จับ `setInterval` เองไม่ได้ | ไม่แก้ | test รอ 1.5 วินาทีและนับคำขอด้วย ถ้ามีการโหลดซ้ำที่เร็วกว่านั้นจะเห็น ส่วนที่ช้ากว่านั้นไม่มีในโค้ด |
| ข้อสังเกต: ไม่มี test layout มือถือ | ไม่แก้ | ตาม CLAUDE.md ตรวจหลังทำด้วย Playwright: smoke ที่ 360/768/1280 สองธีม ไม่มีการเลื่อนแนวนอน |

หลังแก้: typecheck, lint ผ่าน · test 27 ไฟล์ 478 ข้อผ่าน · build ผ่าน ไม่มี mock ใน dist · smoke Chrome ผ่าน ไม่มี error ใน console
ไม่มี 🔴 ทั้งรอบ 1 และรอบ 2 จึงไม่เปิดรอบ 3
