# Audit: Add to Calendar ดาวน์โหลดไม่สำเร็จ (งานที่ 10) รอบ 1

ผู้ตรวจ: subagent ใหม่ (general-purpose) ไม่เคยเห็นบทสนทนา · วันที่ 2026-12-18
ส่งให้: SPEC 4, 4.4, 4.8, 8, `openapi.yaml` (`/meetings/{id}/ics`, `ErrorResponse`, `ErrorCode`), `frontend/CLAUDE.md`, diff ของ `src/api/client.ts`, `src/features/meetings/MeetingDetails.tsx`, `src/features/meetings/queries.ts`, `tests/api/client.types.ts`, `tests/pages/CandidatePage.test.tsx` และไฟล์ใหม่ `src/lib/saveFile.ts`

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ Add to Calendar (frontend)

**สรุป:** ทุกข้อใน SPEC 4.4 (ทั้งแถวในตารางและย่อหน้า Add to Calendar) ตรงกับโค้ดและมี test รองรับ แต่พบ 🔴 1 ข้อจาก SPEC 10 คือกรณี server กำลังตื่น ซึ่งปุ่มนี้ทำงานต่างจากทุกจุดอื่นในแอป และมี 🟡 1 ข้อ

**ผลรันจริง (ในโฟลเดอร์ frontend ไม่มีคำสั่งไหนค้าง)**
- `npm run typecheck` ผ่าน
- `npm run lint` ผ่าน (0 warning)
- `npx vitest run --maxWorkers=2 tests/pages/CandidatePage.test.tsx` ผ่าน 62/62
- `npx vitest run --maxWorkers=2 tests/api/client.test.ts` ผ่าน 15/15 แปลว่าการแยก `request` ออกเป็น `fetchWhole`/`failureOf` ไม่ทำให้พฤติกรรมเดิมเสีย

---

### ไล่ spec ทีละข้อ

**SPEC 4.4 แถว Add to Calendar (ทั้งสอง role, ยังไม่ถูกยกเลิกและยังไม่สิ้นสุด): ตรง**
- เงื่อนไข `isActive && !hasEnded` ไม่มี `can()` อยู่ที่ `MeetingDetails.tsx:89`
- test ครอบทั้ง recruiter และ interviewer ทุกสถานะ (`CandidatePage.test.tsx:255-277`)

**SPEC 4.4 ย่อหน้า Add to Calendar**
| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ดาวน์โหลดไฟล์ `.ics` ของนัดหมาย | ตรง | ใช้ fetch แล้วสร้างลิงก์ blob ที่มี `download="meeting.ics"` ตรงกับชื่อใน openapi `Content-Disposition` (`queries.ts:101`, `saveFile.ts:5-15`) test ตรวจชื่อไฟล์และ `UID` (`CandidatePage.test.tsx:344-352`) |
| ไม่ปล่อยให้ browser แสดงเพียงว่าดาวน์โหลดล้มเหลว | ตรง (ดู 🟡 ข้อ 1) | ไม่ใช้ `href` ตรงแล้ว ใช้ `requestFile` (`client.ts:84-89`) |
| 409 แสดง "This meeting has been cancelled." แล้วโหลดหน้าใหม่ | ตรง | `queries.ts:105-107`, `errors.ts:17` test ที่ `:378-390` ยืนยันว่าปุ่มหายไปหลังโหลดใหม่ |
| 404 แสดง "This item no longer exists." แล้วโหลดหน้าใหม่ | ตรง | `errors.ts:13` test เดียวกัน |
| 401 ไปหน้า Login ตามข้อกำหนดร่วม | ตรง | global `onError` อยู่ที่ `queryClient.ts:10-13` และ `session.ts:58` ส่วน hook ข้ามการแสดงข้อความซ้ำที่ `queries.ts:104` test `:406-417` ยืนยันว่าข้อความขึ้นครั้งเดียวและ path เป็น `/login` |
| เชื่อมต่อ server ไม่ได้ แสดง "We couldn't reach the server. Please try again." | ตรงเฉพาะกรณี network หลุดเร็ว | `errors.ts:82` test `:392-404` กรณี 502/503/504 หรือรอเกิน 5 วินาทีได้ข้อความอื่น (ดู 🔴) |
| ระหว่างดาวน์โหลดกดซ้ำไม่ได้ | ตรง | `loading` และการเช็ก `isMutating` แบบ synchronous (`MeetingDetails.tsx:32-37,89`) test `:354-376` ยืนยันว่าส่ง request ครั้งเดียว และกดได้อีกหลังได้ไฟล์ |

