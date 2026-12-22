# Audit: แก้ CI สองจุด (test ของ Booking Form และตัวจับการโหลดของ E2E)

- วันที่: 2026-12-22
- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เห็นบทสนทนา ใช้ prompt กลางของ `CLAUDE.md`
- ขอบเขต: `git diff -- frontend/tests/pages/NewMeetingPage.test.tsx frontend/e2e/support/loading.ts frontend/e2e/support/self-check.ts` (เทียบ `1053723`) · SPEC 4, 4.3, 10, `docs/openapi.yaml` และกติกา Test / E2E ใน `CLAUDE.md` กับ `frontend/CLAUDE.md`
- โจทย์จาก Lead:
  1. CI ล้มที่ `NewMeetingPage.test.tsx:533` ด้วย `pointer-events: none` ตอนกด Leave
  2. E2E-1 ขั้น 3 ล้มด้วย "The page was still loading after 15 s: a turning icon"
- หยุดแก้ 10:20 sha1: `377a11c7` NewMeetingPage.test.tsx, `4abb4ffb` loading.ts, `5f55ce39` self-check.ts
- ผู้ตรวจคนแรกที่เปิดไว้ตรวจเฉพาะเรื่องที่ 1 ถูกหยุดก่อนรายงาน เพราะ Lead ส่งเรื่องที่ 2 มาและขอ audit รอบเดียวครอบทั้งสองเรื่อง จึงไม่มีผลของคนนั้น

## ผลของผู้ตรวจ (คำต่อคำ)

# รายงานตรวจ: แก้ CI สองจุด (test ของ Booking Form และตัวจับการโหลดของ E2E)

**ผลโดยรวม:** diff ทำตามโจทย์ทั้งสองเรื่อง แต่เจอ 🔴 1 ข้อ ข้อนี้ไม่ได้อยู่ในบรรทัดที่แก้ แต่ทำให้ E2E-1 ยังล้มได้จากเหตุเดียวกัน ส่วน 🟡 มี 1 ข้อ

---

## ไล่ spec ทีละข้อ

### งาน 1: `NewMeetingPage.test.tsx` ล้มด้วย `pointer-events: none`

| ข้อกำหนด | ผล | หลักฐาน |
|---|---|---|
| หาสาเหตุจริง | **ตรง** | หลังกด Stay ใน jsdom dialog ยังค้างอยู่ใน DOM ด้วย class `ant-zoom-leave ant-zoom-leave-active` และมี `pointer-events: none` ถ้าการตรวจ Ivy ซ้ำยังไม่ตอบ `findByRole('dialog')` ครั้งที่สองจะคืน dialog ตัวเก่าทันที ทดลองแล้ว: เอา test ฉบับ HEAD มาหน่วงคำตอบ `GET /api/candidates/:id` 300 ms ได้ error เดียวกับ CI คำต่อคำ (`BUTTON(label=Leave)`) |
| รอสถานะที่ถูก ไม่ใช่ข้ามไป | **ตรง** | `frontend/tests/pages/NewMeetingPage.test.tsx:527` เรียก `await noDialog()` ซึ่งปิด animation ที่ jsdom ไม่มี แล้วรอจน dialog หายจริง ถ้า dialog ยังเปิดอยู่ จะรอจนหมดเวลาแล้วล้ม (`frontend/tests/candidate-steps.ts:68-72`) |
| ไม่ลดสิ่งที่ test ตรวจ, ไม่ skip, ไม่ลบ assertion, ไม่เพิ่ม retry | **ตรง** | ไม่มี assertion ถูกลบ บรรทัดเลือก Ivy ที่ถูกแยกออก (`:533-535`) ยังทำแบบเดิม และมี assertion เพิ่มที่ `:534-539` ว่า dialog ต้องไม่ขึ้นระหว่างตรวจ Ivy ซ้ำ (`holdCandidates`) ซึ่งตรง SPEC 4.3 ("หากผู้สมัครถูกเปิดผลกลับแล้วก่อนผู้ใช้เลือก ให้เลือกในฟอร์มตามปกติ" จึงถามก่อนรู้ผลไม่ได้) ลองเอา `noDialog` ออกแต่คง hold ไว้ test ล้มที่ `:538` และเห็น dialog เก่าที่ค้างอยู่ จึงพิสูจน์ได้ว่าการรอนี้จำเป็นและ test จับปัญหานี้ได้แน่นอน ไม่ขึ้นกับจังหวะเวลา |
| เป็นบั๊กของแอปหรือไม่ | **ไม่ใช่** (ตรง) | `frontend/src/components/LeaveGuard.tsx:48-60` ใช้ Modal ตัวเดียวพร้อม `destroyOnHidden` ใน browser จริง ตัวที่กำลังปิดอยู่แค่ประมาณ 0.3 s และเมื่อเปิดใหม่จะสลับเป็นท่าเปิดทันที |
| test อื่นที่เปิด dialog เดิมซ้ำทันทีหลังปิด ต้องแก้แบบเดียวกัน | **ตรง** | `NewMeetingPage.test.tsx:1072` (test "asks first when something was entered") เพิ่ม `noDialog` แล้ว ส่วน `frontend/tests/pages/CandidatePage.dialogs.test.tsx:260` มีอยู่แล้ว ไล่ดูที่เหลือ (`SignUpPage.test.tsx:301-313`, `CandidatePage.dialogs.test.tsx:238-251`, `TeamPage`, `AppHeader`) ไม่มีที่ไหนเปิด dialog เดิมซ้ำหลังปิด หรือมีการรอให้ปิดอยู่แล้ว |
| SPEC 4 ข้อกำหนดร่วม: dialog "Leave without saving?" | **ตรง** | `LeaveGuard.tsx:50-59` มีหัวข้อ, ข้อความ "What you entered will be lost." และปุ่ม Stay / Leave |

