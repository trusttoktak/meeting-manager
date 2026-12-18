# Audit 2026-12-18: รอหน้าโหลดเสร็จก่อนถ่ายภาพ E2E (รอบ 1)

- งาน: ห้ามถ่ายภาพหลักฐานขณะหน้ายังโหลดไม่เสร็จ (ผู้ใช้สั่งผ่าน Lead) · commit `test(frontend): wait for the page to finish loading before each picture`
- ไฟล์ที่ตรวจ: `e2e/support/loading.ts` (ใหม่), `tests/e2e/support/loading.test.tsx` (ใหม่), `e2e/support/step.ts`, `e2e/layout.spec.ts`, `e2e/support/self-check.ts`
- ผู้ตรวจ: subagent ใหม่ (general-purpose) ใช้ prompt กลางจาก `../CLAUDE.md`
- งานภาพของขั้นที่หมดเวลา (timeout) ตรวจแยกใน `audit-2026-12-18-e2e-pictures-r3.md`

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ: ตัวรอหน้าโหลดเสร็จก่อนถ่ายภาพ E2E

พบ 🔴 1 ข้อ และ 🟡 2 ข้อ โครงหลักทำตาม spec แล้ว แต่ยังมีช่องที่ภาพถูกถ่ายตอนหน้ายังโหลดอยู่ได้ และขั้นนั้นยังนับว่าผ่าน

**คำสั่งที่รันจริง**
- `npm run typecheck` ผ่าน
- `npm run lint` ผ่าน
- `npx vitest run tests/e2e --maxWorkers=2` ผ่านครบ 10 ไฟล์ 84 test
- `npx vitest run --maxWorkers=2` ผ่านครบ 39 ไฟล์ 638 test
- `npx playwright test --list` ได้ 17 test โดยลำดับของ desktop คือ `candidate.spec` (E2E-3) มาก่อน `layout.spec`
- ไม่ได้รัน E2E จริงตามข้อห้าม

