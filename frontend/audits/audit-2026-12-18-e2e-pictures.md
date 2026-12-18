# Audit 2026-12-18: ฝังภาพลงในรายงาน Excel ของ E2E

- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เคยเห็นบทสนทนา ใช้ prompt กลางจาก `../CLAUDE.md`
- Spec ที่ให้: SPEC 10 แถว E2E (ฝังภาพข้างแถว), ความต้องการ 9 ข้อของผู้ใช้ที่ Lead ส่งมา, `frontend/CLAUDE.md` ย่อหน้า E2E และหัวข้อ Accessibility, หัวข้อ Test ใน `../CLAUDE.md`
- Diff: `scratchpad/pictures.diff` (เทียบกับสภาพหลังงาน console error): `e2e/report/xlsx.ts`, `e2e/report/template.ts`, `e2e/report/excel-reporter.ts`, `tests/e2e/report/xlsx.test.ts`, `README.md`, `tsconfig.app.json`
- ไฟล์ใหม่: `tests/e2e/report/template.test.ts`

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ: ภาพใน Excel ของรายงาน E2E

ผลโดยรวม: **ไม่พบ 🔴** โค้ดตรงกับ SPEC 10 และความต้องการทั้ง 9 ข้อเท่าที่อ่านโค้ดได้ มี 🟡 5 ข้อ ส่วนใหญ่เป็นช่องที่ test ยังไม่ได้พิสูจน์ ยังไม่มีการรัน e2e จริงหลังแก้ ผมจึงยืนยันไม่ได้ว่า Excel เปิดแล้วไม่ขึ้นหน้าต่างซ่อมไฟล์ และขนาดไฟล์จริงเป็นเท่าไร

**คำสั่งที่รันและผล**
- `npm run typecheck` ผ่าน (exit 0)
- `npm run lint` ผ่าน (exit 0)
- `npx vitest run tests/e2e` ผ่าน 8 ไฟล์ 57 test
- `npm test` ผ่าน 37 ไฟล์ 611 test
- `npx playwright test --list` ขึ้นรายการ 17 test ใน 6 ไฟล์ แปลว่า reporter โหลดได้
- ไม่ได้เปิด `.env.e2e` และไม่ได้รัน e2e

