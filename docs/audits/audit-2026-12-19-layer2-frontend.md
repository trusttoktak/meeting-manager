# Audit ชั้น 2 ส่วน frontend: 2026-12-19

- ผู้ตรวจ: subagent ใหม่ (general-purpose) ไม่เคยเห็นบทสนทนา ไม่ได้รับผล audit รอบก่อน ทำงานบนสำเนาของ repo
- ขอบเขตที่ commit `e6e3fc2`: โค้ด frontend ทั้งหมด, E2E และรายงาน Excel, ภาพใน `docs/design/`, SPEC ส่วนหน้าจอ และ SPEC เทียบโจทย์ต้นฉบับ
- แก้ในรายงานเฉพาะ path เต็มของเครื่อง 1 จุด เป็น "สำเนาของ repo" ตามกติกาใน `CLAUDE.md`
- ผู้ใช้อนุมัติให้ตรวจ 19 ธ.ค. การตรวจทั้งระบบก่อนส่งวันที่ 22 ธ.ค. ยังทำตามเดิม

## ผลของผู้ตรวจ (คำต่อคำ)

# รายงานตรวจ Frontend ชั้น 2 เทียบ SPEC (19 ธ.ค. 2026)

โฟลเดอร์ที่ตรวจ: สำเนาของ repo ที่ commit `e6e3fc2`
path ในรายงานนี้นับจากโฟลเดอร์ดังกล่าว ถ้าขึ้นต้นด้วย `src/`, `tests/` หรือ `e2e/` หมายถึงใต้ `frontend/`

## (ก) สรุป

**🔴 1 ข้อ · 🟡 4 ข้อ**

| # | ระดับ | เรื่อง |
|---|---|---|
| 1 | 🔴 | หน้า Team ไม่แสดง "Waking up the server…" เมื่อรอเกิน 5 วินาที ตอนกด Approve, Enable, เปลี่ยน role หรือโหลดรายชื่อซ้ำ (SPEC 10) |
| 2 | 🟡 | หน้า Team โหลดรายชื่อซ้ำไม่สำเร็จแล้วเงียบ ไม่มีข้อความและไม่มีปุ่ม Try again |
| 3 | 🟡 | ที่จอ 360px ปุ่ม "Keep Meeting" กับ "Cancel Meeting" ใน dialog ยกเลิกเรียงชิดกันโดยไม่มีช่องว่าง |
| 4 | 🟡 | SPEC หัวข้อ 13 ข้อ 11 และหัวข้อ 2 ยังไม่ปรับตาม My Calendar ที่ทำเสร็จแล้ว |
| 5 | 🟡 | R2 (ห้ามนัดย้อนหลัง) จำกัดการเพิ่มและแก้ไขมากกว่าโจทย์ โดย SPEC ไม่ได้ให้เหตุผล |

ข้ออื่นของ SPEC ฝั่งหน้าจอที่ตรวจได้ตรงทั้งหมด ไม่พบข้อมูลสูญหาย สิทธิ์รั่ว หรือช่องโหว่ในโค้ด frontend ระดับ 🔴 ของข้อ 1 มาจากคำว่า "ต้องแสดง" ใน SPEC ผลกระทบคือผู้ใช้ไม่รู้ว่าทำไมต้องรอ ไม่มีข้อมูลเสียหาย

## (ข) สิ่งที่รันจริงและผล

| คำสั่งหรือวิธี | ผล |
|---|---|
| `npm run typecheck` | ผ่าน (exit 0) |
| `npm run lint` (`--max-warnings 0`) | ผ่าน (exit 0) |
| `npx vitest run --maxWorkers=2` | ผ่าน 40 ไฟล์ 675 tests, 185 วินาที |
| `npx playwright test --list` | 17 tests ใน 6 ไฟล์ ตรงกับ `FULL_RUN` ใน `e2e/report/full-run.ts:14-22` |
| สแกนการประกาศ test 567 จุด | ไม่มี `.skip`, `.only`, `.todo` มี 2 test ที่ไม่มี `expect` ตรง ๆ แต่ทั้งคู่เรียก helper ที่ assert |
| test ชั่วคราว 11 ข้อ เรื่อง server ตื่นและโหลดซ้ำ | fail 4 (หน้า Team ทั้งหมด), ผ่าน 7 (ชุดเทียบ) รายละเอียดในข้อ 1 และ 2 |
| แก้โค้ดให้ผิดทีละจุด 34 จุด แล้วรัน test ที่เกี่ยวข้อง | test จับได้ 32 จุด หลุด 2 จุด ซึ่งเป็นการจัดวางและสีล้วน (ดูข้อสังเกตท้าย (จ)) |
| เทียบ regex อีเมลของหน้าจอกับ `z.email()` ของ backend ด้วยข้อความสุ่ม 2 ล้านชุด | ไม่พบชุดที่ให้ผลต่างกัน |
| แตกไฟล์ `docs/e2e/e2e-report-2026-12-18-2348.xlsx` | อ่านครบ 5 sheet ดูภาพบางส่วน ผลอยู่ในตาราง SPEC 10 |
| render ภาพ design SVG ด้วย Chrome แบบ headless | ใช้ทำหัวข้อ (ฉ) |

