# ผลตรวจ: Frontend Auth (Login, session, Logout)

**สรุป:** พบ 🔴 1 ข้อ และ 🟡 4 ข้อ ส่วนที่เหลือในขอบเขตตรงกับ spec ยกเว้นลิงก์ Sign up ที่ยังไม่มี (รอหน้า Sign Up)

## คำสั่งที่รันจริง (ใน `frontend/`)

| คำสั่ง | ผล |
|---|---|
| `npm run typecheck` | ผ่าน |
| `npm run lint` | ผ่าน ไม่มี warning |
| `npm test` | 13 ไฟล์ 144 test ผ่านทั้งหมด รันซ้ำตอนท้ายได้ผลเท่าเดิม |
| test จำลองเหตุการณ์เพิ่ม (ไฟล์อยู่นอก repo) | ใช้ยืนยัน 🔴1 และ 🟡1–3 |
| ลองแก้โค้ดทีละจุด 21 จุดในหน่วยความจำขณะรัน test (ไม่แตะไฟล์จริง) | test จับได้ 15 จุด, 1 จุดรันไม่จบใน 60 วินาทีจึงไม่นับ, 5 จุด test ยังผ่าน (ดู 🟡4) |

- ไม่ได้รัน `build` และไม่ได้เปิด browser จริง
- ไม่ได้แก้ source หรือ test ใน repo แต่การรันข้างต้นเพิ่มไฟล์ cache ใน `frontend/node_modules/.vitest-cache` ซึ่งไม่ขึ้น git
- ผลลองแก้โค้ดสองรอบแรกใช้ไม่ได้เพราะติด cache นี้ ตัวเลขในตารางมาจากรอบที่ปิด cache แล้ว

## ไล่ spec ทีละข้อ

### SPEC 3

| ข้อกำหนด | ผล | หลักฐาน |
|---|---|---|
| ยังไม่ login เปิดหน้าอื่น ไป `/login` แล้วกลับหน้าเดิม รวม query และ hash | ตรง | `frontend/src/features/auth/RequireAuth.tsx:24-29`, `frontend/src/pages/LoginPage.tsx:36` |
| หลังกด Logout เอง login ครั้งถัดไปไป Dashboard เสมอ แม้กด Back | **ไม่ตรงหนึ่งกรณี** (🔴1) กรณีปกติตรง | `frontend/src/features/auth/session.ts:85-105` |
| ใช้กับทุกแท็บ | ตรงเมื่อแท็บได้รับสัญญาณ หรือเครื่องหมาย logout ยังอยู่ มีช่องโหว่ใน 🟡1 | `frontend/src/features/auth/logoutSignal.ts:22-28`, `frontend/src/features/auth/session.ts:45,59,78-80` |
| `/team`, `/meetings/*`, `/candidates/:id` ตาม role | ตรวจไม่ได้ ยังไม่มี route | `frontend/src/routes.tsx:13-21` |

### SPEC 4 และ 4.1

