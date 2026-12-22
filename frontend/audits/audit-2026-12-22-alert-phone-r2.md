# Audit r2: Alert "Couldn't load …" บนจอแคบ จัดกลางทั้งหมด

- วันที่: 2026-12-22
- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เห็นบทสนทนาและไม่เห็นผลรอบก่อน ใช้ prompt กลางของ `CLAUDE.md`
- ขอบเขต: `git diff HEAD -- frontend/src` ไฟล์ `src/theme/ThemeProvider.tsx` · SPEC 4.8, ข้อ "Couldn't load …" + "Try again" ใน 4.2 / 4.4 / 4.7 และข้อกำหนดร่วมในหัวข้อ 4 · `docs/design/8-mobile.svg`, `9-states.svg` (สว่างและมืด) · `docs/openapi.yaml` · กติกา Ant Design / Accessibility / หน้าจอ / Test ใน `frontend/CLAUDE.md`
- โจทย์จาก Lead (ผู้ใช้เลือกทาง "ข" หลังดูภาพรอบแรก): บนจอแคบกว่า 768 px Alert ที่มีปุ่ม Try again ให้ไอคอนอยู่เหนือหัวข้อตรงกลาง หัวข้อและคำอธิบายจัดกลาง ปุ่มอยู่ใต้ข้อความตรงกลาง ใกล้การ์ด "Couldn't load meetings" ใน 9-states · จอกว้างและ Alert ที่ไม่มีปุ่มคงเดิม
- หยุดแก้ 16:30 sha1: `aa606154` ThemeProvider.tsx
- แก้จากต้นฉบับของผู้ตรวจจุดเดียว: path เต็มของโฟลเดอร์ภาพในเครื่อง (อยู่นอก repo จึงเขียนเป็น path จาก root ไม่ได้) เปลี่ยนเป็น `<โฟลเดอร์ชั่วคราวนอก repo>`

## ผลของผู้ตรวจ (คำต่อคำ)

# Audit: Alert แจ้งโหลดไม่สำเร็จบนจอแคบ (2026-12-22)

**ขอบเขต:** `git diff HEAD -- frontend/src` เปลี่ยนแค่ `frontend/src/theme/ThemeProvider.tsx` ไม่มีไฟล์ใหม่ใน `src/` และไม่มี test ใหม่
**เทียบกับ:** `docs/SPEC.md` หัวข้อ 4.2, 4.4, 4.7, ข้อกำหนดร่วมของหัวข้อ 4 และ 4.8 · `docs/design/9-states.svg` การ์ด "Couldn't load meetings" (มีฉบับมืดใน `dark/`) · `docs/design/8-mobile.svg` ซึ่งไม่มีภาพ Alert · กติกาใน `frontend/CLAUDE.md` และ `CLAUDE.md`

## สรุป

**ไม่พบ 🔴** มี 🟡 หนึ่งข้อ คือไม่มี test กันไม่ให้พฤติกรรมนี้หายไปเงียบ ๆ

## สิ่งที่รันจริง

| คำสั่ง / การตรวจ | ผล |
|---|---|
| `npm run typecheck` | ผ่าน ไม่มี error |
| `npm run lint` | ผ่าน (`--max-warnings 0`) |
| `npx vitest run --maxWorkers=2` (ทั้งชุด รันชุดเดียว) | 41 ไฟล์ / 750 test ผ่านหมด |
| Playwright + `npm run dev:mock` ที่พอร์ต 5199 | ดูรายละเอียดด้านล่าง ปิด dev server แล้ว พอร์ต 5199 ว่าง ไม่มี chromium ค้าง |

**วิธีทดสอบด้วย Playwright:**
- สคริปต์และภาพอยู่นอก repo
- ห่อ `window.fetch` ด้วย init script ให้ GET ของ `/api/meetings`, `/api/candidates/`, `/api/users` ตอบ 500 `INTERNAL_ERROR` หรือ 503
- สั่งโหลดซ้ำด้วย event `visibilitychange` (refetch on focus) เพื่อให้ได้ Alert แบบ "คงข้อมูลเดิมไว้"
- วัดที่ความกว้าง 360, 767, 768 และ 1280 px ทั้งธีมสว่างและมืด (767 วัดเฉพาะธีมสว่าง)
- ไม่พบ error หรือ warning ใน console ในทุกรอบที่วัด