### ไล่ spec ทีละข้อ

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| SPEC 10: ถ่ายภาพหลังหน้าโหลดเสร็จ ถ้ารอแล้วยังไม่เสร็จ ขั้นนั้นไม่ผ่าน | ตรงเป็นส่วนใหญ่ ยกเว้นช่องใน 🔴1 | `step.ts:72-84`, `loading.ts:71-82,101-120`, `layout.spec.ts:78-81,90-94` |
| a. รอทั้งภาพทีละขั้นและภาพ layout | ตรง ภาพทุกภาพผ่าน `step()` หรือ `takeShot` ใน layout เท่านั้น (grep `screenshot(`/`takeShot` ใน `e2e/`) | `step.ts:75`, `layout.spec.ts:79,81` |
| a. กล่อง Loading (`aria-busy`) | ตรง | `loading.ts:21` และ `PageStatus.tsx:27` |
| a. วงหมุนของ antd | ตรงสำหรับ `Spin` ตรงกับ antd 6.7.4 (`antd/es/spin/index.js:117,128`) แต่ไม่จับไอคอนหมุนของ antd (ดู 🟡3) | `loading.ts:22` |
| a. skeleton ของ antd | ตรง | `loading.ts:23` และ test ใน `loading.test.tsx:11-26` ที่ render `PageStatus`, `Spin`, `Skeleton` ของจริง |
| a. รอ request หยุด | ตรงสำหรับ request ที่เริ่มแล้ว (ค่า quiet 500 ms) แต่ไม่ครอบ request ที่เริ่มทีหลัง (ดู 🔴1) | `loading.ts:43-69,71-75,90-99` |
| b. หมดเวลาแล้วขั้นล้ม พร้อมข้อความว่ายังโหลดไม่เสร็จ | ตรง ข้อความเป็น `The page was still loading after 15 s: …` และฝั่ง layout ใส่ลง `note.error` | `loading.ts:76-79`, `layout.spec.ts:90-92` |
| c. body ล้มแล้วยังถ่ายภาพ โดยไม่ล้มซ้อน | ตรง ข้ามการรอ ถ่ายภาพ แล้วโยน error เดิมต่อ | `loading.ts:110-120`, test `loading.test.tsx:160-165` |
| d. ข้อยกเว้นขั้นที่ผลคือหน้ากำลังโหลด | ไม่เกี่ยว ผมอ่าน expected ของทุก `step(...)` ใน `auth.setup`, `candidate`, `new-meeting`, `sign-up` แล้วไม่มีขั้นใดที่ผลตาม SPEC เป็นหน้ากำลังโหลด | — |
| e. self-check พิสูจน์ว่าจับหน้าที่ยังโหลดได้ | ตรง ใช้ browser จริงลอง aria-busy, spinner, skeleton และ request ที่ไม่มีคำตอบ ซึ่งต้องล้มทั้งหมด และลองหน้าที่ spinner ถูกซ่อนหรือ `aria-busy="false"` ซึ่งต้องผ่าน แต่ดู 🟡2 เรื่องลำดับการรัน | `self-check.ts:40-54,101-124` |
| f. request ที่ค้างตลอด และเวลารอ | ตรง ในแอปไม่มี `refetchInterval`, WebSocket หรือ EventSource (grep `src/`) ตัด websocket/eventsource ออกไว้แล้ว รอครั้งละ 15 s และ self-check ใช้ 1.5 s เวลา `LAYOUT_TIMEOUT` 4 นาทีพอ เพราะถ้าโหลดไม่เสร็จจะเสียเวลาประมาณ 15 s ต่อขนาด | `loading.ts:10,31,48`, `self-check.ts:54` |
| frontend/CLAUDE.md:85 ห้ามถ่ายตอนโหลดแล้วนับว่าผ่าน | ไม่ตรงในกรณีของ 🔴1 | ดูด้านล่าง |
| CLAUDE.md Test: path ของ test | ตรง `e2e/support/loading.ts` → `tests/e2e/support/loading.test.tsx` | — |
| CLAUDE.md Test: ห้าม `any`, ห้าม skip | ตรง | — |
| CLAUDE.md Test: ลบโค้ดแล้ว test ต้อง fail | ไม่ตรงบางส่วน (ดู 🟡2) | — |
| CLAUDE.md Test: เห็น test fail ก่อนเขียนโค้ด | ตรวจไม่ได้ | — |

### 🔴 ต้องแก้

**1. ช่วงเงียบนับจาก request ล่าสุดเท่านั้น และไม่ตรวจซ้ำตอนถ่ายจริง ภาพจึงจับหน้ากำลังโหลดได้ แล้วขั้นนั้นผ่าน**

- `untilLoaded` (`loading.ts:73`) ปล่อยผ่านทันทีถ้า request ล่าสุดเกิดหรือจบไปแล้ว 500 ms หรือมากกว่า โดยไม่นับว่า body เพิ่งจบ
- จากนั้น `takeShot` (`step.ts:46-52`) ยังรอ `settle` ได้อีกถึง 1 s ก่อน `page.screenshot` และไม่ตรวจ `loadingOnPage` ซ้ำก่อนถ่าย
- กรณีที่พังได้จริงคือ E2E-3 ขั้นแรก `candidate.spec.ts:64-82`
  - ช่องค้นหาหน่วง 300 ms ก่อนส่งคำค้น (`useSearchText.ts:3,23-26`)
  - interviewer เป็นบัญชีใหม่ของรอบนี้ และ `candidate.spec` รันก่อนไฟล์อื่น รายการเดิมจึงมีนัดนี้อยู่แล้ว `expect` ใน body เลยผ่านทันทีโดยไม่รอผลค้นหา
  - ถ้ารายการแรกโหลดจบก่อน `fill` เกินประมาณ 200 ms (เกิดได้จากช่วง retry ของ `toBeChecked`/`toHaveURL`) การรอจะจบก่อนที่ request ค้นหาจะเริ่ม
  - request ค้นหาจะเริ่มระหว่าง `settle` ภาพจึงอาจได้รายการที่ `aria-busy="true"` (`DashboardPage.tsx:74`) และ `LoadingOutlined` ในช่องค้นหา (`MeetingFilterBar.tsx:34`) แต่ขั้นนั้นผ่าน
  - หรือได้ภาพก่อนที่คำค้นจะมีผล
