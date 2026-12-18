# Audit 2026-12-18: ภาพในรายงาน Excel ของ E2E (รอบ 3: ภาพของขั้นที่ test หมดเวลา)

- งาน: ขั้นที่ล้มเพราะ test หมดเวลาต้องมีภาพตอนล้ม (ผู้ใช้สั่งผ่าน Lead) · อยู่ใน commit `test(frontend): embed the pictures in the Excel report of E2E`
- ไฟล์ที่ตรวจ: `playwright.config.ts`, `e2e/support/shots.ts`, `e2e/support/step.ts`, `e2e/report/excel-reporter.ts`, `e2e/report/template.ts`, `README.md`, `tests/e2e/support/shots.test.ts`, `tests/e2e/report/template.test.ts` (diff เทียบกับสภาพก่อนงานนี้ และฉบับเต็มจากสำเนา `snap-timeout`)
- ผู้ตรวจ: subagent ใหม่ (general-purpose) ใช้ prompt กลางจาก `../CLAUDE.md`
- งานรอหน้าโหลดเสร็จก่อนถ่ายภาพตรวจแยกใน `audit-2026-12-18-e2e-loading.md`

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ: งานภาพของขั้นที่ test หมดเวลา (timeout.diff)

**สรุป:** ไม่พบ 🔴 พบ 🟡 4 ข้อ

**ไฟล์ที่ใช้ตัดสิน:** ทุกไฟล์ใน snapshot ยกเว้น `step.ts` ตรงกับ working tree ทุกไบต์ (ตรวจด้วย `diff`) จึงอ้าง path ใน repo ส่วน `step.ts` อ้างฉบับ snapshot ที่ `C:\Users\User\AppData\Local\Temp\claude\s\828033113696\scratchpad\snap-timeout\e2e\support\step.ts`

**สิ่งที่รันจริง (ใน `D:\Code\egg-meeting-manager\frontend`):**
- `npm run typecheck` ผ่าน (exit 0)
- `npm run lint` ผ่าน (exit 0)
- `npx vitest run --maxWorkers=2 tests/e2e` ผ่าน 84/84
- vitest ทั้งชุด ผ่าน 638/638
- `npx playwright test --list` ได้ 17 tests
- ไม่ได้รัน e2e จริง และไม่ได้เปิด `.env.e2e` / `audits/` / `sessions/` / `STATUS.md`
- typecheck รันบน working tree ซึ่ง `step.ts` มีงานต่อจาก snapshot แล้ว แต่บรรทัดที่ diff นี้เพิ่ม (บรรทัด 5 และ 65–67) เหมือนกันทุกตัวอักษร

### ไล่ spec ทีละข้อ

**(1) SPEC 10 แถว E2E (`D:\Code\egg-meeting-manager\docs\SPEC.md:736`)**
- **ทุกขั้นเก็บภาพเป็นหลักฐาน: ตรง**
  - `step.ts:68-78` ถ่ายภาพใน `finally`
  - ขั้นที่หมดเวลาได้ภาพจาก `excel-reporter.ts:151` → `shots.ts:59-65`
- **ฝังภาพข้างแถว เปิดไฟล์เดียวก็เห็นครบ: ตรง**
  - `template.ts:68-73,174,185`
  - `xlsx.ts:130-134,158,311`
- **"ถ่ายหลังหน้าโหลดเสร็จ (ถ้ารอแล้วยังโหลดไม่เสร็จ ขั้นนั้นไม่ผ่าน)": ไม่ตรงใน snapshot**
  - snapshot `step.ts:45-52` ไม่ได้รอให้หน้าโหลดเสร็จ
  - เรื่องนี้อยู่นอก diff นี้ เพราะ working tree มีงานต่อใน `loading.ts`/`thenPicture` จึงไม่นับเป็นข้อของงานนี้
- **รายการสิ่งที่ไม่ได้ทดสอบ: ตรง** (diff ไม่ได้แตะ) `template.ts:217-226`

**(2) `frontend/CLAUDE.md` ย่อหน้า E2E**
- **ภาพฝังข้างแถว ย่อคงสัดส่วน ไม่ทับแถวอื่น เก็บขนาดเต็ม: ตรง**
  - ภาพ fullPage ที่สูงมากถูกย่อด้วย `xlsx.ts:91-95` (สูงไม่เกิน 480px ≈ 366pt ซึ่งต่ำกว่า 409pt ที่ `xlsx.ts:144`)
  - ไบต์ของภาพเก็บแบบ stored ไม่ถูกแก้ (`xlsx.ts:311,324-327`)
- **ไม่เพิ่ม dependency: ตรง** `package.json` ไม่เปลี่ยน และ `xlsx.ts:1` ใช้แค่ `node:zlib`
- **รันด้วย `npm run test:e2e` เท่านั้น และรหัสผ่านอ่านจาก env: ตรง** (diff ไม่ได้แตะ)
- ภาพตอน fail ของโปรเจกต์ setup แสดงช่องรหัสผ่านแบบปิดอยู่ และ setup ไม่มี trace เหมือนเดิม จึงไม่พบ secret ใหม่ที่หลุดไปกับ artifact ของ CI (`.github/workflows/ci.yml:109-113`)

