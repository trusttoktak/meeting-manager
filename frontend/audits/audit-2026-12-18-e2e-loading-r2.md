# Audit 2026-12-18: รอหน้าโหลดเสร็จก่อนถ่ายภาพ E2E (รอบ 2)

- งาน: ห้ามถ่ายภาพหลักฐานขณะหน้ายังโหลดไม่เสร็จ (ผู้ใช้สั่งผ่าน Lead) · commit `test(frontend): wait for the page to finish loading before each picture`
- ไฟล์ที่ตรวจ: `e2e/support/loading.ts` (ใหม่), `tests/e2e/support/loading.test.tsx` (ใหม่), `e2e/support/step.ts`, `e2e/layout.spec.ts`, `e2e/support/self-check.ts`, `e2e/auth.setup.ts`, `e2e/report/template.ts`, `README.md`, `tests/e2e/report/template.test.ts`
- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เคยเห็นรอบ 1 ใช้ prompt กลางจาก `../CLAUDE.md`
- งานภาพของขั้นที่หมดเวลาตรวจแยกใน `audit-2026-12-18-e2e-pictures-r3.md` และ `-r4.md`

## ผลของผู้ตรวจ (คำต่อคำ)

ไม่พบข้อ 🔴 มี 🟡 สองข้อ ข้อกำหนด a–f ตรงทุกข้อตามที่อ่านโค้ด แต่ยังไม่ได้รัน E2E จริงตามที่สั่งห้าม จึงยืนยันพฤติกรรมกับแอปจริงไม่ได้

**สิ่งที่รันแล้ว**
- `npm run typecheck` ผ่าน
- `npm run lint` ผ่าน
- `npx vitest run tests/e2e --maxWorkers=2`: 11 ไฟล์ 92 test ผ่าน
- `npx vitest run --maxWorkers=2` ทั้งชุด: 40 ไฟล์ 646 test ผ่าน
- `npx playwright test --list`: โหลดได้ 17 test
- ไม่ได้รัน E2E และไม่ได้เปิด `.env.e2e`

## ไล่ spec ทีละข้อ

**SPEC 10 แถว E2E "ถ่ายหลังหน้าโหลดเสร็จ ถ้ารอแล้วยังไม่เสร็จ ขั้นนั้นไม่ผ่าน": ตรง**
- `e2e/support/step.ts:73-86` ห่อ body ด้วย `pictureOnceLoaded`
- `e2e/layout.spec.ts:72-101` ก็ใช้ตัวเดียวกัน
- ใน e2e ไม่มีที่ถ่ายภาพอื่นนอกจากสองจุดนี้ ตรวจด้วย grep `screenshot(`/`takeShot(`

**a. รอตัวบอกการโหลดหายหมดและรอ request หยุด ก่อนถ่ายทั้งภาพ step และ layout: ตรง**
- `e2e/support/loading.ts:21-31` หา `[aria-busy="true"]`, `.ant-spin-spinning`, `.ant-skeleton` และ `.anticon-spin` เฉพาะที่มองเห็นอยู่
- เทียบกับ antd 6.7.4 แล้ว `node_modules/antd/es/spin/index.js:117,128` ใส่ทั้ง `-spinning` และ `aria-busy`
- ตรงกับสิ่งที่แอปใช้จริง:
  - `PageStatus.tsx:27-28`
  - `DayMeetings.tsx:28`
  - `MonthCalendar.tsx:148`
  - `ActivityList.tsx:18`
  - `MeetingFilterBar.tsx:34`
  - `DashboardPage.tsx:74`
- `loading.ts:94` จะถ่ายเมื่อไม่มีตัวบอกการโหลด ไม่มี request ค้าง และเงียบมาแล้ว ≥ 500 ms นับจากจบ body และจาก request ล่าสุด
- 500 ms ยาวกว่าช่วงหน่วงก่อนค้นหา 300 ms (`useSearchText.ts:3`, `useDebounced.ts:5`)
- `loading.ts:95-97` ถ่ายซ้ำถ้ามี request เริ่มหรือจบระหว่างถ่าย หรือตัวบอกการโหลดกลับมา
- Layout รอก่อน `then` ด้วย (`layout.spec.ts:81-84`)

**b. หมดเวลาแล้วขั้นต้องล้มพร้อมข้อความ: ตรง**
- `loading.ts:99-104` โยน `The page was still loading after 15 s: <สิ่งที่ยังโหลด / a request to <path>>`
- ใน step ข้อความนี้โยนออกจาก `test.step` (`step.ts:73-86`)
- ใน layout บันทึกลง `note.error` แล้ว rethrow (`layout.spec.ts:102-104`)
- `report/step-rows.ts:59-63` ใช้บรรทัดแรกของ error เป็นช่อง Actual
- ข้อความในรายงาน `template.ts:133` ตรงกับ `README.md:83`

