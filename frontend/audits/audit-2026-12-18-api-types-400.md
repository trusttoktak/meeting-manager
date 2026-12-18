# Audit 2026-12-18: สร้าง type ของ API ใหม่ (400 ของ path ที่ไม่มี body)

- ผู้ตรวจ: subagent ใหม่ (general-purpose) ที่ไม่เคยเห็นบทสนทนา ใช้ prompt กลางจาก `../CLAUDE.md`
- Spec ที่ให้: `docs/openapi.yaml` (diff ของ `POST /auth/logout`, `DELETE /meetings/{id}`, `POST /meetings/{id}/cancel`), SPEC หัวข้อ 8, `frontend/CLAUDE.md` หัวข้อ "ข้อมูล", "Type" และ "หน้าจอ"
- Diff: `git diff -- src/api/schema.d.ts` (สร้างด้วย `npm run api:types`) และโค้ดใน `src/` ที่เรียกสาม path
- ไฟล์ใหม่: ไม่มี

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ: openapi diff (logout / delete / cancel ตอบ 400), schema.d.ts และโค้ด frontend ที่เรียกสาม path นี้

**ไม่พบ 🔴** พบ 🟡 1 ข้อ ซึ่งเป็นเรื่องถ้อยคำในเอกสาร (เขตของ Lead) ไม่กระทบโค้ด frontend

### คำสั่งที่รันจริง (ใน `frontend/`)
- `npm run typecheck` ผ่าน ไม่มี error
- `npm run lint` ผ่าน ไม่มี warning
- `npm test`: 35 ไฟล์, 592 test ผ่านทั้งหมด
- ไม่ได้รัน `api:types`, `test:e2e`, `playwright` หรือตัวสร้าง type ใด ๆ และไม่ได้เปิด `.env.e2e` ตามข้อห้าม หลังรัน `git status` ไม่มีไฟล์ไหนเปลี่ยนเพราะคำสั่งที่ผมรัน

---

### ก. openapi.yaml เทียบ SPEC หัวข้อ 8
| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ทั้งสาม endpoint ต้องตอบ 400 เมื่อ body มี field (SPEC.md:524) | ตรง | logout `docs/openapi.yaml:104,108` · delete `:301,304` · cancel `:316-317,324` ทั้งสามชี้ไปที่ `#/components/responses/ValidationError` |
| "รับได้เฉพาะเมื่อไม่ส่ง body หรือส่ง `{}`" (SPEC.md:524) | ตรงบางส่วน 🟡 | openapi เขียนแค่ "A JSON body with any field gets 400" ดูข้อ 🟡 ด้านล่าง |
| ตาราง endpoint (SPEC.md:531,537,538) กับรหัสสำเร็จ 204/200/204 | ตรง | `openapi.yaml:107, 319-323, 303` |

### ข. `src/api/schema.d.ts` เทียบ `openapi.yaml` ทั้งไฟล์ (เทียบด้วยการอ่าน)
| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ส่วนที่เพิ่ม: logout | ตรง | JSDoc summary + `@description` อยู่ที่ `schema.d.ts:50-53` และ `400: components["responses"]["ValidationError"]` ที่ `:947` |
| ส่วนที่เพิ่ม: deleteMeeting | ตรง | description `:129` และ 400 ที่ `:1098` |
| ส่วนที่เพิ่ม: cancelMeeting | ตรง | description `:157` และ 400 ที่ `:1165` |
| ทั้งไฟล์ ไม่ขาดไม่เกิน | ตรง | path 19/19, operation 23/23, `components.schemas` 36/36, responses 7/7, parameter `Id` ครบ รหัส response ของทุก operation ตรงกับ YAML ทีละตัว enum ตรงครบ (ErrorCode 20 ค่า, Permission 12, Position 6) `requestBody` ที่ required ไม่เป็น optional และสาม endpoint ที่ไม่มี body เป็น `requestBody?: never` (`:938, :1089, :1154`) |
| ไฟล์ส่วนที่ไม่อยู่ใน diff | ตรง | ไล่อ่านแล้วตรงกับ YAML นอกจากนี้ commit ล่าสุดของ schema.d.ts (5a58892) มาหลัง commit ล่าสุดของ openapi.yaml (8300275) ฐานเดิมจึงตรงกันอยู่แล้ว |
| สร้างด้วย `npm run api:types` เท่านั้น | ตรวจไม่ได้ | ข้อห้ามไม่ให้รันตัวสร้าง ผมจึงพิสูจน์ไม่ได้ว่าไฟล์มาจากเครื่องมือจริงหรือแก้ด้วยมือ บอกได้แค่ว่าเนื้อหาและรูปแบบตรงกับที่ openapi-typescript 7 สร้าง เช่น เปลี่ยน comment บรรทัดเดียวเป็นหลายบรรทัดเมื่อมี `@description` |