- เกิดตามจังหวะเวลา ไม่ทุกรอบ แต่ขัดกับข้อ a/b ตรง ๆ
- แนวแก้:
  - (1) นับช่วงเงียบจากจุดที่เริ่มรอด้วย คือใช้ค่า `max(last, เวลาเริ่มรอ)` ให้รออย่างน้อย `QUIET` หลัง body จบเสมอ เพราะ 500 ms นานกว่า 300 ms ที่หน่วงไว้
  - (2) ตรวจ `loadingOnPage` อีกครั้งหลัง `settle` ทันทีก่อน `screenshot` ถ้ายังเจอให้ขั้นล้ม
  - เพิ่ม unit test ของกรณี "ไม่มี request ค้าง แต่ body เพิ่งจบ" ให้ต้องรอครบ quiet

### 🟡 ควรปรับ

**2. self-check ของตัวรอรันช้าเกินไป และไม่ได้พิสูจน์การต่อสายใน `step()`**

- self-check ของตัวรออยู่ใน `beforeAll` ของ `layout.spec` เท่านั้น (`layout.spec.ts:33-41`)
- ตามลำดับจาก `--list` ขั้นทั้ง 4 ของ setup และทุกขั้นของ E2E-3 ถ่ายภาพไปก่อนที่ self-check จะรัน
- ถ้ารันเฉพาะ `new-meeting`, `sign-up` หรือ `candidate` self-check จะไม่รันเลย
- ถ้าตัวรอเสีย ขั้นเหล่านั้นจะขึ้นว่าผ่านพร้อมภาพหน้ากำลังโหลด แล้วมาล้มทีหลังเฉพาะ E2E-4
- self-check เรียก `waitForLoaded` ตรง ๆ ไม่ได้ผ่าน `step()` ถ้าลบ `() => waitForLoaded(page)` ที่ `step.ts:75` หรือบรรทัด `layout.spec.ts:79,81` ออก ทั้ง unit test และ self-check จะยังผ่าน
- แนวแก้: ย้ายการตรวจตัวรอไปไว้ใน setup ก่อนขั้นแรก หรือทำเป็น fixture ที่ทุก spec ใช้

**3. `loadingOnPage` ไม่จับไอคอนหมุนของ antd**

- ที่ไม่จับคือ `.anticon-spin`/`LoadingOutlined` ซึ่งใช้ในปุ่ม `loading`, Select `loading` และสัญลักษณ์กำลังโหลดในช่องค้นหาตาม SPEC 4.2 (`MeetingFilterBar.tsx:34`)
- ตอนนี้ครอบได้ทางอ้อมผ่านการรอ request เท่านั้น ถ้าเกิดกรณีใน 🔴1 ไอคอนนี้จะหลุดเข้าไปในภาพ
- แนวแก้: เพิ่ม selector เช่น `.anticon-spin` และเพิ่ม self-check หรือ unit test ของกรณีนี้

### ตรวจไม่ได้

- **ขั้น "Press Add to Calendar"** (`saveFile.ts:6-12`) ดาวน์โหลดผ่าน `blob:` ถ้า Playwright ส่ง event `request` โดยไม่มี `requestfinished`/`requestfailed` ตามมา ขั้นนี้และทุกขั้นหลังจากนั้นบนหน้าเดียวกันจะล้มเพราะ `a request to …` ผลแบบนี้คือล้มให้เห็น ไม่ใช่ผ่านหลอก แต่ต้องรัน E2E จริงจึงจะรู้
- ภาพจริงและพฤติกรรมตอนรัน E2E ไม่ได้รันตามข้อห้าม
- เห็น test fail ก่อนเขียนโค้ดหรือไม่ ตรวจไม่ได้

