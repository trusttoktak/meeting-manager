# ผลตรวจ: meetings (backend) และ auth / waking (frontend)

**สรุป:** 🔴 1 ข้อ, 🟡 2 ข้อ ไม่พบปัญหาใน `backend/src/modules/meetings/service.ts`

**รันจริง**
- Backend: typecheck และ lint ผ่าน, `change.test.ts` + `create.test.ts` ผ่าน 85/85 บน PostgreSQL จริง
- Frontend: typecheck และ lint ผ่าน, `tests/features/auth` ผ่าน 48/48
- ไม่ได้เปิดแอปใน browser และไม่ได้รัน test ชุดอื่น

## ไล่ตาม spec: Backend

| ข้อ | ผล | หลักฐาน (`service.ts` ถ้าไม่ระบุไฟล์) |
|---|---|---|
| R1 และ PATCH ส่งเวลาฝั่งเดียว | ตรง | 127–138, 238–247; `change.test.ts:171` |
| R2 ตรวจเฉพาะเมื่อเวลาเริ่มเปลี่ยน | ตรง | 135, 240; `change.test.ts:178` |
| R3, R8 รวมชนพอดี, จองพร้อมกัน, ชื่อคนที่ติด | ตรง | 286–332; `create.test.ts:257–321` |
| หาชื่อไม่พบ ให้ตอบ 409 โดยไม่มี `details` | ตรง | 335–337; `change.test.ts:287` |
| R4, R5, R6 | ตรง | 162–165, 198–201, 217 |
| R7 | ตรง | `meetings/routes.ts` ตรวจ permission ก่อนอ่าน body |
| R9 | ตรง | 182–186, 196–197 |
| R12 ล็อกผู้สมัครก่อนตรวจ | ตรง | 77, 120, 141; `create.test.ts:213`, `change.test.ts:223` |
| R14 รวมกรณีสร้างพร้อมกัน | ตรง | 99; `create.test.ts:228–253` |
| ลำดับ error 404 → 400 → 404 `candidateId` → 409 | ตรง | 73–82, 138–141; `create.test.ts:171, 199` |
| ล็อกผู้สมัครก่อนนัดหมาย, ทำใหม่เมื่อ deadlock ไม่เกิน 3 ครั้ง | ตรง | 120–121; `lib/transaction.ts:3–20` (ไม่ได้รัน test ของ deadlock โดยตรง) |
| PATCH: ลบคนที่ถูกถอด → แก้นัด → เพิ่มคนใหม่ | ตรง | 148–150; `change.test.ts:277` |
| ผู้สัมภาษณ์: ไม่ `ACTIVE`, ไม่มีจริง, คนเดิมที่ถูกปิดบัญชีภายหลัง | ตรง | 126, 139, 249–261 |
| title อัตโนมัติ, `description: null`, เรียงผู้สัมภาษณ์ตามชื่อ | ตรง | 88–89, 128–129; `mapper.ts` |
| Upcoming / History, Cancel, Delete | ตรง | 13–22, 159–179 |

## ไล่ตาม spec: Frontend

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ยังไม่ login → `/login` → กลับหน้าเดิม | ตรง | `RequireAuth.tsx:24–29`; `auth.test.tsx:26` |
| หลัง Logout เอง ครั้งถัดไปไป Dashboard **เสมอ** | **ไม่ตรงบางกรณี** | ดู 🔴 1 |
| Session หมดอายุ: ข้อความและกลับหน้าเดิม | ตรง | `session.ts:12–18`; `auth.test.tsx:164–187` |
| login อยู่แล้วเปิด `/login` → `/` | ตรง | `LoginPage.tsx:36`; `auth.test.tsx:48` |
| 4.1 ข้อความรหัสผิด / ไม่พบอีเมล / รออนุมัติ / ปิดใช้งาน | ตรง | `errors.ts:9–12`; `auth.test.tsx:55–73` |
| กดซ้ำระหว่างส่งไม่ได้ | ตรง | `LoginPage.tsx:40, 83`; `AppHeader.tsx:46` |
| สลับธีม: มุมขวาบนที่ Login, ใน ☰ บนมือถือ | ตรง | `StandalonePage.tsx:10`; `AppHeader.tsx:93, 129` |
| 4.8 เมนูมือถือ / แท็บเล็ต, ปุ่มสูง 44px | ตรงตามโค้ด | `AppHeader.tsx:78–135`; `theme/tokens.ts:111–112` |
| Path ที่ไม่มีอยู่ → Not Found พร้อมปุ่มกลับ | ตรง | `auth.test.tsx:326` |
| รอเกิน 5 วินาที หรือ 502/503/504 ที่ไม่ใช่ contract → "Waking up…" | ตรง | `useWaking.ts`; `errors.ts:64`; `client.ts:78–86` |
| ลองใหม่เองเฉพาะ GET, หลุดหลัง/ก่อน 5 วินาที | ตรง | `api/queryClient.ts`; `waking.test.tsx:47–115` |
| Contrast 4.5:1, ไม่มี scroll แนวนอนที่ 360px, ธีมไม่กระพริบ | ตรวจไม่ได้ | ต้องดูใน browser |
| `/signup`, ลิงก์ "Sign up" ใน wireframe 4.1, เมนู Team, `/meetings/*`, `/candidates/:id` และการเปลี่ยนเส้นทาง Interviewer | ยังไม่มีในโค้ด | `routes.tsx` มีเฉพาะ `/login`, `/` และ Not Found จึงไม่นับเป็นบั๊ก แต่ต้องมีก่อนส่ง |

