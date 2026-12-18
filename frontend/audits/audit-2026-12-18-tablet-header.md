# Audit 2026-12-18: เมนูบนช่วงแท็บเล็ตแสดงเฉพาะโลโก้ (SPEC 4.8)

- ผู้ตรวจ: subagent ใหม่ (general-purpose) ไม่เคยเห็นบทสนทนา
- ที่มา: audit E2E r4 🟡-8 · ผู้ใช้ตัดสิน 18 ธ.ค. (ผ่าน Lead) ว่าช่วง 768–991px แสดงเฉพาะโลโก้แทนชื่อแอป ส่วนที่เหลือแสดงเต็มในบรรทัดเดียว Lead แก้ SPEC 4.8 แล้ว
- Spec: SPEC 4.8 (แถว "เมนูบน" และชื่อยาวต้องไม่ล้น), SPEC 4 ข้อกำหนดร่วมด้าน accessibility และ contrast, D14, หมวด "หน้าจอ", "Ant Design", "Accessibility", "Test" ใน `frontend/CLAUDE.md`, ภาพใน `docs/design/`
- Diff: `git diff -- src/components/AppHeader.tsx src/theme/useMediaQuery.ts tests/components/AppHeader.test.tsx tests/system-theme.ts` (ไม่มีไฟล์ใหม่)

## ผลของผู้ตรวจ (คำต่อคำ)

## สรุปผลตรวจ: ชื่อแอปบนเมนูบน (SPEC 4.8)

ไม่พบ 🔴 พบ 🟡 2 ข้อ ทั้งสองข้อเป็นจุดที่ test ยังพิสูจน์ได้ไม่ครบ ส่วนโค้ดทำงานตรง spec

**สิ่งที่รันจริงใน `frontend/`:**
- `npm run typecheck` ผ่าน (exit 0)
- `npm run lint` ผ่าน (exit 0)
- `vitest run tests/components/AppHeader.test.tsx` ผ่าน 11/11
- `vitest run` ทั้งชุด ผ่าน 34 ไฟล์ 585 test
- ไม่ได้เปิด browser เพราะขอบเขตอนุญาตแค่ typecheck, lint, test และคำสั่งอ่าน