## ไล่ตาม spec และโจทย์ทีละข้อ

| # | ข้อกำหนด | ผล | หลักฐาน |
|---|---|---|---|
| 1 | ต่ำกว่า 768px: ไอคอนอยู่เหนือหัวข้อตรงกลาง | ตรง | `frontend/src/theme/ThemeProvider.tsx:33-34` (`flexDirection: 'column'`, `alignItems: 'center'`, `icon.marginInlineEnd: 0`) · วัดที่ 360px ทั้ง 3 หน้า: icon cx = 180 = กึ่งกลาง Alert, ขอบล่างไอคอน 472.8 < ขอบบนข้อความ 484.8 |
| 2 | หัวข้อและคำอธิบายจัดกลาง | ตรง | `ThemeProvider.tsx:33` (`textAlign: 'center'`) · title และ description มี `text-align: center` และ cx = 180 ทั้งคู่ (หน้า Dashboard, Candidate, Team) |
| 3 | ปุ่ม Try again อยู่ใต้ข้อความตรงกลาง | ตรง | `ThemeProvider.tsx:35` (`actions.marginInlineStart: 0`) · ขอบบนปุ่ม 579.8 > ขอบล่างข้อความ 567.8, ปุ่ม cx = 180 |
| 4 | หน้าตาใกล้การ์ด "Couldn't load meetings" ใน 9-states | ตรง (โครงสร้าง) | ลำดับ ไอคอน → หัวข้อ → คำอธิบาย → ปุ่ม จัดกลางเหมือนการ์ด · ส่วนที่ยังต่าง ดูหัวข้อ "ข้อสังเกต" |
| 5 | ตั้งแต่ 768px เหมือนเดิมทุกอย่าง | ตรง | `ThemeProvider.tsx:86` ส่ง `alert={mobile ? phoneAlertConfig : undefined}` · ที่ 768 และ 1280px ทุกหน้า: inline style มีแค่ margin เดิม เช่น `margin-bottom: 12px;` · ค่าเป็นของ antd เดิมทั้งหมด: `flex-direction: row`, `align-items: flex-start`, icon margin 12px, actions margin 8px, ปุ่มสูง 30px อยู่ขวา · ที่ ConfigProvider ของ antd 6.7.4 การส่ง `alert: undefined` ให้ผลเท่ากับไม่ส่ง และใน `src/` ไม่มี ConfigProvider ซ้อนตัวอื่น |
| 6 | เส้นแบ่งที่ 768 ตาม SPEC 4.8 | ตรง | `useIsMobile` = `(max-width: 767.98px)` (`frontend/src/theme/useMediaQuery.ts`) · วัดได้ว่า 767px เป็น column และ 768px เป็น row · ย่อขยายหน้าจอขณะ Alert แสดงอยู่ (360 → 1280 → 360) ได้ column → row → column และที่ 1280 ไม่มี style ของมือถือค้าง |
| 7 | Alert ที่ไม่มีปุ่มต้องไม่เปลี่ยน | ตรง | `ThemeProvider.tsx:31` คืน `{}` เมื่อไม่มี `props.action` · Alert "Waking up…" ทั้ง 3 หน้าทุกความกว้างยังเป็น `row` / `start` · Alert error ตอน login ที่ 360px ยังเป็น `row`, `text-align: start` และ inline style มีแค่ `margin-bottom: 16px;` · ใน `src/` มี Alert ที่ใส่ `action` แค่ 3 จุดตามโจทย์ (`CandidatePage.tsx:57`, `DashboardPage.tsx:134`, `TeamPage.tsx:72`) ส่วน `PageStatus`, `NoMeetings`, `NotFoundPage` และ `CrashPage` ใช้ `StateCard` ซึ่งไม่ใช่ Alert จึงไม่ถูกกระทบ |
| 8 | ไม่มีเลื่อนแนวนอน (SPEC 4.8) | ตรง | `scrollWidth` = `clientWidth` (360/360, 767/767) ทุกหน้า ทั้งสองธีม |
| 9 | ปุ่มบนมือถือสูงอย่างน้อย 44px (SPEC 4.8) | ตรง | ปุ่ม `size="small"` วัดได้ 44px ที่ 360 และ 767 (`controlHeightSM: 44` ใน `frontend/src/theme/tokens.ts`) |
| 10 | Try again แล้วล้มซ้ำ focus ต้องกลับมาที่ปุ่ม (ข้อกำหนดร่วม) | ตรง | ทั้ง 3 หน้า ทุกความกว้าง ทั้งสองธีม: focus ที่ปุ่มแล้วกด Enter ขณะยังล้มอยู่ ระหว่างรอ `activeElement` คือปุ่มที่ขึ้น `ant-btn-loading` หลังล้มยังเป็นปุ่ม "Try again" และ layout ยังเป็น column · ถ้าโหลดสำเร็จ focus ไปที่หัวข้อของหน้า (H3 "Upcoming Meetings" / "Hiro" / "Team") ตรง spec · diff ไม่ได้แตะ `useTryAgain` และลำดับ DOM (ไอคอน, ข้อความ, ปุ่ม) เหมือนเดิม จึงไม่กระทบลำดับ Tab |
| 11 | ข้อความ "Couldn't load meetings" / "Couldn't load the candidate" / "Couldn't load the team" + "Try again" (4.2 / 4.4 / 4.7) | ตรง (ไม่เปลี่ยน) | diff ไม่แตะข้อความ เห็นข้อความถูกต้องในภาพที่ถ่าย |
| 12 | ธีมมืด | ตรง | ไม่มีการเปลี่ยนสี ภาพ dark-360 ของหน้า Candidate ไม่มีอะไรผิดปกติ |
| 13 | กติกา Ant Design: ตั้งผ่าน ConfigProvider ที่เดียว ไม่ทับ `.ant-*` ไม่ใส่รหัสสี | ตรง | ใช้ semantic `styles` ของ `alert` ใน `ConfigProvider` (`ThemeProvider.tsx:29-38, 86`) ไม่มี CSS ทับ class และไม่มีรหัสสี |
| 14 | ไม่แยก component มือถือกับ desktop (4.8 / `frontend/CLAUDE.md`) | ตรง | ใช้ Alert ตัวเดิม เปลี่ยนแค่ style ตาม breakpoint `md` |
| 15 | `any`, comment เป็นภาษาอังกฤษ, ไม่มี path เต็มของเครื่อง | ตรง | type ใช้ `ConfigProviderProps['alert']` และ comment บรรทัด 26-28 เป็นอังกฤษ |
| 16 | Test ของงาน layout/responsive (`CLAUDE.md`: ตรวจหลังทำด้วย Playwright) | ตรวจไม่ได้ว่าผู้เขียนตรวจแล้ว | ไม่มีหลักฐานใน diff และใน repo ไม่มี test ใดครอบพฤติกรรมนี้ ดู 🟡-1 |

