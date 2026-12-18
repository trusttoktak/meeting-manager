# Audit 2026-12-18: ภาพในรายงาน Excel ของ E2E (รอบ 4: ภาพของขั้นที่ test หมดเวลา หลังแก้ 🟡 ของรอบ 3)

- งาน: ขั้นที่ล้มเพราะ test หมดเวลาต้องมีภาพตอนล้ม (ผู้ใช้สั่งผ่าน Lead) · อยู่ใน commit `test(frontend): embed the pictures in the Excel report of E2E`
- ไฟล์ที่ตรวจ: diff เทียบกับสภาพก่อนงานนี้ ฉบับเต็มอยู่ในสำเนา `snap-pictures-timeout` และสำเนา frontend ทั้งโฟลเดอร์ในสภาพของ commit นี้ `check-pictures` (ใน scratchpad)
- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เคยเห็นรอบก่อน ใช้ prompt กลางจาก `../CLAUDE.md`
- งานรอหน้าโหลดเสร็จก่อนถ่ายภาพ ซึ่งเป็น commit ถัดไป ตรวจแยกใน `audit-2026-12-18-e2e-loading.md` และ `-r2.md`

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ: งานภาพของขั้นที่หมดเวลา (pictures-timeout)

**สรุป:** ไม่พบ 🔴 ในโค้ดที่ diff นี้แก้ ข้อกำหนด a–e ตรงตามที่โค้ดทำ มี 🟡 อยู่ 6 ข้อ และมีอีก 1 ข้อที่ไม่ตรง SPEC 10 แต่อยู่นอก diff นี้ (ข้อ 7)

### สิ่งที่รันจริง (ใน `check-pictures`)
- **typecheck:** รัน `npx tsc -p <tsconfig> --noEmit --tsBuildInfoFile <scratch>` ครบ 3 project (app, node, e2e) ได้ exit 0 ทั้งหมด
  - ไม่ได้ใช้ `npm run typecheck` (`tsc -b`) เพราะ tsconfig วาง tsbuildinfo ไว้ใน `node_modules/.tmp` ซึ่งใน `check-pictures` เป็น symlink ไปที่ `node_modules` ของ repo จริง
  - ถ้าเคยรัน `npm run typecheck` ในโฟลเดอร์นี้มาก่อน ควรลบ `D:\Code\egg-meeting-manager\frontend\node_modules\.tmp\*.tsbuildinfo` ก่อน typecheck ของจริง
- **lint:** `npm run lint` ได้ exit 0
- **test:** `npx vitest run --maxWorkers=2` ผ่าน 39 ไฟล์ 628 test ส่วน `tests/e2e` อย่างเดียวผ่าน 10 ไฟล์ 74 test
- **`npx playwright test --list`:** config โหลดได้ และเห็น 17 test (ไม่มี `.env.e2e` ในโฟลเดอร์นี้)
- ไม่ได้รัน e2e จริง และไม่ได้เปิด audits/, sessions/ หรือ STATUS.md

### ไล่ spec ทีละข้อ

**(1) SPEC 10 แถว E2E**
- **ฝังภาพของแต่ละขั้นและแต่ละการวัด layout ไว้ข้างแถว เปิดไฟล์เดียวเห็นครบ: ตรง** `template.ts:69-73,174,185,201,214` กับ `xlsx.ts:131-134,178-203,311`
- **ทุกขั้นมีภาพ: ตรง** ภาพของตัวเองถ่ายใน finally (`step.ts:71-81`) ขั้นที่หมดเวลาใช้ภาพที่ Playwright ถ่ายตอน test ล้ม (`step-rows.ts:66`, `shots.ts:63-69`)
- **ถ่ายหลังหน้าโหลดเสร็จ: ไม่ตรง แต่อยู่นอก diff** `takeShot` (`step.ts:27-52`) รอแค่ animation ไม่ได้รอ `aria-busy`, spin หรือ skeleton ดูข้อ 7
- **รายการสิ่งที่ไม่ได้ทดสอบ: ตรง** `template.ts:110,217-226`
- **แยกจาก `npm test` และใช้ได้เฉพาะ localhost: ตรง** `package.json` scripts กับ `env.ts:26-33` (ไม่อยู่ใน diff)

