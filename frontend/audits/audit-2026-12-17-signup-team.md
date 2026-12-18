# Audit: Sign Up, Team, Login, Team menu (งานที่ 7) รอบ 1

ผู้ตรวจ: subagent ใหม่ (general-purpose) ไม่เคยเห็นบทสนทนา · วันที่ 2026-12-17
ส่งให้: SPEC 3, 4, 4.1, 4.5, 4.6, 4.7, 4.8, 5 (R10, R11), 8, `openapi.yaml`, `git diff -- src tests` และไฟล์ใหม่ 11 ไฟล์

## ผลของผู้ตรวจ (คำต่อคำ)

## ผลตรวจ: Sign Up, Team, Login และเมนู Team (frontend)

**ไม่พบ 🔴** มี 🟡 9 ข้อ ส่วนใหญ่เป็นเรื่อง accessibility กับ test ที่พิสูจน์ได้ไม่ครบ และมี 2 จุดที่ spec ไม่ชัด ควรถาม Lead

### สิ่งที่รันจริง
- `npm run typecheck` ผ่าน, `npm run lint` ผ่าน (0 warning)
- `npx vitest run --maxWorkers=2` กับ 5 ไฟล์ที่เกี่ยวข้อง (SignUpPage, TeamPage, rules, LoginPage, session) ผ่าน 84/84
- รันทั้งชุดด้วย `--maxWorkers=2`: ผ่าน 27 ไฟล์ 468 test
- **ไม่ได้เปิด browser** เพราะขอบเขตงานอนุญาตแค่ typecheck, lint, test และคำสั่งอ่าน ดังนั้น responsive ที่ 360/768/1280, ธีมมืด และ contrast ที่วัดจริงจึงตรวจได้แค่จากโค้ด

---

### ไล่ spec ทีละข้อ

**หัวข้อ 3 (route และ flow)**
- ตรง: `/signup` เปิดได้โดยไม่ต้อง login (`routes.tsx:20`)
- ตรง: `/team` ใช้ได้เฉพาะผู้มี `user:manage` ส่วน Interviewer ถูกส่งไป `/` (`routes.tsx:37-40`, `RequirePermission.tsx:7`) มี test ที่ `TeamPage.test.tsx:72-75`
- ตรง: ผู้ที่ login แล้วเปิด `/signup` ถูกส่งไป `/` (`SignUpPage.tsx:40`) มี test ที่ `SignUpPage.test.tsx:58-63`
- ตรง: ลงทะเบียนแล้วแสดง "Waiting for approval" โดยไม่ login ให้ (`SignUpPage.tsx:41,69-71`) test ตรวจว่า `db.sessionUserId` ยังเป็น null (`:65-79`)
- ตรง: Recruiter เห็นจำนวนผู้รอที่เมนู Team, Approve พร้อมเลือก role ซึ่งค่าเริ่มต้นเป็น Interviewer, หรือ Reject (`AppHeader.tsx:49-63`, `TeamPage.tsx:84,113-118`)
- ตรง: หน้า Login มีลิงก์ "No account? Sign up" (`LoginPage.tsx:86-88`) ตรงกับ `design/1-login.svg`

**หัวข้อ 4 (ข้อกำหนดร่วมของทุกหน้า)**
- ตรง: ปุ่มสลับธีมอยู่มุมขวาบนของหน้า Sign Up ผ่าน `StandalonePage` (`SignUpPage.tsx:48`)
- ตรง: มีสถานะกำลังโหลด และ error ที่กด "Try again" ได้ ทั้ง Sign Up (`SignUpPage.tsx:31-38`) และ Team (`TeamPage.tsx:24`) มี test ที่ `TeamPage.test.tsx:293-309`
- ตรง: แสดงข้อความสั้นเมื่อสำเร็จ (`team/queries.ts:45`) และกดซ้ำระหว่างส่งไม่ได้ (`SignUpPage.tsx:67,142`, `TeamPage.tsx:88-92,105,113,121`) มี test กด double click ทั้งสองหน้า
- ตรง: เตือน "Leave without saving?" ก่อนออกจากหน้า (`SignUpPage.tsx:152`) และไม่เตือนหลังลงทะเบียนสำเร็จ (test `:255-268`)
- ตรงบางส่วน: ใช้คีย์บอร์ดได้ แต่ focus หลุดในบางกรณี ดู 🟡1 และ 🟡2
- ตรวจไม่ได้: contrast 4.5:1 ไม่ได้วัดจริง แต่ค่าใน `tokens.ts` เช่น success `#15803D` บนพื้นขาว น่าจะผ่าน