### ไล่ spec ทีละข้อ

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| SPEC 10: ฝังภาพของแต่ละขั้นและแต่ละการวัด layout ไว้ข้างแถว เปิดไฟล์เดียวก็เห็นครบ | ตรง (อ่านจากโค้ด) | `template.ts:178-179, 190-191` และ `207-208, 221-222` มีคอลัมน์ Picture ที่ฝังภาพ ส่วนไฟล์ภาพจริงอยู่ใน `xlsx.ts:317` |
| (1) แผ่น Steps ทุกแถวมีภาพ ถ้า fail ใช้ภาพตอนที่ fail | ตรง แต่มีข้อยกเว้น | `step.ts:67-68` ถ่ายภาพใน `finally` หลัง body fail และ `takeShot` ใช้ `fullPage` จากบนสุด (`step.ts:44-47`) ส่วน `excel-reporter.ts:155` อ่านภาพเข้าแถว ข้อยกเว้นคือถ้า page ปิดไปแล้ว เช่นหลัง timeout จะถ่ายไม่ได้ แถวนั้นจะเป็น "None" (`template.ts:71`) |
| (2) แผ่น Layout มีภาพเฉพาะแถวที่วัด | ตรง | `excel-reporter.ts:168-180` แถว Not run ไม่มี png, `excel-reporter.ts:198` แถวที่วัดมีภาพ และ test ที่ `template.test.ts:77-83` |
| (3) ย่อภาพคงสัดส่วน ความสูงแถวตามภาพ ไม่ทับแถวหรือคอลัมน์อื่น | ตรง | `xlsx.ts:87-91` ไม่ขยายภาพ ย่อให้กว้างไม่เกิน 300px และสูงไม่เกิน 480px, `xlsx.ts:141-143` ตั้งความสูงแถวแบบ customHeight ไม่เกิน 409, anchor อยู่ใน cell เดียว (`xlsx.ts:185-189`) ดูตัวเลขด้านล่าง |
| (4) เก็บภาพขนาดเต็มในไฟล์ | ตรง | `xlsx.ts:317` และ `330-333` เก็บ PNG ตามเดิม (stored) ไม่ย่อ test "keeps each picture at full size" เทียบ byte ตรงกัน |
| (5) ลิงก์และข้อความ Summary แถว "Pictures" | ตรงเป็นส่วนใหญ่ | ลิงก์อยู่ที่ `template.ts:74, 179, 208` ข้อความอยู่ที่ `template.ts:134-137` ซึ่งเกินจริงเล็กน้อย ดู 🟡1 |
| (6) OOXML ถูก Excel ไม่ขอซ่อม | ตรงจากการอ่าน แต่ตรวจกับ Excel จริงไม่ได้ | ดูรายละเอียดด้านล่าง |
| (7) ไม่เกิน 20 MB | ตรงตามโครงสร้าง แต่ยังไม่ได้วัดจากการรันจริง | ภาพแต่ละภาพเก็บครั้งเดียวแบบ stored ภาพในเครื่องจากรอบเก่ามี 97 ไฟล์ รวม 8.3 MB ไฟล์ Excel จึงน่าจะราว 8.4 MB |
| (8) ใช้ writer เดิม ไม่เพิ่ม library | ตรง | import แค่ `node:zlib` (`xlsx.ts:1`) และ `git diff` ของ package.json กับ package-lock ว่าง |
| (9) README ส่วนภาพ | ตรง | `README.md:83` ไม่เหลือข้อความเก่าที่บอกว่าภาพเป็นลิงก์ |
| frontend CLAUDE.md ย่อหน้า E2E | ตรง | ทุกขั้นมีภาพ, ไม่เพิ่ม dependency, แผ่น Not tested ยังอยู่ (`template.ts:225-234`) |
| frontend CLAUDE.md หัวข้อ Accessibility | ตรง | ภาพมี alt text (`descr`, `xlsx.ts:192`) และคำอธิบายแยกตาม project (`template.ts:190` มี test ที่ `template.test.ts:70-75`) สถานะยังมีข้อความ ไม่ใช้สีอย่างเดียว |
| root CLAUDE.md หัวข้อ Test | ตรง ยกเว้นข้อที่ตรวจไม่ได้ | path ของ test ตรงกับ source (`tests/e2e/report/template.test.ts`), ไม่มี `any`, test เดิมยังอยู่ครบ (`xlsx.test.ts:151-164`) ส่วนที่ว่าเขียน test ก่อนโค้ดหรือไม่ ตรวจไม่ได้ |

**ตัวเลขของข้อ (3)**
- คอลัมน์กว้าง 46 เท่ากับ 322px ขอบขวาของภาพอยู่ที่ 304px
- ภาพ 1280×800 ย่อเป็น 300×187.5px แถวสูง 147pt
- ภาพ 360×1450 ย่อเป็น 119×480px แถวสูง 366pt
- ภาพ 360×1360 ย่อเป็น 127×480px แถวสูง 366pt
- ภาพจริงที่สูงที่สุด 360×3149 ย่อเป็น 55×480px ยังเห็นทั้งหน้า
- แถวที่ข้อความสูงกว่าภาพ คำนวณความสูงเผื่อไว้มาก (`xlsx.ts:94-98`)

**รายละเอียดของข้อ (6)**
- `[Content_Types].xml` ประกาศ png และ drawing (`xlsx.ts:262, 271-274`)
- `<drawing>` อยู่หลัง `<hyperlinks>` ตามลำดับใน schema (`xlsx.ts:156-158`)
- rId ของ drawing ต่อจากลิงก์ ไม่ชนกัน (`xlsx.ts:145`)
- rels ของ sheet และของ drawing ชี้ path ถูก (`xlsx.ts:167, 202-206`)
- โครง anchor ครบ: from/to, nvPicPr, blipFill, spPr, clientData (`xlsx.ts:188-199`)
- header ของ zip ตั้ง method 0 ทั้ง local header และ central directory (`xlsx.ts:340, 353`)

### 🔴 ต้องแก้
ไม่พบ

### 🟡 ควรปรับ