### ค. โค้ด frontend ที่เรียกสาม path
| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ไม่ส่ง body | ตรง | `client.ts:66` ใส่ body และ `Content-Type` เฉพาะเมื่อ `body !== undefined` ส่วนที่เรียกทั้งสามจุดไม่ส่ง body: `session.ts:118`, `queries.ts:84`, `queries.ts:87` |
| type ไม่ยอมให้ส่ง body | ตรง | `BodyOptions` ใน `client.ts:26` ได้ `{ body?: never }` เมื่อ operation เป็น `requestBody?: never` |
| test ยืนยันว่าไม่ส่ง body | ตรง | `tests/pages/CandidatePage.dialogs.test.tsx:58` (cancel) และ `:79` (delete) ตรวจว่า body ที่ไปถึง server เป็น `undefined` ถ้าส่ง `{}` test จะ fail จึงพิสูจน์ได้จริง logout ไม่มี test เรื่องนี้ แต่ type กันไว้แล้ว |
| เรียก `/api` แบบ path สั้น ไม่ใส่ domain | ตรง | `client.ts:41` |
| 400 กลายเป็น `ApiError` | ตรง | `client.ts:107-115` ร่วมกับ `errors.ts:70-74` (`VALIDATION_ERROR` เป็น code ที่รู้จัก) |
| cancel/delete เลือกข้อความจาก `error.code` | ตรง | `ConfirmDialog` ส่งต่อไป `DialogStatus.tsx:11` → `errorMessage` → `errors.ts:82` ได้ข้อความ `messages[code]` ไม่ใช้ `error.message` ดิบ dialog ยังเปิดอยู่และกดลองใหม่ได้ (`ConfirmDialog.tsx:31-33`) และโหลดข้อมูลใหม่เมื่อ error (`queries.ts:79`) |
| logout เลือกข้อความจาก `error.code` | ตรง | `session.ts:117-126` ถามว่ายัง login อยู่ไหม ถ้ายังอยู่จะโยน `ApiError` เดิมต่อ แล้ว `AppHeader.tsx:105-111` แสดง "You are still logged in" พร้อม `errorMessage(...)` จาก code ส่วน 400 ไม่ทำให้ถูกพาออกจาก session เพราะไม่ใช่ `UNAUTHENTICATED` (`session.ts:62-64`) |
| type ของ API อยู่ใน `src/api/types.ts` ที่เดียว | ตรง | ไม่ต้องเพิ่ม type ใหม่ และ `Result<>` (`client.ts:20-22`) ดูเฉพาะ 200/201/204 เพิ่ม 400 แล้วจึงไม่กระทบ typecheck |

---

### 🔴 ต้องแก้
ไม่พบ

### 🟡 ควรปรับ
1. **openapi เขียนกว้างกว่า SPEC เรื่อง body ที่รับได้ (เป็นงานของ Lead)**
   - SPEC.md:524 บอกว่ารับได้เฉพาะ "ไม่ส่ง body หรือส่ง `{}`"
   - openapi (`:104`, `:301`, `:317`) บอกแค่ว่า "A JSON body with any field gets 400" และไม่ได้บอกว่า JSON ที่ไม่ใช่ object (`[]`, `null`, `"x"`) หรือ body ที่ไม่ใช่ JSON ก็ได้ 400 เหมือนกัน
   - กรณีที่พัง: คนที่อ่านแค่ openapi แล้วส่ง `[]` หรือ text body เพราะ "ไม่มี field" จะได้ 400 โดยไม่คาดคิด backend ตอบแบบนั้นจริง ดู `backend/tests/middleware/no-body.test.ts:39-55` (เปิดดูเพื่อยืนยันพฤติกรรมเท่านั้น ไม่ได้ตรวจ backend)
   - ไม่กระทบ frontend เพราะไม่ส่ง body เลย

### ตรวจแล้วไม่นับเป็นปัญหา
- **MSW mock ไม่ตอบ 400 เมื่อสาม path นี้ได้ body ที่มี field** (`mocks/handlers.ts:45-48,121`, `mocks/meetings.ts:326,329`) แอปส่ง body ไปไม่ได้ทั้งทาง type และ runtime จึงไม่มีทางเกิดกรณีนี้ และ mock ทั้งตัวก็ไม่ได้จำลองการปฏิเสธ field ที่ไม่รู้จักในที่อื่นอยู่แล้ว
- **ข้อความใน dialog ถ้าได้ 400 จริง** dialog Cancel/Delete จะแสดง "Please check the form." ทั้งที่ไม่มีฟอร์ม แต่เกิดไม่ได้ด้วยเหตุผลเดียวกับข้อบน และข้อความยังมาจาก code ไม่ใช่ข้อความดิบ

## การจัดการ

ไม่มี 🔴 จึงไม่ต้องตรวจรอบ 2

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 openapi เขียนกว้างกว่า SPEC เรื่อง body ที่รับได้ | Lead แก้แล้ว | Lead แก้ `docs/openapi.yaml` ทั้งสาม path เป็น "Send none, or the JSON `{}`. Any other body gets 400." (cancel: "Send no body, or …") และ SPEC 8 ให้ตรงกับ backend · รัน `npm run api:types` ใหม่ เทียบกับฉบับที่ตรวจแล้ว เปลี่ยนแค่ `@description` 3 บรรทัด (52, 129, 157) จึงไม่ตรวจซ้ำ เพราะเป็น comment อย่างเดียว · ทั้งหมดเทียบ HEAD ยังเป็น 9+ 3− |
| "สร้างด้วย `npm run api:types` เท่านั้น" ตรวจไม่ได้ | ผู้เขียนยืนยัน | รัน `npm run api:types` (openapi-typescript 7.13.0) บน `schema.d.ts` ที่ไม่มีการแก้ค้าง (`git diff --quiet` ก่อนรัน) แล้ว diff ออกมา 9+ 3− เฉพาะ logout, deleteMeeting, cancelMeeting |
| ข้อความ "Please check the form." ใน dialog ถ้าได้ 400 | ไม่แก้ | ผู้ตรวจไม่นับเป็นปัญหา เพราะแอปส่ง body ไปไม่ได้ทั้งทาง type และ runtime |

ผลตรวจหลังสร้าง type: typecheck 0, lint 0, vitest 35 ไฟล์ 592/592, build ผ่าน, ไม่มี mock ใน dist

หลังสร้างใหม่ตามถ้อยคำของ Lead: typecheck 0, lint 0, vitest 36 ไฟล์ 598/598 (รวม test ของงาน console error ที่ยังไม่ commit), build ผ่าน, ไม่มี mock ใน dist