- test ชั่วคราวและการแก้โค้ดให้ผิดทำใน**สำเนานอกโฟลเดอร์ที่ตรวจ** ไม่ได้แก้ไฟล์ใน repo
- `git status --short` หลังตรวจเสร็จมีเพียง `?? assignment.txt` ซึ่งมีอยู่ตั้งแต่ต้น
- ไม่ได้รัน build, E2E หรือ container และไม่ได้เรียกเว็บที่ deploy แล้ว

## (ค) ตาราง SPEC ทีละข้อ

"ตรง" หมายถึงอ่านโค้ดแล้วตรง และไม่มี test ที่รันขัดแย้ง ถ้ามีหลักฐานแบบอื่นจะระบุไว้

### หัวข้อ 1–3

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| D2 ไม่มี Guest | ตรง | `src/pages/LoginPage.tsx:67-88` |
| D3 นัดที่ยกเลิกแล้วแก้ไม่ได้ | ตรง | `src/features/meetings/MeetingDetails.tsx:102`, `src/pages/EditMeetingPage.tsx:20` |
| D9 หน้าจอภาษาอังกฤษ | ตรง | อ่านข้อความทุกหน้า |
| D10 ผลผู้สมัคร | ตรง | `src/features/candidates/OutcomeSelect.tsx:23-58` |
| D14 โลโก้ที่ Login, เมนูบน, แท็บ browser | ตรง | `LoginPage.tsx:54`, `src/components/AppHeader.tsx:130-136`, `index.html:8` |
| 2 รายการ "ส่วนที่เพิ่มเติมจากโจทย์" | **ไม่ตรง** (เอกสาร) | `docs/SPEC.md:57` ไม่มี My Calendar ดูข้อ 4 |
| 3 เส้นทางและสิทธิ์ของแต่ละหน้า | ตรง | `src/routes.tsx:16-50`, `src/features/auth/RequirePermission.tsx:6-8` |
| 3 ยังไม่ login ไป `/login`, login แล้วไป Dashboard เสมอ | ตรง | `src/features/auth/RequireAuth.tsx:22`, `LoginPage.tsx:34` |
| 3 ข้อมูลของผู้ใช้คนก่อนไม่ค้างให้คนถัดไป | ตรง | `src/features/auth/session.ts:44-51`, `RequireAuth.tsx:25` |
| 3 ลงทะเบียนแล้วเห็น "Waiting for approval" โดยไม่ login | ตรง | `src/pages/SignUpPage.tsx:48, 176-195` |
| 3 Approve พร้อม role ค่าเริ่มต้น Interviewer | ตรง | `src/pages/TeamPage.tsx:114, 151` |

### หัวข้อ 4.1 Login และ 4.6 Sign Up

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| "Incorrect email or password" และแจ้งสถานะบัญชีตามจริง | ตรง | `src/api/errors.ts:6-27`, `LoginPage.tsx:48, 61` |
| ปุ่ม Show / Hide ทุกช่องรหัสผ่าน | ตรง | `src/components/PasswordInput.tsx:38-48` |
| กติการหัสผ่านทุกข้อ และรายการ Met / Not met | ตรง | `src/features/auth/rules.ts:18-25`, `SignUpPage.tsx:136` |
| ตัวอักษรที่ไม่อนุญาตแจ้งทันที, "Meet every rule below" เมื่อกดส่ง | ตรง | `SignUpPage.tsx:128-135` |
| "Passwords do not match" และไม่ส่งช่องยืนยันไป API | ตรง | `SignUpPage.tsx:73-77, 146-157` |
| อีเมลซ้ำแจ้งที่ช่อง Email | ตรง | `SignUpPage.tsx:82, 92` |
| ข้อความเมื่อเว้นว่างหรือผิดรูปแบบ | ตรง | `rules.ts:11-15`, `SignUpPage.tsx:117, 129, 147` |
| สำเร็จแล้ว path ไม่เปลี่ยน, "Back to Login" | ตรง | `SignUpPage.tsx:48, 189-191` |