**4.1 Login**
- ตรง: ข้อความ "Incorrect email or password" และสถานะบัญชี (`errors.ts:9-12`, `LoginPage.tsx:60-61`, test `LoginPage.test.tsx:30,39-44`)
- ตรง: มีปุ่ม Show / Hide (`LoginPage.tsx:77`)
- ตรง: ส่วนที่แก้ใหม่ซ่อน "Your session has expired" ระหว่างลอง login ใหม่ (`LoginPage.tsx:64`, `session.ts:96`) ไม่ขัดกับ spec

**4.5 Dialog Reject และ Disable**
- ตรง: หัวข้อ ข้อความ และปุ่มตรงตามตารางทุกคำ (`TeamPage.tsx:160-173`) ใช้ `ConfirmDialog` ตัวเดียวกับ Cancel Meeting มี test ที่ `TeamPage.test.tsx:167-203`

**4.6 Sign Up**
- ตรง: เงื่อนไขรหัสผ่านทุกข้อ (`rules.ts:12-19`) ตรงกับ pattern ของ `RegisterInput`
- ตรง: แสดงรายการเงื่อนไขใต้ช่อง พร้อมไอคอนและข้อความ "Met / Not met" สำหรับ screen reader (`PasswordRules.tsx:15-24`)
- ตรง: รหัสผ่านที่ใช้กันแพร่หลายแสดงข้อความจาก `details` ใต้ช่อง (`SignUpPage.tsx:75-77`) มี test ที่ `:212-218`
- ตรง: วางรหัสผ่านได้ (test `:178-189`)
- ตรง: "Passwords do not match" ตรวจที่ frontend และไม่ส่งช่องนี้ไป API (`SignUpPage.tsx:69,136`) test ตรวจ body ทั้งก้อน (`:72`)
- ตรง: ทุกช่องรหัสผ่านมี Show / Hide (`:127,140`)
- ตรง: อีเมลซ้ำแจ้งที่ช่อง Email (`:74`)
- ตรง: ตัวอักษรที่ไม่อนุญาตแจ้งทันทีระหว่างพิมพ์ (`:119`) และกด Sign Up ขณะยังไม่ครบเงื่อนไขแสดง "Meet every rule below" (`:120-123`)
- ตรง: ข้อความเมื่อเว้นว่างหรือรูปแบบผิดครบทุกช่อง (`:106,118,134`, `rules.ts:5-9`)
- ตรง: "Waiting for approval" แสดงแทนฟอร์มโดย path ไม่เปลี่ยน, มีปุ่ม "Back to Login", และเปิดหน้าใหม่ได้ฟอร์มว่าง (`:41,157-172`)

**4.7 Team**
- ตรง: แยกส่วนรออนุมัติกับรายชื่อสมาชิก (`TeamPage.tsx:31-46`)
- ตรง: บัญชีของตนเองไม่มีตัวเลือกให้เปลี่ยน (`:78,96-97`)
- ตรง: ผู้ถูก Reject ย้ายไปอยู่ในรายชื่อสมาชิกพร้อมป้าย "Disabled" และกด Enable ได้ (`labels.ts:28-30`, `TeamPage.tsx:146`)
- ตรง: เมนูแสดง "Team (n)" และแสดงแค่ "Team" เมื่อไม่มีผู้รอ (`AppHeader.tsx:53-61`)
- ตรง: จำนวนปรับเมื่อเปลี่ยนหน้า (`queries.ts:30-33`) และเมื่อกลับมาที่แท็บ (`staleTime` เป็น 0) โดยไม่ตั้ง interval
- ตรวจไม่ได้: "หลังการแก้ไขใด ๆ" ดู 🟡9a
- ตรง: แสดง "Waiting for approval (n)" เสมอ และ "No one is waiting for approval" เมื่อว่าง (`:35,38`)
- ตรง: role ของผู้รอส่งไปพร้อม Approve ส่วนการเปลี่ยน role ของสมาชิกบันทึกทันที (`:107`)
- ตรง: ข้อความสำเร็จครบ 5 ข้อความ (`labels.ts:11-17`)