1. **ข้อความ Summary แถว "Pictures" และ README:83 พูดเกินจริงเล็กน้อย**
   - ข้อความบอกว่า "Each step and each layout check shows its picture" แต่บางแถวขึ้น "None" ได้จริง
   - กรณีที่พัง: E2E-2 ถึง timeout กลางขั้น Playwright ปิด page ก่อน `finally` ได้ถ่ายภาพ `takeShot` จึงคืนค่า false (comment ใน `step.ts:40-43` ก็บอกไว้) แถวนั้นขึ้น "None" ขณะที่ Summary บอกว่าทุกขั้นมีภาพ ขนาดของ layout ที่ไม่ได้รันก็ขึ้น "None" เช่นกัน
   - ผู้ใช้ขอให้ข้อความนี้ตรงกับความจริง ควรเพิ่มประโยคเดียวว่าแถวที่ถ่ายภาพไม่ได้หรือไม่ได้รันจะขึ้น None

2. **ไม่มี test ที่ตรวจว่า XML ทุกส่วน well-formed**
   - test ตรวจด้วย regex เท่านั้น (`anchorsOf`, `relationsOf`)
   - กรณีที่พัง: ถ้าพิมพ์ `</xdr:pic>` ผิดหรือขาด tag ปิดใน `drawingXml` test ภาพทั้ง 8 ข้อยังผ่าน แต่ Excel จะขึ้นหน้าต่างซ่อมไฟล์ ซึ่งขัดข้อ (6)
   - Vitest ใช้ jsdom (`vite.config.ts:17`) จึงใช้ `DOMParser` ตรวจ XML ทุกส่วนได้โดยไม่ต้องเพิ่ม library

3. **test อ่านแค่ local header ของ zip ไม่ได้อ่าน central directory ซึ่งเป็นส่วนที่ Excel อ่าน**
   - กรณีที่พัง: ถ้าเปลี่ยน `xlsx.ts:353` กลับเป็น `central.writeUInt16LE(8, 10)` test ทุกข้อยังผ่าน แต่ภาพที่เก็บแบบ stored จะถูกประกาศว่าเป็น deflate และไฟล์เสีย

4. **ไม่มี test ไหนผ่านเพดานความสูงแถว `Math.min(TALLEST_ROW, …)` (`xlsx.ts:142`)**
   - แถวที่มีภาพสูงสุดแค่ 366pt ถ้าลบเพดานนี้ test ทั้งหมดยังผ่าน ขัดกับกติกาใน CLAUDE.md ที่ว่าลบโค้ดแล้ว test ต้อง fail
   - กรณีที่พัง: แถว Layout ที่มีภาพ และช่อง "Below 4.5:1" (กว้าง 60) มีราว 27 บรรทัดขึ้นไป จะได้ `ht` เกิน 409.5 ซึ่งเกินที่ Excel รับ

5. **การต่อภาพใน reporter ไม่มี test และยังไม่มีการรันจริงหลังแก้**
   - ส่วนที่ต่อภาพอยู่ที่ `excel-reporter.ts:54-61, 155, 198`
   - รายงานล่าสุด `D:\Code\egg-meeting-manager\frontend\test-results\e2e\e2e-report-2026-12-18-1109.xlsx` (11:13, 16.9 KB, 12 ส่วน ไม่มี `xl/media/` หรือ `xl/drawings/`) เก่ากว่าการแก้ `xlsx.ts` (14:41)
   - จากการอ่าน path ตรงกัน: `step.ts:47` เขียนภาพไปที่ `path.join(OUT_DIR, shot)` และ `readShot` อ่านจาก path เดียวกัน แต่ถ้าวันหลัง path เพี้ยน (เช่นใช้ `SHOTS_DIR` จน `shots/` ซ้อนกัน) ทุกแถวจะขึ้น "None" เงียบ ๆ และไม่มี test ไหนจับได้
   - ข้อ (6) Excel ไม่ขอซ่อม, ข้อ (7) ขนาดไฟล์ และหน้าตาจริงต้องรอผลรันกับ Compose แล้วเปิดใน Excel

### สิ่งที่ตรวจแล้วไม่ใช่ปัญหา
- การเพิ่ม `allowImportingTsExtensions` ใน `tsconfig.app.json` จำเป็น เพราะ `template.ts` import `./not-tested.ts` และโฟลเดอร์ `tests/` อยู่ใน project ของแอป ใช้คู่กับ `noEmit` ได้ และ typecheck ผ่าน
- ไม่มีปัญหาด้านความปลอดภัย: path ของภาพมาจากโค้ด test เอง และข้อความ alt text ผ่าน `escape` แล้ว

## การจัดการ

