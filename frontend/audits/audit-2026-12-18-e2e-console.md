# Audit 2026-12-18: เก็บ console error ใน E2E-4

- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เคยเห็นบทสนทนา ใช้ prompt กลางจาก `../CLAUDE.md`
- Spec ที่ให้: คำสั่งผู้ใช้ (E2E-4 เก็บ console error และ pageerror ต่อหน้าต่อขนาด), SPEC 8 แถว `GET /auth/me`, SPEC 10, `frontend/CLAUDE.md` ขั้น Smoke และย่อหน้า E2E, หัวข้อ Test ใน `../CLAUDE.md`
- Diff: `git diff -- e2e/layout.spec.ts e2e/report/excel-reporter.ts e2e/report/not-tested.ts e2e/report/template.ts e2e/support/notes.ts e2e/support/self-check.ts tests/e2e/support/notes.test.ts`
- ไฟล์ใหม่: `e2e/support/console.ts`, `tests/e2e/support/console.test.ts`

## ผลของผู้ตรวจ (คำต่อคำ)

ผลตรวจ: ไม่มีข้อ 🔴 และมี 🟡 อยู่ 5 ข้อ โค้ดทำตามที่ผู้ใช้สั่ง คือ E2E-4 เก็บ console error และ pageerror แยกทุกหน้า ทุกขนาด ทั้งสองธีม แล้วออกในรายงาน Excel แต่ยังยืนยันจากการรันจริงไม่ได้ เพราะห้ามรัน E2E

**คำสั่งที่รัน**
- `npm run typecheck`: ผ่าน (exit 0) และครอบ `tsconfig.e2e.json` ด้วย
- `npm run lint`: ผ่าน (exit 0)
- `npm test`: ผ่าน 35 ไฟล์ 592 test (รวม `tests/e2e` 6 ไฟล์ 38 test)
- `npx playwright test --list`: ได้ 17 test โดย E2E-4.1 ถึง 4.11 อยู่ใน project desktop
- ไม่ได้เปิด `.env.e2e` และไม่ได้รัน E2E

## ไล่ spec ทีละข้อ

1. **คำสั่งผู้ใช้: เก็บ console error และ pageerror ของแต่ละหน้าแต่ละขนาด: ตรง**
   - `e2e/support/console.ts:11-16` ฟังทั้ง `console` (เฉพาะ type `error`) และ `pageerror`
   - `console.ts:17` ล้างรายการทุกครั้งที่เรียก ใช้ `splice(0)`
   - `layout.spec.ts:59` เริ่มฟังก่อน `goto` ครั้งแรก
   - `layout.spec.ts:91` เก็บ error ของแต่ละขนาดไว้ใน `finally` จึงได้ทั้งตอนที่ขนาดนั้นผ่านและตอนที่ fail
   - หน้าครบทุก route ใน `src/routes.tsx:20-43` เทียบกับ case ใน `layout.spec.ts:118-214` (ยกเว้น `CrashPage` ซึ่งเป็นหน้า error ไม่ใช่ route)

2. **เป็นหลักฐานในรายงาน และทำให้ test fail: ตรง**
   - `layout.spec.ts:95` ใช้ `expect.soft(...).toEqual([])`
   - `notes.ts:47-48` ให้ `layoutOutcome` ตัดสินเป็น Failed เมื่อมี error
   - คอลัมน์ "Errors in the console" อยู่ที่ `template.ts:189` และ `:202` ลำดับตรงกับหัวตาราง
   - ค่ามาจากผลรันที่ `excel-reporter.ts:183` ไม่ได้กรอกเอง
   - **ตรวจไม่ได้:** ระบบจริงตอนนี้ไม่มี error จริงหรือไม่ เพราะห้ามรัน E2E