**(3) root `CLAUDE.md` หัวข้อ Test**
- **test อยู่ใน `tests/` และ path ตรงกับ source: ตรง** `tests/e2e/support/shots.test.ts`
- **ตรวจพฤติกรรม ไม่ใช่ mock: ตรง** ใช้ PNG จริงและไฟล์จริง (`shots.test.ts:56-89`)
- **"ถ้าลบโค้ดที่เพิ่งเขียนแล้ว test ยังผ่าน แปลว่า test ใช้ไม่ได้": ไม่ตรงบางส่วน** ดู 🟡1
- **เขียน test ก่อนและเห็น fail: ตรวจไม่ได้** ไม่มีหลักฐานให้ดู

**(4) `openapi.yaml`:** งานนี้ไม่เรียก API จึงไม่เกี่ยวข้อง

**(5) ข้อกำหนดของผู้ใช้**
- **a. ทุกแถวของ Steps มีภาพในคอลัมน์ "Picture" และขั้นที่ fail เป็นภาพตอน fail: ตรง**
  - ขั้นที่ fail ปกติ ใช้ภาพของตัวเองที่ถ่ายใน `finally` ทันทีหลัง fail (`step.ts:69-77`, `shots.ts:60-61`)
- **b. ขั้นที่หมดเวลาใช้ภาพตอน fail จาก Playwright: ตรง**
  - config ตั้งไว้ที่ `playwright.config.ts:36` เป็น `{ mode: 'only-on-failure', fullPage: true }` ซึ่งเป็น mode เดียวกับที่สั่ง
  - เปิดโค้ด Playwright 1.66.1 ยืนยันแล้ว:
    - ตอนหมดเวลา status เป็น `timedOut` ก่อน `_didFinishTestFunction` (`workerProcessEntry.js:1105,1148,1658`)
    - `maybeCapture` ถ่ายภาพทุกหน้าที่ยังเปิดก่อน teardown ปิด context (`index.js:578-582`)
    - ลำดับเลขถูกกำหนดก่อน `await` ตามลำดับ `_allPages()` (`index.js:611-631`, `coreBundle.js:66791-66796`) ซึ่งตรงกับลำดับของ `browser.contexts().flatMap(pages)` ใน `shots.ts:38-44` เมื่อมี browser เดียว
  - ภาพนี้ผ่านตัวตรวจ `isPng` ตัวเดียวกับภาพอื่นที่ `template.ts:70` และฝังผ่าน `png` ช่องเดียวกัน
- **c. ไม่มีภาพขึ้น "None" ไม่มีคอลัมน์ "Picture file" และไม่มีลิงก์: ตรง**
  - `template.ts:70`
  - test ที่ `template.test.ts:84,100,110`
- **d. ข้อความแถว Pictures ใน Summary และ README: ตรง**
  - `template.ts:132` และ `D:\Code\egg-meeting-manager\frontend\README.md:83` ใช้ข้อความเดียวกัน ตรงกับโค้ด และไม่พูดถึงลิงก์หรือไฟล์ภาพแยก
  - test ที่ `template.test.ts:149-152`
- **e. เก็บภาพเต็มขนาด และเขียน xlsx เองโดยไม่เพิ่ม library: ตรง** (หลักฐานเดียวกับข้อ 2)

### ปัญหาที่พบ

**🔴:** ไม่พบ

**🟡1 test ไม่ได้พิสูจน์จุดที่ต่อฟีเจอร์เข้าด้วยกัน**
- ถ้าลบ `step.ts:65-67` (ไม่บันทึก `STEP_PAGE_NOTE`) หรือเปลี่ยน `excel-reporter.ts:151` กลับเป็น `readShot(...)` แบบเดิม test ทั้ง 638 ตัวยังผ่าน
- ที่มี test อยู่คือ helper เท่านั้น
- กรณีที่พัง: ถ้า reporter ส่ง `failed` หรือ `place` ผิด แถวที่หมดเวลาจะขึ้น None เงียบ ๆ โดยไม่มี test จับได้
- แนะนำ: แยกส่วนที่สร้างแถว Steps ใน reporter ออกเป็นฟังก์ชันล้วน แล้วทดสอบด้วย `TestResult` ปลอมที่มีสถานะ `timedOut`, note ระบุ `place` เป็น 1 และ attachment `test-failed-1.png`/`test-failed-2.png` ให้ผลว่าแถวได้ภาพที่ 2

**🟡2 ตำแหน่งของหน้าบันทึกตอนเริ่มขั้น (`step.ts:66`) แต่ Playwright นับตอน fail**
- ถ้าในขั้นนั้นมีหน้าหรือ context เปิดหรือปิด เช่น popup จากลิงก์ `target=_blank` หรือเรียก `openAs`/`context().close()` ข้างใน `step()` ลำดับจะเลื่อน
- กรณีที่พัง: รายงานฝังภาพของอีกหน้าต่างเป็นหลักฐานของขั้นที่ fail โดยไม่มีอะไรบอก ซึ่งแย่กว่าการขึ้น None
- ตอนนี้ยังไม่เกิด เพราะ spec ปัจจุบันเปิดและปิด context นอก step ทั้งหมด (`auth.setup.ts:44,51,70,82`, `sign-up.spec.ts:69,96`) และ candidate กับ new-meeting ใช้แค่ `page`
- แนะนำ: เขียนกติกาไว้ที่ `step()` หรือเพิ่มการตรวจ เช่น ความกว้างของภาพ fail ต้องเท่ากับ viewport ของหน้านั้น