**ข้อกำหนดร่วม SPEC 4**
- สถานะกำลังโหลด: ตรง (ปุ่มขึ้น `loading`)
- ใช้คีย์บอร์ดได้: ตรง (เป็น `<button>` จริง)
- error แล้วกดลองใหม่ได้: ตรง (`:392-404`)
- ไม่แสดงข้อความดิบ: ตรง (เลือกข้อความผ่าน `errorMessage` ตาม `error.code`)
- session หมดอายุ: ตรง

**ปุ่มตามสิทธิ์:** ตรง (ข้อมูลเดียวกับแถวในตาราง)

**Accessibility:** ตรง
- `aria-label` แยกปุ่มของแต่ละการ์ดได้ (`MeetingDetails.tsx:47`)
- toast ของ antd 6.7.4 ได้ `role="alert"` เป็นค่าเริ่มต้น (`@rc-component/notification/es/Notification.js:147`)

**Responsive SPEC 4.8:** ตรงจากการอ่านโค้ด
- ปุ่มอยู่ใน `Flex wrap` (`MeetingDetails.tsx:86`)
- `controlHeightSM` เป็น 44 บนมือถือ (`theme/tokens.ts:125`)
- ภาพจริงตรวจไม่ได้ เพราะไม่ได้เปิด browser

**Timezone:** ไม่เกี่ยวกับงานนี้ เพราะ frontend ไม่ได้แปลงเวลาในไฟล์

**SPEC 8 / openapi `/meetings/{id}/ics`:** ตรง
- error 401/403/404/409/500 ตาม `ErrorResponse` แปลงเป็น `ApiError` ทั้งหมด (`client.ts:104-112`)
- ถ้าไม่ใช่ error ตาม contract จะเป็น `UnreachableError`
- type test กันการเรียกผิด endpoint (`tests/api/client.types.ts:17-22`) และ typecheck ผ่าน

**กติกา frontend/CLAUDE.md:** ตรง (ไม่มี `any`, ใช้ path `/api` แบบสั้น, ไม่มี mock ติดไป production)

---

### 🔴 ต้องแก้

**1. Add to Calendar ไม่ทำตาม SPEC 10 ในกรณี server กำลังตื่น**
- SPEC 10 ส่วน Deploy online เขียนว่า: "หากรอเกิน 5 วินาที หรือได้รับ 502/503/504 … หน้าเว็บ**ต้อง**แสดง 'Waking up the server, this can take about a minute' และลองใหม่โดยอัตโนมัติเฉพาะ GET"
- `/meetings/{id}/ics` เป็น GET แต่ส่งผ่าน `useMutation` ซึ่งตั้ง `retry: false` (`queryClient.ts:22`) และ `useCalendarFile` ไม่ได้เปลี่ยนค่านี้ (`queries.ts:95-110`)
- `MeetingDetails.tsx` ไม่เรียก `useWaking` ทั้งที่การกระทำอื่นของผู้ใช้เรียกทุกจุด เช่น `MeetingForm.tsx:76,265`, `InterviewNotes.tsx:23,59`, `OutcomeSelect.tsx:20,57`
- **กรณีที่พัง:** backend บน Render แผนฟรีหลับไปหลังผู้ใช้เปิดหน้า Candidate ค้างไว้เกิน 15 นาที แล้วผู้ใช้กด Add to Calendar
  - ปุ่มหมุนได้นานถึงประมาณ 1 นาทีโดยไม่มีข้อความอธิบาย
  - ถ้า Render ตอบ 502/503/504 หรือการเชื่อมต่อหลุดหลังรอเกิน 5 วินาที จะขึ้น toast สีแดงว่า "Waking up the server, this can take about a minute" แต่ไม่มีการลองใหม่ ผู้ใช้รอแล้วไฟล์ไม่มา
- ข้อนี้อยู่ใน SPEC 10 นอกหัวข้อที่ระบุให้ตรวจ แต่เป็นข้อบังคับที่ใช้กับทุก request ให้ผู้ใช้ตัดสินว่าจะนับเป็น 🔴 หรือไม่
- ยังไม่มี test ของเส้นทางนี้

