# Audit: API contract เทียบ SPEC (16 ธ.ค. 2026)

ตรวจโดย agent คนนอก ก่อนเริ่มเขียนโค้ด ผลด้านล่างวางคำต่อคำ เลขบรรทัดอ้างถึงไฟล์ก่อนแก้

---

## สรุป

**ไม่พบ 🔴** contract ตรงกับ spec ทั้ง 22 endpoint และ R1–R14 พบ 🟡 6 ข้อ ข้อ 1–3 ควรเคาะก่อนสองทีมเริ่ม

ที่รันจริง:
- parse YAML ได้ ไม่มี error และ `$ref` ชี้ถูกครบ 43 ตัว
- ไล่ response code และ public/auth ครบทุก endpoint
- ลอง regex รหัสผ่านกับตัวอย่าง `Interview#2026` ใน compose ผ่าน

ไม่ได้ลอง generate type และไม่ได้รัน compose (ยังไม่มีโค้ด)

## 1. Endpoint และกติกา

ย่อ: S = `docs/SPEC.md`, O = `docs/openapi.yaml`

| Endpoint | ผล | หลักฐาน |
|---|---|---|
| POST register / login / logout, GET me | ตรง | S435–438, O27–121 |
| GET /meetings | ตรง | S458–482, O124–172 |
| POST /meetings | ตรง แต่ schema หลวม (🟡4) | S484–498, O173–238, O944–974 |
| GET / PATCH / DELETE /meetings/:id | ตรง | S441–444, O240–298 |
| cancel, activity, ics, feedback | ตรง | S443–447, O300–407 |
| GET /candidates, GET / PATCH /candidates/:id | ตรง | S448–450, O409–474 |
| PUT notes / outcome | ตรง | S451–452, O476–531 |
| GET /interviewers | ตรง | S507–509, O533–567 |
| GET /users, PATCH /users/:id | ตรง (contract ไม่รับ `status: PENDING` ซึ่งเข้ากับ flow) | S454–455, O569–622, O829 |
| GET /health | ตรง | S456, S569, O624–645 |

`POST /meetings` ตอบ 404 เมื่อไม่มี `candidateId` (O209) ข้อนี้ SPEC ไม่ได้เขียนไว้ แต่ไม่ขัดกัน

| กติกา | ผล | หลักฐานใน O |
|---|---|---|
| R1, R2 | ตรง | 177, 265–266, 676 |
| R3, R8 | ตรง | 215–231, 283 |
| R4 | ตรง | 283, 318, 403 |
| R5 | ตรง | 318 |
| R6 | ตรง | 403 ไม่มี endpoint แก้หรือลบ feedback |
| R7 | ตรง | ทุก endpoint ที่ต้องใช้ permission ระบุชื่อ permission และมี 403 |
| R9 | ตรง | 386 |
| R10 | ตรง | 90, 678 |
| R11 | ตรง | 600, 618 |
| R12 | ตรง | 215, 266, 283 |
| R13 | ตรง | 509, 527 |
| R14 | ตรง | 232–237, 470 |

Transaction, row lock และ exclusion constraint **ตรวจไม่ได้**จาก contract ต้องตรวจที่โค้ด ส่วนชื่อ constraint และลำดับการแก้นัดใน `backend/CLAUDE.md` ตรงกับ SPEC

enum, ความยาวสูงสุด, รายการ permission และ error code ทั้ง 20 ตัวตรงกับ SPEC

## 2. หน้าจอ

| หน้า | ข้อมูลพอไหม |
|---|---|
| 4.1 Login | พอ แยก `INVALID_CREDENTIALS` กับ `UNAUTHENTICATED` ได้ |
| 4.2 Dashboard | พอ (ดู 🟡6) |
| 4.3 Booking / Edit | พอ (ดู 🟡2, 3, 5) `CANDIDATE_EXISTS` คืน `outcome` มาด้วย จึงกันไม่ให้ "Use this candidate" กับคนที่ปิดผลแล้วได้ |
| 4.4 Candidate Summary | พอ ทุกปุ่มคำนวณได้จาก permission, `interviewers[].id`, เวลา, `status`, `outcome` และแยกโน้ตตัวเองได้จาก `author.id` |
| 4.5 Dialog | พอ |
| 4.6 Sign Up | พอ ข้อความรหัสเดาง่ายมาใน `details` (O777) |
| 4.7 Team | พอ ใช้ `/users` นับคนรอที่เมนูได้ |

`docker-compose.yml` กับใบงานทั้งสองฝั่งตรงกันเรื่อง port, env, healthcheck และ proxy

## 3. ข้อที่พบ

### 🔴 ต้องแก้
ไม่มี

### 🟡 ควรปรับ

1. **ไม่มีตารางชื่อตำแหน่งที่ใช้แสดง** (O951, S47, S420)
   - Backend สร้าง title จาก "Position label" ส่วน frontend แปลง enum เป็นชื่อเอง ไม่มีไฟล์ไหนบอกชื่อของ `FULLSTACK_ENGINEER`, `QA_ENGINEER`, `DEVOPS_ENGINEER`
   - กรณีที่พัง: title เป็น "Bob – Fullstack Engineer" แต่หน้าเดียวกันแสดง "Applied for Full Stack Engineer" และ test ที่เทียบข้อความจะไม่ตรงตอนรวมงาน
   - แนะนำ: ใส่ตาราง enum → label ครบ 6 ตัวใน SPEC หรือ contract