## ปัญหาที่พบ

### 🔴 ต้องแก้

ไม่พบ

### 🟡 ควรปรับ

**🟡-1 ไม่มี test กันพฤติกรรมนี้ถอยหลัง**
- ไม่มี test ครอบ ทั้งใน `frontend/tests/theme/ThemeProvider.test.tsx` และ `frontend/e2e/layout.spec.ts` (ไม่มีคำว่า alert, "Try again" หรือ "Couldn't" เลย)
- ทดลองแล้ว: test ทั้ง 750 ข้อผ่าน ทั้งที่มีโค้ดนี้อยู่ จึงยังไม่มี test ที่พิสูจน์ว่ามันทำงาน
- **กรณีที่ทำให้พัง:**
  - อัปเกรด antd แล้วรูปแบบ `styles: ({ props }) => …` ของ ConfigProvider เปลี่ยน (ฟีเจอร์นี้เพิ่งมีใน 6.x) เช่น `props` เปลี่ยนชื่อหรือไม่ได้ส่ง `action` มา
  - มีคน refactor `ThemeProvider` แล้วตัด prop `alert` ทิ้ง
  - ทั้งสองกรณี Alert บนมือถือจะกลับไปเป็นแถวเดิมเงียบ ๆ โดย test ทั้งชุดยังผ่าน