ไม่มี 🔴 จึงไม่ต้องตรวจรอบ 2 · ข้อที่เพิ่มพฤติกรรมเห็น test fail ก่อนเขียนโค้ด ส่วนข้อที่เป็น test กันของเดิม (🟡2–4) พิสูจน์ด้วยการทำโค้ดพังชั่วคราวทีละจุด แล้วคืนไฟล์ (cmp ตรง)

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 ข้อความ Summary และ README เกินจริง | แก้แล้ว | เพิ่ม "A row says None where there is no picture: a size that did not run, or a step after the page had closed." ทั้งใน Summary แถว Pictures และ README · test ใน `template.test.ts` ต้องเจอ "None" (fail ก่อนแก้) |
| 🟡2 ไม่มี test ว่า XML ทุกส่วน parse ได้ | แก้แล้ว | test ใหม่ parse ทุกไฟล์ .xml/.rels ด้วย `DOMParser` (jsdom ไม่ได้เพิ่ม library) ในไฟล์ที่มีภาพ ลิงก์ และข้อความที่มี `& < > "` · ลองเปลี่ยน `</xdr:pic>` เป็น `</xdr:pc>` ชั่วคราว: test fail แล้วคืนไฟล์ |
| 🟡3 test ไม่ได้อ่าน central directory ของ zip | แก้แล้ว | test ใหม่อ่าน directory ท้าย zip แบบที่ Excel อ่าน เทียบ method, ขนาด และ CRC กับ header ข้างไฟล์และกับข้อมูลจริง · ลองเปลี่ยนเป็น `central.writeUInt16LE(8, 10)` ชั่วคราว: test fail แล้วคืนไฟล์ |
| 🟡4 ไม่มี test ผ่านเพดานความสูงแถว | แก้แล้ว | test ใหม่: ภาพคู่กับข้อความ 40 บรรทัด แถวต้องไม่เกิน 409.5pt และสูงกว่า 300pt · ลองตัด `Math.min(TALLEST_ROW, …)` ชั่วคราว: test fail แล้วคืนไฟล์ |
| 🟡5 การต่อภาพใน reporter ไม่มี test / ยังไม่ได้รันจริง | แก้แล้วในส่วนโค้ด · รันจริงรอ Lead | ย้ายการอ่านภาพไป `e2e/support/shots.ts` (`shotFile`, `readShot`) ให้ `step.ts` เขียนภาพและ reporter อ่านภาพผ่าน `shotFile` ตัวเดียวกัน path จึงเพี้ยนแยกกันไม่ได้ · test ใหม่ `tests/e2e/support/shots.test.ts` (fail ก่อนเขียนโค้ด) · ลองให้ `readShot` อ่าน `shots/` ซ้อนตามกรณีที่ผู้ตรวจยก: test fail แล้วคืนไฟล์ · ผลจากระบบจริงรอ Lead รันแบบ CI |

ผู้เขียนลองกับภาพจริง 103 ภาพของ e2e-r9 ด้วยโค้ดสุดท้าย (สร้างรายงานใหม่จากแถวและภาพของ r9 ผ่าน `reportSheets` และ `workbook`):
- ไฟล์ 8.36 MB
- Excel (เปิดผ่าน COM ไม่แสดงหน้าต่าง) เปิดได้ ไม่มี log การซ่อมใน TEMP · Steps 37 ภาพ, Layout 66 ภาพ ทุกภาพอยู่ในช่องเดียว และย้ายและย่อขยายตามช่อง · แถวสูงสุด 367pt · ภาพแรก 225 × 126.6pt (ภาพ 1280×720) · alt text เช่น "Setup (setup), step 1: Open the app"
- LibreOffice (headless) เปิดแล้วบันทึกใหม่ เก็บภาพครบ 103 ภาพในช่องเดิม สัดส่วนคลาดไม่เกิน 0.07%

ระหว่างทำงานพบเองและแก้ก่อนส่งตรวจ: คำอธิบายภาพของขั้นเดียวกันใน desktop และ phone-dark ซ้ำกัน (103 ภาพ ได้ 94 แบบ) จึงใส่ project ในวงเล็บ และ test ข้อความยาวเดิมตั้ง 30 บรรทัด (450pt) ซึ่งขัดกับเพดาน 409pt ที่ test อีกข้อบังคับ จึงลดเป็น 20 บรรทัดก่อนโค้ดผ่าน

หลังแก้: typecheck 0, lint 0, vitest 38 ไฟล์ 616/616, build ผ่าน, ไม่มี mock ใน dist, `playwright test --list` 17 เทสต์