### ไล่ spec ทีละข้อ

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| 4.8 เมนูบน มือถือ (<768): ปุ่ม ☰ มีชื่อผู้ใช้และ Logout อยู่ข้างใน | ตรง | `AppHeader.tsx:139-147`, `:181-195`; ช่วงนี้ `isTablet` เป็นเท็จเพราะ query มี `min-width: 768px` (`useMediaQuery.ts:19`) ชื่อแอปจึงยังแสดง (`AppHeader.tsx:133-135`) ตรงกับ `docs/design/8-mobile.svg` ที่มีชื่อแอปข้างโลโก้ (x=54); test อยู่ที่ `AppHeader.test.tsx:33-48`, `:70-79` |
| 4.8 แท็บเล็ต (768–991): แสดงเฉพาะโลโก้ และ screen reader ยังอ่านชื่อแอปได้ | ตรง | `AppHeader.tsx:128-136` แสดง Logo คู่กับ `ScreenReaderText`; Logo เป็น `aria-hidden="true"` (`Logo.tsx`) ชื่อจึงถูกอ่านครั้งเดียว ไม่ซ้ำ; `ScreenReaderText` ซ่อนแบบ sr-only ครบ (clip, nowrap, margin -1); span ที่เป็น absolute ไม่กิน gap ของ Flex; test อยู่ที่ `AppHeader.test.tsx:55-68` |
| 4.8 แท็บเล็ต: "แสดงครบในบรรทัดเดียว" | ตรงตามการคำนวณ / ยังไม่ได้ลองใน browser | ที่ 768px พื้นที่เนื้อหาเหลือ 720px (หักขอบซ้ายขวาข้างละ 24px) ของในแถบรวมกันไม่เกินราว 600px แม้ชื่อผู้ใช้จะยาวเต็ม 200px · `whiteSpace: 'nowrap'` (`AppHeader.tsx:44-45`) กันไม่ให้ "Team (n)" ขึ้นสองบรรทัด · ส่วนที่หดไม่ได้รวมกันราว 374px จึงไม่ล้น · ยังไม่ได้ลองที่ 768 / 991px จริง |
| 4.8 Desktop (≥992): แสดงครบ | ตรง | ชื่อแอปแสดงอยู่ (`AppHeader.tsx:133-135`); ที่ 992px พื้นที่เนื้อหา 944px ใช้ราว 825px แม้ชื่อผู้ใช้ยาวเต็ม ชื่อแอปจึงไม่ถูกตัด; test อยู่ที่ `AppHeader.test.tsx:70-79` |
| 4.8 ชื่อยาวต้องไม่ล้น | ตรง (เฉพาะส่วน header) | ชื่อผู้ใช้ตัดด้วย ellipsis กว้างไม่เกิน 200px ในกลุ่มที่ `minWidth: 0` (`AppHeader.tsx:153-158`) ชื่อแอปตัดด้วย ellipsis ใน Flex ที่ `minWidth: 0` (`:127`, `:133`) · `nowrap` ที่เพิ่มมาไม่ทำให้ล้น · บรรทัด 294 ของ SPEC พูดถึงการ์ด ซึ่ง diff นี้ไม่ได้แตะ |
| 4 ข้อกำหนดร่วม accessibility และคีย์บอร์ด | ตรง | ไม่มี element ที่กดได้เพิ่มขึ้น ลำดับ tab เหมือนเดิม และลำดับที่ screen reader อ่านเหมือน desktop (ชื่อแอปก่อน nav) |
| 4 contrast 4.5:1 | ไม่กระทบ | diff ไม่ได้เปลี่ยนสีหรือความทึบ ข้อความที่ซ่อนไม่ต้องวัด contrast · ไม่ได้วัด contrast ของ header เดิมเพราะอยู่นอก diff |
| D14 โลโก้บนเมนูบน | ตรง | Logo แสดงทุกความกว้าง (`AppHeader.tsx:128`) · หน้า Login และ favicon อยู่นอก diff จึงไม่ได้ตรวจ |
| frontend/CLAUDE.md หมวด "Ant Design" และ "หน้าจอ" | ตรง | ไม่มีรหัสสี ไม่ทับ `.ant-*` (`nowrap` ใส่ที่ `Link` ของ react-router) และใช้ component เดียวกันทุกขนาดจอ · breakpoint ใน `useMediaQuery.ts:16,19` สอดคล้องกับ antd 6.7.4 (`md` คือ `min-width: 768px`, `lg` คือ `min-width: 992px` ใน `node_modules/antd/es/_util/responsiveObserver.js`) · query ใน stub ไม่ชนกับ query ของ antd |
| frontend/CLAUDE.md หมวด "Test": หา element ด้วย role/text และชื่อ test มีรหัส | ตรง | `toHaveStyle` จำเป็นเพราะ jsdom ไม่มี layout · ชื่อ test มี "(SPEC 4.8)" |
| เขียน test ก่อนโค้ด และเห็น fail ก่อน | ตรวจไม่ได้ (ห้ามเปิด sessions/ และ audits/) | ดูจากตรรกะ: test แท็บเล็ต (`:55`) จะ fail กับโค้ดเดิม เพราะโค้ดเดิมแสดง `Typography.Text` เสมอโดยไม่มี `position: absolute` · test 992px และมือถือ (`:70`) ผ่านกับโค้ดเดิมได้ จึงมีไว้กันถอยหลังเท่านั้น |
| ภาพใน `docs/design/` | ตรวจได้บางส่วน | มีภาพแค่ desktop 1280 (`2-dashboard.svg`, `dark/2-dashboard.svg`) และมือถือ (`8-mobile.svg`) ซึ่งทั้งสองภาพมีชื่อแอปตรงกับโค้ด · ไม่มีภาพแท็บเล็ต |

### สิ่งที่พบ

**🔴 ต้องแก้:** ไม่พบ

**🟡 ควรปรับ**

1. **Test ไม่ได้พิสูจน์ขอบ 768 / 992px จริง** (`tests/system-theme.ts:12-13`)
   - stub ตัดสินผลจากข้อความใน query (`query.includes('max-width: 991.98px')`) ไม่ได้คำนวณจากความกว้าง ชื่อ test "from 992px" และ "from 768px to 991px" จึงอ้างความกว้างที่ไม่เคยจำลองจริง
   - กรณีที่พัง: ถ้าวันหลังแก้ `useIsTablet` เป็น `(max-width: 991.98px)` (ตัด `min-width: 768px` ออก) test ทุกตัวยังผ่าน เพราะ `stubDevice({ mobile: true })` ทำให้ query แท็บเล็ตได้ `state.tablet = false` แต่บนมือถือจริงที่ 360px ชื่อแอปจะหายไป ขัดกับ SPEC 4.8 และ `8-mobile.svg`
   - แนวแก้: ให้ stub รับความกว้าง เช่น `stubDevice({ width: 800 })` แล้วคำนวณ `min-width` / `max-width` ใน query จากนั้น test ที่ 767, 768, 991 และ 992
