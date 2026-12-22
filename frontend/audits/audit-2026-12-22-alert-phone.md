# Audit: ปุ่ม Try again ของ Alert "Couldn't load …" บนจอแคบ

- วันที่: 2026-12-22
- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เห็นบทสนทนา ใช้ prompt กลางของ `CLAUDE.md`
- ขอบเขต: `git diff -- frontend` (เทียบ `6f59bf9`) ไฟล์ `src/theme/ThemeProvider.tsx` · SPEC 4.8, ข้อ "Couldn't load …" + "Try again" ใน 4.2 / 4.4 / 4.7 และข้อกำหนดร่วมในหัวข้อ 4 · `docs/design/8-mobile.svg`, `9-states.svg` (สว่างและมืด) · `docs/openapi.yaml` · กติกา Ant Design / Accessibility / หน้าจอ / Test ใน `frontend/CLAUDE.md`
- โจทย์จาก Lead (ผู้ใช้อนุมัติ): ผู้ใช้ทดสอบเว็บจริงที่ 360 px แล้วพบว่า Alert ที่มีปุ่ม Try again บีบข้อความจนเหลือคอลัมน์แคบ จึงขอว่าบนจอแคบให้ข้อความเต็มแถว ปุ่มอยู่กลางด้านล่าง ส่วนจอกว้างคงเดิม
- หยุดแก้ 14:56 sha1: `6fdd9d2e` ThemeProvider.tsx

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ: ไม่พบ 🔴 · มี 🟡 1 ข้อ

**ขอบเขตที่ตรวจ:** `git diff -- frontend` มีไฟล์เดียวคือ `frontend/src/theme/ThemeProvider.tsx` และไม่มีไฟล์ใหม่ (ไฟล์ PDF ที่ยังไม่ได้ add ใน `docs/` อยู่นอกขอบเขต)
- `ThemeProvider.tsx:26-36` เพิ่ม `phoneAlertConfig` ซึ่งตั้ง `styles` แบบฟังก์ชัน ทำงานเฉพาะเมื่อ `props.action` เป็นค่าจริง: ตัว Alert ได้ `flexWrap: 'wrap', rowGap: 12` ส่วนกล่องปุ่ม (actions) ได้ `flexBasis: '100%'`, จัดกลางด้วย flex และ `marginInlineStart: 0`
- `ThemeProvider.tsx:84` ส่ง config นี้ให้ `ConfigProvider` เฉพาะตอน `mobile` คือ `useIsMobile()` ที่กว้างไม่เกิน 767.98px (`frontend/src/theme/useMediaQuery.ts:16`)

### ที่รันจริง
- `npm run typecheck` ผ่าน (exit 0), `npm run lint` ผ่าน (exit 0)
- vitest รันทีละชุด ใส่ `--maxWorkers=2` ทุกครั้ง ผ่านทุกชุด:

| ชุด | ผล |
|---|---|
| `tests/theme` | 23/23 |
| `tests/pages/DashboardPage.test.tsx` | 47/47 |
| `tests/pages/TeamPage.test.tsx` | 41/41 |
| `tests/pages/CandidatePage.test.tsx` | 74/74 |
| `tests/components` | 84/84 |

- **ลองใน browser จริง:** เปิด `npm run dev:mock -- --port 5199 --strictPort` แล้วใช้ Playwright ผ่านสคริปต์นอก repo กับ chrome-headless-shell ที่มีอยู่ในเครื่อง
  - login เป็น Recruiter ของ mock ให้แต่ละหน้าโหลดสำเร็จก่อน แล้วแทน `window.fetch` ให้ request ของ path นั้นล้ม (`/api/meetings`, `/api/users`, `/api/candidates/<id>`) และส่ง `visibilitychange` ให้โหลดซ้ำ
  - วัดตำแหน่งที่ 360, 768 และ 1280px ทั้งธีมสว่างและมืด รวม 18 ครั้ง และเปิดดูภาพจริง
- จบแล้วหยุด dev server (port 5199 ว่างแล้ว) และลบไฟล์ชั่วคราวของตัวเองแล้ว ไม่ได้เขียนอะไรลง repo (`git status` เหมือนตอนเริ่ม)