### งาน 2: `loadingOnPage` นับตามที่ผู้ใช้มองเห็น

| ข้อกำหนด | ผล | หลักฐาน |
|---|---|---|
| นับตามที่มองเห็น | **ตรง** (ดู 🟡1) | `frontend/e2e/support/loading.ts:30-34` นับเฉพาะ element ที่มีขนาดมากกว่า 0 และไม่โปร่งใสหรือซ่อนอยู่ ลองใน Chromium 1243 ด้วย DOM แบบเดียวกับ trace ของ CI: ไอคอนที่ค้าง (`width: 0px; opacity: 0; transform: scale(0)`) ได้ขนาด 0×0 ไม่ถูกนับ ส่วนจังหวะ leave-start (14px, opacity 1) และปุ่มที่กำลังโหลดตามปกติถูกนับเป็น "a turning icon" |
| ยังจับ aria-busy, วงหมุน, skeleton และไอคอนที่มองเห็น | **ตรง** สำหรับทุกหน้าที่มีตอนนี้ | หน้าทดสอบ `LOADING` ทั้ง 5 หน้าใน `frontend/e2e/support/self-check.ts:41-51` ถูกจับครบ |
| ห้ามลดเวลารอ | **ตรง** | `loading.ts:8` `LOADING_TIMEOUT = 15_000` และ `:13` `QUIET = 500` ไม่เปลี่ยน |
| ห้ามตัดชนิดที่จับ | **ตรง** | `loading.ts:22-27` ยังมีครบ 4 ชนิด |
| มี test หน้าที่มีไอคอนหมุนแบบมองไม่เห็น และ test ว่าไอคอนที่มองเห็นยังถูกจับ | **ตรง** | ไอคอนมองไม่เห็นอยู่ใน `self-check.ts:53-62` (ปุ่มที่ค้างแบบ CI, โปร่งใส, ไม่มีขนาด, `visibility: hidden`) ไอคอนที่เห็นครึ่ง ๆ อยู่ใน `:46-50` ทั้งหมดรันใน `beforeAll` ของ `frontend/e2e/auth.setup.ts:20-23` ก่อนภาพแรก ผลที่รันเองใน Chromium อยู่ในตารางท้ายรายงาน |
| SPEC 10: ถ่ายภาพหลังหน้าโหลดเสร็จ ถ้ายังไม่เสร็จขั้นนั้นไม่ผ่าน | **ตรง** | `untilLoaded` และ `pictureOnceLoaded` ไม่ได้แก้ |
| ถ้าผู้ใช้มองเห็นไอคอนหมุนค้างจริง = บั๊กของแอป | **ตรง** ทางสายตา | ภาพไม่มีไอคอนให้เห็น แต่โปรแกรมอ่านหน้าจอยังได้ยิน ดู 🔴1 |

