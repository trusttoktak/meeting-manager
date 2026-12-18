ผลตรวจ: ไม่พบ 🔴 พบ 🟡 1 ข้อ เป็นเรื่องการออกแบบ test ไม่ใช่บั๊ก

ขอบเขตที่ตรวจ: diff มีแค่ test ใหม่ 1 ตัวใน `backend/tests/modules/meetings/routes.calendar.test.ts:119-127` ส่วน `backend/src/modules/meetings/calendar.ts` ไม่มีการแก้ (commit ล่าสุดของไฟล์นี้คือ 1676651) ผมจึงตรวจทั้ง test ใหม่และโค้ดที่ test นี้ทดสอบ คือ `calendar.ts`, `routes.ts:51-54` และ `service.ts:83-88, 252-254`

**คำสั่งที่รันจริง (Node v24.24.0)**
- `npx vitest run tests/modules/meetings/routes.calendar.test.ts` ผ่าน 15/15 รวม test ใหม่
- `npm run typecheck` ผ่าน
- `npm run lint` ผ่าน (exit 0)

**ไล่ตาม SPEC หัวข้อ 8 "ไฟล์ปฏิทิน (.ics)" (SPEC.md:612), openapi.yaml:351-377 และ RFC 5545**

1. ชื่อนัดหมาย: **ตรง** ใส่เป็น SUMMARY ที่ calendar.ts:22 และ test ตรวจที่บรรทัด 74
2. เวลาแบบ UTC: **ตรง** DTSTART, DTEND และ DTSTAMP ลงท้ายด้วย `Z` (calendar.ts:19-21, 31) test ตรวจที่บรรทัด 71-73
3. ประเภทของนัดหมาย: **ตรง** ใส่เป็น LOCATION ด้วย label (calendar.ts:3, 23) test ตรวจทั้ง 3 ค่าที่บรรทัด 81-88
4. ไม่มี Notes: **ตรง** ไม่มี DESCRIPTION ใน calendar.ts:13-26 และ test ที่บรรทัด 90-95 ตรวจว่าทั้งคำว่า DESCRIPTION และเนื้อหาไม่อยู่ในไฟล์
5. UID คือ id ของนัดหมาย: **ตรง** (calendar.ts:18, test บรรทัด 70)
6. Escape ตาม RFC 3.3.11: **ตรง**
   - `\` `;` `,` ถูก escape ก่อน แล้วจึงแปลง CR/LF เป็น `\n` ลำดับนี้ทำให้ backslash ที่สร้างขึ้นไม่ถูก escape ซ้ำ (calendar.ts:36-37)
   - ไม่ escape `:` และ `"` ซึ่ง RFC กำหนดไว้แบบนี้
   - ลบ control character ทุกตัวยกเว้น tab (calendar.ts:39) ตรงกับ TSAFE-CHAR
   - test ตรวจที่บรรทัด 97-109 รวมกรณีพยายามแทรก `END:VEVENT`
   - คำสั่งนี้ลบ C1 control (U+0080 ถึง U+009F) ด้วย ซึ่งเข้มกว่าที่ RFC ขอ แต่ไม่มีผลเสีย
