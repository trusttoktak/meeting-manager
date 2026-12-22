# Audit r2: แก้ CI สองจุด และชื่อปุ่มหลังถูกปฏิเสธ

- วันที่: 2026-12-22
- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เห็นบทสนทนาและไม่ใช่ผู้ตรวจรอบแรก ใช้ prompt กลางของ `CLAUDE.md`
- ขอบเขต: `git diff -- frontend` (เทียบ `1053723`) ไฟล์ `src/theme/ThemeProvider.tsx`, `e2e/support/loading.ts`, `e2e/support/self-check.ts`, `tests/auth-steps.ts`, `tests/pages/LoginPage.test.tsx`, `tests/pages/SignUpPage.test.tsx`, `tests/pages/NewMeetingPage.test.tsx` · SPEC 4, 4.1, 4.3, 4.6, 10, `docs/openapi.yaml` และกติกา Test / Ant Design / Accessibility / E2E ใน `CLAUDE.md` กับ `frontend/CLAUDE.md`
- โจทย์จาก Lead:
  1. CI ล้มที่ `NewMeetingPage.test.tsx:533` ด้วย `pointer-events: none` ตอนกด Leave
  2. E2E-1 ขั้น 3 ล้มด้วย "The page was still loading after 15 s: a turning icon"
  3. (จาก 🔴1 ของรอบแรก ผู้ใช้เลือกแก้ที่ ConfigProvider) ปุ่มที่ได้คำตอบเร็วต้องไม่มีไอคอน loading ค้าง และชื่อต้องกลับเป็น "Login" / "Sign Up"
- หยุดแก้ 11:13 sha1: `acb08d1d` ThemeProvider.tsx, `b066dea1` loading.ts, `9f47e05b` self-check.ts, `926e19d1` auth-steps.ts, `0ff3043c` LoginPage.test.tsx, `28187660` SignUpPage.test.tsx, `377a11c7` NewMeetingPage.test.tsx
- รอบแรก: `audit-2026-12-22-ci-fixes.md`

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ: CI fixes (frontend) เทียบ SPEC 4, 4.1, 4.3, 4.6, 10 และกติกาใน CLAUDE.md

**สรุป:** ไม่พบ 🔴 พบ 🟡 1 ข้อ ทั้งสามงานแก้ตรงจุด และผมยืนยันได้ว่าโค้ดเดิมพังจริงด้วยการรันซ้ำทั้งใน jsdom และใน Chromium

### สิ่งที่รันจริง
- `npm run typecheck`: ผ่าน
- `npm run lint`: ผ่าน (0 warning)
- `npx vitest run --maxWorkers=2` ทั้งชุด: ผ่านทั้ง 41 ไฟล์ 750 test (248 s) · รันแยก `tests/pages/NewMeetingPage.test.tsx` ผ่าน 84 test · `LoginPage` กับ `SignUpPage` ผ่าน 51 test
- ในสำเนานอก repo:
  - เอา `src/theme/ThemeProvider.tsx` ของ HEAD กลับมาใช้ แล้วรัน `LoginPage` กับ `SignUpPage` ได้ 2 failed / 49 passed เฉพาะ test ใหม่สองตัวที่ล้ม และล้มตรงเหตุ คือ `Unable to find an accessible element with the role "button" and name "Login"` และแบบเดียวกันกับ `"Sign Up"`
  - test ชั่วคราวที่เดินตามขั้นของ test R12 ฉบับ HEAD แต่ให้คำตอบ `/api/candidates/:id` ช้า 300 ms ล้มด้วยข้อความเดียวกับ CI ทุกตัวอักษร: `Unable to perform pointer interaction as the element has pointer-events: none: BUTTON(label=Leave)` ส่วนขั้นเดียวกันที่เติม `noDialog()` หลังกด Stay ผ่าน