- **ทางเลือกที่ต้นทุนต่ำ:**
  - เพิ่ม component test ที่ใช้ `stubDevice({ mobile: true })` ที่มีอยู่แล้ว ใส่ Alert ที่มี `action` หนึ่งตัวและไม่มีอีกหนึ่งตัว
  - ตรวจ inline style: มี `action` ต้องเป็น `flex-direction: column` ส่วนที่ไม่มี และที่ `mobile: false` ต้องไม่มี
  - หรือเพิ่มการวัดใน `frontend/e2e/layout.spec.ts`

### ข้อสังเกต (ไม่ใช่ข้อบกพร่อง)

เทียบกับการ์ด 9-states แล้วโครงสร้างเหมือนกัน แต่รายละเอียดยังต่างเพราะเป็น Alert type warning ของ antd ซึ่งเหมาะกับกรณี "คงรายการเดิมไว้":
- หัวข้อเป็นตัวปกติ 18px (การ์ดใช้ 600 / 17px)
- คำอธิบายใช้สีตัวอักษรหลัก 16px (การ์ดใช้สีรอง 14px)
- ไอคอน 24px (การ์ด 34px)
- พื้นหลังเหลือง warning (การ์ดพื้นขาว ไอคอนแดง)

ทั้งหมดนี้ตรงกับ Alert ตัวเดียวกันบน desktop ถ้าจะทำให้เหมือนการ์ดมากกว่านี้ ต้องให้ผู้ใช้ตัดสิน เพราะจะทำให้บนมือถือกับ desktop หน้าตาต่างกันมากขึ้น

ที่ 360px คำอธิบาย "Something went wrong. Please try again." ตัดบรรทัดเหลือคำว่า "again." บรรทัดเดียว ดูได้ปกติ แค่บันทึกไว้

## ภาพที่ใช้ตรวจ (อยู่นอก repo)

ภาพทั้งหมดอยู่ใน `<โฟลเดอร์ชั่วคราวนอก repo>\shots\` ได้แก่:
- `light-360-dashboard-page.png`
- `dark-360-candidate-page.png`
- `light-768-team-page.png`
- `light-360-waking.png`
- `login-error-360.png`
- `design-light-card.png`
- ค่าที่วัดทั้งหมดอยู่ใน `results.json` ในโฟลเดอร์เดียวกัน

## การจัดการ

| ข้อ | ผล | เหตุผล |
|---|---|---|
| 🔴 | ไม่มี | ผู้ตรวจไม่พบ 🔴 |
| 🟡-1 ไม่มี test กันพฤติกรรมนี้ถอยหลัง | **ไม่แก้ จดเป็นข้อจำกัด** | กติกาจนส่งงานที่ผู้ใช้ตกลง (ผ่าน Lead) ให้จด 🟡 เป็นข้อจำกัดโดยไม่แก้ · ตาม `CLAUDE.md` งานจัดวางให้ตรวจหลังทำด้วย Playwright ซึ่งทำแล้ว (Chromium + dev:mock ที่ 360, 767, 768 และ 1280 px ทั้งสองธีม เทียบกับก่อนแก้และรอบแรก) · ถ้า Lead ต้องการ test แบบที่ผู้ตรวจเสนอ ใช้เวลาราว 15 นาที |
| ข้อสังเกต: รายละเอียดต่างจากการ์ด 9-states (น้ำหนักหัวข้อ, ขนาดและสีคำอธิบาย, ขนาดไอคอน, พื้นหลัง warning) | ไม่แก้ ส่งให้ผู้ใช้ตัดสินผ่าน Lead | ผู้ตรวจระบุว่าไม่ใช่ข้อบกพร่อง และเป็นค่าเดิมของ Alert ตัวเดียวกันบน desktop · การทำให้เหมือนการ์ดมากขึ้นเกินสิ่งที่ผู้ใช้เลือก และทำให้มือถือกับ desktop ต่างกันมากขึ้น |
| ข้อสังเกต: คำอธิบายที่ 360 px ตัดบรรทัดเหลือคำเดียว | ไม่ต้องทำอะไร | ผู้ตรวจระบุว่าดูได้ปกติ · ข้อความมาจาก `error.code` ตาม SPEC จึงไม่ปรับให้พอดีบรรทัด |