7. ตัดบรรทัดตาม RFC 3.1: **ตรง**
   - แต่ละบรรทัดไม่เกิน 75 octet โดยไม่นับ CRLF และนับช่องว่างนำหน้าของบรรทัดต่อด้วย (`lineBytes = 1` ที่ calendar.ts:51)
   - ต่อบรรทัดด้วย CRLF ตามด้วยช่องว่าง 1 ตัว
   - วนทีละ code point จึงไม่ตัดกลาง UTF-8 multi-octet (calendar.ts:47-48)
   - ทุกบรรทัดลงท้าย CRLF (calendar.ts:27)
   - RFC อนุญาตให้ตัด "between any two characters" และบังคับให้ parser unfold ก่อน parse ดังนั้นการตัดระหว่าง `\` กับตัวที่มันกำกับซึ่ง test ใหม่ตรวจอยู่จึงถูกต้องตาม RFC
8. นัดที่ยกเลิกแล้วได้ 409 `MEETING_CANCELLED`: **ตรง** (service.ts:86, 252-254, test บรรทัด 139-142)
9. ตาม openapi ต้องได้ 200 `text/calendar` และ `Content-Disposition: attachment; filename="meeting.ics"`: **ตรง** (routes.ts:53, test บรรทัด 52-60) กรณี 401 และ 404 (รวม id ที่รูปแบบผิด) **ตรง** (test บรรทัด 47-50)
10. 403 ใน openapi: **ตรวจไม่ได้** เพราะทั้งสอง role มี `meeting:read` (permissions.ts:3-4, 11) ผู้ใช้ที่ login แล้วจึงไม่มีทางได้ 403 จาก route นี้ ข้อนี้ไม่ถือเป็นปัญหา

**Test ใหม่พิสูจน์อะไรจริงไหม**

พิสูจน์ได้ ผมตรวจด้วยการไล่ตัวเลข ไม่ได้รัน mutation จริงเพราะได้สิทธิ์อ่านอย่างเดียว
- บรรทัด SUMMARY คือ 8 + 66 = 74 byte ดังนั้น `\` อยู่ byte ที่ 75 และ `,` อยู่ byte ที่ 76 ตรงกับ comment ใน test
- ถ้าโค้ดนับความยาวก่อน escape ตัวอักษร escape จะดันบรรทัดไปเป็น 76 byte และ test จะ fail ที่ `toBeLessThanOrEqual(75)` (บรรทัด 124)
- test เดิมไม่มีตัวไหนจับกรณีนี้ได้ เพราะ test ที่ตัดบรรทัดใช้แค่ `x`, ไทย และ emoji ส่วน test escape ใช้ข้อความสั้นจนไม่ถูกตัด
- การตรวจค่าหลัง unfold (บรรทัด 126) ยืนยันว่า `\,` กลับมาครบ

**🟡 ควรปรับ**

- **test บรรทัด 125 ล็อกตำแหน่งตัดบรรทัดไว้กลาง escape แบบตายตัว** (`|SUMMARY:<66x>\| ,yyyy…|`)
  - ถ้าวันหลังเปลี่ยนให้ตัดก่อน `\` เพื่อไม่ให้ escape pair แยกกัน บรรทัดจะยาว 74 byte แล้ว ` \,yyy…` ไปอยู่บรรทัดถัดไป
  - แบบนี้ถูกตาม RFC ตรงกับ SPEC และน่าจะเข้ากับ parser ที่ทำงานไม่ครบได้ดีกว่า แต่ test นี้จะ fail ทั้งที่โค้ดไม่ผิด
  - ตำแหน่งที่ assert มาจากวิธีที่โค้ดตัดบรรทัดแบบใส่ให้เต็มที่สุด ไม่ได้มาจาก SPEC หรือ RFC (เป็นแนวเดียวกับ test เดิม "not earlier" ที่บรรทัด 111-117)
  - ส่วนที่พิสูจน์ตาม spec จริงคือบรรทัด 124 (≤ 75 byte) กับ 126 (ค่ากลับมาครบ) ซึ่งพอแล้วโดยไม่ต้องล็อกตำแหน่ง
  - ถ้าตั้งใจเลือกแบบนี้เป็นการตัดสินใจออกแบบ ก็ปล่อยไว้ได้ แต่ควรรู้ว่ามันจำกัดทางเลือกที่ RFC อนุญาต

ไม่พบสิ่งที่ทำงานผิด ไม่ปลอดภัย หรือไม่ตรง spec ในโค้ดของ endpoint นี้

ไฟล์ที่เกี่ยวข้อง:
- D:\Code\egg-meeting-manager\backend\tests\modules\meetings\routes.calendar.test.ts
- D:\Code\egg-meeting-manager\backend\src\modules\meetings\calendar.ts
- D:\Code\egg-meeting-manager\backend\src\modules\meetings\routes.ts
- D:\Code\egg-meeting-manager\backend\src\modules\meetings\service.ts
- D:\Code\egg-meeting-manager\backend\src\lib\permissions.ts

---

## ผลการแก้ (เขียนโดย Agent Backend)

- วันที่ตรวจ: 2026-12-18 · รอบที่ 1 · ผู้ตรวจเป็น agent ใหม่ที่ไม่เคยเห็นงานนี้
- ขอบเขต: test ตัดบรรทัดผ่ากลาง escape 1 ข้อ ที่ Lead อนุมัติให้เพิ่มหลัง `audit-2026-12-18-error-order-ics.md`
- Lead แจ้งว่าไม่ต้อง audit เพราะเป็น test ข้อเดียว แต่ `CLAUDE.md` ให้ข้ามได้เฉพาะงานที่แก้แค่เอกสารหรือ comment จึงตรวจ
- ผู้ตรวจไม่ได้รัน mutation จริง แต่ผู้เขียนรันแล้ว: แก้ `calendar.ts` ชั่วคราวให้ตัดบรรทัดก่อน escape แล้ว test นี้ fail (`expected 76 to be less than or equal to 75`) ส่วน test อื่นในไฟล์ยังผ่าน 14 ข้อ จากนั้นคืนโค้ด

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡 test ล็อกตำแหน่งตัดบรรทัด | แก้แล้ว | ลบบรรทัดที่ assert ตำแหน่งตัด เพราะไม่ได้มาจาก SPEC หรือ RFC เหลือเฉพาะ ≤ 75 byte และค่าหลัง unfold เปลี่ยนชื่อ test เป็น `counts both bytes of an escape when it folds a line` และ comment เป็นข้อกำหนด หลังแก้รัน mutation เดิมซ้ำ test ยัง fail ด้วยเหตุเดิม และ typecheck, lint, test 368/368, build ผ่าน |

ไม่เหลือ 🔴 จึงไม่ต้องตรวจรอบที่ 2
