# Audit: Add to Calendar ดาวน์โหลดไม่สำเร็จ (งานที่ 10) รอบ 2

ผู้ตรวจ: subagent ใหม่ (general-purpose) ไม่เคยเห็นบทสนทนาและผลรอบก่อน · วันที่ 2026-12-18
ส่งให้: prompt และขอบเขตเดียวกับรอบ 1 เพิ่ม SPEC 10 (backend แผนฟรีที่หลับ) เพราะโค้ดรอบนี้รองรับแล้ว, diff ของ `src/api/queryClient.ts` และ `tests/api/client.test.ts` และให้ใส่ timeout ทุกคำสั่ง

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ: Add to Calendar (frontend)

**ไม่พบ 🔴** มี 🟡 3 ข้อ

### คำสั่งที่รันจริง
- `npm run typecheck` ผ่าน ไม่มี error
- `npm run lint` ผ่าน ไม่มี warning
- `npx vitest run --maxWorkers=2 tests/api/client.test.ts tests/pages/CandidatePage.test.tsx`: 2 ไฟล์ 85 tests ผ่านทั้งหมด
- test เดิมที่เกี่ยวข้อง (`CandidatePage.dialogs`, `session`, `useWaking`, `RequireAuth`): 4 ไฟล์ 67 tests ผ่านทั้งหมด มีบรรทัด jsdom "Not implemented: navigation to another Document" โผล่มาหนึ่งครั้ง แต่ไฟล์ทั้งสี่ไม่ได้กด Add to Calendar จึงไม่เกี่ยวกับงานนี้
- ไม่มีคำสั่งไหนค้าง และไม่ได้รัน e2e

### ไล่ spec ทีละข้อ

**SPEC 4.4 ตารางปุ่ม แถว Add to Calendar**
- ทั้งสอง role เห็นเมื่อยังไม่ถูกยกเลิกและยังไม่สิ้นสุด: **ตรง** `MeetingDetails.tsx:92` (`isActive && !hasEnded` ไม่เช็กสิทธิ์) มี test ทั้งสอง role ที่ `CandidatePage.test.tsx:256-270`

**SPEC 4.4 ย่อหน้า Add to Calendar**
- ดาวน์โหลดไฟล์ `.ics`: **ตรง** `queries.ts:104`, `saveFile.ts:5-15`, `client.ts:85-92` ส่วน test `CandidatePage.test.tsx:345-353` ตรวจชื่อ `meeting.ics` และ `UID`
- ไม่ปล่อยให้ browser บอกแค่ว่าดาวน์โหลดล้มเหลว: **ตรง** โค้ด fetch เองก่อนบันทึก และตรวจ Content-Type (`client.ts:90`) จึงไม่บันทึกหน้า index.html เป็นไฟล์ มี test `client.test.ts` กรณี "an HTML page with status 200"
- 409 แสดง "This meeting has been cancelled." แล้วโหลดหน้าใหม่: **ตรง** `queries.ts:108-110`, `errors.ts:16` มี test `CandidatePage.test.tsx:378-391`
- 404 แสดง "This item no longer exists." แล้วโหลดหน้าใหม่: **ตรง** `errors.ts:13` ใช้ test ชุดเดียวกับ 409
- 401 ไปหน้า Login พร้อม "Your session has expired": **ตรง** `MutationCache` เรียก `endExpiredSession` (`queryClient.ts:15,18`) และ `queries.ts:107` ไม่แสดง toast ซ้ำ test `CandidatePage.test.tsx:435-446` ยืนยันว่าข้อความขึ้นครั้งเดียว
- เชื่อมต่อไม่ได้แสดง "We couldn't reach the server. Please try again.": **ตรงบางส่วน** ตรงเมื่อการเชื่อมต่อหลุดเร็ว, ได้ HTML หรือได้ 500 ที่ไม่ใช่ JSON (`errors.ts:81`) แต่ไม่ตรงเมื่อลองใหม่ครบแล้วยังไม่สำเร็จ ดู 🟡1
- กดซ้ำระหว่างดาวน์โหลดไม่ได้: **ตรง** `MeetingDetails.tsx:37-40,92` ใช้ทั้ง `isMutating` และ `loading` มี test `CandidatePage.test.tsx:355-376` แต่การแสดงสถานะยังมีช่องโหว่ ดู 🟡2