### หัวข้อ 4.2 Dashboard

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| หัวการ์ด, title เป็นบรรทัดรอง, ผู้สัมภาษณ์ / "No interviewer yet" | ตรง | `src/features/meetings/MeetingCard.tsx:35-46` |
| "My interviews only" ตามสิทธิ์ และ `mine` อยู่ใน URL เสมอโดยแทนที่ URL เดิม | ตรง | `src/pages/DashboardPage.tsx:30`, `src/features/meetings/filters.ts:12-34` |
| "+ Schedule Meeting" เฉพาะ Recruiter | ตรง | `DashboardPage.tsx:106-110` |
| แท็บ คำค้น ตัวกรอง หน้า อยู่ใน URL, เปลี่ยนแล้วกลับหน้า 1, หน้าเกินไปหน้าสุดท้าย | ตรง | `filters.ts:47`, `DashboardPage.tsx:48-50` |
| พิมพ์คำค้นแทนที่ URL, อย่างอื่นเพิ่มประวัติ | ตรง | `DashboardPage.tsx:38` |
| หัวหน้า "Upcoming Meetings" / "Meeting History" | ตรง | `DashboardPage.tsx:21-24` |
| การ์ด History สีเทา, ป้าย "Ended" ไม่คู่กับ Cancelled | ตรง | `MeetingCard.tsx:25, 31` และภาพในรายงาน Excel |
| ข้อความว่างของแต่ละแท็บและ role, "Clear filters" | ตรง | `src/features/meetings/NoMeetings.tsx:16-39`, `filters.ts:53` |
| คงรายการเดิมระหว่างรอ พร้อมสัญลักษณ์ในช่องค้นหา | ตรง | `src/features/meetings/MeetingFilterBar.tsx:34` |
| โหลดซ้ำไม่สำเร็จ: คงรายการ, "Couldn't load meetings", Try again | ตรง | `DashboardPage.tsx:125-134` |

### หัวข้อ 4.3 Booking / Edit

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ค้นหาผู้สมัคร เลือกแล้วล็อก Email กับ Position, ข้อความใต้ช่อง | ตรง | `src/features/candidates/CandidateNameInput.tsx:47-95`, `src/features/meetings/MeetingForm.tsx:96-126, 213` |
| อีเมลซ้ำ: บอกชื่อ, "Use this candidate" หรือ "View candidate" | ตรง | `MeetingForm.tsx:231-250` |
| ผู้สมัครปิดผล: "Reopen to schedule" และนำไปหน้าผู้สมัคร | ตรง | `CandidateNameInput.tsx:49-50, 78-93` |
| Schedule Next Round เลือกผู้สมัครไว้ / ปิดผลแล้วนำไปหน้าผู้สมัคร | ตรง | `src/pages/NewMeetingPage.tsx:16-24` |
| Available / Busy / Checking, ค้นด้วยชื่อหรืออีเมล, เตือนที่ชื่อคนไม่ว่าง | ตรง | `src/features/meetings/InterviewersField.tsx:28-118` |
| ผู้สัมภาษณ์ที่ถูกปิดบัญชีแสดง "Disabled" | ตรง | `InterviewersField.tsx:32, 43` |
| เลือกเวลาที่ผ่านมาไม่ได้, End หลัง Start, พิมพ์เองแล้วแจ้งเมื่อบันทึก | ตรง | `src/features/meetings/WhenFields.tsx:32-63`, `src/features/meetings/form.ts:66-83` |
| เวลาทับซ้อนแจ้งที่ช่องเวลาว่าเกิดจากใคร | ตรง | `MeetingForm.tsx:56-66, 147-158` |
| Edit ส่งเฉพาะช่องที่เปลี่ยน, ไม่มีอะไรเปลี่ยนกดไม่ได้ | ตรง | `form.ts:95-108`, `MeetingForm.tsx:180` |
| เปิด Edit ของนัดที่ยกเลิก | ตรง | `EditMeetingPage.tsx:20` |
| บันทึกไม่สำเร็จ ข้อมูลไม่หาย | ตรง | `MeetingForm.tsx:147-171`, `src/components/FormDialog.tsx:43-56` |
| แก้ชื่อหลังเลือก = ยกเลิกการเลือก | ตรง | `MeetingForm.tsx:133-139` |
| สำเร็จแล้ว Back ของ browser ไม่กลับมาฟอร์ม, ปุ่ม Back ในฟอร์ม | ตรง | `MeetingForm.tsx:89, 174` |
| error ทั่วไปแสดงเหนือปุ่ม | ตรง | `MeetingForm.tsx:287-289` |