**(2) frontend/CLAUDE.md ย่อหน้า "E2E (Playwright)"**
- **วางไฟล์ใน `e2e/` และรันด้วย `test:e2e` เท่านั้น: ตรง**
- **login ครั้งเดียวต่อ role และอ่านรหัสจาก env: ตรง** `auth.setup.ts`, `env.ts:42-46` (ไม่อยู่ใน diff)
- **ทุกขั้นถ่ายภาพ: ตรง**
- **เปิดดูภาพจริงอย่างน้อยภาพแรกของทุกเส้นทาง: ตรวจไม่ได้** เป็นขั้นตอนที่คนต้องทำ ไม่ใช่โค้ด
- **ห้ามถ่ายภาพขณะหน้ายังโหลด: ไม่ตรง แต่อยู่นอก diff** (ข้อ 7)
  - ภาพตอนล้มของ Playwright ไม่ได้รอการโหลดเช่นกัน แต่ขั้นนั้นได้ผลเป็น Timed out/Failed จึงไม่ใช่กรณี "ถ่ายตอนโหลดแล้วนับว่าผ่าน"
- **ออก Excel ด้วยสคริปต์และไม่เพิ่ม dependency: ตรง** diff ไม่แตะ `package.json` และ `xlsx.ts` ใช้แค่ `node:zlib`
- **ย่อภาพคงสัดส่วน ไม่ทับแถวอื่น และเก็บขนาดเต็ม: ตรง** `xlsx.ts:91-95` (scale ≤ 1 อัตราส่วนเดียวกันทั้งสองแกน), `143-145`, `184-186`, `311` และ `324-327` (เก็บแบบ stored)
- **ตั้งชื่อโฟลเดอร์ผลที่เก็บไว้: ตรวจไม่ได้** เป็นขั้นตอนที่คนต้องทำ

**(3) root CLAUDE.md หัวข้อ "Test"**
- **path ของ test ตรงกับ source: ตรง** `e2e/report/step-rows.ts` คู่กับ `tests/e2e/report/step-rows.test.ts` และ `e2e/support/shots.ts` คู่กับ `tests/e2e/support/shots.test.ts`
- **ผลที่คาดหวังไม่ได้เอามาจากโค้ด: ตรง** test สร้างภาพที่คาดหวังเองด้วย `png()` แล้วเทียบ byte
- **ไม่ได้แก้ ลบ หรือ skip test: ตรง** `template.test.ts` และ `shots.test.ts` มีแต่บรรทัดที่เพิ่ม
- **เขียน test ก่อนและเห็น fail: ตรวจไม่ได้** ดูประวัติไม่ได้
- **"ลบโค้ดที่เพิ่งเขียนแล้ว test ยังผ่าน" (test ต้องจับได้): ไม่ตรงบางส่วน** ดู 🟡 ข้อ 2
- **ไม่ใช้ `any`: ตรง**

**(5) ข้อกำหนดของผู้ใช้**
- **a. ทุกแถวมีภาพของขั้นนั้นในคอลัมน์ Picture: ตรง** `template.ts:73,174,185` ขั้นที่ fail ด้วย error ได้ภาพของตัวเองที่ถ่ายใน finally ตอนล้ม (`step.ts:74-80`) ขั้นที่ไม่มีภาพของตัวเองหรือภาพขาดใช้ภาพตอนล้มแทน (`shots.ts:65-69`)
- **b. ขั้นที่หมดเวลามีภาพตอนล้ม: ตรงตามโค้ด**
  - ตั้งค่าไว้ที่ `playwright.config.ts:36`
  - ได้อ่านโค้ด Playwright 1.66.1 ยืนยันแล้ว:
    - `_didFinishTestFunction` ทำงานก่อน afterEach และก่อนปิด fixture (`workerProcessEntry.js:1658` แล้วจึงถึง `1665-1668`) หน้าจึงยังเปิดอยู่ตอนถ่าย
    - `maybeCapture` วนตาม `_allPages()` (`index.js:581`)
    - ชื่อ `test-failed-N` ได้ลำดับตอนเรียก map แบบ synchronous (`index.js:601-607,615-620`) ลำดับจึงตรงกับ `_allPages()` และกินลำดับแม้ถ่ายไม่สำเร็จ
    - `_allPages` ไล่ context ของ browserType ตามลำดับที่เพิ่ม (`coreBundle.js:66791-66796`) ซึ่งเพิ่มและลบพร้อมกับ `browser.contexts()` (`coreBundle.js:65774-65788,65645-65648`) `placeOfPage` จึงได้ตำแหน่งตรงกัน
  - ภาพตอนล้มผ่าน `isPng` ตัวเดียวกับแถวอื่นที่ `template.ts:69-70` และฝังลงช่องด้วยทางเดียวกัน
  - การรันจริงกับ test ที่หมดเวลา: ตรวจไม่ได้ (ห้ามรัน e2e)