| ข้อกำหนด | ผล | หลักฐาน |
|---|---|---|
| รหัสผิดหรือไม่พบอีเมล แสดง "Incorrect email or password" เหมือนกัน | ตรง | `frontend/src/api/errors.ts:9`, `frontend/src/pages/LoginPage.tsx:65` |
| รหัสถูกแต่บัญชีรออนุมัติหรือถูกปิด แจ้งตามจริง | ตรง | `frontend/src/api/errors.ts:11-12` |
| องค์ประกอบตาม wireframe 4.1 | ตรง ยกเว้นยังไม่มี "No account? Sign up" | `frontend/src/pages/LoginPage.tsx:85-91` เทียบ `docs/wireframes/1-login.png` ต้องเติมพร้อมหน้า Sign Up |
| ปุ่ม Show / Hide รหัสผ่าน | ตรง | `frontend/src/components/PasswordInput.tsx:13-23` |
| ปุ่มสลับธีม: แถบเมนู, มุมขวาบนของ Login, เมนู ☰ บนมือถือ | ตรง | `frontend/src/components/AppHeader.tsx:102,138`, `frontend/src/components/StandalonePage.tsx:10-12` |
| กำลังโหลด และ error ที่กดลองใหม่ได้ | ตรง | `frontend/src/components/PageStatus.tsx:18-39` |
| กดซ้ำระหว่างส่งไม่ได้ และข้อมูลไม่หายเมื่อส่งไม่สำเร็จ | ตรง มีผลข้างเคียงใน 🟡2 | `frontend/src/pages/LoginPage.tsx:42,85`, `frontend/src/components/AppHeader.tsx:46` |
| Session หมดอายุ ไป Login พร้อม "Your session has expired" แล้วกลับหน้าเดิม | ตรง | `frontend/src/features/auth/session.ts:44-53`, `frontend/src/pages/LoginPage.tsx:67` |
| Login อยู่แล้วเปิด `/login` ไป `/` | ตรงเมื่อเปิดใหม่ ดู 🟡1 ส่วน `/signup` ยังไม่มีหน้า | `frontend/src/pages/LoginPage.tsx:36` |
| Path ที่ไม่มีอยู่ แสดง Not Found พร้อมปุ่มกลับ Dashboard | ตรง | `frontend/src/routes.tsx:21`, `frontend/src/pages/NotFoundPage.tsx:8-17` |
| ใช้คีย์บอร์ดได้ | ตรงเท่าที่ jsdom ตรวจได้ | `frontend/tests/pages/LoginPage.test.tsx:124-131` |
| เมนูมือถือมีชื่อผู้ใช้และ Logout ปุ่มสูง 44px | ตรงตามค่าที่ตั้งไว้ ไม่ได้วัดบนจอจริง | `frontend/src/components/AppHeader.tsx:113-144`, `frontend/src/theme/tokens.ts` |
| Contrast, ไม่มี scroll แนวนอนที่ 360px, ไม่กะพริบธีม | ตรวจไม่ได้ ต้องใช้ browser | – |

### SPEC 9, 10 และ `openapi.yaml`

| ข้อกำหนด | ผล | หลักฐาน |
|---|---|---|
| หน้าเว็บไม่อ่านหรือเก็บ token และไม่เก็บข้อมูล login | ตรง เก็บแค่ `signed-out-by-user` = `true` | `frontend/src/features/auth/logoutSignal.ts:6-19` |
| Login ไม่ตรวจรูปแบบรหัสผ่าน | ตรง ตรวจแค่ว่าไม่ว่าง | `frontend/src/pages/LoginPage.tsx:82` |
| Logout ล้าง cookie | Frontend เรียก endpoint ถูกต้อง ส่วน cookie จริงเป็นของ backend ไม่ได้ทดสอบ | `frontend/src/features/auth/session.ts:90` |
| รอเกิน 5 วินาที หรือได้ 502/503/504 ที่ไม่ใช่ error ตาม contract แสดงข้อความ Waking up | ตรง | `frontend/src/components/useWaking.ts:8-17`, `frontend/src/api/errors.ts:64-66` |
| ลองใหม่เองเฉพาะ GET | ตรง | `frontend/src/api/queryClient.ts:14-23` |
| GET หลุดหลัง 5 วินาทีลองใหม่เอง หลุดก่อนนั้นแสดง error พร้อมปุ่ม | ตรง | `frontend/src/api/client.ts:70-73`, `frontend/tests/features/auth/waking.test.tsx:62-92` |
| Body, response และ error code ของ `/auth/login`, `/auth/logout`, `/auth/me` | ตรง type มาจาก contract | `frontend/src/api/types.ts`, `frontend/src/features/auth/session.ts:24,76,90` |

### กติกาใน `CLAUDE.md`

ตรง: ไม่มี `any` ที่เขียนเอง, type อยู่ใน `types.ts`, ตรวจสิทธิ์จาก permission ไม่ใช่ชื่อ role, แสดง `details` ใต้ช่อง และไม่มีรหัสสีในหน้าจอที่ตรวจ ส่วน `<Can>` ยังไม่มีในโค้ด และยังไม่มีหน้าที่ต้องใช้ในขอบเขตนี้

## 🔴 ต้องแก้