### หัวข้อ 4.4 Candidate Summary และ 4.5 Dialog

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ปุ่มตามสิทธิ์และสถานะ (Edit, Cancel, Delete, Add Feedback, Add to Calendar) | ตรง | `MeetingDetails.tsx:53-57, 102-118` แก้เงื่อนไขให้ผิด 6 แบบ test จับได้ทั้งหมด |
| Schedule Next Round, Edit Candidate, เปลี่ยนผล | ตรง | `src/pages/CandidatePage.tsx:146-158`, `OutcomeSelect.tsx:42-46` |
| Activity โหลดเมื่อกด และรูปแบบข้อความ | ตรง | `src/features/meetings/activity.ts:8-42`, `src/features/meetings/ActivityList.tsx:10-33` |
| ชื่อพร้อมอีเมลที่กดได้ | ตรง | `CandidatePage.tsx:137-141`, `MeetingDetails.tsx:77-84` |
| .ics: error ตาม code, โหลดหน้าใหม่, กดซ้ำไม่ได้ | ตรง | `src/features/meetings/queries.ts:99-117`, `MeetingDetails.tsx:38-51`, `src/api/client.ts:85-92` |
| แท็บ Meeting Info (n) / History (n), กติกาเลือกแท็บ, ไม่เก็บใน URL | ตรง | `CandidatePage.tsx:29-34, 70, 104-113, 164-170` |
| Interview Notes แยกผู้เขียน, "Last saved", ลบด้วยข้อความว่าง | ตรง | `src/features/candidates/InterviewNotes.tsx:44-86` |
| Notes ของนัดแสดงเมื่อมีข้อความ | ตรง | `MeetingDetails.tsx:86-90` |
| ข้อความใน dialog Reject / Disable | ตรง | `TeamPage.tsx:205-218` |
| dialog Cancel / Delete แสดงเวลาพร้อม offset ของวันนัด | ตรง | `src/features/meetings/MeetingDialogs.tsx:14-42`, `src/lib/dates.ts:56-61` |

### หัวข้อ 4.7 Team

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| "Team (n)" ปรับเมื่อเปลี่ยนหน้า กลับมาที่แท็บ และหลังแก้บัญชี ไม่โหลดเป็นระยะ | ตรง | `AppHeader.tsx:56-68`, `src/features/team/queries.ts:27-55` |
| "Waiting for approval (n)", "No one is waiting for approval" | ตรง | `TeamPage.tsx:65-73` |
| บัญชีตนเองแก้ไม่ได้, เปลี่ยน role บันทึกทันที, Reject / Disable ถามก่อน | ตรง | `TeamPage.tsx:133-166` |
| ข้อความเมื่อสำเร็จ 5 แบบ | ตรง | `queries.ts:47` |
| แสดงข้อความรอ server ตื่น (ข้อกำหนดในหัวข้อ 10) | **ไม่ตรง** | ข้อ 1 |
| error ที่กดลองใหม่ได้ (ข้อกำหนดร่วม) | **ไม่ตรงบางส่วน** | โหลดครั้งแรกตรง (`TeamPage.tsx:54`) โหลดซ้ำไม่ตรง ดูข้อ 2 |

### ข้อกำหนดร่วม, 4.8 และ 4.9

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| สลับธีม จดจำธีม ไม่มีธีมอื่นแทรก | ตรง | `index.html:11-24`, `src/theme/ThemeProvider.tsx:22-31`, `src/components/ThemeToggle.tsx` |
| ชื่อสำหรับ screen reader ขึ้นต้นด้วยข้อความที่เห็น | ตรง | `TeamPage.tsx:138-163`, `MeetingCard.tsx:52-54`, `src/features/meetings/labels.ts:20-21` |
| contrast 4.5:1 | ตรงเท่าที่วัด | รายงาน Excel วัด 11 หน้า × 3 ขนาด × 2 ธีม ต่ำสุด 4.5:1 |
| 4 สถานะ (โหลด มีข้อมูล ว่าง error) | ตรง ยกเว้นการโหลดซ้ำของ Team | `src/components/PageStatus.tsx:20-47` |
| ข้อความสำเร็จ และกดซ้ำไม่ได้ | ตรง | `src/components/ConfirmDialog.tsx:24-35`, `LoginPage.tsx:38`, `SignUpPage.tsx:75`, `TeamPage.tsx:120` |
| เตือนก่อนออก ยกเว้น Logout และ session หมดอายุ | ตรง | `src/components/LeaveGuard.tsx:16-59` |
| "Your session has expired" | ตรง | `session.ts:56-64`, `LoginPage.tsx:64` |
| login แล้วเปิด `/login`, `/signup` ไป `/` | ตรง | `LoginPage.tsx:34`, `SignUpPage.tsx:47` |
| Not Found | ตรง | `src/pages/NotFoundPage.tsx:8-17` |
| 4.8 เมนูมือถือ / แท็บเล็ต / desktop | ตรง | `AppHeader.tsx:130-197`, `src/theme/useMediaQuery.ts:16-19` |
| 4.8 สูง 44px, ตัวอักษร 16px, เนื้อหาไม่เกิน 1120px | ตรงตามค่าในโค้ด | `src/theme/tokens.ts`, `tests/theme/tokens.test.ts`, `src/components/PageContainer.tsx:10` |
| 4.8 ไม่มี scroll แนวนอน | ตรงเท่าที่วัด | รายงาน Excel: 0px ทั้ง 66 รายการ |
| 4.9 ทุกข้อ (หัวปฏิทิน, ช่วงข้อมูล, จำนวนใต้วันที่, URL และประวัติ, เดือนใหม่ไม่โชว์เลขเดิม, error) | ตรง | `src/pages/CalendarPage.tsx:17-72`, `src/features/calendar/MonthCalendar.tsx:20-156`, `src/features/calendar/DayMeetings.tsx:28-109` |

