# ผลตรวจ: activity และไฟล์ปฏิทิน (.ics)

**สรุป:** ไม่พบ 🔴 · พบ 🟡 1 ข้อ (ช่องว่างของ test ไม่ใช่โค้ดผิด) · ทุกข้อใน spec ที่ตรวจได้ตรงกับโค้ด

**รันจริง (จาก `backend/`):** `npm run typecheck` ผ่าน · `npm run lint` ผ่าน · `npm test` ผ่าน 21 ไฟล์ 338 test
ไม่ได้รัน `build` และไม่ได้เปิด server ยิง HTTP เพราะอยู่นอกคำสั่งที่อนุญาต

## ส่วนที่ 1: ประวัติการแก้ไขนัดหมาย

| ข้อใน spec | ผล | หลักฐาน |
|---|---|---|
| `GET /meetings/:id/activity` ต้องมี `meeting:read` (R7, หัวข้อ 8) | ตรง | `backend/src/modules/meetings/routes.ts:46` และทั้งสอง role มีสิทธิ์นี้ที่ `backend/src/lib/permissions.ts:3-21` |
| ยังไม่ login ได้ 401 ก่อนข้ออื่น | ตรง | `backend/src/app.ts` เรียก `authenticate` ก่อน mount `/meetings` · test `routes.activity.test.ts:51` |
| ไม่พบ id หรือรูปแบบ id ผิด ได้ 404 `NOT_FOUND` | ตรง | `backend/src/lib/params.ts` (`pathId`), `backend/src/modules/meetings/service.ts:84` · test `:52` |
| 50 รายการล่าสุด เรียงจากใหม่สุด | ตรง | `service.ts:81` เรียง `createdAt desc, id desc` และ `take: 50` · test `:93-114` |
| Response เป็น `{ data: [Activity] }` ไม่มี field เกิน (`additionalProperties: false`) | ตรง | `routes.ts:47`, `backend/src/modules/meetings/mapper.ts:32-41` ประกอบ object เอง · test `:73-88` ใช้ `toEqual` กับทั้ง body |
| `actor` มีแค่ `id` และ `name` | ตรง | `mapper.ts:26-28` เลือกจากฐานข้อมูลแค่สอง column จึงไม่มีอีเมลหรือ `password_hash` |
| `changes[].field` อยู่ใน enum ของ contract | ตรง | `service.ts:242-254` สร้างได้เฉพาะ 7 ชื่อที่ contract กำหนด |
| `description` บอกแค่ว่าเปลี่ยน ไม่เก็บเนื้อหา | ตรง | `service.ts:248` เก็บ `null` ทั้งคู่ เนื้อหาจึงไม่ลงฐานข้อมูลด้วย · test `:82`, `:89` |
| `interviewers` เป็น array ของชื่อ | ตรง | `service.ts:250-252` เทียบด้วย id แล้วบันทึกชื่อ คนชื่อซ้ำกันจึงยังนับว่าเปลี่ยน |
| `CREATED` และ `CANCELLED` มี `changes` ว่าง | ตรง | `service.ts:113`, `:189` ใช้ default `[]` ที่ `backend/prisma/schema.prisma:150` |
| ไม่มีค่าใดเปลี่ยน ไม่ต้องบันทึก | ตรง | `service.ts:164-165` · test `routes.change.test.ts` "records nothing when no value changes" |
| บันทึกใน transaction เดียวกับการแก้นัด | ตรง | สร้าง `service.ts:106-115`, แก้ไข `:175` (ใช้ `tx`), ยกเลิก `:187-191` (nested create) · ดู 🟡 1 เรื่อง test |
| ล็อกผู้สมัครก่อนนัดหมาย และล็อกก่อนตรวจกติกา | ตรง | `service.ts:141-142`, `:182`, `:230-235` อ่านแถวใหม่หลังได้ล็อก ค่า `from` จึงเป็นค่าล่าสุดจริง |
| R4 ในการแก้ไขและยกเลิก และลำดับ 400 → R4 → R12 | ตรง | `service.ts:159-162`, `:183-186` |
| ลำดับการแก้นัด: ลบคนที่ถูกถอด → แก้นัด → เพิ่มคนใหม่ | ตรง | `service.ts:169-171` |
| ลบนัดแล้วประวัติถูกลบตาม (D11) | ตรง | `schema.prisma:153` `onDelete: Cascade` · test ใน `routes.change.test.ts` (DELETE) และ `tests/prisma/constraints.test.ts:186` |
| MEETING_ACTIVITY มี column ตาม ER และไม่มี `updated_at` | ตรง | `schema.prisma:145-158` มี index `(meeting_id, created_at)` รองรับ query นี้ |
| ข้อมูลตัวอย่างใช้รูปแบบเดียวกัน | ตรง | `backend/src/sample-data.ts:254-260` |
| ไม่มี N+1 | ตรง | `service.ts:78-83` ดึงครั้งเดียวผ่าน nested select ไม่มี query ใน loop |