**🟡3 ต้องพึ่งรายละเอียดภายในของ Playwright**
- ได้แก่ชื่อไฟล์ `test-failed-N` และลำดับ `_allPages()`
- test `placeOfPage` (`shots.test.ts:108`) ใช้ของปลอม ชื่อ test บอกว่า "in the order that Playwright takes their pictures" แต่พิสูจน์ได้แค่ลำดับการ flatten
- ตอนนี้ปลอดภัยเพราะ pin `@playwright/test` ไว้ที่ `1.66.1` ตรงตัว (`package.json:31`)
- กรณีที่พัง: อัปเกรด Playwright แล้วลำดับเปลี่ยน ภาพผิดหน้าจะเข้ารายงานโดยไม่มี test fail
- แนะนำ: เขียน comment ที่จุด pin ว่าต้องตรวจเรื่องนี้ทุกครั้งที่อัปเกรด

**🟡4 (เล็กน้อย) ภาพ fail ของ Playwright ไม่ได้เลื่อนหน้าขึ้นบนก่อนถ่าย**
- ต่างจาก `takeShot` ที่ `step.ts:46`
- กรณีที่พัง: ถ้าหน้าเลื่อนลงอยู่ตอนหมดเวลา header ที่ติดด้านบนอาจไปโผล่กลางภาพ fullPage กระทบแค่ความสวยงาม หลักฐานยังถูกต้อง

### ข้อสังเกต (มีอยู่ก่อน diff นี้ ไม่ใช่ข้อบกพร่องของงานนี้)
- `excel-reporter.ts:140-141` ใส่ "Timed out" ให้ขั้นสุดท้ายเสมอ แม้ test หมดเวลาระหว่างขั้น เช่น ตอนเรียก API ใน `auth.setup.ts:59-69`
- กรณีนั้นแถวจะใช้ภาพของตัวเองที่ถ่ายตอนจบขั้น ซึ่งไม่ใช่ "the page as it failed" ตามที่ Summary เขียน
- spec ปัจจุบันมีโค้ดระหว่างขั้นน้อยและเร็ว จึงแทบไม่เกิด

## การจัดการ

| ข้อ | ผล | วิธีและหลักฐาน |
|---|---|---|
| 🟡1 test ไม่พิสูจน์จุดต่อใน reporter | แก้แล้ว | แยกการสร้างแถว Steps เป็น `stepRows` ใน `e2e/report/step-rows.ts` โดย reporter เรียกใช้ · `tests/e2e/report/step-rows.test.ts` 3 ตัว ใช้ผลการรันปลอมที่หมดเวลาและ PNG จริง (เห็น fail ก่อน ข้อ 3 ปรับให้ตรวจว่ามีแถวด้วย เพราะเดิมผ่านกับ stub) · ลองเปลี่ยน place เป็น undefined และส่ง failed เป็น error ของขั้นเอง test ล้มทั้งสองแบบ · ส่วนที่บันทึก note ใน `step.ts` ยังไม่มี unit test เพราะ `step()` ต้องรันใน Playwright |
| 🟡2 ลำดับหน้าเลื่อนถ้าขั้นเปิดหรือปิดหน้า | แก้บางส่วน | เขียนกติกาไว้ใน doc ของ `step()` ว่าขั้นห้ามเปิดหรือปิดหน้าหรือ context ไม่เพิ่มการตรวจตอนรัน เพราะตอนนี้ไม่มีขั้นใดทำ |
| 🟡3 พึ่งรายละเอียดภายในของ Playwright | แก้แล้ว | comment ที่ `placeOfPage` ว่าลำดับและชื่อไฟล์เป็นของ 1.66.1 ที่ pin ไว้ ต้องอ่านใหม่ก่อนอัปเกรด (ใส่ comment ใน `package.json` ไม่ได้) · เปลี่ยนชื่อ test ของ `placeOfPage` ให้ตรงกับสิ่งที่พิสูจน์ได้จริง |
| 🟡4 ภาพ fail ของ Playwright ไม่เลื่อนหน้าขึ้นบน | ไม่แก้ | Playwright เป็นคนถ่ายภาพนั้นเอง จึงสั่งเลื่อนหน้าก่อนไม่ได้ และกระทบแค่ความสวยงาม หลักฐานยังถูกต้อง |
| ข้อสังเกต: "Timed out" ที่ขั้นสุดท้าย | ไม่แก้ในงานนี้ | มีอยู่ก่อน diff นี้ ผู้ตรวจบอกว่าแทบไม่เกิด จะแจ้ง Lead |
