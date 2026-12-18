# Audit 2026-12-18 รอบ 2: ภาพในรายงาน Excel ของ E2E หลังตัดคอลัมน์ Picture file

- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เคยเห็นบทสนทนา ใช้ prompt กลางจาก `../CLAUDE.md`
- Spec ที่ให้: SPEC 10 แถว E2E, `frontend/CLAUDE.md` ย่อหน้า E2E และ Accessibility, หัวข้อ Test ใน `../CLAUDE.md`, `openapi.yaml` (ไม่เกี่ยว) และข้อกำหนดของผู้ใช้ 10 ข้อ (a–j) รวมข้อใหม่: มีคอลัมน์ Picture คอลัมน์เดียว ไม่มี Picture file หรือลิงก์, Summary และ README ไม่พูดถึงลิงก์หรือไฟล์ภาพแยก, ตัดโค้ดลิงก์ที่ไม่ใช้, ยังเขียน `shots/` เหมือนเดิม
- Diff: `scratchpad/pictures-r2.diff` (งานภาพทั้งหมดเทียบกับสภาพหลังงาน console error): `e2e/report/xlsx.ts`, `e2e/report/template.ts`, `e2e/report/excel-reporter.ts`, `e2e/support/step.ts`, `tests/e2e/report/xlsx.test.ts`, `README.md`, `tsconfig.app.json`
- ไฟล์ใหม่: `e2e/support/shots.ts`, `tests/e2e/report/template.test.ts`, `tests/e2e/support/shots.test.ts`

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ: งานฝังภาพในรายงาน Excel ของ E2E (รอบ pictures-r2)

**ไม่พบ 🔴** ส่วน 🟡 มี 3 ข้อ ไล่ spec ทุกข้อแล้ว โค้ดทำตามครบ เว้นกรณีขอบ 2 กรณี (🟡1, 🟡2) ที่ยังไม่ตรงข้อ a และ e

### สิ่งที่รันจริง
- `npm run typecheck` ผ่าน (exit 0)
- `npm run lint` ผ่าน (exit 0)
- `npx vitest run --maxWorkers=2 tests/e2e` ผ่าน 9 ไฟล์, 63 test
- `npx vitest run --maxWorkers=2` ทั้งชุด ผ่าน 38 ไฟล์, 617 test
- `npx playwright test --list` ผ่าน (17 test) แปลว่า reporter, `step.ts` และ `shots.ts` โหลดได้ตอนรันจริง
- ลอง `DOMParser` ของ jsdom แบบไม่เขียนไฟล์: XML ที่เสีย, prefix ที่ไม่ได้ประกาศ, attribute ซ้ำ และ `&` เดี่ยว ต่างได้ `parsererror` จึงพิสูจน์ได้ว่า test "XML parses" (`tests/e2e/report/xlsx.test.ts:274`) จับไฟล์เสียได้จริง
- อ่านรายงานเก่าใน `frontend/test-results/e2e-2026-12-18-1418-*` และ `-1512-*` ด้วย Python zipfile: ทั้งสองฉบับมาจากโค้ดรุ่นก่อน ยังมีคอลัมน์ "Picture file" และ hyperlink จึงใช้เป็นหลักฐานของโค้ดรุ่นนี้ไม่ได้

ข้อแจ้ง: grep ครั้งหนึ่งในโฟลเดอร์ `frontend` ดึงบรรทัดจาก `audits/` ติดมาด้วยโดยไม่ตั้งใจ ผมไม่ได้ใช้ข้อมูลส่วนนั้นตัดสิน และ grep ครั้งหลังจากนั้นตัด `audits/` ออกแล้ว

### ไล่ spec ทีละข้อ

**SPEC 10 แถว E2E (`docs/SPEC.md:736`), ฝังภาพของแต่ละขั้นและแต่ละการวัด layout ไว้ข้างแถว: ตรง (ตามโค้ด)**
- `template.ts:184`, `:213` ส่ง PNG ของแถวเข้าคอลัมน์ Picture
- `xlsx.ts:172-198` วาด `twoCellAnchor` ไว้ในช่องนั้น
- `xlsx.ts:305` เก็บภาพเป็น `xl/media/imageN.png` ในไฟล์ จึงไม่มีอะไรชี้ออกไปนอกไฟล์