**4.8 Responsive** (ตรวจจากโค้ดเท่านั้น ไม่ได้ลองใน browser)
- บนมือถือ Role และปุ่มอยู่ใต้ชื่อกับอีเมล (`TeamPage.tsx:99,135`)
- ช่องเลือก role เต็มความกว้าง และปุ่มยืดหรือเต็มแถว (`:109,113,121`)
- ชื่อและอีเมลที่ยาวตัดบรรทัดได้ (`:138,148`)
- ปุ่มสูง 44px และตัวอักษร 16px บนมือถือ (`tokens.ts:124-126`)
- เมนู Team อยู่ในเมนู ☰ ด้วย (test `TeamPage.test.tsx:343-351`)

**หัวข้อ 5 (R10, R11)**
- ตรง: R10 ข้อความสถานะบัญชีตอน login
- ตรง: R11 ซ่อนตัวเลือกของบัญชีตนเอง และแปล `CANNOT_CHANGE_SELF` เป็นข้อความของระบบ ไม่แสดงข้อความดิบ (`errors.ts:23`, test `:281-290`)

**หัวข้อ 8 (API) และ openapi**
- ตรง: register ส่ง `{name, email, password}`
- ตรง: body ของ PATCH ตาม `UserUpdateInput` คือ Approve และ Enable ส่ง `ACTIVE`, Reject และ Disable ส่ง `DISABLED` (`labels.ts:20-31`) test ตรวจ body จริงทุกกรณี
- ตรง: type มาจาก `api/types.ts` ไม่ได้พิมพ์เอง
- ตรง: error code `EMAIL_TAKEN`, `RATE_LIMITED`, `CANNOT_CHANGE_SELF` มีข้อความรองรับครบ

**Timezone**
- ตรง: วันที่ "Signed up" แปลงตาม timezone ของ browser ผ่าน `formatDay` (`TeamPage.tsx:149`) test ใช้ `18:30Z` ของ 15 ธ.ค. แล้วได้ "Dec 16" ตามเวลากรุงเทพ (`TeamPage.test.tsx:60,95`) ส่วนการไม่แสดงชื่อ timezone ดู 🟡9b

**กติกาใน `frontend/CLAUDE.md`**
- ตรง: ซ่อนเมนูด้วย `<Can>` และไม่มีการเทียบชื่อ role ในหน้าจอ
- ตรง: type อยู่ใน `features/*/types.ts`
- ตรง: ไม่มีรหัสสีในหน้าจอ และไม่มี `any`

---

### ปัญหาที่พบ

**🔴 ต้องแก้:** ไม่พบ

**🟡 ควรปรับ**

1. **Focus หลุดหลัง Approve หรือ Reject** (`TeamPage.tsx:113-118,175-185`)
   - กรณีที่พัง: ผู้ใช้คีย์บอร์ดกด Approve หรือยืนยัน Reject แล้วแถวย้ายไปอีกรายการ ปุ่มที่ focus อยู่จึงหายไป focus ไปตกที่ `body` และการกด Tab ครั้งถัดไปเริ่มใหม่จากบนสุดของหน้า
   - หน้า Candidate แก้กรณีนี้ไว้แล้วที่ `CandidatePage.tsx:87-98` (มี comment ว่า "Without this, the keyboard would start again at the top of the page") แต่หน้า Team ไม่ได้ทำตาม