## การจัดการ

| ข้อ | ผล | วิธีและหลักฐาน |
|---|---|---|
| 🔴1 ช่วงเงียบนับจาก request ล่าสุด และไม่ตรวจซ้ำตอนถ่าย | แก้แล้ว | (1) `untilLoaded` นับช่วงเงียบจากเวลาเริ่มรอด้วย จึงรออย่างน้อย 500 ms หลังขั้นเสมอ ซึ่งนานกว่า 300 ms ที่ช่องค้นหาหน่วงไว้ (2) ภาพถูกถ่ายภายในตัวรอ หลังถ่ายจะตรวจว่าไม่มี request เริ่มหรือจบ (`Requests.changes`) และไม่มีตัวบอกการโหลด ถ้ามีให้รอแล้วถ่ายใหม่จนหมดเวลา ทั้ง step และ layout ใช้ `pictureOnceLoaded` ตัวเดียวกัน · test ใหม่ที่เห็น fail ก่อน: "waits a moment after the step also when no request is open…", "takes the picture … again when a request starts as it is taken", "takes the picture again when the page shows that it loads just after its picture", "waits for a request that the step started…" · self-check เพิ่มหน้าค้นหาที่เริ่ม request 300 ms หลังขั้น ลองย้อนโค้ดเป็นแบบเดิมแล้ว self-check จับได้ใน Chrome ในเครื่อง |
| test ที่เปลี่ยนเพราะ 🔴1 | ต้องรายงาน | "goes on at once on a page that has loaded" ถูกแทนด้วย "waits a moment after the step…" เพราะตัวเดิมตรึงพฤติกรรมที่เป็นบั๊กตาม 🔴1 · "waits for a spinner to stop" เปลี่ยนจากนับครั้งที่มองหน้าเป็นตรวจเวลา เพราะตัวรอมองซ้ำหลังถ่าย · test ของ `thenPicture` 3 ตัวถูกแทนด้วย test ของ `pictureOnceLoaded` ที่ครอบพฤติกรรมเดิมทั้งสาม (ถ่ายหลังโหลด, ล้มเมื่อโหลดไม่เสร็จพร้อมภาพ, body ล้มแล้วถ่ายทันทีและคง error เดิม) เพราะรวมฟังก์ชันแล้ว |
| 🟡2 self-check รันช้า และไม่พิสูจน์การต่อสายใน `step()` | แก้แล้ว | ย้ายไปเป็น `missedLoading(browser)` ใน `beforeAll` ของ `auth.setup.ts` ทุก project ขึ้นกับ setup จึงรันก่อนภาพแรกของทุกรอบ · ใช้ `pictureOnceLoaded` ตัวเดียวกับ `step()` และ layout จึงพิสูจน์ทั้งทาง "ทำขั้น → รอ → ถ่าย" · ตรวจ request ที่ไม่มีคำตอบบนหน้าใหม่ เพื่อพิสูจน์ว่าฟัง request ตั้งแต่เริ่มขั้น · ลองทำให้โค้ดเสีย 5 แบบ แต่ละแบบมี self-check หรือ unit test จับได้ · ที่ยังไม่มี test คือบรรทัดที่เรียก `pictureOnceLoaded` ใน `step.ts` และ `layout.spec.ts` ถ้าลบ ภาพจะหายทั้งหมดและเห็นในรายงาน |
| 🟡3 ไม่จับไอคอนหมุน | แก้แล้ว | `.anticon-spin` → "a turning icon" พร้อม unit test (`Button loading`, `LoadingOutlined`) และหน้าใน self-check |
| ตรวจไม่ได้: ดาวน์โหลดผ่าน `blob:` | ตรวจแล้ว | ลองใน Chrome ในเครื่องด้วยหน้าทดสอบที่ทำแบบเดียวกับ `saveFile` ไม่เกิด event ของ request เลย และตัวรอผ่านใน 0.6 s |