**ข้อกำหนดของผู้ใช้**
- **a. Steps ทุกแถวมีภาพ ถ้า fail ใช้ภาพตอน fail: ตรง ยกเว้นกรณี timeout**
  - `step.ts:66-74` ถ่ายภาพใน `finally` หลัง body ล้ม
  - `excel-reporter.ts:145` อ่านภาพเข้าแถว
  - note ถูกบันทึกตอนขั้นเริ่ม (`step.ts:63-64`) แถวใน Steps จึงมีเฉพาะขั้นที่เริ่มแล้ว
  - ข้อยกเว้นดู 🟡1
- **b. Layout มีภาพเฉพาะแถวที่วัดจริง: ตรง**
  - แถว "Not run" ไม่มี `png` (`excel-reporter.ts:158-169`)
  - แถวที่วัดแล้วอ่านภาพ (`:186`) และ `layout.spec.ts:89-90` ถ่ายภาพใน `finally` แม้ขนาดนั้นจะล้ม
  - ระหว่างรอบไม่มีภาพเก่าค้าง เพราะ `excel-reporter.ts:97` ลบ `shots/` ตอนเริ่มรอบ และ `playwright.config.ts:18` ตั้ง `retries: 0`
- **c. ย่อให้พอดีช่อง คงสัดส่วน แถวสูงพอ ไม่ทับช่องอื่น: ตรง**
  - กว้าง: `fitPicture` (`xlsx.ts:85-89`) จำกัดกว้างไม่เกิน 300px และสูงไม่เกิน 480px ภาพเริ่มที่ 4px และจบไม่เกิน 304px ส่วนคอลัมน์กว้าง 46 (`template.ts:72`) ได้ 322px
  - สูง: แถวสูง (h+8)×0.75pt (`xlsx.ts:128`, `:138-139`) ภาพจบที่ (h+4)px ภาพสูงสุดได้ราว 366pt ต่ำกว่าเพดาน 409
  - ช่องเดียว: `to` อยู่ช่องเดียวกับ `from` (`xlsx.ts:179-180`) และล็อกสัดส่วนด้วย `noChangeAspect` (`:183`)
  - test ที่ยืนยัน: `xlsx.test.ts:172`, `:213`, `:230`, `:315`
- **d. เก็บภาพขนาดเต็มในไฟล์: ตรง** ไฟล์เก็บ byte เดิมแบบ stored (`xlsx.ts:318-321`) และ `xlsx.test.ts:204` เทียบ byte ทุกตัว
- **e. มีคอลัมน์ "Picture" คอลัมน์เดียว ไม่มี "Picture file" หรือลิงก์ แถวที่ไม่มีภาพขึ้น "None": ตรง ยกเว้นกรณี PNG เสีย**
  - `template.ts:69`, `:72`, `:173`, `:200`
  - test: `template.test.ts:79-115`
  - ข้อยกเว้นดู 🟡2
- **f. ข้อความ Pictures ใน Summary และ README ไม่พูดถึงลิงก์หรือไฟล์แยก: ตรง** `template.ts:129-132` และ `README.md:83` ส่วน `../README.md` และ `docs/*.md` ก็ไม่มีข้อความแบบนั้น
- **g. ตัดโค้ดลิงก์ทิ้ง: ตรง**
  - ไม่เหลือ style `link`, `<hyperlinks>` หรือ `encodeURI`
  - `fonts count="3"` และ `cellXfs count="8"` ตรงกับจำนวนรายการและลำดับของ `STYLES` (`xlsx.ts:31`, `:204-228`)
  - xf ของ title ใช้ `fontId="2"` ซึ่งตอนนี้คือตัวหนา 14 ถูกต้อง