- **c. แถวที่ไม่มีภาพขึ้น "None" และไม่มีคอลัมน์ Picture file หรือลิงก์: ตรง** `template.ts:70`, คอลัมน์ที่ `164-175`, `xlsx.ts` ไม่มี hyperlink และ `template.test.ts` ตรวจคำว่า `shots|Picture file|link`
- **d. ข้อความใน Summary และ README: ตรง** `template.ts:132` กับ `README.md:83` ใช้ข้อความเดียวกัน และไม่พูดถึงลิงก์หรือไฟล์ภาพแยก มีข้อยกเว้นเล็กน้อยใน 🟡 ข้อ 5 และ 6
- **e. เก็บภาพขนาดเต็มและไม่เพิ่ม library: ตรง** `xlsx.ts:311,324-327`

### 🔴 ต้องแก้
ไม่พบในโค้ดของ diff นี้

### 🟡 ควรปรับ
1. **พึ่งพาโค้ดภายในของ Playwright โดยไม่มีอะไรเตือนตอนอัปเกรด** (`shots.ts:34-41` ยอมรับไว้เองใน comment)
   - กรณีที่พัง: อัปเกรด `@playwright/test` แล้วรูปแบบชื่อ `test-failed-N`, ลำดับ `_allPages()` หรือการข้ามหน้าใน `_snapshotPage` เปลี่ยน แถว Timed out จะแสดงภาพของอีกหน้าหนึ่ง ซึ่งแย่กว่า None เพราะเป็นหลักฐานผิด
   - test ของ `placeOfPage` และ `failureShot` สร้าง browser ปลอมตามสมมติฐานเดียวกันนี้ จึงพิสูจน์ไม่ได้ว่า Playwright ทำแบบนั้นจริง
   - แนะนำ: เพิ่ม test ที่ล้มเมื่อเวอร์ชันใน `node_modules/@playwright/test/package.json` ไม่ใช่ 1.66.1 หรือเมื่อ `lib/index.js` ไม่มี `test-failed-` กับ `_allPages()` แล้ว
2. **จุดเชื่อมสองจุดไม่มี test:** `playwright.config.ts:36` และการ push `STEP_PAGE_NOTE` ที่ `step.ts:68-70`
   - กรณีที่พัง: ลบจุดใดจุดหนึ่งออก test ทั้ง 628 ตัวยังผ่าน แต่แถว Timed out กลับไปขึ้น None โดยไม่มีใครรู้ ขัดกับกติกา "ลบโค้ดแล้ว test ยังผ่าน แปลว่า test ใช้ไม่ได้"
   - ตัว config ทดสอบได้ไม่ยาก ด้วยการ import config แล้วตรวจ `use.screenshot`
3. **เงื่อนไข "step ไม่เปิดหรือปิดหน้าหรือ context" ไม่มีอะไรบังคับ** (`step.ts:58-59`)
   - กรณีที่พัง: ระหว่างขั้นหนึ่งมี popup เปิด หรือมีหน้าปิด ใน context ที่อยู่ก่อนหน้า แล้วขั้นนั้นหมดเวลา ตำแหน่งจะเลื่อน และแถวได้ภาพของหน้าอื่น
   - spec ปัจจุบันยังไม่ละเมิด: `openAs` และ `close()` อยู่นอก step ทั้งหมด (`sign-up.spec.ts:69,96`, `auth.setup.ts:44,51,70,82`)
4. **ภาพตอนล้มไม่ได้เลื่อนขึ้นบนก่อนถ่าย** ภาพของตัวเองเลื่อนขึ้นบนเพราะ header ลอยค้างอยู่ (`step.ts:41-46`) แต่ภาพของ Playwright ไม่ได้ทำ
   - กรณีที่พัง: ขั้นที่เลื่อนหน้าลง เช่นกดปุ่ม Save ที่ 360px แล้วหมดเวลา header จะไปทับกลางภาพแบบเต็มหน้าและบังเนื้อหา ผลกระทบเป็นเรื่องหน้าตาเท่านั้น
5. **กรณีถูกหยุดกลางคัน (Interrupted) แถวอาจขึ้นผลผิด** (`step-rows.ts:55-64` เป็น logic เดิมที่ย้ายมาจาก excel-reporter)
   - Playwright ไม่บันทึก `result.error` เมื่อถูกหยุด (`workerProcessEntry.js:1147-1149`)
   - กรณีที่พัง: กด Ctrl-C หรือ CI ถูกยกเลิก ขั้นที่กำลังทำอยู่อาจขึ้น "Passed / As expected" และภาพเป็น None ทั้งที่ Playwright ถ่ายภาพตอนล้มไว้แล้ว (สถานะ interrupted นับเป็น failure)