### หัวข้อ 5, 8, 9 (ฝั่งหน้าจอ)

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ตรวจจาก permission ไม่ใช่ชื่อ role | ตรง | `src/features/auth/AuthProvider.tsx:7` |
| timezone "Times shown in … (GMT+7)" เหนือเวลา, Dashboard ใต้หัวหน้า | ตรง | `DashboardPage.tsx:104`, `WhenFields.tsx:103-105`, `CandidatePage.tsx:143`, `dates.ts:68` |
| ข้อความตาม `error.code` ครบ 20 code ไม่แสดงข้อความดิบของ server | ตรง | `src/api/errors.ts:6-27, 81-86` เป็น `Record<ErrorCode, string>` ถ้าขาด code จะ compile ไม่ผ่าน |
| type มาจาก `openapi.yaml` และ CI ตรวจว่าตรงกัน | ตรง | job `frontend` ใน `.github/workflows/ci.yml` |
| ความยาวสูงสุดของช่องตรง contract | ตรง | name 100, email 254, title 200, notes / comment 5000, คำค้น 200, ผู้สัมภาษณ์ 10 |
| `/auth/me` ตอบ `user: null` | ตรง | `session.ts:25-33` |
| ไม่เก็บ token ใน JavaScript, ไม่แก้รหัสผ่าน, Login ไม่ตรวจรูปแบบรหัส | ตรง | `localStorage` ใช้กับธีมอย่างเดียว, `LoginPage.tsx:76` |
| nginx: `API_UPSTREAM`, `PORT`, ส่ง `/api`, deep link, cache | ตรง | `frontend/nginx/default.conf.template:1-39`, `frontend/Dockerfile` |

### หัวข้อ 10 และ 12

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| รอเกิน 5 วินาที หรือ 502/503/504 ที่ไม่ใช่ contract แสดงข้อความรอ | **ไม่ตรงที่หน้า Team** หน้าอื่นตรง | `src/components/useWaking.ts:5-18` และข้อ 1 |
| ลองใหม่เฉพาะ GET | ตรง | `src/api/queryClient.ts:9-26` |
| GET หลุดหลัง 5 วินาทีลองใหม่ ก่อนหน้านั้นแสดง error | ตรง | `client.ts:95-104`, `errors.ts:61-66` |
| ระบุเรื่อง server ตื่นใน README | ตรง | `README.md:6` |
| Frontend component test ครอบคลุมตามรายการ | ตรง ยกเว้นข้อ 1 | 675 tests |
| E2E 3 เส้นทาง, Recruiter ผ่านที่ 360px ด้วย | ตรง | E2E-1, E2E-2 (desktop และ phone-dark), E2E-3 |
| ทุกหน้าที่ 360 / 768 / 1280 ทั้งสองธีม | ตรง | E2E-4.1 ถึง 4.11 |
| รายงาน Excel ไฟล์เดียว มีภาพข้างแถว และรายการที่ไม่ได้ทดสอบ | ตรง | 17 เส้นทาง, 37 ขั้น, 66 การวัดผ่านหมด, 103 ภาพฝังข้างแถวของตัวเอง, 23 รายการไม่ได้ทดสอบพร้อมเหตุผล |
| รายงานตรงกับโค้ดปัจจุบัน | ตรง | รันบน `3a518d4` หลังจากนั้นเปลี่ยนเฉพาะเอกสาร |
| ไม่รัน E2E กับเว็บที่ deploy | ตรง | รายงานระบุ `http://127.0.0.1:18091` |
| mock ไม่ติด production | ตรงตามโค้ด | `src/main.tsx:11-14`, plugin ของ msw เปิดเฉพาะ mode `mock` ใน `vite.config.ts` ไม่ได้เปิด bundle จริง |
| CI: lint → typecheck → test → build → E2E | ตรง | `.github/workflows/ci.yml` job `frontend` และ `stack` |
| 12 เกณฑ์ตรวจรับ | ตรวจได้บางส่วน | ส่วน clone ใหม่, restart, เว็บที่ deploy, CI บน `main` อยู่ใน (ช) |

## (ง) SPEC เทียบโจทย์ (หน้าจอและ flow)

**ครบตามโจทย์:** เพิ่ม แก้ไข ลบ, รายการแบบแบ่งหน้า, title / description / due date / status, หน้า Login, Dashboard, Booking Form, Candidate Summary, ปุ่มและหัวข้อทุกตัวในโจทย์ ได้แก่ "Upcoming Meetings", "View Details", "Schedule a New Meeting", "Book Meeting", "Edit Meeting", "Cancel Meeting", "Add Feedback"

**ทำต่างจากโจทย์และ SPEC ให้เหตุผลแล้ว**