### ไล่ spec ทีละข้อ

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| โจทย์: จอแคบให้ข้อความกว้างเต็ม และปุ่ม Try again อยู่ล่าง ตรงกลาง | ตรง | ที่ 360px ทั้ง 3 หน้าและ 2 ธีม: ส่วนข้อความกว้าง 242px ซึ่งเต็มแถวเมื่อหักไอคอน, คำอธิบาย "We couldn't reach the server. Please try again." เหลือ 2 บรรทัด, ปุ่มอยู่ใต้ข้อความห่าง 12px และจุดกลางปุ่มตรงจุดกลาง Alert พอดี (ต่างกัน 0px) |
| โจทย์: จอกว้างคงเดิม | ตรง | ที่ 768 และ 1280px ได้ `flex-wrap: nowrap`, ปุ่มอยู่ขวาของข้อความ และ `margin-inline-start: 8px` ยังเป็นค่าเดิมของ antd เพราะ `ThemeProvider.tsx:84` ส่ง `undefined` |
| โจทย์: ทุก Alert ที่มี `action` | ตรง | grep `action=` ใน `src` เจอ Alert ที่มี action แค่ 3 ที่: `frontend/src/pages/CandidatePage.tsx:51-59`, `frontend/src/pages/DashboardPage.tsx:129-136`, `frontend/src/pages/TeamPage.tsx:66-74` ทั้งหมดได้ผลจาก config กลาง ส่วน `action` อื่นที่เจอเป็น prop ของ StateCard หรือ ConfirmDialog ไม่ใช่ Alert |
| โจทย์: ไม่แตะการ์ดเต็มหน้า (PageStatus/StateCard) | ตรง | StateCard ใช้ `Card` ไม่ใช่ Alert (`frontend/src/components/StateCard.tsx:19-29`) จึงไม่โดน config นี้ |
| โจทย์: ไม่เพิ่มพฤติกรรมอื่น | ตรง | diff แก้แค่ style; Alert ที่ไม่มี action บนมือถือไม่เปลี่ยน (ตรวจหน้า Login ที่ 360px ตอนใส่รหัสผิด ได้ `flex-wrap: nowrap` และ inline style มีแค่ `margin-bottom: 16px`) |
| 4.2 / 4.7: คงข้อมูลเดิม พร้อม "Couldn't load …" และปุ่ม "Try again" | ตรง (ไม่ได้ถูกแก้) | ข้อความ, ปุ่ม และการคงรายการเดิมไม่อยู่ใน diff; test ของหน้า Dashboard และ Team ผ่านทุกข้อ; ใน browser หลังกด Try again ตอนโหลดสำเร็จ Alert หายไป |
| 4.4 Candidate | ตรวจได้แค่บางส่วน | SPEC 4.4 ไม่ได้เขียนถึง Alert แบบคงข้อมูลเดิมตรง ๆ จึงตรวจได้แค่ตามข้อกำหนดร่วม "สถานะ error ที่กดลองใหม่ได้" ซึ่งยังทำงาน และ test ของหน้า Candidate ผ่านทุกข้อ |
| ข้อกำหนดร่วม: ใช้คีย์บอร์ดได้, focus กลับที่ "Try again" เมื่อล้มซ้ำ | ตรง | ลำดับใน DOM ไม่เปลี่ยน; ใน browser กด Enter บนปุ่มระหว่างรอ แล้วล้มอีกครั้ง focus กลับมาที่ "Try again"; เส้นขอบ focus มองเห็นได้ |
| 4.8: ไม่เลื่อนแนวนอนที่ 360px | ตรง | `scrollWidth` ไม่เกิน `clientWidth` ทั้ง 18 ครั้ง |
| 4.8: ปุ่มบนมือถือสูงอย่างน้อย 44px | ตรง | ปุ่มสูง 87×44 ตอนปกติ และ 111×44 ตอนกำลังโหลด ซึ่งยังอยู่กลาง (มาจาก `frontend/src/theme/tokens.ts:125`) |
| 4.8: แท็บเล็ต (768–991) เหมือน desktop | ตรง | ที่ 768px ได้ nowrap ปุ่มอยู่ข้างข้อความ; ย่อขยายหน้าต่างสด 1280 → 767 → 768 → 360 เปลี่ยนรูปแบบถูกทุกขั้น |
| 4.8: ใช้ component ชุดเดียวกันทั้งมือถือและ desktop, breakpoint `md` | ตรง | ใช้ Alert ตัวเดิม เปลี่ยนแค่ style ตาม `useIsMobile` (767.98px) |
| `frontend/CLAUDE.md` Ant Design: ตั้งใน ConfigProvider ที่เดียว ไม่เขียน CSS ทับ `.ant-*` | ตรง | ใช้ semantic `styles` ของ `ConfigProvider.alert` ซึ่งเป็น API ที่ antd 6.7.4 รองรับ (type `AlertConfig` มี `styles` แบบฟังก์ชัน, `Alert.js` ส่ง `props` ที่มี `action` ให้ฟังก์ชัน); ไม่มีไฟล์ CSS หรือรหัสสี |
| ธีมมืด / contrast | ตรง | ไม่เปลี่ยนสี; ภาพธีมมืดที่ 360px อ่านได้ปกติ |
| Console | ตรง | ไม่มี error หรือ warning จากแอปทั้ง 18 ครั้ง (401 ที่เห็นมาจากที่ผู้ตรวจตั้งใจใส่รหัสผิดเอง) |
| `docs/design/8-mobile.svg`, `9-states.svg` และฉบับ dark | ตรวจไม่ได้ | ภาพไม่มี Alert แบบนี้ มีแค่การ์ดเต็มหน้า "Couldn't load meetings" ซึ่งวางปุ่มไว้กลางใต้ข้อความ ผลใหม่สอดคล้องกับแนวนั้น |
| `docs/openapi.yaml` | ไม่เกี่ยว | diff ไม่แตะ API |
| `frontend/CLAUDE.md` Test | ดู 🟡 ข้อ 1 | |

