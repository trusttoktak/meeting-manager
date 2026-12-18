## ผลตรวจ: ไม่พบ 🔴 พบ 🟡 4 ข้อ ทุกข้ออยู่ในเครื่องมือตรวจนอก repo ไม่ใช่ใน calendar.ts หรือ backend

**สรุป**
- calendar.ts กับลำดับ error ใน routes.ts/service.ts ตรงตาม SPEC หัวข้อ 5, หัวข้อ 8 ส่วน .ics และ RFC 5545
- test 5 ตัวที่เพิ่มใน diff ทดสอบลำดับ error ได้จริง ถ้าสลับลำดับในโค้ด test จะ fail
- การตรวจไฟล์ .ics นอก repo พิสูจน์ได้จริงใน 3 กรณี คือชื่อยาวที่ต้องตัดบรรทัด, อักขระพิเศษ และภาษาไทย
- ส่วนที่พิสูจน์ได้จริงคือการตรวจ byte ดิบใน validate.mjs ส่วนการอ่านด้วย parser 3 ตัวยืนยันได้แค่ว่าอ่านค่ากลับมาถูก ไม่ได้ยืนยันว่าไฟล์ตรง RFC
- กรณีนัดที่มีผู้สัมภาษณ์หลายคน: ชุดตรวจนี้ยืนยันได้แค่ว่าไม่มี ATTENDEE
- เรื่องไม่รวม Notes: ชุดตรวจนอก repo ไม่ได้พิสูจน์ เพราะไม่มีเคสไหนส่ง description แต่ test ใน repo พิสูจน์แล้ว