| โจทย์ | ที่ทำ | เหตุผลอยู่ที่ |
|---|---|---|
| Continue as Guest (optional) | ไม่รองรับ | D2 |
| Company logo | โลโก้ของแอป | D14 |
| ไม่มีช่องอีเมลผู้สมัคร | บังคับกรอก | D13 |
| ไม่มีผู้สัมภาษณ์ | เพิ่ม ไม่บังคับ | D8 |
| Meeting Info และ History เป็น section | เป็นแท็บ | 4.4 |
| Interview Notes ช่องเดียว | แยกตามผู้เขียน | 4.4 |
| แก้ status ได้ | Pending / Confirmed แก้ใน Edit ส่วน Cancelled ใช้ปุ่ม Cancel และย้อนไม่ได้ | D3 และแผนภาพหัวข้อ 3 |
| นัดข้ามวัน | ไม่ได้ | 4.3 ข้อจำกัดที่ยอมรับ |

**ต่างโดยไม่บอกเหตุผล**

- R2 ห้ามเวลาเริ่มในอดีต: ข้อ 5
- หน้า Edit เปลี่ยนผู้สมัครไม่ได้ (`docs/SPEC.md:176`): โจทย์ไม่ได้ขอให้เปลี่ยนได้ จึงเป็นข้อสังเกต ไม่นับเป็นปัญหา

ไม่พบข้อบังคับของโจทย์ส่วนหน้าจอที่ SPEC ไม่ได้ทำ

## (จ) รายละเอียดข้อที่พบ

### 🔴 1. หน้า Team ไม่แสดงข้อความรอ server ตื่น

**SPEC:** หัวข้อ 10 (`docs/SPEC.md:754`) "หากรอเกิน 5 วินาที … หน้าเว็บต้องแสดง 'Waking up the server, this can take about a minute'"

**กรณีที่พัง**
1. Recruiter เปิดหน้า Team ค้างไว้เกิน 15 นาที server หลับ
2. กลับมากด Approve, Enable หรือเปลี่ยน role
3. เห็นแค่ปุ่มหมุนราวหนึ่งนาทีโดยไม่มีคำอธิบาย
4. การโหลดรายชื่อซ้ำเมื่อกลับมาที่แท็บก็รอเงียบเช่นกัน

**หลักฐานจาก test ชั่วคราว (ให้ request ค้าง 8 วินาที)**

| กรณี | ผล |
|---|---|
| Approve | ไม่มีข้อความ |
| Enable | ไม่มีข้อความ |
| รายชื่อที่โหลดแล้ว กำลังโหลดซ้ำ | ไม่มีข้อความ |
| Disable ผ่าน dialog | มีข้อความ |
| Dashboard, Candidate Summary, My Calendar โหลดซ้ำ | มีข้อความ |

การเปลี่ยน role ไม่ได้ทดสอบแยก แต่ใช้ `send` ตัวเดียวกันและแสดงแค่ `loading` บน Select (`TeamPage.tsx:144-145`)

**สาเหตุ**
- `TeamPage.tsx` ไม่ได้ใช้ `useWaking` เลย ทั้งใน `Account` (บรรทัด 112-166) และรายชื่อ (บรรทัด 54)
- `PageStatus` แสดงเฉพาะตอนยังไม่มีข้อมูล แต่ตัวนับในเมนูโหลด `/users` ไว้ก่อนแล้ว (`src/features/team/queries.ts:27-37`)
- ถ้า Approve ได้ 502/503/504 กลับมา ข้อความจะแสดงในแถวนั้นผ่านบรรทัด 199 ส่วนที่ขาดคือช่วงที่รอเกิน 5 วินาที

**test ที่ขาด:** `tests/pages/TeamPage.test.tsx` ไม่มีข้อใดตรวจ SPEC 10

### 🟡 2. หน้า Team โหลดรายชื่อซ้ำไม่สำเร็จแล้วเงียบ

**กรณีที่พัง:** เปิด Team อยู่ สลับแท็บแล้วกลับมา `/users` ตอบ 500 หน้าจอยังเป็นรายชื่อเก่าโดยไม่บอกอะไร Recruiter อาจเห็นคนที่เพื่อนร่วมงานอนุมัติไปแล้วว่ายังรออยู่

**หลักฐาน:** test ชั่วคราวให้ `/users` ตอบ 500 ตอนโหลดซ้ำ ไม่พบปุ่ม "Try again" ส่วน Dashboard, Candidate Summary และ My Calendar มีปุ่มในกรณีเดียวกัน โค้ดอยู่ที่ `TeamPage.tsx:54` ซึ่งไม่ดู `users.error` เมื่อมีข้อมูลแล้ว

**ทำไมเป็น 🟡:** SPEC สั่งกรณีคงรายการเดิมไว้ชัดเจนเฉพาะ Dashboard (4.2) และ My Calendar (4.9) ส่วน Team มีเพียงข้อกำหนดร่วมว่าต้องมี "สถานะ error ที่กดลองใหม่ได้"

