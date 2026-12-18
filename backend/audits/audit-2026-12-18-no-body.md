# Audit 2026-12-18: logout, cancel และ delete ไม่รับ body

- ผู้ตรวจ: subagent ใหม่ (general-purpose) ไม่เคยเห็นบทสนทนา
- Spec: SPEC หัวข้อ 8 (กติกา id ใน URL และ body ที่มี field นอกเหนือจากที่กำหนด), หัวข้อ 5 (ลำดับ error, R4, R5), `openapi.yaml` path `/auth/logout`, `/meetings/{id}` (delete), `/meetings/{id}/cancel` และ `components/responses/ValidationError`
- Diff: `git diff -- backend` · ไฟล์ใหม่: `src/middleware/no-body.ts`, `tests/middleware/no-body.test.ts`

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ: ไม่พบ 🔴 และไม่พบ 🟡

**รันจริง** (ที่ D:\Code\egg-meeting-manager\backend)
- `npm run typecheck`: exit 0
- `npm run lint`: exit 0
- `npm test`: 23 ไฟล์ 389 test ผ่านหมด (มีแค่ DeprecationWarning ของ pg เรื่อง `client.query()` ซึ่งไม่เกี่ยวกับ diff นี้)

### ไล่ spec ทีละข้อ

| # | ข้อกำหนด | ผล | หลักฐาน |
|---|---|---|---|
| 1 | SPEC §8 บรรทัด 524: `POST /auth/logout`, `POST /meetings/{id}/cancel` และ `DELETE /meetings/{id}` รับได้เฉพาะเมื่อไม่ส่ง body หรือส่ง `{}` | ตรง | `src/middleware/no-body.ts:5,17-34` ใช้ `z.strictObject({})` กับ JSON ส่วน body ชนิดอื่นที่ยาวเกิน 0 byte ได้ 400 · เสียบไว้ที่ `src/modules/auth/routes.ts:26`, `src/modules/meetings/routes.ts:68,72` · ไม่มี route POST/PUT/PATCH/DELETE อื่นที่ไม่มี body ตกหล่น (ไล่ grep ทุก router แล้ว) |
| 2 | body ที่มี field เกินได้ 400 แบบเดียวกับ endpoint อื่น | ตรง | `src/middleware/error-handler.ts:26-28` แปลง `unrecognized_keys` เป็น 1 รายการต่อ field · test เทียบ error ทั้งก้อนกับของ login และ PATCH ด้วย `toEqual` (`tests/modules/auth/routes.test.ts:397-411`, `tests/modules/meetings/routes.change.test.ts:348-359, 392-403`) |
| 3 | §8: id ใน URL ผิดรูปได้ 404 | ตรง | `meetingExists` (`meetings/routes.ts:26-29`) เรียก `pathId` (`src/lib/params.ts:9-12`) ก่อน `noBody` · test `routes.change.test.ts:79-87` ส่ง `{broken` ไปกับ id ที่ไม่มีอยู่และ id `nope` แล้วได้ 404 ทั้ง cancel และ delete |
| 4 | openapi `components/responses/ValidationError`: มี `details` เสมอ และเป็นค่าว่างเมื่อ body ไม่ใช่ JSON | ตรง | `no-body.ts:25` คืน `validationError([])` · `error-handler.ts:19` คืน `[]` ให้ error จาก body-parser · test `tests/middleware/no-body.test.ts:39-50` |
| 5 | §5 ลำดับ error: 401 → 403 permission → 404 id → 400 → 409 | ตรง | `src/app.ts:33` ตรวจ session ก่อนทุก route ที่ต้อง login · ใน route เรียงเป็น `requirePermission` → `meetingExists` → `noBody` → service (`meetings/routes.ts:68,72`) · test 401/403 ก่อน body อยู่ที่ `routes.change.test.ts:71-77` |
| 6 | R4 (ยกเลิกซ้ำได้ 409 `MEETING_CANCELLED`) และ R5 (นัดที่จบแล้วได้ 409 `MEETING_ENDED`) มาหลัง 400 | ตรง | `src/modules/meetings/service.ts:193-198` · test `routes.change.test.ts:361-369` ส่ง body ไปที่นัดที่ยกเลิกแล้วและนัดที่จบแล้ว ได้ 400 ที่ field `reason` · test R4/R5 เดิมที่ `:331` และ `:342` ยังผ่าน |
| 7 | สิทธิ์: cancel ใช้ `meeting:cancel`, delete ใช้ `meeting:delete`, logout เป็น public | ตรง | `meetings/routes.ts:68,72` · `auth/routes.ts:26` อยู่ใน `publicAuthRoutes` ซึ่ง mount ไว้ก่อน `authenticate` (`app.ts:30` และ `:33`) |
| 8 | openapi รายการ status ของ logout (204/400/500), delete (204/400/401/403/404) และ cancel (200/400/401/403/404/409) | ตรง | โค้ดไม่มี path ไหนคืน status นอกจากที่ contract ระบุ · logout ที่ได้ 400 ไม่ล้าง cookie และมี test ยืนยัน (`auth/routes.test.ts:405`) |
| 9 | Transaction และ N+1 | ตรง | cancel ยังทำใน `runTransaction` และล็อกแถวด้วย `FOR UPDATE` (`service.ts:193-206, 244-247`) · `meetingExists` เพิ่ม query `count` แค่ 1 ครั้งต่อ request ซึ่งไม่ใช่ N+1 · ถ้านัดถูกลบระหว่าง `meetingExists` กับ service ยังได้ 404 (`service.ts:213, 247`) |
| 10 | ข้อมูลที่ไม่ควรหลุด | ตรง | 400 ส่งออกแค่ code, message และ details ผ่าน error handler กลาง · ไม่มี stack และไม่มีข้อความจาก Prisma |