3. **ตรวจตัวเองก่อนวัดว่าหา error ที่รู้อยู่แล้วเจอ: ตรง แต่ยังไม่ครบ (ดู 🟡1)**
   - `self-check.ts:57-64` ตรวจว่าหน้าที่ไม่มี error ต้องได้รายการว่าง และหน้าที่มี error ต้องเจอทั้ง `console.error` และ `throw`
   - ข้อความในหน้า Summary ที่ `template.ts:121` ตรงกับที่โค้ดทำ

4. **SPEC 8 `GET /auth/me` (ตอบ `user: null` แทน 401 เพื่อไม่ให้มี error ใน console ก่อน login): ตรงในกรณีไม่มี session**
   - E2E-4.1 Login และ E2E-4.2 Sign Up เปิดโดยไม่มี cookie (`layout.spec.ts:115-135`)
   - เปิดดู Playwright 1.66 แล้ว (`node_modules/playwright-core/lib/coreBundle.js:40426-40437`) `Log.entryAdded` ถูกส่งออกมาเป็น console message ตาม level ของมัน ข้อความ "Failed to load resource … 401" จึงเป็น type `error` และจะถูกเก็บ
   - กรณี "session ใช้ไม่ได้" ไม่ได้อยู่ใน E2E-4 แต่มีชื่อในรายการไม่ได้ทดสอบ ("an expired session" ที่ `not-tested.ts:49`)

5. **SPEC 10 แถว Responsive และธีม (360, 768, 1280px ทั้งสองธีม): ตรง** `notes.ts:21-22` และ `layout.spec.ts:62-63` ส่วนเส้นทางของ Recruiter ที่ 360px มี project phone-dark อยู่ตามผล `--list`

6. **SPEC 10 แถว E2E, frontend/CLAUDE.md ย่อหน้า E2E และขั้น Smoke: ตรง**
   - `test:e2e` แยกจาก `npm test` (`package.json:15,17`)
   - รายงานสร้างด้วยสคริปต์ ไม่มี dependency ใหม่ (`git diff --stat` ของ `package.json` และ lockfile ว่าง)
   - เพิ่มแถวไม่ได้ทดสอบที่ `not-tested.ts:127-132` มีครบทั้งเหตุผลและผู้ที่ต้องทดสอบแทน ข้อความตรงกับโค้ด เพราะ E2E-1 ถึง 3 ไม่ได้เก็บ error จริง
   - จำนวนรายการไม่ได้ทดสอบยังถูกส่งเข้าผลสรุป (`excel-reporter.ts:211`)

7. **หัวข้อ Test ใน CLAUDE.md**
   - ไฟล์ test วาง path ตรงกับ source (`tests/e2e/support/console.test.ts` คู่กับ `e2e/support/console.ts`): ตรง
   - ไม่มี `any` มีแค่ `as unknown as Page` พร้อม comment ที่ `console.test.ts:15-16`: ตรง
   - test ตรวจพฤติกรรมจริง: ตรง ถ้าลบเงื่อนไข `consoleErrors` ใน `layoutOutcome` test ที่ `notes.test.ts:35-37` จะ fail
   - diff ของ `notes.test.ts` มีแต่บรรทัดที่เพิ่ม ไม่ได้ลบหรือ skip test: ตรง
   - เขียน test ก่อนโค้ดและเห็น fail หรือไม่: **ตรวจไม่ได้** เพราะไม่มีประวัติให้ดู

## ปัญหาที่พบ

🔴 ไม่มี

🟡1 **การตรวจตัวเองยังไม่ครอบ request ที่ fail ซึ่งเป็นกรณีของ SPEC 8 โดยตรง**
- หน้า `ERRORS` ที่ `self-check.ts:33` มีแค่ `console.error` กับ `throw`
- `console.test.ts:23` ใช้ข้อความ 401 ปลอมผ่าน `EventEmitter` จึงพิสูจน์ได้แค่รูปแบบข้อความ ไม่ได้พิสูจน์ว่า Playwright ส่ง event นี้มาจริง
- กรณีที่พัง: ถ้า Playwright รุ่นหน้าเปลี่ยนวิธีส่ง network log error แบบ 401 ของ `/auth/me` จะไม่ถูกเก็บ ทุกขนาดผ่านเงียบ ๆ และการตรวจตัวเองก็ยังผ่าน
- ทางแก้: เพิ่ม request ที่ตอบ 4xx ผ่าน `page.route` เข้าในหน้าทดสอบ แล้วตรวจว่ามีข้อความ "Failed to load resource"