2. **ไม่ได้กำหนดความละเอียดของเวลา** (S249, S424, O266, O953)
   - ฟอร์มเลือกได้แค่ระดับนาที แต่ API รับวินาทีได้ และ seed คำนวณจากวันที่รัน จึงอาจมีวินาทีติดมา
   - กรณีที่พัง: นัดที่เริ่มแล้วเก็บเป็น `10:00:23` ผู้ใช้แก้แค่ Notes แล้วฟอร์มส่งทุกช่องเป็น `10:00:00` ระบบมองว่าเวลาเปลี่ยน จึงได้ 400 จาก R2 หรือ 409 `CANDIDATE_CLOSED` จาก R12
   - แนะนำ: กำหนดให้ seed เป็นนาทีเต็ม และให้หน้า Edit ส่งเฉพาะช่องที่เปลี่ยน

3. **ไม่ได้บอกชื่อ `field` เมื่อ `interviewerIds` ผิด** (O941, O1100)
   - contract บอกแค่ว่า field ซ้อนใช้จุด Backend อาจตอบ `interviewerIds` หรือ `interviewerIds.0`
   - กรณีที่พัง: Dan ถูกปิดบัญชีหลังเปิดฟอร์ม กดบันทึกได้ 400 ที่ `interviewerIds.0` แต่ frontend ผูก error ไว้กับ `interviewerIds` ผู้ใช้จึงไม่เห็นข้อความ
   - แนะนำ: ระบุให้ใช้ `interviewerIds` เสมอ และให้ข้อความบอกชื่อคนที่มีปัญหา

4. **Schema ของ `MeetingCreateInput` ไม่ได้ปฏิเสธ field แปลก** (O944–974 เทียบ O12, S430)
   - body อื่นมี `additionalProperties: false` แต่ตัวนี้ไม่มี มีแค่ข้อความที่หัวไฟล์ `Meeting` กับ `MeetingWithFeedback` (O905–935) ก็ไม่ปิดเช่นกัน
   - กรณีที่พัง: ใครตรวจด้วย schema จะปล่อย `{"foo": 1}` ผ่าน ขณะที่ backend ตอบ 400 และ contract test จับ field ภายในที่หลุดใน response ของนัดไม่ได้
   - แนะนำ: ใช้ `unevaluatedProperties: false` (OpenAPI 3.1 รองรับ) ที่ schema ตัวนอก อย่าใส่ใน `Meeting` หรือ `MeetingFieldsInput` ที่ถูก `allOf` เพราะจะชนกันเอง

5. **หน้า Edit มีสองกรณีที่ spec ไม่ได้บอก**
   - **นัดคร่อมเที่ยงคืนตาม timezone ของ browser** (S49, S302): นัด 11:00–12:00 ที่กรุงเทพฯ เปิดจากนิวยอร์กช่วงฤดูหนาวเป็น 23:00–00:00 ฟอร์มมีวันที่ช่องเดียว จึงมองว่าจบก่อนเริ่มและบันทึกไม่ได้ ควรบอกว่าจะรองรับหรือรับเป็นข้อจำกัด
   - **ผู้สัมภาษณ์เดิมที่ถูกปิดบัญชี** (S498, S509): `/interviewers` ไม่คืนคนนี้ ถ้าใช้เป็นตัวเลือกอย่างเดียวจะเห็น UUID แทนชื่อ ต้องรวมกับ `meeting.interviewers` และจะไม่มีสถานะ Available / Busy ของคนนี้ จะรู้ว่าไม่ว่างก็ตอนบันทึกได้ 409

6. **ค่าเริ่มต้นของ "My interviews only" ต่างกันระหว่างหน้าจอกับ API** (S140, S142, S465, O145–148)
   - API เริ่มที่ `false` แต่หน้าจอของ Interviewer เริ่มที่เลือกไว้
   - กรณีที่พัง: Interviewer แชร์ลิงก์ที่ไม่มี `mine` ใน URL ให้ Recruiter แล้วเห็นคนละรายการ ขัดกับ S142 หรือ Interviewer เอาติ๊กออก ค่าหายจาก URL พอ refresh ก็กลับมาติ๊กอีก
   - แนะนำ: ให้หน้าจอเขียน `mine=true` หรือ `mine=false` ลง URL และส่งให้ API ทุกครั้ง

---

## การแก้ไข (โดย Lead)

| ข้อ | ผล | แก้อย่างไร |
|---|---|---|
| 🟡1 ชื่อตำแหน่ง | แก้แล้ว | ใส่ชื่อครบ 6 ตัวใน SPEC หัวข้อ 7 และ `Position` ใน contract |
| 🟡2 ความละเอียดของเวลา | แก้แล้ว | Seed เป็นนาทีเต็ม และหน้า Edit ส่งเฉพาะช่องที่เปลี่ยน |
| 🟡3 ชื่อ field ของ `interviewerIds` | แก้แล้ว | ใช้ `interviewerIds` เสมอ ไม่ใส่ลำดับ |
| 🟡4 Schema ไม่ปฏิเสธ field แปลก | แก้แล้ว | ใส่ `unevaluatedProperties: false` ที่ `MeetingCreateInput` และ `MeetingWithFeedback` ส่วน `Meeting` ต้องเปิดไว้เพราะถูก `allOf` จึงเขียนกำกับแทน ลองด้วย Ajv แล้ว |
| 🟡5 นัดคร่อมเที่ยงคืน | รับเป็นข้อจำกัด | เขียนใน SPEC 4.3 แก้ช่องอื่นได้ตามปกติ |
| 🟡5 ผู้สัมภาษณ์ที่ถูกปิดบัญชี | แก้แล้ว | SPEC 4.3 ให้ใช้ชื่อจากตัวนัดและแสดงว่า "Disabled" |
| 🟡6 ค่าเริ่มต้นของ `mine` | แก้แล้ว | หน้าจอเขียน `mine` ลง URL เสมอ |

ไม่มี 🔴 จึงไม่ต้องตรวจซ้ำ