### 🔴 ต้องแก้
ไม่พบ

### 🟡 ควรปรับ
1. **ไม่มี test อัตโนมัติกันไม่ให้ปัญหากลับมา**
   - ถ้าลบ `ThemeProvider.tsx:26-36` หรือ `:84` ทิ้ง test ทุกชุดยังผ่าน
   - E2E ก็ไม่ครอบสถานะนี้: `frontend/e2e/report/not-tested.ts:103` ระบุว่าไม่ได้ทดสอบ "The loading and error states of each page, and Try again"
   - **กรณีที่พัง:** อัปเกรด antd แล้วรูปแบบของ `styles` แบบฟังก์ชันหรือ margin ของ `.ant-alert-actions` เปลี่ยน หรือมีคนแก้ config นี้ภายหลัง ข้อความจะกลับไปเป็นคอลัมน์แคบที่ 360px โดยไม่มีอะไรจับได้
   - ตาม `CLAUDE.md` งานจัดวางให้ตรวจด้วย Playwright หลังทำ จึงไม่ถึงขั้นผิดกติกา แต่เขียน jsdom test ได้ไม่ยาก เพราะเป็น inline style: ใช้ `stubDevice({ mobile: true })` แล้วตรวจว่า Alert ที่มี action ได้ `flex-wrap: wrap` และกล่องปุ่มได้ `flex-basis: 100%` และตรวจกรณีกลับด้านด้วย คือไม่มี action และจอ desktop ต้องไม่เปลี่ยน

### ข้อสังเกต (ไม่ใช่ปัญหา ไม่ต้องแก้)
- **ไอคอนยังกินคอลัมน์ซ้าย:** ที่ 360px ข้อความเริ่มห่างขอบซ้ายของ Alert 61px เพราะ antd วางไอคอนไว้ซ้าย เหมือนจอกว้าง ถ้าผู้ใช้หมายถึงให้ข้อความลงไปอยู่ใต้ไอคอนด้วย ต้องเปลี่ยนรูปแบบ Alert ซึ่งเกินขอบเขตที่ขอ
- **ช่องไฟต่างจาก StateCard:** `rowGap: 12` ใส่เป็นตัวเลขตรง ๆ ขณะที่การ์ดเต็มหน้าเว้นเหนือปุ่ม `token.margin` (16) (`StateCard.tsx:28`) ไม่ผิด spec เพราะภาพออกแบบไม่ได้กำหนดระยะนี้ และ comment ที่ `ThemeProvider.tsx:27` พูดถึงแค่ตำแหน่งปุ่ม
- **"ปุ่มเต็มความกว้าง" ใน SPEC 4.8 แถว Dashboard:** ใน `8-mobile.svg` หมายถึงปุ่ม Schedule Meeting และ View Details ส่วนปุ่ม Try again ของการ์ดเต็มหน้าก็กว้างตามข้อความอยู่แล้ว การจัดกลางตามที่ผู้ใช้ขอจึงไม่ขัดกับ spec
- **Alert ที่มีทั้ง action และ closable:** ถ้าในอนาคตมี Alert แบบนี้บนมือถือ ปุ่มปิดจะตกไปอยู่บรรทัดที่สามชิดซ้าย ตอนนี้ยังไม่มี Alert แบบนั้นในโค้ด

## การจัดการ

| ข้อ | ผล | เหตุผล |
|---|---|---|
| 🔴 | ไม่มี | ผู้ตรวจไม่พบ 🔴 |
| 🟡1 ไม่มี test อัตโนมัติกันไม่ให้กลับมา | **ไม่แก้ จดเป็นข้อจำกัด** | กติกาจนส่งงานที่ผู้ใช้ตกลง (ผ่าน Lead) ให้จด 🟡 เป็นข้อจำกัดโดยไม่แก้ · ตาม `CLAUDE.md` งานจัดวางให้ตรวจหลังทำด้วย Playwright ซึ่งทำแล้ว (Chromium + dev:mock ที่ 360, 767, 768 และ 1280 px ทั้งสองธีม เทียบกับก่อนแก้) · ถ้า Lead ต้องการ test แบบที่ผู้ตรวจเสนอ ใช้เวลาราว 15 นาที |
| ข้อสังเกต 4 ข้อ | ไม่ต้องทำอะไร | ผู้ตรวจระบุว่าไม่ใช่ปัญหา · ไอคอนอยู่ซ้ายเป็นรูปแบบเดิมของ Alert ไม่ได้อยู่ในสิ่งที่ผู้ใช้ขอ · ตอนนี้ไม่มี Alert ที่มีทั้ง action และ closable |