---

## ปัญหาที่พบ

### 🔴1 ไอคอนที่ค้างยังอยู่ใน accessibility tree ทำให้ E2E-1 ล้มที่ขั้นหลัง จากเหตุเดียวกัน

**หลักฐาน**
- **Trace ของ CI:** หลังได้ 403 ใน DOM ยังมี `<span role="img" aria-label="loading" class="anticon anticon-loading anticon-spin">` อยู่ใน span ที่ค้างในสถานะ `ant-btn-loading-icon-motion-leave-active` จนหมด 15 s
- **antd ไม่มีทางหลุดเอง:** `frontend/node_modules/antd/es/button/DefaultLoadingIcon.js:50-62` ไม่ตั้ง `motionDeadline` ไอคอนจะหายได้ทางเดียวคือรอ `transitionend`
- **ทำไม `transitionend` ไม่มา:** คำตอบมาใน 53 ms ตอนที่ไอคอนยังอยู่ในสถานะ enter-start (กว้าง 0, opacity 0) พอเข้า leave-active ค่าก็ยังเท่าเดิม จึงไม่มี transition และไม่มี `transitionend` ไอคอนเลยค้างตลอด
- **หน้า Login ไม่ remount ปุ่ม:** ใช้ปุ่มเดิมตลอด (`frontend/src/pages/LoginPage.tsx:79`)
- **ชื่อปุ่มเปลี่ยน:** ลองใน Chromium ด้วย DOM ที่ค้าง ได้ `button "loading Login"` และ `getByRole('button', { name: 'Login', exact: true })` ได้ 0 ปุ่ม ถ้าไอคอนหายตามปกติจะได้ 1 ปุ่ม

**กรณีที่พัง**
1. บัญชีที่ยังไม่อนุมัติ login แล้วได้ 403 เร็ว ขั้น 3 จะผ่านแล้วเพราะ diff นี้
2. Recruiter อนุมัติจากอีก context ส่วนหน้า `page` เดิมค้างอยู่ที่ `/login`
3. ขั้น "The new interviewer logs in again" (`frontend/e2e/sign-up.spec.ts:98-104`) เรียก `logIn` ซึ่งไม่โหลดหน้าใหม่เพราะยังอยู่ที่ `/login`
4. `logIn` กดปุ่มด้วยชื่อ `'Login'` แบบ `exact` (`frontend/e2e/support/users.ts:31`) จึงหาปุ่มไม่เจอและหมดเวลา
5. ผลคือ CI จะล้มที่ขั้นหลังแทนขั้น 3 จากจังหวะเดียวกัน ซึ่งขัด SPEC 10 เส้นทาง E2E แรก "ลงทะเบียน → อนุมัติ → login ได้"

**ผลต่อผู้ใช้:** ผู้ใช้โปรแกรมอ่านหน้าจอได้ยินว่าปุ่มยัง "loading" ทั้งที่ไม่ได้โหลดแล้ว `SignUpPage.tsx:161` ใช้ปุ่มแบบเดียวกัน จึงเป็นได้เหมือนกันหลัง error ที่ตอบเร็ว