2. **ลงทะเบียนสำเร็จแล้ว screen reader ไม่ประกาศอะไร** (`SignUpPage.tsx:41,157-172`)
   - กรณีที่พัง: ฟอร์มถูกแทนด้วยการ์ด "Waiting for approval" แต่การ์ดไม่มี `role="status"` และไม่ย้าย focus ไปที่หัวข้อ ผู้ใช้ screen reader กด Sign Up แล้วไม่ได้ยินอะไรเลย และ focus หลุดไปที่ `body`

3. **ข้อความ error เก่าค้างในแถวหลังทำรายการผ่าน dialog สำเร็จ** (`TeamPage.tsx:154` กับ `:176-185`)
   - สาเหตุ: dialog ใช้ `useChangeAccount` อีกตัวหนึ่ง ทำให้ `change.error` ของแถวไม่ถูกล้าง
   - กรณีที่พัง: เปลี่ยน role ของ Dan แล้ว network ล่ม จึงขึ้น "We couldn't reach the server…" ต่อมากด Disable แล้วยืนยันสำเร็จ ขึ้นข้อความ "Account disabled" แต่ข้อความ error สีแดงยังค้างอยู่ใต้การ์ดของ Dan

4. **"Passwords do not match" ขึ้นตั้งแต่ตัวอักษรแรก** (`SignUpPage.tsx:129-138`)
   - สาเหตุ: ใช้ trigger เริ่มต้นคือ `onChange`
   - กรณีที่พัง: เริ่มพิมพ์ช่อง Confirm Password แค่ "A" ก็ขึ้น error สีแดงทันที ทั้งที่ยังพิมพ์ไม่เสร็จ

5. **รูปแบบอีเมลที่ frontend กับ backend ยอมรับไม่ตรงกัน** (`rules.ts:8` เทียบกับ `backend/src/lib/fields.ts:29`)
   - async-validator ยอมรับอีเมลบางแบบที่ zod ไม่รับ เช่น `nina!@example.com` หรือโดเมนภาษาไทย
   - กรณีที่พัง: ผ่านการตรวจหน้าจอ แต่ backend ตอบ 400 ช่องอีเมลจึงแสดง "Enter a valid email." จาก `details` แทนข้อความใน SPEC 4.6 "Enter a valid email address" ปัญหาเดียวกันมีในหน้า Login

6. **เตือนก่อนออกทั้งที่ช่องว่างแล้ว** (`SignUpPage.tsx:98`)
   - สาเหตุ: `isDirty` เป็น true เมื่อพิมพ์ครั้งแรกและไม่กลับเป็น false อีก
   - กรณีที่พัง: พิมพ์แล้วลบจนทุกช่องว่าง เมื่อกด "Log in" ยังขึ้น "Leave without saving?" ทั้งที่ไม่มีข้อมูลให้หาย
   - เรื่องเล็กที่เกี่ยวข้อง: ถ้า backend ตอบ `VALIDATION_ERROR` ที่ `details` มีแต่ field อื่นที่ไม่ใช่ name, email หรือ password (`:75-77,82,90`) จะไม่มีข้อความแสดงเลย แต่ในทางปฏิบัติแทบไม่เกิด เพราะหน้าส่งแค่ 3 ช่องนี้

7. **ชื่อของปุ่มและช่องซ้ำกันทุกแถว** (`TeamPage.tsx:101,113-127`)
   - ช่อง role ทุกแถวมีชื่อ "Role" และปุ่มชื่อ "Disable", "Enable" ฯลฯ ไม่มีชื่อคนกำกับ
   - กรณีที่พัง: รายการปุ่มของ screen reader แสดง "Disable" หลายปุ่มโดยไม่รู้ว่าของใคร และตอนกด Tab ใน focus mode ชื่อจาก `aria-label` ของ `li` มักไม่ถูกอ่าน