- **h. ยังเขียนภาพลง `test-results/e2e/shots/`: ตรง** `step.ts:17-20` ร่วมกับ `:48` และ `shots.ts:5` ส่วน `env.ts:48-49` กำหนด OUT_DIR
- **i. Excel เปิดได้โดยไม่ขึ้นหน้าต่างซ่อม: ตรงตามที่อ่านได้ แต่ยังไม่ได้เปิดใน Excel จริง**
  - ลำดับ `<drawing>` อยู่หลัง `autoFilter` ตาม schema (`xlsx.ts:150-152`)
  - ประเภท rels ของ drawing และ image, content type ของ png และ drawing (`:154-159`, `:195`, `:250`, `:259-262`)
  - ลำดับลูกของ `xdr:pic` ถูก และมี `clientData`
  - zip header กับ central directory ตรงกัน (`xlsx.test.ts:287`)
  - ไม่มีเครื่องมือเปิดด้วย Excel จริงในการตรวจนี้
- **j. ไม่เพิ่ม library: ตรง** ใช้แค่ `node:zlib` และ `package.json` ไม่ได้เปลี่ยน

**`frontend/CLAUDE.md` ย่อหน้า E2E**
- ถ่ายและแนบภาพทุกขั้น: ตรง (`step.ts:69-73`)
- รายงานออกจากสคริปต์ด้วย template ของโปรเจกต์: ตรง
- มีรายการสิ่งที่ไม่ได้ทดสอบ: ตรง (`template.ts:216-225`)
- "ใช้กับรายงานทุกฉบับ รวมถึงฉบับที่สร้างใหม่จากผลรอบเก่า": ตรวจไม่ได้ ใน repo ไม่มีสคริปต์สร้างรายงานใหม่จากผลรอบเก่า และรายงานเก่าใน `test-results/` ยังเป็นรูปแบบเดิมที่ผิดข้อ e และ g
- "เปิดดูภาพจริงอย่างน้อยภาพแรกของทุกเส้นทาง": เป็นขั้นตอนทำงาน ตรวจจากโค้ดไม่ได้

**Accessibility:** งานนี้ไม่ได้แตะหน้าจอแอป ในรายงานมี alt text ต่อภาพ (`xlsx.ts:182`, `template.ts:184`, `:213`) และสถานะเป็นข้อความเสมอ ไม่ใช้สีอย่างเดียว: ตรง

**`CLAUDE.md` หัวข้อ Test:** path ของ test สะท้อน source ทั้ง 3 ไฟล์ และไม่มี skip: ตรง ส่วน "ลบโค้ดแล้ว test ต้อง fail" ไม่ตรงในจุดที่ reporter ต่อภาพเข้าแถว ดู 🟡3

### 🟡 ควรปรับ
1. **ขั้นที่ล้มเพราะ test timeout ไม่มีภาพ ขัดข้อ a**
   - กรณีที่พัง: E2E-1 หรือ E2E-2 ใช้เวลาเกิน 90s กลางขั้น Playwright ปิด page ก่อน `finally` ของ `step.ts:68-69` จะได้ถ่าย ผลคือ `takeShot` คืน false (`step.ts:48-51`) และแถวที่ "Timed out" ขึ้น "None"
   - ข้อความ Summary (`template.ts:131`) และ README ยอมรับข้อยกเว้นนี้ไว้ แต่ข้อ a ระบุว่าขั้นที่ fail ต้องมีภาพตอน fail
   - ปัจจุบันตั้ง `screenshot: 'off'` (`playwright.config.ts:34`) ถ้าเปลี่ยนเป็น `only-on-failure` Playwright จะถ่ายภาพก่อนปิด page และใช้เป็นภาพสำรองได้
   - เกิดได้ไม่บ่อยเพราะ action และ expect timeout 15s มักทำให้ล้มก่อน จึงให้ผู้ใช้ตัดสิน