6. **ข้อความ Summary และ README บอกเหตุของ None ในแผ่น Layout ไม่ครบ** ข้อความบอกแค่ "a size that did not run"
   - กรณีที่พัง: ขนาดที่รันแล้วแต่ `takeShot` ถ่ายไม่ได้ (ใน finally ของ `layout.spec.ts`) ก็ขึ้น None ผ่าน `excel-reporter.ts:160` และ `template.ts:70` เหมือนกัน
   - ส่วนนี้ไม่ได้แก้ใน diff นี้ เป็นแค่เรื่องถ้อยคำ
7. **นอก diff นี้: ภาพของแต่ละขั้นในสภาพของ commit นี้ไม่ได้รอให้หน้าโหลดเสร็จ** `step.ts:27-52` ขัดกับ SPEC 10 ("ถ่ายหลังหน้าโหลดเสร็จ") และกฎใน frontend/CLAUDE.md
   - ผู้สั่งงานแจ้งว่ามีงานต่อใน `step.ts` แล้ว ถ้างานนั้นไม่ได้แก้ข้อนี้ ข้อนี้คือ 🔴 ของระบบ แต่ไม่ใช่ของ diff นี้

### ยังไม่ได้ตรวจ
ยังไม่ได้ดูว่า test ที่หมดเวลาจริงให้ภาพที่ถูกหน้าในไฟล์ xlsx หรือไม่ เพราะห้ามรัน e2e ตอนนี้ความถูกต้องพิสูจน์ได้แค่จากการอ่านโค้ด Playwright 1.66.1 กับ unit test

## การจัดการ

| ข้อ | ผล | เหตุผลและหลักฐาน |
|---|---|---|
| คำเตือนเรื่อง tsbuildinfo ที่ใช้ร่วมกัน | ตรวจแล้ว | รัน `tsc -b --force` ในโฟลเดอร์จริง ไฟล์ cache ถูกเขียนใหม่จากโฟลเดอร์จริงทั้งสามไฟล์ และ exit 0 · หลังจากนั้นสำเนาใช้ `--incremental false` |
| 🟡1 ไม่มีอะไรเตือนตอนอัปเกรด Playwright | แก้แล้ว | test ใหม่ใน `tests/e2e/support/shots.test.ts` ตรวจว่า `@playwright/test` เป็น 1.66.1, `lib/index.js` ยังถ่ายตาม `_allPages()` และตั้งชื่อ `test-failed-N` แบบเดิม และ `_allPages()` ยังเรียงตาม context · test นี้ตรวจสภาพที่มีอยู่จึงผ่านตั้งแต่แรก ลองเปลี่ยนเวอร์ชันที่คาดเป็น 1.67.0 แล้ว test ล้ม |
| 🟡2 config และ `STEP_PAGE_NOTE` ไม่มี test | ไม่แก้ | การ import `playwright.config.ts` ใน unit test จะโหลด `.env.e2e` ที่มีรหัสผ่านเข้า process ของ unit test ผ่าน `env.ts` · `step()` ใช้ `test.info()` จึงรันได้แค่ใน Playwright · ส่วนที่อ่าน note และเลือกภาพมี test แล้ว (`step-rows.test.ts`) |
| 🟡3 กติกาห้ามเปิดหรือปิดหน้าในขั้นไม่มีอะไรบังคับ | ไม่แก้ | ตอนนี้ไม่มีขั้นใดทำ (ผู้ตรวจยืนยัน) กติกาเขียนไว้ใน doc ของ `step()` แล้ว |
| 🟡4 ภาพตอนล้มไม่เลื่อนขึ้นบน | ไม่แก้ | Playwright ถ่ายภาพนั้นเอง จึงสั่งเลื่อนหน้าก่อนไม่ได้ และกระทบแค่ความสวยงาม |
| 🟡5 Interrupted | ไม่แก้ในงานนี้ | logic เดิมที่ย้ายมาโดยไม่เปลี่ยน เกิดเฉพาะตอนกดหยุดหรือยกเลิก CI ซึ่งไม่ใช่รอบที่ใช้เป็นหลักฐาน จะแจ้ง Lead |
| 🟡6 ถ้อยคำเรื่อง None ของแผ่น Layout | แก้แล้ว | "a step whose picture could not be taken" → "a step or size whose picture could not be taken" ทั้งใน Summary และ README พร้อม test ใน `template.test.ts` ที่เห็น fail ก่อน |
| 🟡7 ภาพยังไม่รอโหลดในสภาพของ commit นี้ | แก้ใน commit ถัดไป | commit `test(frontend): wait for the page to finish loading before each picture` แก้ข้อนี้ และตรวจแยกใน `audit-2026-12-18-e2e-loading-r2.md` ซึ่งไม่เหลือ 🔴 · Lead จะ commit สองชุดนี้ติดกันและรัน CI รอบเดียวหลัง commit ที่สอง |