- Playwright กับ Chromium headless shell 1243 (หน้าที่สร้างเอง และ `dev:mock` ที่ port 5199 ซึ่งหยุดแล้ว):
  - `missedLoading()` จาก `frontend/e2e/support/self-check.ts` ของ working tree คืน `[]` (15.5 s)
  - Login ที่ถูกปฏิเสธเร็ว (ครอบ `fetch` ให้ตอบ 403 ภายใน 0–400 ms รวม 33 ครั้ง):
    - ThemeProvider ของ HEAD: ไอคอนค้าง 3/33 ครั้ง (หน่วง 0 ms สองครั้ง และ 10 ms หนึ่งครั้ง) เป็น span `ant-btn-icon ant-btn-loading-icon ant-btn-loading-icon-motion-leave ant-btn-loading-icon-motion-leave-active` เหมือนใน trace ของ CI ครั้งที่ค้างนั้นปุ่มไม่มีชื่อ "Login" ตรงตัว `loadingOnPage` ของ HEAD รายงาน "a turning icon" แต่ของใหม่ไม่รายงานอะไร
    - ThemeProvider ใหม่: ไม่ค้างเลย 0/33 และปุ่มชื่อ "Login" ตรงตัวทุกครั้ง
  - ระหว่างรอ 1.5 s ด้วยธีมใหม่ (ที่ 360px ทั้งธีมสว่างและมืด): ไอคอนอยู่ใน `span.ant-btn-icon` ขนาด 16×16 และมองเห็นในภาพ `loadingOnPage` ใหม่จับได้เป็น "a turning icon" พอได้คำตอบแล้วคืน `[]`

### ไล่ตามงานและ spec

**งาน 1: test R12 ใน NewMeetingPage**: ตรง
- สาเหตุ: dialog เก่าที่กำลังปิดยังอยู่ใน DOM เพราะ jsdom ไม่จบ animation เอง `findByRole('dialog', …)` จึงคืน dialog ตัวนั้นทันที และ antd ตั้ง `.ant-modal.ant-zoom-leave .ant-modal-container { pointer-events: none }` ไว้ (`frontend/node_modules/antd/es/modal/style/index.js:30-32`) ผมทำให้เกิดซ้ำได้ตามที่เขียนไว้ข้างบน
- ไม่ใช่บั๊กของแอป: เมื่อ `open` กลับเป็น true ระหว่างปิด rc-motion จะเปลี่ยนไปเป็น enter อันนี้ตรวจจากโค้ดเท่านั้น ไม่ได้ลองใน browser
- วิธีแก้: `frontend/tests/pages/NewMeetingPage.test.tsx:527` เพิ่ม `await noDialog()` (ตัวช่วยเดิมใน `frontend/tests/candidate-steps.ts:70`) ซึ่งรอจน dialog หายไป ไม่ใช่ retry ไม่มี skip และไม่ลบ assertion
- บรรทัด 533–541 เพิ่ม `holdCandidates()` กับ assertion ใหม่ว่ายังไม่ถามระหว่างโหลดซ้ำ ข้อนี้ตรวจมากขึ้น ไม่ได้ลดลง
- test อื่นที่เปิด dialog เดิมซ้ำหลังปิด:
  - `NewMeetingPage.test.tsx:1072` แก้ด้วยวิธีเดียวกันแล้ว
  - ที่ทำอยู่แล้วก่อนหน้านี้: `CandidatePage.dialogs.test.tsx:259-264` และ `:397-398`, ชุดยืนยันใน `TeamPage.test.tsx` และเมนูใน `AppHeader.test.tsx` (รอให้หายด้วย `waitFor`)
  - `SignUpPage.test.tsx:320` ไม่ได้เปิด dialog ซ้ำ จึงไม่ต้องแก้
  - ไม่พบ test อื่นที่เข้าข่าย