2. **PNG ที่อ่านได้แต่ไม่ใช่ PNG หรือเป็นไฟล์ 0 byte ทำให้ช่องว่าง แทนที่จะขึ้น "None" ขัดข้อ e**
   - `template.ts:69` เช็คแค่ว่ามี buffer ไหม (buffer 0 byte ก็นับว่ามี) แล้วตั้ง `value: ''`
   - `xlsx.ts:124-125` ทิ้งภาพที่ `pngSize` คืน null ช่องจึงว่างเปล่า
   - test `xlsx.test.ts:323` ส่ง `value: 'None'` เข้าไปเอง จึงไม่ครอบกรณีนี้
   - กรณีที่พัง: ไฟล์ภาพถูกเขียนค้างครึ่งเดียวเพราะ process ถูก kill หรือดิสก์เต็ม โอกาสเกิดต่ำ
3. **การต่อภาพใน `excel-reporter.ts:145` และ `:186` ไม่มี test**
   - ถ้าลบ `readShot` ออก หรือส่ง dir ผิด เช่น `readShot(SHOTS_DIR, …)` จน `shots/` ซ้อนสองชั้น ทุกแถวจะขึ้น "None" เงียบ ๆ และ test ทั้ง 617 ตัวยังผ่าน
   - `shots.test.ts:13` พิสูจน์แค่ว่า `readShot` กับ `shotFile` ใช้ dir เดียวกันภายใน test ไม่ได้พิสูจน์ว่า `step.ts` และ reporter ส่ง `OUT_DIR` ตัวเดียวกัน (ซึ่งตอนนี้ส่งตรงกันจริงจากการอ่านโค้ด)
   - test `template.test.ts:102` ("puts no link") ใช้ byte ที่ไม่ใช่ PNG (`:19`) จึงไม่เคยสร้าง drawing และ field `shot` ที่ใส่ผ่าน `Object.assign` ก็ไม่ถูกอ่าน test นี้จึงไม่ได้ตรวจส่วน drawing และ rels จริง
   - และยังไม่มีรายงานที่สร้างจากโค้ดรุ่นนี้ให้ตรวจผลจริงเลย

### ยังไม่ได้ตรวจ
- เปิดไฟล์ใน Microsoft Excel จริง เพื่อดูว่าไม่ขึ้นหน้าต่างซ่อมไฟล์ และภาพอยู่ในช่องตาม DPI จริง
- ผลจากการรัน E2E จริงด้วยโค้ดรุ่นนี้ เพราะห้ามรัน `npm run test:e2e`
- รายงานใน `frontend/test-results/` เป็นรุ่นเก่าทั้งหมด ยังมี "Picture file" และลิงก์ภายนอก ถ้าจะใช้ฉบับไหนส่งต้องสร้างใหม่ด้วยโค้ดนี้

ไม่ได้แก้ไฟล์ใด ๆ และไม่ได้สร้างไฟล์

## การจัดการ