8. **Test ที่พิสูจน์ได้ไม่ครบ**
   - a. `TeamPage.test.tsx:39` ใช้ `shownRole` หาค่าด้วย `closest('[title]')` ซึ่งพึ่งโครงสร้าง DOM ของ antd ขัดกับกติกา test ใน `frontend/CLAUDE.md` และจะพังเมื่ออัปเกรด antd
   - b. `SignUpPage.test.tsx:113-131` (ชื่อ test "not by color alone") ตรวจแค่ข้อความที่ซ่อนไว้ให้ screen reader ถ้าลบไอคอน ✓/○ ที่ `PasswordRules.tsx:16-20` ออก test ยังผ่าน จึงไม่ได้พิสูจน์ว่าคนสายตาปกติเห็นเครื่องหมายที่ไม่ใช่สี
   - c. `TeamPage.test.tsx:331-341` เฝ้าดูแค่ 1.5 วินาที ถ้ามีคนตั้ง `refetchInterval` เช่น 30 วินาที ซึ่งขัด "ไม่โหลดซ้ำเป็นระยะ" test ยังผ่าน

9. **Spec ไม่ชัด ควรถาม Lead**
   - a. SPEC 4.7 "จำนวนต้องปรับปรุง… หลังการแก้ไขใด ๆ" ตอนนี้จำนวนปรับหลังแก้ไขในหน้า Team, เมื่อเปลี่ยน path และเมื่อกลับมาที่แท็บเท่านั้น (`queries.ts:30-33,49-51`) ถ้าหมายถึงการบันทึกใดก็ได้ในแอป เช่น Save Notes หรือ Cancel Meeting ที่ไม่เปลี่ยน path ถือว่ายังไม่ตรง
   - b. SPEC 5 ให้แสดง "Times shown in …" เหนือข้อมูลเวลาของหน้า หน้า Team แสดง "Signed up <วันที่>" ที่แปลงตาม timezone แล้ว (`TeamPage.tsx:149`) แต่ไม่มีบรรทัดนี้ ภาพ `design/7-team.svg` ก็ไม่มี ควรถามว่าการแสดงแค่วันที่นับเป็นข้อมูลเวลาหรือไม่

### ไฟล์ที่ตรวจ
- `D:\Code\egg-meeting-manager\frontend\src\pages\SignUpPage.tsx`
- `D:\Code\egg-meeting-manager\frontend\src\pages\TeamPage.tsx`
- `D:\Code\egg-meeting-manager\frontend\src\features\team\{types,labels,queries}.ts`
- `D:\Code\egg-meeting-manager\frontend\src\features\auth\{rules.ts,PasswordRules.tsx,session.ts,types.ts}`
- `D:\Code\egg-meeting-manager\frontend\src\components\{AppHeader,PasswordInput,ScreenReaderText}.tsx`
- `D:\Code\egg-meeting-manager\frontend\src\pages\LoginPage.tsx`
- `D:\Code\egg-meeting-manager\frontend\src\routes.tsx`
- `D:\Code\egg-meeting-manager\frontend\tests\pages\{SignUpPage,TeamPage,LoginPage}.test.tsx`
- `D:\Code\egg-meeting-manager\frontend\tests\features\auth\{rules.test.ts,session.test.tsx}`

ไม่ได้แก้ไฟล์ใด ๆ และไม่ได้เปิด `audits/`, `sessions/` หรือ `STATUS.md`

## การจัดการ