**ข้อกำหนดร่วมของทุกหน้า (SPEC 4)**
- สถานะกำลังโหลด: **ตรง** ปุ่ม `loading`
- error แสดงตาม `error.code` ไม่แสดงข้อความดิบ: **ตรง** ผ่าน `errorMessage`
- session หมดอายุ: **ตรง** ตามข้อด้านบน
- กดซ้ำไม่ได้: **ตรง** ตามข้อด้านบน
- ใช้คีย์บอร์ดได้: **ตรง** ปุ่มเป็น `<button>` จริง และ aria-label `Add to Calendar: <title>` ขึ้นต้นด้วยข้อความที่ตาเห็น แต่ focus หายหลัง 409/404 ดู 🟡3

**SPEC 4.8 Responsive**
- อ่านจากโค้ดแล้ว**ตรง** ปุ่มอยู่ใน `Flex wrap` (`MeetingDetails.tsx:89`) บนมือถือปุ่มสูง 44px เพราะ `tokens.ts:125` ตั้ง `controlHeightSM: 44` และช่องข้อความ status ไม่มีความกว้างตายตัว
- ที่ 360, 768 และ 1280px ใน browser จริง: **ตรวจไม่ได้** เพราะขอบเขตห้ามเปิด browser

**SPEC 8 และ openapi `/meetings/{id}/ics`**
- path ถูก escape: **ตรง** `client.ts:40` มี test `a%2Fb`
- 401/403/404/409/500 ที่เป็น `ErrorResponse` แปลงเป็น `ApiError`: **ตรง** `client.ts:107-115` ใช้ `isErrorResponse` ใน `errors.ts:70-74` ซึ่งตรวจ code กับ `ErrorCode`
- 200 `text/calendar`: **ตรง** backend ส่ง `text/calendar; charset=utf-8` (`backend/src/modules/meetings/routes.ts:53`) ซึ่งผ่าน `startsWith`
- type มาจาก contract: **ตรง** `client.ts:85` และ `client.types.ts` กันการเรียกผิด endpoint และกันการลืม path

**SPEC 10 backend แผนฟรีที่หลับ**
- รอเกิน 5 วินาทีแสดง "Waking up the server, this can take about a minute": **ตรง** `MeetingDetails.tsx:36,110-112` ใช้ `useWaking` มี test `:420-431`
- ได้ 502/503/504 แล้วลองใหม่เอง (เป็น GET): **ตรง** `queries.ts:102`, `queryClient.ts:9-12`, `errors.ts:64-66` มี test `:406-418`
- หลุดหลังรอเกิน 5 วินาทีแล้วลองใหม่: **ตรง** `client.ts:102` (`afterLongWait`)
- หลุดก่อน 5 วินาทีแล้วแจ้ง error และกดใหม่ได้: **ตรง** test `:393-404`

**กติกาใน `frontend/CLAUDE.md`**
- **ตรง** ทุกข้อที่เกี่ยวกับงานนี้: ไม่มี `any`, type มาจาก `schema`, เรียก `/api` แบบ path สั้น, ไม่ใส่สีตายตัว (ใช้ token), test หา element ด้วย role และ label, ไฟล์ test อยู่ใน `tests/`

**ตรวจไม่ได้**
- การดาวน์โหลดใน browser จริงด้วย blob URL ที่ `a.click()` หลัง `await` นาน (Safari/iOS และ Chrome หลังผ่านไปเกิน 5 วินาที) เพราะเปิด browser ไม่ได้ test ใช้ spy แทน `click`

### 🟡 ควรปรับ

**🟡1 ลองใหม่ครบแล้ว toast ยังขึ้น "Waking up the server…" ไม่ใช่ข้อความเชื่อมต่อไม่ได้ตาม SPEC 4.4**
- `queries.ts:108` เรียก `errorMessage(error)` และ `errors.ts:80` คืน `WAKING_MESSAGE` เมื่อเป็น waking error
- กรณีที่พัง: backend ล่มจริง ไม่ใช่แค่หลับ ทำให้ Render ตอบ 502/503 ตลอด หน้าจะลอง 21 ครั้งห่างกัน 5 วินาที (ประมาณ 100 วินาที) แล้วจบด้วย toast สีแดงว่า "Waking up the server, this can take about a minute" ทั้งที่หยุดลองแล้ว ผู้ใช้จึงนั่งรอต่อ
- SPEC 4.4 ให้แจ้ง "We couldn't reach the server. Please try again." ส่วนหน้าอื่นในสถานการณ์เดียวกันใช้ข้อความอื่นที่ไม่ใช่ waking (`PageStatus.tsx:44`)
- ยังไม่มี test กรณีลองใหม่จนครบ