**แนวแก้ (ให้ผู้แก้ตัดสิน)**
- แก้ที่แอปไม่ให้ไอคอนค้างหลังได้คำตอบ เช่น remount ปุ่มทุกครั้งที่ส่ง หรือใช้ `loading={{ delay }}` ซึ่งต้องลองยืนยันก่อน
- เพิ่มการตรวจว่าหลัง login ถูกปฏิเสธ ชื่อปุ่มกลับเป็น "Login"
- **ไม่ควร** แก้โดยคลาย locator เป็นแบบไม่ exact เพราะจะซ่อนปัญหาของผู้ใช้ AT ขัดกฎ `frontend/CLAUDE.md` ข้อ "หา element ด้วย role หรือ label เหมือนที่ผู้ใช้เห็น"

### 🟡1 วงหมุนที่ครอบเนื้อหาที่สูง 0 จะไม่ถูกนับ ทั้งที่มองเห็น และ HEAD เคยจับได้

- **โครงของ antd 6.7.4:** `.ant-spin-spinning` และ `aria-busy` อยู่ที่ root ของ Spin ซึ่งครอบ children ไว้ (`frontend/node_modules/antd/es/spin/index.js:114-135`) จุดหมุนวางแบบ absolute กลางกล่อง root จึงสูงเท่า children
- **กรณีที่พัง:** ถ้า Spin ครอบเนื้อหาที่สูง 0 กล่องที่ถูกวัดจะสูง 0 แต่จุดหมุนยังล้นออกมาให้เห็น ลองใน Chromium ได้จุดหมุน 20×20 ที่มองเห็น แต่ `loadingOnPage` คืน `[]` ทั้งชนิด spinner และ aria-busy ส่วน HEAD ใช้ `checkVisibility()` อย่างเดียวจึงยังนับได้
- **ตอนนี้ยังไม่มีหน้าไหนเจอ:**
  - `frontend/src/features/calendar/DayMeetings.tsx:44-46` คงความสูง 120px ไว้
  - `MonthCalendar.tsx:148-156` ครอบปฏิทินที่มีความสูงเสมอ
  - `ActivityList.tsx:25` ใช้ Spin เดี่ยวที่มีขนาดในตัว
- **ควรปรับ:** เมื่อ element ไม่มีขนาด ให้ดูส่วนที่แสดงจริงข้างใน (จุดหมุนหรือ section) ด้วย และเพิ่มหน้ากรณีนี้ใน `LOADING` ของ self-check

---

## สิ่งที่รันจริง (จากโฟลเดอร์ `frontend/`)

**คำสั่งของโปรเจกต์**
- `npm run typecheck` ผ่าน (exit 0)
- `npm run lint` ผ่าน (exit 0)
- `npx vitest run --maxWorkers=2 tests/pages/NewMeetingPage.test.tsx` ผ่าน 84/84 (151 s)
- `npx vitest run --maxWorkers=2 tests/e2e/support/loading.test.tsx` ผ่าน 18/18

**ทดลอง test งาน 1 ในสำเนานอก repo (ลบแล้ว)**
- test ฉบับปัจจุบัน: ผ่าน
- ฉบับปัจจุบันแต่เอา `noDialog` ออก: ล้มที่ `:538`
- ฉบับ HEAD + หน่วงการตรวจ Ivy 300 ms: ได้ error เดียวกับ CI

**ทดลองงาน 2 ใน Chromium headless shell 1243** ใช้ `setContent` และ `route` ไป host ปลอมเท่านั้น รัน `missedLoading` ของ self-check กับ `loading.ts` หลายแบบ:

| `loading.ts` ที่ใช้ | ผลของ self-check |
|---|---|
| ฉบับใหม่ + self-check ฉบับใหม่ | ไม่พลาดอะไร |
| ฉบับ HEAD + self-check ฉบับใหม่ | หน้า `LOADED` ล้มด้วย "still loading … a turning icon" (test ใหม่จับพฤติกรรมเก่าได้) |
| ตัดการวัดขนาดออก | จับได้ |
| ตัดการตรวจ opacity ออก | จับได้ |
| ตัดการตรวจ visibility ออก | จับได้ |
| ตัดมากเกินไป (opacity น้อยกว่า 1 หรือมี transform ถือว่ามองไม่เห็น) | หน้าที่เห็นไอคอนครึ่ง ๆ จับได้ |

## ตรวจไม่ได้