### 🟡 3. ปุ่มใน dialog ยกเลิกชิดกันที่ 360px

**กรณีที่พัง:** ที่จอ 360px "Keep Meeting" และ "Cancel Meeting" ตกเป็นสองบรรทัดโดยมีช่องว่าง 0px สองปุ่มให้ผลตรงข้ามกัน และการยกเลิกย้อนกลับไม่ได้ จึงเสี่ยงกดผิด

**หลักฐาน**
- ภาพใน `docs/e2e/e2e-report-2026-12-18-2348.xlsx` sheet Steps, E2E-2 (phone-dark) ขั้นที่ 6
- ความกว้างที่ต้องใช้ราว 298px (138 + 8 + 152) แต่มีที่ราว 296px
- `src/components/ConfirmDialog.tsx:38-53` ใช้ footer มาตรฐานของ antd ซึ่งเว้นเฉพาะแนวนอน

### 🟡 4. SPEC ยังไม่ปรับตาม My Calendar

- `docs/SPEC.md:811` (หัวข้อ 13 ข้อ 11) ยังอยู่ในแผนพัฒนาต่อ ทั้งที่ข้อความในข้อนั้นบอกให้ "ตัดออกจากรายการนี้หากพัฒนาทันในรอบนี้" และหัวข้อ 4.9 ทำเสร็จแล้ว
- `docs/SPEC.md:57` รายการส่วนที่เพิ่มจากโจทย์ไม่มีปฏิทินรายเดือน
- หัวข้ออื่นอ้างถึง "หัวข้อ 13 ข้อ 11" ที่บรรทัด 298, 604 และ 776 ถ้าตัดข้อ 11 ออกต้องแก้จุดเหล่านี้ด้วย

**กรณีที่พัง:** ผู้ประเมินอ่าน SPEC แล้วเข้าใจว่ายังไม่ได้ทำ ส่วน `README.md` หัวข้อ "What's next" ถูกต้องแล้ว

### 🟡 5. R2 ไม่มีเหตุผลประกอบ

**กรณีที่พัง:** ผู้ประเมินลองเพิ่มนัดที่ผ่านไปแล้ว เช่น บันทึกสัมภาษณ์เมื่อวาน ระบบปฏิเสธ แต่โจทย์ไม่ได้ห้ามและ SPEC ไม่อธิบาย (`docs/SPEC.md:317`) ตารางการตัดสินใจใน `README.md` ก็ไม่มีข้อนี้ โค้ดทำตาม SPEC ถูกแล้ว ขาดแค่เหตุผล

### ข้อสังเกต (ไม่นับเป็น 🔴 หรือ 🟡)

- **E2E วัด contrast:** ข้อความบนภาพหรือ gradient ถูกจดลงช่อง `unmeasured` ในรายงาน แต่ไม่ทำให้ test fail (`e2e/layout.spec.ts:98, 109-112`) และ `backgroundOf` ข้ามสีพื้นที่ไม่ใช่ `rgb()` (`e2e/support/contrast.ts:57-59`) รายงานปัจจุบันไม่มีรายการที่วัดไม่ได้
- **พฤติกรรมที่ไม่มี assertion อัตโนมัติ:** พื้นสีเทาของการ์ด History (SPEC 4.2) และลำดับปุ่มฟอร์มบนมือถือ (SPEC ไม่ได้กำหนด) ลบออกแล้ว unit test ที่เกี่ยวข้องยังผ่าน ตอนนี้ยืนยันด้วยภาพจาก E2E เท่านั้น
- **รายงาน Excel sheet Not tested:** ขนาด 44px / 16px ระบุ "Covered by: None" ทั้งที่ `tests/theme/tokens.test.ts` ตรวจค่าในธีมอยู่
- **ช่อง Interviewers ไม่มี placeholder:** wireframe มี "Add interviewer" แต่ SPEC ไม่ได้ระบุ

## (ฉ) ภาพ design ที่ไม่ตรงกับ SPEC

โค้ดยึดข้อความใน SPEC ถูกต้องทุกจุดด้านล่าง ภาพใน `docs/design/dark/` มีข้อความและการจัดวางเหมือนกัน จึงต่างแบบเดียวกัน

| ภาพ | จุดที่ไม่ตรง |
|---|---|
| `2-dashboard.svg` | timezone อยู่ข้างตัวแบ่งหน้าและไม่มี "(GMT+7)" แทนที่จะอยู่ใต้หัวหน้า, ไม่มีไอคอนปฏิทินในเมนู |
| `3-booking.svg` | ไม่มี timezone เหนือช่องเวลา, ไม่มีข้อความ "Pick someone from the list…", ไม่มีไอคอนปฏิทิน |
| `4-candidate.svg` | เป็น section แทนแท็บ (n), ไม่มี timezone, ไม่มี "Last saved", การ์ดที่ยกเลิกไม่มีบรรทัดผู้สัมภาษณ์, ไม่มีไอคอนปฏิทิน |
| `5-dialogs.svg` | dialog Cancel / Delete ไม่มีเวลานัดพร้อม "(GMT+7)", ไม่มีภาพ Reject / Disable |
| `7-team.svg` | ไม่มีไอคอนปฏิทินในเมนู |
| `8-mobile.svg` | เมนูไม่มี "My Calendar", timezone อยู่ท้าย Dashboard ไม่มี GMT และขาดในหน้า booking กับ candidate, หน้า candidate ไม่มีแท็บ |
| `9-states.svg` | ไม่มีสถานะ "Checking" |
| `0-style`, `1-login`, `6-signup`, `10-calendar` | ไม่พบจุดที่ขัดกัน (`0-style` กับ `1-login` ตรวจจากข้อความใน SVG) |