**ลำดับเวลาเมื่อมีการรอล็อก:** `createdAt` มาจากนาฬิกาของ Prisma ตอนสั่งแต่ละ query ไม่ใช่ตอนเริ่ม transaction (ยืนยันจาก source ของ `client-engine-runtime` ใน source map ของ `@prisma/client`) คำขอที่รอล็อกจึงได้เวลาหลังคำขอที่เสร็จก่อน ตรงกับ test `routes.activity.test.ts:116`

## ส่วนที่ 2: ไฟล์ปฏิทิน (.ics)

| ข้อใน spec / RFC 5545 | ผล | หลักฐาน |
|---|---|---|
| ต้องมี `meeting:read` ทั้งสอง role ใช้ได้ | ตรง | `routes.ts:50` · test `routes.calendar.test.ts:52` |
| 200 `text/calendar` พร้อม `attachment; filename="meeting.ics"` | ตรง | `routes.ts:52` · test `:57-58` |
| 401 และ 404 | ตรง | test `:47-50` |
| นัดที่ยกเลิกแล้วได้ 409 `MEETING_CANCELLED` (R4) | ตรง | `service.ts:72` · test `:129` |
| มีชื่อนัด, เวลา UTC และประเภท | ตรง | `backend/src/modules/meetings/calendar.ts:20-23`, `:31` |
| ใช้ id ของนัดเป็น `UID` | ตรง | `calendar.ts:18` |
| ไม่รวม Notes | ตรง | `calendar.ts:13-26` ไม่อ่าน `description` เลย · test `:90` |
| Property บังคับ: `VERSION`, `PRODID`, `UID`, `DTSTAMP`, `DTSTART` | ตรง | `calendar.ts:14-20` ไม่มี `METHOD` ดังนั้น `DTSTAMP` หมายถึงเวลาแก้ไขล่าสุด การใช้ `updatedAt` จึงถูกต้อง |
| Escape `\` `;` `,` และขึ้นบรรทัดใหม่ | ตรง | `calendar.ts:33-41` escape `\` ก่อนแปลงบรรทัดใหม่ จึงไม่ซ้อนกัน และ title แทรกบรรทัดหรือ event ปลอมไม่ได้ · test `:97` |
| ตัดอักขระควบคุมที่ห้ามใช้ ยกเว้น tab | ตรง | `calendar.ts:39` · test `:106` |
| บรรทัดไม่เกิน 75 ไบต์ ไม่นับ CRLF และไม่ตัดกลางอักขระ | ตรง | `calendar.ts:44-57` นับช่องว่างต้นบรรทัดต่อเป็น 1 ไบต์แล้ว · test `:111-127` มีทั้งไทยและ emoji |
| ทุกบรรทัดจบด้วย CRLF | ตรง | `calendar.ts:27` · test `:38` |

## 🔴 ต้องแก้

ไม่พบ

## 🟡 ควรปรับ

**1. ไม่มี test ที่พิสูจน์ว่าประวัติของการแก้ไขและยกเลิกอยู่ใน transaction เดียวกับการแก้นัด**

- **Spec:** หัวข้อ 7 กำหนดให้ `action` บันทึกใน transaction เดียวกับการแก้ไขนัดหมาย
- **ตอนนี้:** โค้ดทำถูก (`service.ts:175`, `:189`) แต่ test ที่มีพิสูจน์ได้เฉพาะตอนสร้าง (`routes.create.test.ts:291`: จองไม่สำเร็จแล้วไม่มีประวัติค้าง)
- **ทำไม test การแก้ไขจับไม่ได้:** กรณี R3 ใน `routes.change.test.ts:259` พังก่อนถึงบรรทัดที่บันทึกประวัติ
- **กรณีที่จะหลุด:** ถ้ามีคนเปลี่ยน `tx.meetingActivity` เป็น `db.meetingActivity` หรือย้ายไปหลัง commit test ชุดนี้ไม่มีข้อใดตรวจเรื่องนี้โดยตรง และถ้าการบันทึกประวัติล้มเหลว นัดจะเปลี่ยนโดยไม่มีประวัติ
- **แนวทาง:** ทำให้การ insert ลง `meeting_activities` ล้มเหลวด้วย CHECK ชั่วคราว แบบเดียวกับ `always_fails` ใน `tests/seed.test.ts` แล้วตรวจว่านัดยังเป็นค่าเดิม ทั้ง PATCH และ cancel

## ตรวจไม่ได้

- **การนำไฟล์เข้าแอปปฏิทินจริง** (Google Calendar, Outlook, Apple) รวมถึงการนำเข้าซ้ำหลังเลื่อนนัด ตรวจจากข้อความในไฟล์เทียบ RFC เท่านั้น
- **403 ของทั้งสอง endpoint** ทุก role ที่มีอยู่ได้สิทธิ์ `meeting:read` จึงไม่มีผู้ใช้ที่ทำให้เกิดได้ ตรวจได้แค่ว่ามี `requirePermission` อยู่
- **`take: 50` ถูกส่งเป็น `LIMIT` ใน SQL หรือ Prisma ตัดเองในหน่วยความจำ** ไม่ได้ดู SQL จริง ผลลัพธ์ถูกต้องทั้งสองแบบ ต่างกันแค่ประสิทธิภาพเมื่อนัดหนึ่งมีประวัติจำนวนมาก

---

## ผลการแก้ (เขียนโดย Agent Backend)

- วันที่ตรวจ: 2026-12-17 · รอบที่ 1 · ผู้ตรวจเป็น agent ใหม่ที่ไม่เคยเห็นงานนี้
- ส่วนที่ 2 ครอบ `calendar.ts` และ test ที่แก้หลัง audit ของงานไฟล์ปฏิทิน ซึ่งยังไม่เคยมีคนนอกตรวจ

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 ไม่มี test ว่าประวัติอยู่ใน transaction เดียวกับการแก้และยกเลิก | แก้แล้ว | เพิ่ม test 2 ข้อที่ทำให้บันทึกประวัติไม่ได้ แล้วตรวจว่านัดและผู้สัมภาษณ์ยังเป็นค่าเดิม เมื่อลองย้ายการบันทึกออกนอก transaction test fail ทั้งสองแบบ โค้ดไม่ต้องแก้ |
| ตรวจไม่ได้: 403 และแอปปฏิทินจริง | ไม่แก้ | ทุก role มี `meeting:read` ส่วนแอปปฏิทินต้องลองด้วยบัญชีจริง |

หลังแก้: typecheck, lint, build ผ่าน, test ผ่าน 340/340 (Node 24.24.0) ไม่มี 🔴 จึงไม่ต้องตรวจรอบ 2 ส่วน test ที่เพิ่มหลัง audit ให้ผู้ตรวจของงานข้อมูลตัวอย่างดูรวมไปด้วย