**c. ขั้นที่ body ล้มแล้วยังถ่ายภาพทันที ไม่ล้มซ้อน: ตรง**
- `loading.ts:160-165` เมื่อ body ล้มจะเรียก `shoot()` ทันทีแล้ว rethrow error เดิม ไม่เข้าตัวรอ
- `takeShot` ไม่เคย throw (`step.ts:46-53`)
- มี test `loading.test.tsx:290-297` ยืนยันว่าได้ภาพที่ `at: 0` และ error เป็นตัวเดิม
- `loading.test.tsx:299-320` ยืนยันว่าไม่วัด layout บนหน้าที่ body ล้ม

**d. ข้อยกเว้นสำหรับขั้นที่ผลตาม SPEC คือหน้าที่กำลังโหลด: ตรง เพราะไม่มีขั้นที่เข้าข่าย**
- grep ใน `e2e/*.spec.ts` และ `auth.setup.ts` ไม่พบขั้นใดที่ผลคาดหวังเป็นหน้ากำลังโหลด
- `report/not-tested.ts:103` ระบุว่าสถานะ loading/error ของแต่ละหน้าไม่ได้ทดสอบ
- `step()` ยังไม่มีช่องให้ประกาศข้อยกเว้นพร้อมเหตุผล ถ้าวันหน้าต้องใช้ต้องเพิ่มเอง ตอนนี้ไม่ใช่ปัญหา

**e. self-check พิสูจน์ว่าตัวรอจับหน้าที่ยังโหลดได้จริง: ตรง**
- `auth.setup.ts:20-23` รัน `missedLoading` ใน `beforeAll` ก่อนภาพแรกของรอบ ถ้าพลาดจะ throw ทำให้ setup ล้ม และทุก project ที่พึ่ง setup ไม่ได้รัน
- `self-check.ts:129-200` รันใน Chromium จริงด้วย `pictureOnceLoaded`, `loadingOnPage` และ `watchRequests` ตัวจริง:
  - ตัวบอกการโหลด 4 แบบที่ไม่หยุด (กล่อง busy, วงหมุน, skeleton, ไอคอนหมุน) ต้องล้มด้วยข้อความ "still loading" และต้องมีภาพ
  - หน้าที่ซ่อนวงหมุนไว้และมี `aria-busy="false"` ต้องผ่านและมีภาพเดียว
  - การค้นหาที่เริ่มช้า 300 ms ต้องได้ภาพหลังผลขึ้น ข้อนี้พิสูจน์ว่าช่วงเงียบ 500 ms ต้องมีจริง
  - request ที่ไม่มีคำตอบต้องล้มด้วย "a request to /never"
- ส่วน unit test ใน `loading.test.tsx` ตรวจกับ component antd จริงใน jsdom ว่า class ที่หาตรงกับ antd 6 และตรวจจังหวะเวลาของ `untilLoaded` ด้วย fake timers ทุก test ตรวจพฤติกรรมจริง ถ้าลบโค้ดส่วนนั้นออก test จะล้ม

**f. request ที่ค้างตลอดกับเวลารอ: ตรง**
- `loading.ts:33-34` ไม่นับ `websocket` และ `eventsource`
- เวลารอ 15 s เท่ากับ expect timeout (`playwright.config.ts:21`)
- แอปไม่มี polling, `refetchInterval` หรือ SSE (grep ใน `src/`) และไม่มี request ไปโดเมนภายนอก (`index.html`)
- Playwright ไม่ส่ง event ของ favicon (`playwright-core` เช็ก `_isFavicon`)
- request ที่ค้างจริงจะทำให้ล้มพร้อมชื่อ path ไม่ใช่ผ่านเงียบ ๆ

**`CLAUDE.md` หัวข้อ Test: ตรงในส่วนที่ตรวจได้**
- ไฟล์ test อยู่ที่ `tests/e2e/support/loading.test.tsx` ตรงกับ `e2e/support/loading.ts`
- ไม่มี `any`
- ชื่อ describe อ้าง SPEC 10
- `tests/e2e/report/template.test.ts:155-157` ตรวจข้อความใหม่ในรายงาน
- ตรวจไม่ได้ว่าเขียน test ก่อนโค้ดและเคยเห็น fail หรือไม่

## ข้อที่พบ

🔴 ไม่มี

🟡 **1. self-check ไม่ได้ผ่าน `step()` และ `check()` ของ layout**
- `missedLoading` เรียก `pictureOnceLoaded` ตรง ๆ (`self-check.ts:138`) และไม่มี unit test ของ `step.ts`
- ตอนนี้ต่อสายถูกแล้ว (`step.ts:76`, `layout.spec.ts:72`)
- กรณีที่พัง: ถ้าวันหน้ามีคนแก้ `step.ts` กลับเป็น `await body(); takeShot()` ขั้นตอนจะถ่ายหน้าที่กำลังโหลดแล้วผ่าน แต่ self-check และ unit test ยังเขียวทั้งหมด