### test พิสูจน์ได้จริงไหม

ถ้าลบ `noBody()` ออก test ที่เพิ่มใหม่ของ logout, cancel, delete และ "R4 and R5 come after a 400" จะ fail ทั้งหมด เพราะจะได้ 204/200/409 แทน 400

ถ้าลบ `meetingExists` ออกจาก cancel หรือ delete test ที่ `routes.change.test.ts:79-87` จะได้ 400 แทน 404 จึง fail

ถ้าย้าย `noBody` ไปไว้ก่อน `requirePermission` test ที่ `:71-77` จะ fail

### ข้อสังเกต (ไม่ใช่ปัญหา)

- body `{}` ที่ส่งมาเป็น `text/plain` ได้ 400 (`no-body.test.ts:44`) ผมนับว่าตรง SPEC เพราะ §8 กำหนดให้ API รับส่งเป็น JSON และ frontend ไม่ส่ง body ให้สาม endpoint นี้อยู่แล้ว (`frontend/src/api/client.ts:66`, `features/meetings/queries.ts:84,87`, `features/auth/session.ts:118`)
- ผมคิดว่า test "accepts no body at all" ที่ `no-body.test.ts:18` ใช้ POST ซึ่ง Node น่าจะส่ง `Content-Length: 0` ถ้าเป็นแบบนั้น test นี้ตรวจ "body ว่าง" ไม่ใช่ "ไม่มี body" แต่ไม่เป็นช่องโหว่ เพราะกรณีไม่มี body จริงมี test ของ DELETE ที่ไม่ได้ `.send()` ครอบไว้แล้ว ข้อนี้ผมอ่านจากโค้ดอย่างเดียว ไม่ได้ดู header ที่ส่งจริง

ผมไม่ได้รันอะไรนอกจาก typecheck, lint, test และคำสั่งอ่าน ไม่ได้แก้ไฟล์ และไม่ได้เปิด audits/, sessions/ หรือ STATUS.md

## การแก้ไข

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| ข้อสังเกต 1: `{}` แบบ `text/plain` ได้ 400 | ไม่แก้ | ผู้ตรวจนับว่าตรง SPEC แล้ว และ frontend ไม่ส่ง body ให้สาม endpoint นี้ |
| ข้อสังเกต 2: test "ไม่มี body" ส่ง `Content-Length: 0` | ปรับ test | ลองแล้วว่า supertest ส่ง POST ที่ไม่ `send()` พร้อม `Content-Length: 0` แต่ส่ง DELETE โดยไม่มี `Content-Length` และ `Transfer-Encoding` จึงเปลี่ยน test เป็น "accepts no body at all, and an empty one" ที่ยิงทั้ง DELETE (ไม่มี body) และ POST (body ว่าง) ไปที่ `app.all('/path')` ลองตัด `?? {}` ใน `noBody` ชั่วคราวแล้ว test นี้ fail (พร้อม test delete เดิม) คืนโค้ดแล้ว ผ่าน 389/389 |

ไม่มี 🔴 จึงไม่ต้องตรวจซ้ำ