**งาน 2: `loadingOnPage` ใน `frontend/e2e/support/loading.ts:31-37`**: ตรง
- ตัวจับยังมีครบสี่ชนิด (บรรทัด 22) เวลารอไม่ถูกลด (`LOADING_TIMEOUT = 15_000` บรรทัด 8, `QUIET = 500` บรรทัด 13)
- `seen` นับเฉพาะสิ่งที่มีขนาด ไม่ใช่ opacity 0 และไม่ใช่ visibility hidden ส่วน `shown` นับกล่องที่ไม่มีขนาดตามลูกที่มองเห็นได้
- ผลวัดใน Chromium เทียบ HEAD กับของใหม่ จากหน้าที่สร้างเอง 15 แบบ:
  - เลิกนับตามที่ควร: ไอคอนแบบใน CI, scale(0), opacity 0, skeleton ใต้ opacity 0
  - ยังนับเหมือนเดิม: ไอคอนครึ่งทาง, opacity 0.05, กล่องกว้าง 0 ที่ไอคอนล้นออกมาให้เห็น, วงหมุนสูง 0 ที่จุดหมุนยังเห็น, skeleton ปกติ, ไอคอนนอกจอ, region แบบ sr-only
  - นับเพิ่มอย่างถูกต้อง: กล่อง busy แบบ `display: contents` ที่มีลูกเป็น element
- test มีทั้งสองฝั่งใน `frontend/e2e/support/self-check.ts`:
  - ต้องจับ: บรรทัด 46–55
  - มองไม่เห็นและต้องไม่จับ: `LOADED` บรรทัด 63–67 ซึ่งตรงกับ DOM ใน trace ของ CI
  - `LOADED` ล้มกับโค้ดของ HEAD (HEAD นับไอคอนตัวนั้น) จึงพิสูจน์ได้จริง ส่วนกรณีวงหมุนสูง 0 จะล้มถ้าตัดการดูลูกทิ้ง
  - test ชุดนี้รันเป็นด่านแรกของ E2E (`frontend/e2e/auth.setup.ts:20-23`) ใน `npm test` ทดสอบไม่ได้ เพราะ jsdom ไม่มี layout

**งาน 3: ConfigProvider ใน `frontend/src/theme/ThemeProvider.tsx:24,70`**: ตรง
- `button.loadingIcon` เป็นตัวเลือกที่ antd 6.7.4 รองรับ (`ButtonConfig.loadingIcon` ใน `antd/es/config-provider/context.d.ts:213-214`)
- เมื่อตั้งค่านี้ Button จะแสดงไอคอนผ่าน `IconWrapper` โดยไม่ผ่าน CSSMotion (`antd/es/button/Button.js:263-273`) ไอคอนจึงหายพร้อมกับการรอ
- ระหว่างส่งยังกดซ้ำไม่ได้: `handleClick` ตรวจ `innerLoading` (Button.js:185) และ test เดิมเรื่องกดสองครั้งยังผ่าน
- ตั้งไว้ใน ConfigProvider ที่เดียว ไม่มี CSS ทับ `.ant-*`
- test ใหม่ `frontend/tests/pages/LoginPage.test.tsx:39-50` และ `frontend/tests/pages/SignUpPage.test.tsx:244-256` เห็นไอคอนก่อนแล้วจึงปล่อยคำตอบ ทั้งคู่ล้มกับโค้ดเดิมและผ่านกับโค้ดใหม่ ส่วนข้อความเป็นไปตาม 4.1 (R10) และ 4.6 (อีเมลซ้ำแจ้งที่ช่อง Email)
- ผลพลอยได้: ขั้น E2E "The new interviewer logs in again" ใช้ชื่อ 'Login' แบบตรงตัว (`frontend/e2e/support/users.ts:31`) ซึ่งจะพังด้วยถ้าไอคอนค้าง การแก้นี้ครอบกรณีนั้นแล้ว

**SPEC 4 ข้อกำหนดร่วม**
- "Leave without saving?" พร้อมปุ่ม Stay / Leave: ตรง (`frontend/src/components/LeaveGuard.tsx:48-58`) diff นี้ไม่ได้แตะ
- ชื่อปุ่มขึ้นต้นด้วยข้อความที่เห็น: หลังได้คำตอบชื่อกลับเป็น "Login" / "Sign Up" ตามที่วัดได้ข้างบน ระหว่างส่งชื่อเป็น "loading Login" ซึ่งเป็นพฤติกรรมของ antd และงานนี้ไม่ได้ขอให้เปลี่ยน