**1. กด Logout สำเร็จที่ server แต่คำตอบหายและตรวจซ้ำไม่ได้ ผู้ใช้คนถัดไปถูกพาไปหน้าของคนก่อน**
`frontend/src/features/auth/session.ts:93-104`

- **สาเหตุ:** เมื่อ `POST /auth/logout` ไม่ได้คำตอบ และ `GET /auth/me` ที่ตรวจซ้ำก็ล้มเหลว โค้ดโยน `UnconfirmedLogoutError` โดยไม่ได้จำไว้ว่าผู้ใช้กด Logout เอง เมื่อพบภายหลังว่าไม่มี session แล้ว `withoutSession` (บรรทัด 44-48) จึงถือว่า "หมดอายุ"
- **กรณีที่พัง:**
  1. Recruiter อยู่ที่ `/candidates/123` แล้วกด Logout
  2. Server ล้าง session แล้วแต่เน็ตหลุด หน้าจอขึ้น "You may still be logged in" และ Recruiter เดินออกไป
  3. เน็ตกลับมา มีคนกลับมาที่แท็บ หน้าจอขึ้น "Your session has expired"
  4. Dan login แล้วถูกพาไป `/candidates/123`
- **ยืนยันแล้ว:** จำลองทั้งแบบกลับมาที่แท็บและแบบโหลดหน้าใหม่ ปลายทางเป็น `/candidates/123?from=mail#notes` ทั้งคู่ แทนที่จะเป็น `/`
- **ความถี่:** เกิดไม่บ่อยเพราะเน็ตต้องหลุดในจังหวะนั้น แต่ขัดกับคำว่า "เสมอ" ใน SPEC 3 และเป็นผลที่กติกานี้ตั้งใจป้องกันโดยตรง
- **ช่องว่างของ test:** `frontend/tests/components/AppHeader.test.tsx:88-101` หยุดแค่ข้อความเตือน ไม่ได้ตรวจการ login ครั้งถัดไป
- **แนวทาง:** จำการกด Logout ไว้ในกรณีที่ยืนยันไม่ได้ด้วย โดยบรรทัด 66 ลบเครื่องหมายให้อยู่แล้วหากพบภายหลังว่า session ยังใช้ได้

## 🟡 ควรปรับ

**1. แท็บที่ค้างหน้า Login และถูกโหลดใหม่ พาผู้ใช้คนใหม่ไปหน้าของคนก่อน**
`frontend/src/pages/LoginPage.tsx:36`, `frontend/src/features/auth/session.ts:62-68`

- **กรณีที่พัง:**
  1. แท็บ B ค้างที่ `/login` หลัง session หมดอายุ โดยจำหน้า `/candidates/123` ไว้ใน history แล้ว browser พักแท็บนี้
  2. ในแท็บ A Recruiter login แล้ว logout จากนั้น Dan login ซึ่งลบเครื่องหมาย logout ไปแล้ว
  3. เปิดแท็บ B หน้าโหลดใหม่ พบ session ของ Dan แล้วไปหน้าที่จำไว้
- **ยืนยันแล้วบางส่วน:** จำลองเฉพาะขั้นสุดท้าย คือเปิด `/login` ที่มีหน้าค้างอยู่ขณะ Dan login แล้ว ได้ `/candidates/123` ยังไม่ได้ลองการพักแท็บใน browser จริง

**2. กด Back ระหว่างรอ login แล้วปุ่ม Login ไม่ทำงานโดยไม่บอกอะไร**
`frontend/src/pages/LoginPage.tsx:42` กับ `:24-25,64,85`

- **สาเหตุ:** ตัวกันส่งซ้ำดูคำขอ login ทั้งแอป แต่สถานะกำลังส่ง ข้อความ Waking up และ error เป็นของหน้า Login ที่ถูกแทนไปแล้ว
- **กรณีที่พัง:** Logout แล้ว login ขณะ server กำลังตื่น ระหว่างรอกด Back แล้วถูกพากลับมาที่ `/login` ช่องกรอกว่าง ปุ่มดูพร้อมใช้ แต่กดแล้วไม่ส่งและไม่มีข้อความ และถ้าคำขอแรกล้มเหลวก็ไม่มี error ให้เห็น
- **ยืนยันแล้ว:** กดครั้งที่สองด้วยรหัสถูก มีคำขอออกไปแค่ครั้งแรก และไม่มี alert ทั้งก่อนและหลังคำขอแรกตอบ 401