🟡2 **ไม่เก็บ `console.assert` ที่ไม่ผ่าน**
- Playwright ให้ type เป็น `assert` (`node_modules/playwright-core/types/types.d.ts:21248`) และ DevTools แสดงเป็น error สีแดง แต่ `console.ts:12` รับแค่ `error`
- กรณีที่พัง: โค้ดหรือ library เรียก `console.assert(false, …)` แล้วหน้านั้นได้ Passed
- โอกาสเกิดต่ำ

🟡3 **error ที่มาช้าถูกนับให้ขนาดถัดไป หรือหายไปเลยถ้าเป็นขนาดสุดท้าย**
- error ถูกเก็บหลังรอ `networkidle`, 400ms และถ่ายภาพ (`layout.spec.ts:77-91`)
- กรณีที่พัง: request ที่ fail หลังจากนั้น เช่น retry ของ TanStack ที่รอ 1, 2, 4 วินาที หรือ timer ที่ refetch จะไปอยู่ในแถวของขนาดถัดไป และถ้าเป็นขนาดสุดท้าย (dark 1280) จะไม่ถูกบันทึกเลย
- ผลกระทบต่ำ เพราะ error ครั้งแรกมักอยู่ในช่วงที่เก็บ
- แถวไม่ได้ทดสอบที่ `not-tested.ts:127-132` ควรบอกด้วยว่าไม่ครอบ error ที่เกิดหลังหน้าโหลดเสร็จ

🟡4 **ช่องว่างในรายงานแปลได้สองแบบ**
- `excel-reporter.ts:164` และ `:183` ใส่ค่าว่างทั้งตอน "ตรวจแล้วไม่มี" และตอน "ไม่ได้รัน"
- `consoleErrors` เป็น optional (`notes.ts:39`) และ `notes.ts:48` ถือว่า undefined คือไม่มี error จึงได้ Passed
- ตอนนี้ยังไม่เกิดจริง เพราะ `takeShot` ไม่ throw (`step.ts:44-51`) ค่าจึงถูกกำหนดทุกครั้ง แต่ถ้าแถวที่ผ่านเขียนว่า "None" และทำให้ field นี้บังคับมีค่า จะเป็นหลักฐานที่ชัดกว่า

🟡5 **ไม่จำกัดความยาวเซลล์ Excel**
- Excel รับได้เซลล์ละไม่เกิน 32,767 ตัวอักษร แต่ `xlsx.ts` ไม่ได้ตัด และ `console.ts` ไม่ได้รวมข้อความที่ซ้ำกัน
- กรณีที่พัง: หน้าที่เขียน error ซ้ำหลายร้อยบรรทัดในขนาดเดียว จะทำให้ Excel แจ้งว่าไฟล์เสียหาย
- โอกาสเกิดต่ำ ใน production build ของ React และ antd ไม่มี warning ทีละแถว และคอลัมน์ `low` เดิมก็มีความเสี่ยงแบบเดียวกัน

## ยังตรวจไม่ได้
- ผลรันจริงของ E2E-4 และการตรวจตัวเองใน Chromium (ห้ามรัน E2E)
- ลำดับที่เขียน test ก่อนโค้ด
- ภาพหน้าจอและไฟล์ Excel จริง

## การจัดการ