**SPEC 10 ภาพหลักฐาน**: ตรง ยังรอให้ตัวบอกการโหลดที่มองเห็นหายหมด และรอให้ request เงียบก่อนถ่ายภาพ ถ้าหมดเวลาขั้นนั้นจะล้ม

**ตรวจไม่ได้**: E2E ทั้งเส้นบน Compose และ CI ไม่ได้รันตามข้อห้าม

### 🔴 ต้องแก้
ไม่พบ

### 🟡 ควรปรับ
1. **`loadingOnPage` ไม่ดูข้อความที่อยู่ตรงในกล่องที่ไม่มีขนาด** (`frontend/e2e/support/loading.ts:35-36` ดูลูกด้วย `querySelectorAll('*')` ซึ่งได้แค่ element ไม่รวม text node)
   - กรณีที่พัง: ถ้าวันหลังมีกล่อง busy สูง 0 ที่ข้อความล้นออกมาให้เห็น เช่น `<div aria-busy="true" style="height:0">Loading the list</div>` HEAD นับ แต่ของใหม่ไม่นับ ซึ่งวัดแล้วจริง ภาพอาจถูกถ่ายขณะยังเห็นข้อความว่ากำลังโหลด
   - ตอนนี้ไม่มีจุดไหนในแอปเข้ากรณีนี้: `PageStatus.tsx:35` ห่อ Skeleton ไว้, `CandidateNameInput.tsx:61` ใส่ที่ input และ `DashboardPage.tsx:70,87` ห่อ element ไว้

### ถึงผู้สั่งงาน (ไม่ใช่ผลตรวจ)
- ตอนเตรียมสำเนา ผมคัดลอกไฟล์จาก working tree (`src`, `tests`, `e2e`, `public` และไฟล์ config) ทับลงในโฟลเดอร์ `fe` ที่มีอยู่แล้วใน scratchpad ของ session โดยไม่ตั้งใจ โฟลเดอร์นั้นมี junction `node_modules` ที่ไม่ใช่ของผม และผมไม่ได้ลบมัน ถ้าใครยังใช้โฟลเดอร์นั้นอยู่ ไฟล์ข้างในตอนนี้เป็นฉบับเดียวกับ working tree
- โฟลเดอร์สำเนาของผมเองลบแล้ว (ถอด junction ก่อน และ `node_modules` ของ repo ยังอยู่ครบ) port 5199 ปิดแล้ว
- `git status -- frontend` ยังเหมือนตอนเริ่ม ผมไม่ได้เขียนไฟล์ลง repo

## การจัดการ

| ข้อ | ผล | เหตุผล |
|---|---|---|
| 🔴 | ไม่มี | ผู้ตรวจไม่พบ 🔴 |
| 🟡1 กล่องที่ไม่มีขนาดไม่นับข้อความที่ล้นออกมาให้เห็น | **ไม่แก้** (Lead ตัดสิน) | ไม่มีหน้าใดในแอปเข้ากรณีนี้ ผู้ตรวจไล่ดูแล้ว ได้แก่ `PageStatus.tsx` (ห่อ Skeleton), `CandidateNameInput.tsx` (aria-busy อยู่ที่ input) และ `DashboardPage.tsx` (ห่อ element) · ใกล้วันส่งงาน |
| หมายเหตุ "ถึงผู้สั่งงาน" | ไม่ต้องทำอะไร | โฟลเดอร์ `fe` เป็นสำเนาเก่าใน scratchpad จากงานเมื่อเช้า ไม่ได้ใช้ในงานนี้และไม่อยู่ใน repo · ตรวจ `git status` และ sha1 ของทั้ง 7 ไฟล์หลังผู้ตรวจจบ ตรงกับตอนหยุดแก้ 11:13 |