**สิ่งที่รันจริง**
- `npm test` ผ่าน 22 ไฟล์ 367 test, `typecheck` ผ่าน, `lint` ผ่าน (Node 24.24.0)
- `node tools/validate.mjs out` ได้ "no problems" ส่วน `neg` เจอ 7 ปัญหา จับ mutation ได้ครบทั้ง 4 ไฟล์
- `validate.py out` ได้ "no problems" ส่วน `neg` crash เพราะ console เป็น cp874 พอรันด้วย `-X utf8` จับได้แค่ thai-long ไฟล์เดียวจาก 4
- ผมตรวจซ้ำเองจาก byte ดิบของ out/*.ics ทุกไฟล์:
  - ทุกบรรทัดยาวไม่เกิน 75 byte (ยาวสุด 75)
  - ไม่มี CR หรือ LF เดี่ยว และทุกบรรทัดเป็น UTF-8 ที่ถูกต้องเมื่อแยกอ่านทีละบรรทัด
  - SUMMARY ถอด escape แบบเข้มงวดแล้วได้ค่าเท่ากับที่คาด
- ผมสร้างไฟล์ทั้ง 10 ใหม่ด้วย `toCalendarFile` ของโค้ดปัจจุบัน (ผ่าน tsx โดยใส่ `description: 'SECRET NOTES'`) ได้ byte ตรงกับ out/ ทุกไฟล์และไม่มี Notes หลุด แปลว่าไฟล์ที่ตรวจมาจากโค้ดปัจจุบัน และชั้น HTTP ไม่ได้เปลี่ยน byte
  - calendar.ts commit ครั้งล่าสุด 17 ธ.ค. ใน 1676651 และไม่มีส่วนที่ยังไม่ commit

## ไล่ spec ทีละข้อ

**หัวข้อ 5: กติกา** (ตรวจละเอียดเฉพาะ module meetings)

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| R1 | ตรง | service.ts:278-280; PATCH ที่ส่งเวลาฝั่งเดียวใช้ค่าที่เก็บไว้ของอีกฝั่ง service.ts:165-166 |
| R2 | ตรง | service.ts:275; ตอนสร้างตรวจเสมอ :108; ตอนแก้ตรวจเมื่อ startChanged :170 |
| R3 | ตรง | constraint ในฐานข้อมูล + service.ts:334-335, :345-353 |
| R4 | ตรง | service.ts:175 (แก้), :197 (ยกเลิก), :233 (feedback), :86 (ics) |
| R5 | ตรง | service.ts:198-200 |
| R6 | ตรง | service.ts:234-236; ไม่มี route แก้หรือลบ feedback |
| R7 | ตรง | ทุก route ใน routes.ts:34-86 เรียก `requirePermission` ก่อนอ่าน body |
| R8 | ตรง | service.ts:336, :355-367 |
| R9 | ตรง | ตรวจก่อนอ่าน body service.ts:217-221 และตรวจซ้ำหลังล็อกแถว :231-232 |
| R10, R11, R13 | ตรวจไม่ได้ (นอกขอบเขต diff) | ดูแค่ตำแหน่งที่โยน error: middleware/auth.ts (ACTIVE แล้วตอบ 401), auth/service.ts:19-25, users/service.ts:55, candidates/service.ts:150 |
| R12 | ตรง | service.ts:117; PATCH ตรวจเฉพาะเมื่อเวลาเปลี่ยน :176 |
| R14 (POST) | ตรง | service.ts:134 + fields.ts:25-29 แปลงอีเมลเป็นตัวเล็ก; PATCH ผู้สมัครอยู่นอกขอบเขต |

**หัวข้อ 5: ลำดับ error เมื่อผิดหลายข้อ**

| ขั้น | ผล | หลักฐาน |
|---|---|---|
| 1. 401 | ตรง | app.ts:33 `authenticate` อยู่ก่อนทุก router |
| 2. 403 permission | ตรง | `requirePermission` อยู่แรกสุดของทุก route |
| 3. 404 id ใน URL | ตรง | `meetingExists` อยู่ก่อน `express.json()` ที่ routes.ts:59 และ :79; params.ts:9-12; test change:71-80 และ change:388-392 (ใหม่) |
| 4. R9 | ตรง | routes.ts:80 อยู่หลังขั้น 404 และก่อนอ่าน body; test change:380-386 |
| 5. 400 | ตรง | PATCH ตรวจ `checkTimes` และ `checkInterviewers` ก่อน R4 ที่ service.ts:173-175 (test change:209-217 ใหม่); feedback อ่าน body ก่อนตรวจ R4/R6 ที่ routes.ts:81-84 (test change:431-439 ใหม่) |
| 6. 404 candidateId | ตรง | อยู่หลังขั้น 400 ที่ service.ts:112-116; test create:171, :199 |
| 7. 409: R4→R12 | ตรง | service.ts:175-176; test change:201 |
| 7. 409: R12→R3 | ตรง | :117 อยู่ก่อน `meeting.create` :120; test create:300 (ใหม่) |
| 7. 409: R14→R8 | ตรง | `candidate.create` :115 อยู่ก่อน `addInterviewers` :130; test create:309 (ใหม่) |
| 7. 409: R3→R8 | ตรง | ตอนสร้าง ตาราง meetings ถูกตรวจก่อนผู้สัมภาษณ์; ตอน PATCH constraint ของแถว meetings ทำงานก่อน cascade; test create:294, change:287 |
| 7. 409: R4→R5, R4→R6 | ตรง | service.ts:197-198, :233-234 |

**test ใน diff**: ทั้ง 5 ข้อ fail ได้จริงถ้าสลับลำดับในโค้ด
- สลับ `checkInterviewers` กับ `checkNotCancelled` จะได้ 409 แทน 400
- สลับ `meetingExists` กับ `mayGiveFeedback` จะได้ 403 แทน 404
- อ่าน body หลัง `addFeedback` จะได้ 409 แทน 400
- ย้าย `checkCandidateIsOpen` ไปหลัง insert จะได้ CANDIDATE_OVERLAP
- ตรวจผู้สัมภาษณ์ซ้อนเวลาก่อนสร้างผู้สมัคร จะได้ INTERVIEWER_OVERLAP
- หมายเหตุ: test create:300 สร้างสถานะที่ทำผ่าน API ไม่ได้ (ผู้สมัครปิดผลแล้วแต่ยังมีนัดในอนาคต ซึ่ง R13 กันไว้) แต่ยังใช้กันลำดับในโค้ดผิดได้ ไม่ต้องแก้
- ตรวจไม่ได้ว่าเคยเห็น test เหล่านี้ fail ก่อนเขียนโค้ดหรือไม่

**หัวข้อ 8: ไฟล์ปฏิทิน (.ics)**
- ชื่อนัดอยู่ใน SUMMARY: ตรง calendar.ts:22
- เวลาเป็น UTC: ตรง :19-21, :31
- ประเภทนัด: ตรง :3, :23 (ใส่ใน LOCATION ซึ่ง spec ไม่ได้กำหนด property ไว้)
- ไม่รวม Notes: ตรง ไม่มี DESCRIPTION และ service.ts:84 โหลดแถวโดยไม่มี relation; test routes.calendar.test.ts:90-95
- UID เป็น id ของนัด: ตรง :18; test :62-79
- escape: ตรง :33-41
- ตัดบรรทัด: ตรง :44-57
- นัดที่ยกเลิกแล้วได้ 409: ตรง service.ts:86; test :129-132
- 200 `text/calendar` + `Content-Disposition`: ตรง routes.ts:53 และ openapi.yaml:351-376; test :52-60

**RFC 5545**
- ทุกบรรทัดจบด้วย CRLF: ตรง
- บรรทัดไม่เกิน 75 octet นับรวม space นำของบรรทัดต่อ: ตรง
- ตัดบรรทัดที่ขอบ code point จึงไม่ผ่าอักขระหลาย byte: ตรง
- มี VERSION, PRODID, UID, DTSTAMP, DTSTART: ตรง
- DTSTAMP เป็น UTC และใช้ updatedAt ซึ่งตรงความหมายของ RFC เมื่อไม่มี METHOD: ตรง
- TEXT escape `\\ \; \, \n` และไม่ escape `:` กับ `"` ซึ่งถูกตาม ABNF: ตรง
- ลบ control character: ตรง และการลบหลัง escape ทำให้ escape เสียไม่ได้ เพราะอักขระตัวที่สองของแต่ละคู่ไม่เคยเป็น control
- การตัดบรรทัดระหว่าง `\` กับ `,` (ไฟล์ fold-escape-66) และระหว่างพยัญชนะไทยกับสระ (ไฟล์ thai-long `ท|ี`) ถูกตาม RFC เพราะต้อง unfold ก่อน parse

**การตรวจนอก repo พิสูจน์อะไรได้จริงในแต่ละกรณี**
1. **ชื่อยาวที่ต้องตัดบรรทัด: พิสูจน์ได้** ด้วยการนับ byte ดิบที่ validate.mjs:20-23 ซึ่งให้ผลถูกเมื่อไฟล์เป็น UTF-8 ที่ถูกต้อง และไฟล์ neg/long-ascii ที่ทำให้ผิดก็ถูกจับได้
2. **อักขระพิเศษ: พิสูจน์ได้ด้วยการสแกน escape ที่ validate.mjs:28-35 เท่านั้น** neg/special ที่มี `C:\temp` ผ่าน parser ทั้ง 3 ตัว
3. **ภาษาไทย: พิสูจน์ได้** ด้วยการถอดรหัส UTF-8 ทั้งไฟล์แบบ fatal ที่ :16 ร่วมกับการเทียบค่า SUMMARY ส่วนการตรวจรายบรรทัดที่ :24 ใช้งานไม่ได้ (ดู 🟡 ข้อ 1)
4. **ผู้สัมภาษณ์หลายคน: ยืนยันได้แค่ว่าไม่มี ATTENDEE** calendar.ts รับแค่แถว Meeting (service.ts:84) จึงไม่มีทางได้รับผลจากจำนวนผู้สัมภาษณ์ แต่ spec ก็ไม่ได้ให้ใส่รายชื่อผู้สัมภาษณ์ จึงถือว่าตรง
5. **Notes: ชุดนี้ไม่ได้พิสูจน์** make.mjs:53-59 ไม่ส่ง description เลย ทำให้การตรวจที่ validate.mjs:50 ไม่มีอะไรให้จับ หลักฐานจริงคือ test ใน repo และการสร้างไฟล์ซ้ำของผม

## 🔴 ต้องแก้
ไม่มี

## 🟡 ควรปรับ (ทั้งหมดเป็นเรื่องเครื่องมือตรวจใน scratchpad ไม่ใช่โค้ด backend)
1. **validate.mjs:22-24 ตรวจ "splits a character" ไม่ได้จริง**
   - `line` เป็น string ที่ถอดรหัสแล้ว (ที่ :16 ถ้าถอดไม่ผ่านจะถอดแบบไม่ fatal แทน) และ `Buffer.from(string)` ให้ UTF-8 ที่ถูกต้องเสมอ
   - จำนวน byte ที่ :23 ก็นับจากข้อความที่เข้ารหัสใหม่ ไม่ใช่ byte ดิบ: neg/thai-long บรรทัด 10 รายงานว่า 77 byte แต่ byte ดิบคือ 75
   - กรณีที่พัง: ถ้าการตรวจทั้งไฟล์ที่ :16 หายไป อักขระที่ถูกผ่าจะผ่านการตรวจไปเงียบ ๆ
   - ตอนนี้ :16 ยังจับได้ ข้อสรุปเรื่องไฟล์ใน out/ จึงยังใช้ได้
   - วิธีแก้: แยกบรรทัดจาก Buffer ดิบที่ 0x0D0A
2. **validate.mjs:25 แจ้งว่าบรรทัดที่ขึ้นต้นด้วย space สองตัวผิด ทั้งที่ถูกตาม RFC**
   - เกิดขึ้นได้เมื่อเนื้อหามี space อยู่ตรงจุดตัดบรรทัดพอดี เช่น title ที่มี space อยู่ตรง byte ที่ 75
   - กรณีที่พัง: เครื่องมือจะแจ้งว่าไฟล์ที่ถูกต้องมีปัญหา และอาจทำให้มีคนไปแก้ calendar.ts ที่ถูกอยู่แล้ว
3. **parser ทั้ง 3 ตัว (ical.js 2.2.1, node-ical 0.27.7, icalendar 7.3.3) ยอมรับไฟล์ที่ผิด RFC**
   - ทั้งสามตัวไม่แจ้งอะไรเลยกับบรรทัดยาว 149 byte, escape `\t` ที่ไม่ถูกต้อง และ LF เดี่ยว
   - การอ่านได้ด้วย parser 3 ตัวยืนยันได้แค่ว่าค่าที่อ่านกลับมาถูก ห้ามอ้างว่า parser ยืนยันว่าไฟล์ตรง RFC
4. **validate.py:27 คืน exit code 0 แม้เจอปัญหา**
   - บน console cp874 ของเครื่องนี้ ถ้ารายการปัญหามีตัวอักษรไทยจะ crash ด้วย UnicodeEncodeError ต้องรันด้วย `-X utf8`
   - กรณีที่พัง: ถ้าใช้ใน script หรือ CI จะถือว่าผ่านทั้งที่มีปัญหา
   - ไม่มีทางได้ "no problems" ปลอม เพราะข้อความนั้นพิมพ์เฉพาะเมื่อไม่มีปัญหา

## ยังไม่ได้ตรวจ / สมมติฐาน
- R10, R11, R13 และ R14 ตอน PATCH ผู้สมัคร อยู่นอก module meetings จึงดูแค่ตำแหน่งที่โยน error
- ไม่ได้ลองแก้โค้ดให้ผิดแล้วรัน test จริง (ห้ามแก้ไฟล์) ข้อสรุปว่า test ทั้ง 5 fail ได้จริงมาจากการไล่โค้ด
- ชุดตรวจ .ics อยู่ใน Temp จึงไม่ได้รันใน CI
  - test ใน repo (routes.calendar.test.ts:97-127) ครอบคลุม escape, การกันขึ้นบรรทัดแทรกเนื้อหา, control character, ขอบ 75 byte พอดี, การตัดบรรทัดภาษาไทยและ emoji
  - ที่ยังไม่มีใน repo: การอ่านด้วย parser จริง และกรณีตัดบรรทัดผ่ากลาง escape
- ไม่ได้เปิดโฟลเดอร์ audits/ หรือ sessions/ หรือไฟล์ STATUS.md

ไฟล์ที่เกี่ยวข้อง:
- D:\Code\egg-meeting-manager\backend\src\modules\meetings\calendar.ts
- D:\Code\egg-meeting-manager\backend\src\modules\meetings\service.ts
- D:\Code\egg-meeting-manager\backend\src\modules\meetings\routes.ts
- D:\Code\egg-meeting-manager\backend\tests\modules\meetings\routes.calendar.test.ts
- D:\Code\egg-meeting-manager\backend\tests\modules\meetings\routes.change.test.ts
- D:\Code\egg-meeting-manager\backend\tests\modules\meetings\routes.create.test.ts
- C:\Users\User\AppData\Local\Temp\claude\s\370800911211\scratchpad\ics\tools\validate.mjs
- C:\Users\User\AppData\Local\Temp\claude\s\370800911211\scratchpad\ics\tools\validate.py

---

## ผลการแก้ (เขียนโดย Agent Backend)

- วันที่ตรวจ: 2026-12-18 · รอบที่ 1 · ผู้ตรวจเป็น agent ใหม่ที่ไม่เคยเห็นงานนี้
- ขอบเขต: test ลำดับ error 5 คู่ (🟡2 ของ `docs/audits/audit-2026-12-17-backend-tests.md`) และการตรวจไฟล์ `.ics` นอก repo ด้วยตัวอ่านในเครื่อง
- ก่อนส่งตรวจ ผู้เขียนแก้โค้ดชั่วคราวทีละคู่แล้วรัน test จริง เห็น fail ครบทั้ง 5 คู่ จากนั้นคืนโค้ด จึงเป็นหลักฐานส่วนที่ผู้ตรวจตรวจไม่ได้ ("ไม่ได้ลองแก้โค้ดให้ผิดแล้วรัน test จริง")
- ไม่พบปัญหาในไฟล์ `.ics` จึงไม่ได้แก้ `calendar.ts` และไม่มี test ใหม่ของ `.ics`

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 ตรวจผ่าอักขระรายบรรทัดไม่ได้จริง | แก้แล้ว | `validate.mjs` แยกบรรทัดจาก byte ดิบที่ CRLF แล้วนับ byte และถอด UTF-8 ทีละบรรทัดจาก byte ดิบ ตอนนี้ neg/thai-long ได้ "line 9 splits a character" กับ "line 10 splits a character" และไม่รายงาน 77 byte ผิดอีก |
| 🟡2 space สองตัวต้นบรรทัดถูกแจ้งผิด | แก้แล้ว | ลบกฎนี้ เพิ่มไฟล์ `extra/space-at-fold.ics` ที่สร้างด้วย `toCalendarFile` ให้บรรทัดต่อขึ้นต้นด้วย space ของ title ทั้งสองตัวตรวจผ่าน |
| 🟡3 parser ยอมรับไฟล์ผิด RFC | ไม่ต้องแก้เครื่องมือ | ปรับวิธีรายงาน: parser ใช้ยืนยันเฉพาะว่าอ่านค่ากลับได้ตรง ส่วนความถูกตาม RFC อ้างจากการตรวจ byte ดิบและการสแกน escape เท่านั้น |
| 🟡4 exit code 0 แม้เจอปัญหา | แก้แล้ว | `validate.py` ตั้ง stdout เป็น UTF-8 และคืน 1 เมื่อมีปัญหา แก้ `validate.mjs` แบบเดียวกัน ผล: out 0, extra 0, neg 1 ทั้งสองตัว |

ผลหลังแก้: out/ และ extra/ ผ่านทั้งสองตัวตรวจ ส่วน neg/ ทั้ง 4 ไฟล์ถูกจับโดย `validate.mjs` (Python จับได้เฉพาะ thai-long ตามข้อจำกัดใน 🟡3) ไม่เหลือ 🔴 จึงไม่ต้องตรวจรอบที่ 2

**เพิ่มหลัง audit นี้ (Lead อนุมัติ)**

| สิ่งที่เพิ่ม | ผล | รายละเอียด |
|---|---|---|
| test `counts both bytes of an escape when it folds a line` ใน `tests/modules/meetings/routes.calendar.test.ts` | เพิ่มแล้ว | ปิดช่องที่ผู้ตรวจข้างบนชี้ว่าใน repo ยังไม่มี test กรณีตัดบรรทัดผ่ากลาง escape ใช้ title ที่ `\,` ตกที่ byte 75–76 ตรวจว่าทุกบรรทัดไม่เกิน 75 byte และค่าหลัง unfold เป็น `\,` ครบ แก้ `calendar.ts` ชั่วคราวให้ตัดบรรทัดก่อน escape แล้ว test นี้ fail (บรรทัด 76 byte) ขณะที่ test เดิมยังผ่าน จากนั้นคืนโค้ด ผลตรวจของ test นี้อยู่ใน `audit-2026-12-18-ics-fold-escape.md` (🔴 0, 🟡 1 แก้แล้ว) |