### 🟡 ควรปรับ

**1. `requestFile` รับคำตอบ 2xx ทุกแบบเป็นไฟล์โดยไม่ตรวจ `Content-Type` (`client.ts:86-88`)**
- `request` ถือว่าหน้า HTML ที่ตอบ status 200 จากสิ่งที่อยู่หน้า API เป็นความล้มเหลว (`tests/api/client.test.ts:66`) แต่ `requestFile` ไม่ทำแบบเดียวกัน
- **กรณีที่พัง:** rewrite หรือ proxy ตอบ `index.html` ด้วย 200 ผู้ใช้จะได้ไฟล์ HTML ชื่อ `meeting.ics` ที่ปฏิทินเปิดไม่ได้ และไม่มีข้อความแจ้ง ซึ่งเป็นความล้มเหลวแบบเงียบที่ SPEC 4.4 ห้าม
- `tests/api/client.test.ts` ยังไม่มี test ของ `requestFile` เลย เช่น error ที่ไม่ใช่ JSON (502 HTML) ต้องเป็น `UnreachableError`, การ escape path และการ abort
- test ใน CandidatePage ครอบเฉพาะ error JSON ตาม contract กับ network error

### Test ที่ไม่ได้พิสูจน์อะไร
- ไม่พบ test ใหม่ที่ผ่านได้โดยไม่ขึ้นกับโค้ด
- test ตรวจผลจริงผ่าน blob ที่บันทึก จำนวน request และข้อความบนจอ ถ้าลบ `saveFile` การเช็กสิทธิ์ หรือการข้ามข้อความกรณี 401 ออก test จะ fail

### ยังไม่ได้ตรวจ
- การบันทึกไฟล์ใน browser จริง (Chrome, Safari, iOS)
- ภาพที่ความกว้าง 360/768/1280px ทั้งสองธีม
- header ที่ backend จริงส่งมา

ทั้งหมดนี้ไม่ได้รัน เพราะขอบเขตให้รันได้แค่ typecheck, lint และ test

## การจัดการ

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| 🔴1 server กำลังตื่น (SPEC 10) | แก้แล้ว | เปิด SPEC 10 ยืนยันว่า GET ต้องแสดง "Waking up the server…" และลองใหม่เอง · `api/queryClient.ts` แยก `retryWhileWaking` (เงื่อนไขและช่วงเวลาเดิมของ query) ให้ `useCalendarFile` ใช้ด้วย · `MeetingDetails.tsx` ใช้ `useWaking(isPending, failureReason)` แสดงข้อความใน `role="status"` ใต้ปุ่มของการ์ด (ว่างแล้วไม่กินที่) · test ใหม่ 2 ข้อ (503 แล้วลองใหม่เองจนได้ไฟล์, รอเกิน 5 วินาทีแล้วแสดงข้อความ) เห็น fail ก่อนแก้ · เอาการลองใหม่หรือข้อความออก test จับได้ |
| 🟡1 `requestFile` ไม่ตรวจ `Content-Type` | แก้แล้ว | `api/client.ts` จับคู่ path กับชนิดไฟล์ตาม contract (`text/calendar`) คำตอบ 2xx ชนิดอื่นเป็น `UnreachableError` · backend ส่ง `response.type('text/calendar')` (`backend/src/modules/meetings/routes.ts:53`) จึงผ่าน · เพิ่ม test ของ `requestFile` ใน `tests/api/client.test.ts`: path ที่ escape, ApiError, 502 HTML, HTML 200, network, abort (HTML 200 เห็น fail ก่อนแก้) |

หลังแก้: typecheck, lint ผ่าน · test ทั้งชุดผ่าน ยกเว้น test ของงาน 12 ที่ยังไม่มีโค้ด · build ผ่าน ไม่มี mock ใน dist · smoke Chrome 360/768/1280 สองธีมผ่าน ไม่มี error ใน console (ย้ายบรรทัดข้อความออกจากแถวปุ่ม เพราะ span ว่างทำให้ช่องว่างระหว่างปุ่มกว้างขึ้น)
มี 🔴 จึงเปิดผู้ตรวจรอบ 2