- ไม่ได้รัน E2E เพราะห้ามรัน จึงยืนยันจนจบจริงไม่ได้ทั้งว่า CI ผ่านขั้น 3 และว่า 🔴1 ทำให้ขั้นหลังล้ม หลักฐานของ 🔴1 มาจาก trace ของ CI, โค้ดของ antd และการทดลองกับ DOM เดียวกันเท่านั้น
- ไม่ได้รัน `npm test` ทั้งชุด รันเฉพาะสองไฟล์ที่เกี่ยวข้อง

ไม่ได้เขียนไฟล์ใดใน repo สำเนาชั่วคราวและ junction ไปยัง `node_modules` ลบแล้ว (ลบเฉพาะลิงก์ และตรวจแล้วว่า `frontend/node_modules` ยังอยู่) `git status` แสดง `docker-compose.yml` ถูกแก้ด้วย ซึ่งไม่ได้มาจากการตรวจนี้

## การจัดการ

พบ 🔴 1 ข้อที่ต้องแก้โค้ดแอป Lead สั่งไว้ว่าถ้าเจอบั๊กของแอปให้หยุดและแจ้งก่อนแก้ จึงหยุดและแจ้ง Lead (2026-12-22) · ผู้ใช้เลือกทางที่ 1 แก้ที่ ConfigProvider และให้รวมแก้ 🟡1 ด้วย · แก้แล้วหยุดแก้ 11:13 ตรวจซ้ำใน `audit-2026-12-22-ci-fixes-r2.md`

| ข้อ | ผล | เหตุผล |
|---|---|---|
| 🔴1 ไอคอนที่ค้างยังอยู่ใน accessibility tree ปุ่มจึงชื่อ "loading Login" และ `logIn` แบบ exact หาปุ่มไม่เจอ | **แก้แล้ว** (ผู้ใช้เลือกทางที่ 1 ผ่าน Lead) | ยืนยันแล้วว่าเกิดจริง: span ที่ค้างใน trace ของ CI มี `<span role="img" aria-label="loading">` ที่ไม่ได้ซ่อน · ลองใน Chromium ด้วย DOM นั้นได้ `button "loading Login"` และ exact "Login" ได้ 0 ปุ่ม เทียบกับ 1 ปุ่มเมื่อไอคอนถูกถอด · แก้: `button.loadingIcon` ใน ConfigProvider (`src/theme/ThemeProvider.tsx`) ไอคอนนี้ไม่ผ่าน CSSMotion จึงถูกถอดทันทีที่หยุดโหลด · test ใหม่ใน LoginPage.test และ SignUpPage.test กักคำตอบไว้จนเห็นไอคอน แล้วตรวจว่าปุ่มกลับเป็นชื่อ "Login" / "Sign Up" ตรงตัว ก่อนแก้ล้มทั้งสองข้อ (`Name "loading Login"`) หลังแก้ผ่าน · ลองใน Chrome ด้วย dev:mock: ไอคอนขึ้นที่ 21 ms คำตอบมาราว 43 ms แล้วไอคอนหายทันที · แก้ comment ใน `tests/auth-steps.ts` ที่บอกว่า jsdom ไม่เคยถอดไอคอน · ไม่ได้คลาย locator ใน E2E |
| 🟡1 Spin ที่ครอบเนื้อหาสูง 0 ไม่ถูกนับ | **แก้แล้ว** | กล่องที่ไม่มีขนาดนับจากส่วนข้างในที่มองเห็นได้ (`e2e/support/loading.ts`) · เพิ่มหน้าใน `LOADING` ของ self-check ที่มีวงหมุนกล่องสูง 0 แต่จุดหมุนมองเห็น ก่อนแก้ล้ม ("a page with a spinner that never stops was taken as loaded") หลังแก้ผ่าน · ใส่ svg ในไอคอนที่ค้างของหน้า `LOADED` ให้เหมือนของจริง · ถอดการดูส่วนข้างใน, ขนาด, opacity หรือ visibility ออกทีละข้อแล้ว self-check ล้มทุกครั้ง |