หัวข้อ 9 ส่วน cookie, JWT, Argon2id และ rate limit อยู่นอกไฟล์ที่ได้รับ จึงไม่ได้ตรวจ

## 🔴 ต้องแก้

**1. หลัง Logout เอง ผู้ใช้คนถัดไปยังถูกพาไปหน้าของคนก่อนได้**
`frontend/src/features/auth/session.ts:55`, `frontend/src/features/auth/RequireAuth.tsx:28`

เหตุผลว่า "logout เอง" (`ended: 'logout'`) อยู่ในหน่วยความจำของหน้าเว็บเท่านั้น จึงหายเมื่อโหลดหน้าใหม่ และแท็บอื่นไม่รู้ SPEC 3 ระบุว่าต้องไป Dashboard "เสมอ แม้จะกด Back กลับไปหน้าเดิมก่อน"

กรณีที่พัง:
- **Back ข้ามการโหลดหน้า:** เปิด `/candidates/1` จาก address bar แล้วพิมพ์ `/candidates/2` ในแท็บเดิม → Logout → Back หน้าแรกโหลดใหม่ ได้ 401 โดยไม่มี `ended` จึงส่ง `from: /candidates/1` เมื่อ login ก็ไปหน้านั้น การ Logout → F5 → Back ให้ผลแบบเดียวกัน
- **สองแท็บ:** แท็บ B เปิดหน้าผู้สมัครค้างไว้ แล้ว Logout ที่แท็บ A เมื่อกลับมาแท็บ B จะขึ้น "Your session has expired" พร้อม `from` คนถัดไปที่ login ในแท็บ B จึงไปหน้าของคนก่อน

ผลกระทบคือไปผิดหน้า ไม่ใช่สิทธิ์รั่ว เพราะ backend ยังตรวจสิทธิ์ทุก request ข้อนี้สรุปจากการอ่านโค้ด ยังไม่ได้ทำซ้ำใน browser

แนวทาง: เก็บเครื่องหมาย logout ไว้ใน `localStorage` ซึ่งทุกแท็บเห็นและอยู่ข้ามการโหลดหน้า แล้วล้างเมื่อ login สำเร็จ

## 🟡 ควรปรับ

**1. ไม่มี test ที่กด Back หลัง Logout**
`frontend/tests/features/auth/auth.test.tsx:247` ตรวจเฉพาะ Logout แล้ว login ทันที ทั้งที่ SPEC 3 ระบุกรณี Back ไว้โดยตรง ตอนนี้ Back ภายในหน้าเว็บเดียวกันทำงานถูกตามโค้ด แต่ถ้ามีคนแก้ `withoutSession` ให้ไม่คงค่า `ended` เดิม Back จะพังโดย test ชุดนี้ยังผ่าน ควรเพิ่มทั้ง Back, โหลดหน้าใหม่ และสองแท็บ

**2. Test login ที่การเชื่อมต่อหลุดไม่ได้ตรวจสิ่งที่ผู้ใช้เห็น**
`frontend/tests/features/auth/waking.test.tsx:94–115` ตรวจว่าส่งครั้งเดียวและตัวนับเริ่มใหม่ แต่ไม่ตรวจว่ามี alert หลังหลุด ถ้าหน้า Login เงียบไปในกรณีนี้ test ก็ยังผ่าน ควรตรวจ `role="alert"` ก่อนกดครั้งที่สอง

## คุณภาพ test โดยรวม

Test ฝั่ง backend พิสูจน์พฤติกรรมจริง: กรณีพร้อมกันใช้ transaction ที่ยังไม่ commit และรอจน query ถูกบล็อกจริง (`tests/helpers/database.ts`) ไม่ได้ mock ฐานข้อมูล ไม่พบ test ที่ผ่านโดยไม่ได้ตรวจอะไรในไฟล์ที่ได้รับ

## ผลการแก้ (เขียนโดย Lead)

ตรวจเฉพาะไฟล์ที่แก้หลัง audit รอบสุดท้ายของ `/meetings` และ Login

| ข้อ | สถานะ | เหตุผล |
|---|---|---|
| 🔴1 Logout แล้วคนถัดไปไปหน้าของคนก่อน | แก้แล้วบางส่วน | ครบทั้งสองกรณีที่รายงาน แต่รอบ 2 พบกรณีที่เหลือ ดู `audit-2026-12-17-post-fixes-r2.md` |
| 🟡1 ไม่มี test ที่กด Back หลัง Logout | แก้แล้ว | เพิ่ม test ของ Back, โหลดหน้าใหม่ และสองแท็บ |
| 🟡2 test การเชื่อมต่อหลุดไม่ตรวจข้อความ | แก้แล้ว | ตรวจ alert ใน test เดิม |

หมายเหตุ (Lead): หลังการตรวจครั้งนี้ไฟล์ test ของ backend เปลี่ยนชื่อเป็น `routes.create.test.ts` และ `routes.change.test.ts` และ test `overlap errors` ย้ายไป `service.test.ts` เลขบรรทัดในรายงานจึงอ้างอิงไฟล์ชื่อเดิม