ไม่มี 🔴 จึงไม่ต้องตรวจรอบ 3

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 ขั้นที่ล้มเพราะ test timeout ไม่มีภาพ | ไม่แก้ รอผู้ใช้ตัดสิน | ข้อยกเว้นนี้มีตั้งแต่รอบแรก และ Summary กับ README บอกไว้แล้วว่าขั้นหลังหน้าปิดขึ้น None · ถ้าผู้ใช้ต้องการ ทำได้โดยตั้ง `screenshot: 'only-on-failure'` ใน `playwright.config.ts` แล้วให้ reporter ใช้ภาพนั้นกับแถวที่ timeout เมื่อขั้นนั้นถ่ายเองไม่ได้ |
| 🟡2 PNG ว่างหรือไม่ครบทำให้ช่องว่าง ไม่ขึ้น None | แก้แล้ว | `pngSize` ใน `xlsx.ts` รับเฉพาะ PNG ที่ครบ คือมี signature, IHDR และจบด้วย chunk IEND · export `isPng` ให้ `template.ts` ใช้ แถวที่ภาพว่าง ขาดต้น หรือขาดท้าย ขึ้น "None" · test ใหม่ 2 ข้อ (template: ว่าง ขาดต้น ขาดท้าย ทั้ง Steps และ Layout · xlsx: PNG ขาดท้ายไม่ถูกวาด) เห็น fail ก่อนแก้ · ภาพจริงทั้ง 710 ภาพใน 7 โฟลเดอร์ผ่านตัวตรวจใหม่ |
| 🟡3 การต่อภาพใน reporter ไม่มี test | แก้บางส่วน | ข้อมูลภาพใน `template.test.ts` เปลี่ยนเป็น PNG จริง (ย้ายตัวสร้าง PNG ไปที่ `tests/e2e/report/png.ts` ใช้ร่วมกับ `xlsx.test.ts`) และ test "puts no link" ต้องเห็นภาพที่วาด 2 ภาพ จึงตรวจส่วน drawing และ rels จริงด้วย · ส่วนการเรียก `readShot` ใน reporter ไม่ได้เขียน unit test เพราะ reporter เขียนลง `test-results/e2e/` จริงและลบ `shots/` ตอนเริ่ม ต้องเปลี่ยนโครงให้กำหนดโฟลเดอร์ได้ก่อน · ใช้ผลรัน E2E จริงตรวจแทน: Lead รันแบบ CI ด้วยโค้ดนี้ และนับว่าภาพในไฟล์เท่ากับจำนวนแถว |

test ที่แก้เพราะผู้ใช้สั่งตัดคอลัมน์ Picture file (ไม่ได้แก้เพื่อให้ผ่าน):
- `template.test.ts`: test แรกเคยตรวจลิงก์ใน Picture file ตอนนี้ตรวจว่า Picture เป็นคอลัมน์สุดท้ายและไม่มี Picture file · test ของ Layout ตัดบรรทัดลิงก์ออกแล้วตรวจแบบเดียวกัน · test ของ Summary เคยต้องเจอ "shots folder" ตอนนี้ต้องไม่เจอ shots, Picture file หรือ link · ข้อมูลทดสอบเอาฟิลด์ `shot` ออก เพราะ row ไม่มีฟิลด์นี้แล้ว
- `xlsx.test.ts`: test ที่ตรวจลำดับ `<hyperlinks>` กับ `<drawing>` ตอนนี้ตรวจว่า `<drawing>` อยู่หลัง `<autoFilter>` และ sheet มี relationship เดียว · test XML parse ใช้ข้อความที่มี `" < &` แทนเซลล์ลิงก์ · คอลัมน์ที่ 3 ของข้อมูลทดสอบเปลี่ยนชื่อเป็น Result
- test ใหม่ "puts no link in the report" fail ก่อนแก้โค้ด (ครั้งแรกผ่านเพราะข้อมูลทดสอบไม่มีที่อยู่ไฟล์ภาพ จึงเพิ่มที่อยู่ให้เหมือนที่ reporter รู้ แล้วเห็น fail)

ข้อ "ยังไม่ได้ตรวจ" ของผู้ตรวจ:
- รายงานใน `test-results/` สร้างใหม่ด้วยโค้ดนี้แล้วทั้ง 7 โฟลเดอร์ ไม่มี Picture file และไม่มีลิงก์ ข้อความช่องอื่นเหมือนเดิม (เทียบทุกช่องทั้งกับไฟล์ก่อนหน้าและกับไฟล์ต้นฉบับ ต่างกัน 0)
- Excel ผ่าน COM เปิด 2 ไฟล์ (1512 และ 1109) ไม่มี log การซ่อม ทุกภาพอยู่ในช่องเดียว และย้ายและย่อตามช่อง
- การรัน E2E จริงด้วยโค้ดนี้รอ Lead

หลังแก้: typecheck 0, lint 0, `tsc -p tsconfig.e2e.json` 0, vitest 38 ไฟล์ 619/619, build ผ่าน, ไม่มี mock ใน dist, `playwright test --list` 17 เทสต์