Wireframe `4-candidate.png` และ `8-mobile.png` ยังเป็น section เช่นกัน แต่ SPEC 4.4 อธิบายเหตุผลไว้แล้ว

## (ช) สิ่งที่ตรวจไม่ได้และเหตุผล

| เรื่อง | เหตุผล |
|---|---|
| build จริง, Docker image, nginx ที่รันจริง | ไม่อยู่ในคำสั่งที่อนุญาต อ่านจาก config เท่านั้น |
| E2E รอบใหม่ | ห้ามรัน ใช้ผลจากรายงาน Excel บน commit `3a518d4` |
| mock ไม่อยู่ใน bundle จริง | ไม่ได้ build ยืนยันจากเงื่อนไขในโค้ดเท่านั้น |
| เว็บที่ deploy, การตื่นของ Render, Auto-Deploy | ห้ามเรียกเว็บ พฤติกรรมตอนรอทดสอบด้วยการจำลองเวลา |
| CI บน `main` ผ่านหรือไม่, repo เป็น public หรือไม่ | ไม่ได้เปิด GitHub |
| screen reader จริง | ตรวจได้เฉพาะชื่อและ role ในโค้ดกับ test |
| Safari / iOS, Firefox, มือถือจริง | ไม่มีเครื่อง และ E2E ใช้ Chromium อย่างเดียว |
| ความสูง 44px และความกว้าง 1120px บนหน้าจอจริง | ดูจากค่าในธีม โค้ด และภาพ ไม่ได้วัดใน browser |
| timezone อื่นใน browser จริง | มีเฉพาะ unit test ของฟังก์ชันวันที่ |
| การแสดงผลใน Microsoft Excel | อ่านโครงสร้างไฟล์และภาพข้างใน ไม่ได้เปิดด้วย Excel |

## การดำเนินการ (Lead)

| ข้อ | ผล | เหตุผล |
|---|---|---|
| 🔴1 หน้า Team ไม่แสดงข้อความรอ server | แก้แล้ว | Lead ยืนยันว่า `TeamPage.tsx` ไม่ได้ใช้ `useWaking` ตอนนี้แสดงทั้งในแถวของบัญชีและเหนือรายชื่อ มี test ที่เห็น fail ก่อนแก้ |
| 🟡2 โหลดรายชื่อซ้ำไม่สำเร็จแล้วเงียบ | แก้แล้ว | เติม SPEC 4.7 ให้ชัด คงรายชื่อเดิมพร้อม "Couldn't load the team" และ "Try again" มี test ที่เห็น fail ก่อนแก้ |
| 🟡3 ปุ่มใน dialog ชิดกันที่ 360px | แก้แล้ว | ตั้งระยะห่างแนวตั้ง 8px ใน `ThemeProvider.tsx` ที่เดียว มีผลทุก dialog วัดใน browser แล้ว |
| 🟡4 SPEC ไม่ปรับตาม My Calendar | แก้แล้ว | ตัดข้อ 11 ออกจากหัวข้อ 13, แก้ 3 บรรทัดที่อ้างถึง และเพิ่มปฏิทินรายเดือนในรายการส่วนที่เพิ่มจากโจทย์ |
| 🟡5 R2 ไม่มีเหตุผล | แก้แล้ว | เพิ่มเหตุผลใน R2 และข้อจำกัดใน README |
| (ฉ) ภาพ design | แก้แล้ว | วาดใหม่จากแอปจริง 8 ไฟล์ ทั้งสองธีม รวมสถานะ Checking, dialog Reject, Disable และ Leave |
| ข้อสังเกต 4 ข้อท้าย (จ) | ไม่แก้ | ผู้ตรวจไม่นับเป็นปัญหา: รายงาน E2E ไม่มีรายการที่วัดไม่ได้, พื้นสีการ์ดและลำดับปุ่มตรวจด้วยภาพ E2E, SPEC ไม่ได้กำหนด placeholder ของ Interviewers |

การแก้ฝั่งโค้ดตรวจโดยคนนอกอีก 2 รอบ ไม่มี 🔴: `frontend/audits/audit-2026-12-19-team-wait.md` และ `-r2.md`