2. **Test ข้อ "still read by a screen reader" ตรวจแค่ inline style** (`AppHeader.test.tsx:53`, `:61`)
   - `getByText` เจอข้อความแม้อยู่ใต้ `aria-hidden` ด้วย ถ้ามีคนห่อชื่อแอปหรือ Flex ฝั่งซ้ายด้วย `aria-hidden` test ยังผ่าน แต่ screen reader บนแท็บเล็ตจะไม่ได้ยินชื่อแอปเลย
   - แนวแก้: เพิ่ม `expect(isInaccessible(el)).toBe(false)` จาก `@testing-library/dom` ซึ่งไม่ต้องอาศัยโครงสร้าง DOM

**หมายเหตุ (ไม่นับเป็นข้อ):** comment ใน `src/components/Logo.tsx` ที่ว่า "the app name is always written next to it" ไม่ตรงกับหน้าจอแท็บเล็ตอีกต่อไป (ชื่อยังอยู่ใน DOM แต่มองไม่เห็น) ส่วน `aria-hidden` ของโลโก้ยังถูกต้อง เพราะมีข้อความสำหรับ screen reader แทนแล้ว

### ยังไม่ได้ตรวจ
- ยังไม่ได้ลองใน browser ที่ 360 / 768 / 991 / 992 / 1280px ทั้งธีมสว่างและมืด และยังไม่ได้ดู console · เรื่องบรรทัดเดียวและไม่ล้นจึงยืนยันได้แค่จากการคำนวณ
- ยังไม่ได้ฟังด้วย screen reader จริง

## การจัดการ

ไม่มี 🔴 จึงไม่ต้องตรวจรอบ 2

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 test ไม่ได้พิสูจน์ขอบ 768 / 992px จริง | แก้แล้ว | `tests/system-theme.ts` `stubDevice({ width })` วัดทุก `min-width` / `max-width` ใน query เหมือน browser (ไม่ใส่ `width` ทำงานแบบเดิม) และเอาตัวเลือก `tablet` ที่ตัดสินจากข้อความใน query ออก · test ที่ 767 และ 992px (ชื่อแอปแสดง) และ 768 กับ 991px (แสดงเฉพาะโลโก้) · พิสูจน์ด้วยการแก้ `useIsTablet` ชั่วคราวเป็น `(max-width: 991.98px)` ตามกรณีที่ผู้ตรวจยก: test ที่ 767px fail (1 failed, 11 passed) แล้วคืนไฟล์เดิม |
| 🟡2 test ไม่ได้ตรวจว่า screen reader อ่านชื่อแอปได้ | แก้แล้ว | เพิ่ม `expect(isInaccessible(name)).toBe(false)` ทั้งตอนที่ชื่อแสดงและตอนที่ซ่อน · พิสูจน์ด้วยการห่อชื่อแอปด้วย `aria-hidden` ชั่วคราว: test ที่ 768 และ 991px fail (2 failed, 10 passed) แล้วคืนไฟล์เดิม |
| หมายเหตุ comment ใน `Logo.tsx` | แก้แล้ว | Lead อนุญาต (ที่เคยบอกว่าไม่ต้องแก้ `Logo.tsx` หมายถึงหน้าตาของโลโก้) · comment เป็น "Decorative: the app name is always next to it, shown or for a screen reader." ไม่เปลี่ยนโค้ด |
| ยังไม่ได้ลองใน browser (ข้อจำกัดของผู้ตรวจ) | ลองแล้วโดยผู้เขียน | Playwright บนแอป mock ที่ 767, 768, 991, 992 และ 1280px ทั้งสองธีม ทั้ง Demo Recruiter และ recruiter ชื่อยาว 100 ตัว (มี "Team (1)"): หัวเว็บสูง 64px ไม่มีอะไรล้นออกนอกแถบหรือนอกหน้า "Team (1)" อยู่บรรทัดเดียว ชื่อแอปแสดงเฉพาะ 767, 992 และ 1280px ไม่มีข้อความต่ำกว่า 4.5:1 และ console ว่าง · เปิดภาพ 768px ธีมสว่างกับ 991px ธีมมืดแล้ว ถูกต้อง |

หลังแก้: typecheck 0, lint 0, vitest 34 ไฟล์ 586/586, build ผ่าน