| ข้อ | ผล | ทำอะไร / เพราะอะไร | test ที่กันไว้ |
|---|---|---|---|
| 🟡1 focus หลุดหลัง Approve/Reject | แก้แล้ว | `TeamPage` จำบัญชีที่กดล่าสุด เมื่อปุ่มหายและ focus ตกที่ body ให้ focus แถวของบัญชีนั้นในรายการใหม่ (`li` มี `tabIndex={-1}`) · smoke เจอเพิ่มว่า Select ที่ถูก disable ระหว่างบันทึก role ของตัวเองทำ focus หลุด จึงไม่ disable ช่องนั้นระหว่างบันทึก (การกันส่งซ้ำยังอยู่ที่ `isMutating`) | "keeps the keyboard on the account, which has moved to the members", ท้าย "disables the account, which then is a member…" |
| 🟡2 ลงทะเบียนสำเร็จ screen reader เงียบ | แก้แล้ว | focus ไปที่หัวข้อ "Waiting for approval" (`tabIndex={-1}`) | ใน "sends only the name, the email and the password…" |
| 🟡3 error เก่าค้างหลังทำผ่าน dialog | แก้แล้ว | เปิด dialog Reject/Disable จะ `reset()` การเปลี่ยนของแถวก่อน | "takes away why an earlier change failed" |
| 🟡4 "Passwords do not match" ตั้งแต่ตัวแรก | แก้แล้ว | ระหว่างพิมพ์แจ้งเมื่อไม่มีทางตรงแล้ว (ไม่ใช่ส่วนต้นของรหัสผ่าน) ส่วนตอนออกจากช่องและตอนส่งต้องตรงทั้งหมด | "does not call the second password wrong while it is still being typed" |
| 🟡5 รูปแบบอีเมลไม่ตรง backend | แก้แล้ว | ใช้ pattern เดียวกับที่ zod ของ API ใช้ (หลัง trim) แทน `type: 'email'` ใช้ทั้ง Login และ Sign Up | อีเมล `nina!@example.com` ใน Sign Up, `dan!@example.com` ใน Login |
| 🟡6 เตือนออกทั้งที่ช่องว่าง + details ที่ไม่มีช่อง | แก้แล้ว | dirty = มีช่องใดไม่ว่าง · ถ้า `details` ไม่มีช่องของฟอร์มให้แสดง alert ของ code แทน | "does not ask before leaving when everything typed was deleted again", "says that something is wrong when the API names no field of the form" |
| 🟡7 ชื่อปุ่มและช่องซ้ำทุกแถว | แก้แล้ว | `aria-label` ใส่ชื่อคน: "Approve Nok", "Reject Nok", "Disable Dan", "Enable Ploy", "Role of Dan" (ข้อความที่ตาเห็นยังเป็นคำเดิมและอยู่ต้นชื่อ) | "names the person on every control…" และ test เดิมหาด้วยชื่อใหม่ |
| 🟡8a `shownRole` พึ่งโครงสร้าง DOM | แก้แล้ว | อ่านจาก `title` ของตัวเลือกที่เลือกในช่อง (`queryByTitle`) แบบเดียวกับ `findOption` ใน `meeting-form-steps.ts` | — |
| 🟡8b test "not by color alone" ไม่พิสูจน์เครื่องหมาย | แก้แล้ว | เครื่องหมาย ✓/○ เป็น `role="img"` ชื่อ "Met"/"Not met" (แทนข้อความซ่อน) test หาเครื่องหมายด้วย role และชื่อ | ลบเครื่องหมาย ○ แล้ว test fail (ลองแล้ว) |
| 🟡8c test polling ดูแค่ 1.5 วินาที | แก้แล้ว | เพิ่มตรวจว่าไม่มีผู้ใช้ query `users` ตัวใดตั้ง `refetchInterval` | "is not asked for again and again while nothing happens" |
| 🟡9a "หลังการแก้ไขใด ๆ" | ไม่แก้ Lead ยืนยันว่าถูกแล้ว (SPEC 4.7 แก้ข้อความให้ชัด) | ตอนนี้นับใหม่หลังแก้ในหน้า Team, เปลี่ยน path, กลับมาที่แท็บ การบันทึกอื่นในแอปไม่เปลี่ยนจำนวนผู้รอ จึงไม่ได้ถามใหม่ | — |
| 🟡9b ไม่มี "Times shown in …" ในหน้า Team | ไม่แก้ Lead ยืนยันว่าไม่ต้องมี (SPEC หัวข้อเวลาเติมข้อยกเว้นแล้ว) | แสดงแค่วันที่ (ไม่มีเวลา) และ design ไม่มีบรรทัดนี้ | — |

ลองทำโค้ดพังทีละข้อที่แก้ 10 แบบ จับได้ครบ · typecheck, lint, test 477, build ผ่าน · smoke Chrome 360/768/1280 สองธีมผ่าน ไม่มี error ใน console