🟡 **2. ภาพของขั้นที่ผลคาดหวังมีข้อความแจ้งชั่วคราว (toast) อาจไม่มีข้อความนั้นแล้ว**
- ตอนนี้ภาพถูกถ่ายหลัง body อย่างน้อย 500 ms บวกการรอ animation (สูงสุด 1 s) และอาจถ่ายซ้ำ
- `message.success` ของ antd หายไปเองใน 3 s ตามค่าเริ่มต้น (`features/meetings/queries.ts:126`)
- ขั้นที่เกี่ยว:
  - "Press Book Meeting" ("Meeting booked")
  - "Changes saved"
  - "Meeting cancelled"
  - "Meeting deleted"
  - "Feedback saved"
  - "Account approved"
- กรณีที่พัง: บนเครื่อง CI ที่ช้า หรือเมื่อมี refetch ต่อกันหลายครั้งหลังบันทึก ขั้นยังผ่านเพราะตรวจข้อความแล้วใน body แต่ภาพหลักฐานไม่มีข้อความแจ้งที่ระบุไว้ในช่อง Expected
- ยังไม่ได้รัน E2E จึงไม่รู้ว่าเกิดจริงหรือไม่

## ตรวจไม่ได้

- **พฤติกรรมกับแอปจริงทั้งหมด** เพราะห้ามรัน E2E
- **ขั้น "Press Add to Calendar"** (`candidate.spec.ts`) ดาวน์โหลดไฟล์ผ่าน `<a download href="blob:…">` (`src/lib/saveFile.ts`) ถ้า Chromium รายงานการดาวน์โหลดนี้เป็น request ที่ไม่มีวันจบ ขั้นนี้จะล้มด้วย "a request to …" หลัง 15 s เป็นการล้มผิด ไม่ใช่ผ่านผิด ควรดูในรอบรันจริงรอบแรก
- **ข้อความ "15 s" ใน `README.md:83`** พิมพ์ค่าตายตัว ไม่ได้อ่านจาก `LOADING_TIMEOUT` ตอนนี้ค่าตรงกัน

## การจัดการ

| ข้อ | ผล | เหตุผลและหลักฐาน |
|---|---|---|
| 🟡1 self-check ไม่ผ่าน `step()` และ `check()` | ไม่แก้ | `step()` ใช้ `test.info()` และ `test.step()` ซึ่งรันได้แค่ใน Playwright จึงเขียน unit test ไม่ได้ · ส่วนที่ทำงานจริงทั้งหมด (ฟัง request ตั้งแต่เริ่มขั้น, รอ, ถ่ายซ้ำ, body ล้มแล้วถ่ายทันที) อยู่ใน `pictureOnceLoaded` ที่มีทั้ง unit test และ self-check · `step.ts` เหลือแค่บรรทัดเรียกฟังก์ชันนี้ ความเสี่ยงที่เหลือคือมีคนเขียน `step.ts` ใหม่โดยไม่เรียกมัน |
| 🟡2 ข้อความแจ้งชั่วคราว (3 s) อาจหายก่อนถ่าย | ยังไม่แก้ ส่งให้ Lead ดูในรอบ CI | ภาพจะถ่ายหลัง body อย่างน้อย 500 ms บวกเวลาที่ refetch หลังบันทึกใช้ ซึ่งในเครื่องปกติน้อยกว่า 3 s มาก · แก้ฝั่ง test ไม่ได้โดยไม่แตะแอปหรือหยุดนาฬิกาของหน้า · จะเปิดดูภาพของ 6 ขั้นนี้ในรอบ CI ที่ Lead รัน ถ้าไม่มีข้อความแจ้ง จะแจ้งผู้ใช้ผ่าน Lead ให้ตัดสินว่าจะแก้อย่างไร |
| ตรวจไม่ได้: ดาวน์โหลดผ่าน `blob:` | ตรวจแล้ว | ลองใน Chrome ในเครื่องด้วยหน้าทดสอบที่ทำแบบเดียวกับ `saveFile` ไม่เกิด event ของ request เลย และตัวรอผ่านใน 0.6 s (สคริปต์ใน scratchpad `blob-download.ts`) |
| ตรวจไม่ได้: "15 s" ใน README เป็นค่าตายตัว | ไม่แก้ | README เป็นข้อความนิ่ง ในรายงาน Excel ดึงค่าจาก `LOADING_TIMEOUT` แล้ว และ test ของ template ตรวจ "15 s" อยู่ ถ้าเปลี่ยนค่า test จะล้มและเตือนให้แก้ README ด้วย |