**🟡2 สถานะ "กำลังดาวน์โหลด" ผูกกับ component ไม่ใช่ cache**
- ตัวกันกดซ้ำเช็กจาก cache (`MeetingDetails.tsx:39` ใช้ `client.isMutating`) แต่ `loading` (`:92`) และข้อความ waking (`:36`) อ่านจาก `calendarFile` ของ component นั้น
- กรณีที่พัง: กดปุ่มตอน server กำลังตื่น แล้วออกจากหน้าและกลับเข้ามาภายในนาทีนั้น การ์ดใหม่แสดงปุ่มปกติ ไม่มี spinner ไม่มีข้อความ waking แต่กดแล้วไม่เกิดอะไรเลย สักพักไฟล์ก็ดาวน์โหลดขึ้นมาเอง
- ควรอ่านสถานะจาก cache ด้วย เช่น `useIsMutating({ mutationKey: calendarFileKey(id) }) > 0` หรือ `useMutationState`

**🟡3 focus หลุดหลัง 409/404 (accessibility)**
- หลัง error หน้าโหลดใหม่ การ์ดย้ายไปแท็บ History (409) หรือหายไป (404) ปุ่มที่มี focus อยู่จึงหายจากหน้า focus ตกไปที่ `body` ผู้ใช้คีย์บอร์ดต้องเริ่มกด Tab ใหม่จากบนสุดของหน้า
- หน้านี้มีการพา focus กลับไปที่แท็บสำหรับปุ่มที่เปิด dialog อยู่แล้ว (`CandidatePage.tsx:87-98`) แต่ปุ่ม Add to Calendar ไม่ได้ใช้กลไกนั้น

### คุณภาพของ test
- ไม่พบ test ที่ไม่ได้พิสูจน์อะไร test ใหม่ตรวจผลจริง ได้แก่ ชื่อไฟล์และเนื้อหา, จำนวนครั้งที่ขอไฟล์, ข้อความ, ปุ่มหายหลังโหลดใหม่ และข้อความหมดอายุขึ้นครั้งเดียว ไม่ได้แค่เช็กว่า mock ถูกเรียก
- การลบ test เดิมที่ตรวจ `href` และ `download` สอดคล้องกับพฤติกรรมใหม่ตาม SPEC 4.4 ซึ่ง commit แล้ว
- ข้อที่ยังไม่มี test:
  - toast ตอนลองใหม่ครบ (🟡1)
  - สถานะหลังการ์ด remount (🟡2)
  - focus หลัง error (🟡3)
  - การดาวน์โหลดในมุมมอง Interviewer (ทดสอบแค่การเห็นปุ่ม แต่โค้ดไม่ขึ้นกับ role)

## การจัดการ

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| 🟡1 ลองครบแล้ว toast ยังบอกว่า server กำลังตื่น | แก้แล้ว | เปิดโค้ดยืนยันตามที่ผู้ตรวจบอก · `api/errors.ts` เพิ่ม `lastErrorMessage` (waking error หลังลองครบ = "We couldn't reach the server. Please try again." ตาม SPEC 4.4) ให้ `useCalendarFile` ใช้ · test ใหม่ "says that the server cannot be reached once it has stopped trying" (503 ตลอด) เห็น fail ก่อนแก้ · mutant ใช้ `errorMessage` เดิม test จับได้ |
| 🟡2 สถานะกำลังดาวน์โหลดผูกกับการ์ด ไม่ใช่ cache | แก้แล้ว | `MeetingDetails.tsx` อ่าน `useMutationState` (key ของไฟล์, status pending) ทั้ง `loading` และข้อความ waking · test ใหม่ "still shows that the file is coming after the page is opened again" (ออกจากหน้าแล้วกลับมา: ปุ่มมีไอคอน loading, ผ่าน 5 วินาทีแสดงข้อความ waking, กดแล้วไม่ขอไฟล์ซ้ำ) เห็น fail ก่อนแก้ · mutant กลับไปอ่านจากการ์ดทั้ง loading และ waking test จับได้ทั้งคู่ |
| 🟡3 focus หลุดหลัง 409/404 | แก้แล้ว | `CandidatePage.tsx` แยก `rememberOpener` จาก `open` แล้วส่งให้การ์ดเรียกก่อนขอไฟล์ จึงใช้กลไกเดิมของ dialog: ปุ่มหายหลังโหลดใหม่และ focus ตกที่ body ให้ไปที่แท็บที่เปิดอยู่ · test ใหม่ (it.each ยกเลิกแล้ว / ถูกลบ) เห็น fail ก่อนแก้ · mutant ไม่เรียก `onCalendarFile` test จับได้ |

หลังแก้: typecheck, lint ผ่าน · `CandidatePage.test.tsx` + `CandidatePage.dialogs.test.tsx` 98/98 ผ่าน
ไม่มี 🔴 จึงไม่เปิดผู้ตรวจรอบ 3 (🟡 ที่แก้รอบนี้ไม่บังคับตรวจซ้ำ)