ไม่มี 🔴 จึงไม่ต้องตรวจรอบ 2 · ทุกข้อที่แก้มี test ที่เห็น fail ก่อนเขียนโค้ด (4 ข้อ fail ด้วยเหตุผลด้านพฤติกรรม หลังใส่ `consoleCell` เปล่าไว้ให้ import ได้)

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 self-check ไม่ครอบ request ที่ fail | แก้แล้ว | `self-check.ts` ใช้ `page.route` ตอบ 401 ให้ `/refused` ที่ `http://self-check.test` และต้องเจอ "Failed to load resource" ที่มี 401 และ `/refused` · ลองใน Chrome ก่อนว่า Playwright ส่งข้อความนี้มาเป็น type `error` พร้อม URL · ลองทำตัวเก็บพังให้ข้าม "Failed to load resource" ชั่วคราว: self-check บอก "a request that the server refused with 401 was not found" แล้วคืนไฟล์เดิม (cmp ตรง) |
| 🟡2 ไม่เก็บ `console.assert` | แก้แล้ว | `console.ts` เก็บ type `assert` เป็น "Assertion failed: …" (Chrome ส่งแค่ข้อความ ไม่มีคำนำหน้า ลองแล้ว) · test ใหม่ใน `console.test.ts` · หน้า `ERRORS` ของ self-check มี `console.assert(false, …)` · ลองตัด `assert` ออกชั่วคราว: self-check บอก "a console.assert that failed was not found" แล้วคืนไฟล์เดิม |
| 🟡3 error ที่มาช้า | ไม่แก้ในโค้ด บอกในรายงาน | แถว Not tested บอกแล้วว่าเก็บตั้งแต่เริ่มขนาดจนถ่ายภาพ error ที่มาทีหลัง เช่น request ที่ลองใหม่หลังจากนั้นไม่กี่วินาที จะไปนับในขนาดถัดไป และหลังขนาดสุดท้ายจะไม่เห็น ตามที่ผู้ตรวจเสนอ · ไม่เพิ่มเวลารอ เพราะต้องรอทุกขนาด (11 หน้า × 6 ขนาด) และครั้งแรกที่ request ล้มถูกบันทึกทันทีในขนาดของมันอยู่แล้ว |
| 🟡4 ช่องว่างแปลได้สองแบบ | แก้แล้ว | `LayoutNote.consoleErrors` บังคับมีค่า (`layout.spec.ts` เริ่มด้วย `[]`) · `consoleCell` ใน `notes.ts` เขียน "None" เมื่อไม่มี error และ reporter ใช้ตัวนี้ · test ใหม่ใน `notes.test.ts` · ลองป้อนผลปลอมให้ reporter: ขนาดที่วัดแล้วขึ้น "None" ขนาดที่ไม่ได้รันเป็นช่องว่าง |
| 🟡5 ไม่จำกัดความยาวเซลล์ | แก้แล้ว | `console.ts` รวม error ที่ซ้ำเป็น "300 times: …" · `xlsx.ts` ตัดข้อความเซลล์ที่เกิน 32,767 ตัว ให้ลงท้ายด้วย "…" นับหลังลบอักขระควบคุม ก่อนแปลงเป็น `&lt;` (ครอบคอลัมน์ `low` เดิมด้วย) · test ใหม่ `tests/e2e/report/xlsx.test.ts` คลาย zip แล้วอ่านเซลล์ · ลองป้อนผลปลอม: เซลล์ยาว 40,000 ตัวเหลือ 32,767 และลงท้ายด้วย "…" |

ลองบนแอป mock (Chrome): Login, Sign Up, Dashboard, Meeting History, Schedule, Edit, Candidate, ประวัติของ Candidate, Team, My Calendar และ Not Found ที่ 360, 768, 1280px ทั้งสองธีม ด้วยตัวเก็บรุ่นที่แก้แล้ว: ไม่มี error ใน console

หลังแก้: typecheck 0, lint 0, vitest 36 ไฟล์ 598/598, build ผ่าน, ไม่มี mock ใน dist, `playwright test --list` 17 เทสต์ · ผลจากระบบจริงรอ Lead รันแบบ CI