**3. บนมือถือ ปิดเมนูแล้วไม่เห็นว่า Logout ไม่สำเร็จ**
`frontend/src/components/AppHeader.tsx:111,140`

- **สาเหตุ:** บนมือถือ ข้อความสถานะ Logout อยู่ในเมนู ☰ ที่เดียว
- **กรณีที่พัง:** กด Logout แล้วปิดเมนูระหว่างรอ เมื่อล้มเหลว หน้าจอไม่แสดงอะไรเลย ผู้ใช้อาจวางเครื่องไว้ทั้งที่ยัง login อยู่ ซึ่งขัดกับเจตนาใน comment บรรทัด 53
- **ยืนยันแล้ว:** หลังปิดเมนูไม่มี alert ที่มองเห็นได้ และกลับมาเห็นเมื่อเปิดเมนูอีกครั้ง

**4. พฤติกรรมของช่อง Email ที่ไม่มี test คุม**
`frontend/src/pages/LoginPage.tsx:76-77`

- ลบการตัดช่องว่างหัวท้ายก่อนตรวจอีเมล (`transform`) หรือลบ `whitespace: true` แล้ว test ที่เกี่ยวข้องทั้ง 72 ข้อยังผ่าน ถ้าหายไป ผู้ใช้ที่วางอีเมลติดเว้นวรรคจะถูกปฏิเสธโดยไม่มี test เตือน
- `frontend/tests/pages/LoginPage.test.tsx:56-60` ตรวจแค่ข้อความ ไม่ได้ตรวจว่าไม่มีคำขอถูกส่งออกไป
- อีก 3 จุดที่แก้แล้ว test ยังผ่านมีผลน้อย: สีของ alert สถานะบัญชี, `gcTime: 0` และการส่ง `signal` (จุดหลังลองแล้วไม่พบพฤติกรรมที่ต่างไป)

## คุณภาพของ test โดยรวม

Test ส่วน session พิสูจน์พฤติกรรมได้จริง การแก้โค้ด 15 จุดทำให้ test ที่ตรงเรื่องล้มเหลว ครอบคลุมการจำ logout, สัญญาณข้ามแท็บ, การล้างข้อมูลของผู้ใช้คนก่อน, session หมดอายุ, การกันส่งซ้ำ และ path ที่ขึ้นต้นด้วย `//`

## ผลการแก้ (เขียนโดย Lead)

Lead เปิดโค้ดยืนยัน 🔴1 แล้วว่าเป็นจริง

| ข้อ | สถานะ | เหตุผล |
|---|---|---|
| 🔴1 ยืนยันผล Logout ไม่ได้ แล้วไม่จำว่าผู้ใช้กด Logout | แก้แล้ว | ผู้ใช้เปลี่ยน SPEC 3 (17 ธ.ค.) ให้ login แล้วไป Dashboard เสมอ จึงไม่มีหน้าเดิมให้กลับไป และตัดโค้ดที่จำหน้าเดิมกับจำการ Logout ออก |
| 🟡1 แท็บที่หลับจนคนใหม่ login | แก้แล้ว | หายไปพร้อม 🔴1 |
| 🟡2 กด Back ระหว่างรอ login | แก้แล้ว | ปุ่มและ error อ่านจากสถานะกลางของคำขอ login จึงยังเห็นเมื่อกลับมาหน้า Login |
| 🟡3 ปิดเมนูบนมือถือแล้วไม่เห็นผล Logout | แก้แล้ว | เมื่อเมนูปิด ข้อความแสดงใต้แถบเมนู |
| 🟡4 test ของช่อง Email | แก้แล้ว | เพิ่ม test และตรวจว่าไม่มีคำขอถูกส่งเมื่อข้อมูลไม่ผ่าน |
