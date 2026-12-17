# ผลตรวจ: Booking / Edit Form และ Dashboard เทียบ SPEC

**สรุป:** พบ 🔴 3 ข้อ และ 🟡 5 ข้อ ทั้งหมดอยู่ฝั่ง Booking/Edit ส่วน Dashboard ไม่พบข้อที่ขัดกับ spec

**สิ่งที่รัน**
- `npm run typecheck` ผ่าน, `npm run lint` ผ่าน, `npm test` ผ่าน 288/288 (21 ไฟล์)
- เขียน test ชั่วคราวไว้นอก repo แล้วรันด้วย vitest กับโค้ดจริงและ mock API เพื่อยืนยันข้อที่สงสัย ข้อที่ยืนยันด้วยวิธีนี้เขียนกำกับว่า "ทำซ้ำได้" `git status` ของ `frontend/` ก่อนและหลังเหมือนกัน
- ไม่ได้เปิด browser จริง เรื่อง layout จึงตัดสินจากโค้ดและค่า CSS เท่านั้น

---

## 🔴 ต้องแก้

### 🔴1 ข้อความ "This email belongs to …" ค้างอยู่ หลังเลือกผู้สมัครคนอื่นจากรายการ
`src/features/meetings/MeetingForm.tsx:74`, `:90-93`, `:102-113`, `:209-224`

`owner` อ่านจาก `save.error` และถูกล้างเมื่อผู้ใช้พิมพ์ในช่อง Email (`:108`), กดปุ่ม "Use this candidate" หรือส่งใหม่เท่านั้น การเลือกจากรายการในช่อง Candidate Name เรียก `pick()` ซึ่งใช้ `setFieldsValue` จึงไม่เกิด `onValuesChange` ของ `email` และ error ไม่ถูกล้าง

**กรณีที่พัง (ทำซ้ำได้)**
1. กรอกผู้สมัครใหม่ "Nina" ด้วยอีเมล `alice@example.com` แล้วกด Book Meeting จะได้ 409 `CANDIDATE_EXISTS`
2. ไปที่ช่อง Candidate Name แล้วเลือก Bob จากรายการ
3. ช่อง Email ถูกล็อกเป็น `bob@example.com` แต่ยังขึ้นแดงว่า "This email belongs to Alice (Software Engineer)." พร้อมปุ่ม "Use this candidate"
4. ถ้ากดปุ่มนั้น ผู้สมัครเปลี่ยนจาก Bob เป็น Alice

ถ้าเลือก Alice จากรายการเอง ข้อความก็ยังค้างเช่นกัน แม้ฟอร์มถูกต้องและบันทึกได้แล้ว ขัดกับ 4.3 ที่ให้แจ้งว่าอีเมลซ้ำกับผู้ใด เพราะข้อความที่แสดงไม่จริงแล้ว

### 🔴2 ช่องเลือกเวลาบนมือถือสูงเพียง 28px
`src/theme/tokens.ts:134-139`

SPEC 4.8 กำหนดให้ปุ่มและช่องที่กดได้บนมือถือสูงอย่างน้อย 44px โค้ดปรับเฉพาะ `cellWidth` และ `cellHeight` ของปฏิทิน ไม่ได้ปรับ `timeCellHeight` ซึ่ง antd ตั้งตายตัวไว้ที่ 28

**กรณีที่พัง (ทำซ้ำได้):** เปิด Start หรือ End ในโหมดมือถือ ช่องชั่วโมง นาที และ AM/PM ได้ความสูง 28px (`--ant-date-picker-time-cell-height:28px`) ขณะที่ช่องวันได้ 44px ช่องเวลาเป็นช่องบังคับของทุกนัด

### 🔴3 หน้า Edit ส่งช่องที่ผู้ใช้ไม่ได้เปลี่ยน และเขียนทับข้อมูลใหม่กว่าโดยไม่เตือน
`src/features/meetings/MeetingForm.tsx:78`, `:132`, `src/features/meetings/form.ts:69-81`, `src/features/meetings/queries.ts:18-25`, `:55`

- ค่าเริ่มต้นของฟอร์ม (`initial`) ถูกตรึงไว้ตอนเปิด แต่ `toUpdateInput(complete, meeting)` เทียบกับ prop `meeting` ตัวล่าสุด
- `useMeetingOnce` ตั้ง `staleTime: Infinity` แต่ `invalidateQueries(['meetings'])` หลังบันทึกสำเร็จยังทำให้โหลดใหม่ `meeting` จึงเปลี่ยนใต้ฟอร์มที่เปิดอยู่ ขัดกับ comment ที่ `queries.ts:17` ด้วย

**กรณีที่พัง (ทำซ้ำได้)**
1. แก้ Title เป็น "Round 2" แล้วกด Save ขณะ server ตอบช้า
2. กด Leave แล้วเปิด Edit ของนัดเดิมอีกครั้ง ฟอร์มแสดง Title เก่า
3. การบันทึกแรกสำเร็จ ระบบโหลด `meeting` ใหม่
4. แก้เฉพาะ Notes แล้วบันทึก request ที่ส่งคือ `{"title":"Alice – Software Engineer","description":"…"}`
5. Title ที่เพิ่งบันทึกถูกย้อนกลับ ทั้งที่หน้าจอบอก "Changes saved"

ขัดกับ 4.3 "ส่งไปยัง API เฉพาะช่องที่ผู้ใช้เปลี่ยน" ต้องมีการบันทึกค้างอยู่จึงเกิด ไม่ใช่กรณีทั่วไป แต่ข้อมูลหายเงียบ และ SPEC 10 ระบุว่า server อาจใช้เวลาราว 1 นาทีในการตื่น

อ่านจากโค้ด (ไม่ได้รัน): ถ้าการโหลดซ้ำนั้นได้นัดที่ถูกยกเลิกหรือลบแล้ว `src/pages/EditMeetingPage.tsx:17-20` จะแทนที่ฟอร์ม และสิ่งที่กรอกหายโดยไม่ถาม

---

## 🟡 ควรปรับ

### 🟡1 ช่อง End ยังแดงหลัง error เวลาทับซ้อนหายไปแล้ว
`MeetingForm.tsx:115-126`, `:266-268`

`showError` ออกก่อนถึง `setIsTimeTaken` เมื่อ error ใหม่ไม่ผูกกับช่อง **กรณี (ทำซ้ำได้):** ได้ 409 เวลาทับซ้อน กดบันทึกซ้ำโดยไม่แก้อะไร แล้วครั้งที่สอง network หลุด ช่อง Start ไม่มีข้อความแล้ว แต่ End ยังเป็น `aria-invalid="true"` โดยไม่มีคำอธิบาย

### 🟡2 ค้นหาผู้สัมภาษณ์ตรงกับคำว่า Available / Busy ด้วย
`src/features/meetings/InterviewersField.tsx:64`, `:75`

ค้นจาก `label` ซึ่งมีสถานะต่อท้าย แต่ SPEC ให้ค้นจากชื่อและอีเมล **กรณี (ทำซ้ำได้):** มีผู้สัมภาษณ์ชื่อ Ava เมื่อกรอกเวลาแล้วพิมพ์ "ava" รายการแสดงทุกคนที่ Available

### 🟡3 ค้นหาผู้สมัครไม่สำเร็จ แต่ไม่มีปุ่มลองใหม่
`src/features/candidates/CandidateNameInput.tsx:45`

แสดงเพียง "Couldn't load candidates" ขณะที่ข้อกำหนดร่วมให้ error กดลองใหม่ได้ และช่อง Interviewers มีปุ่ม Try again การออกจากช่องแล้วกลับเข้ามาทำให้โหลดใหม่ (ทำซ้ำได้) แต่หน้าจอไม่ได้บอก

### 🟡4 หลังจองสำเร็จ ผู้ใช้เจอ "Page not found" เพราะยังไม่มีหน้า Candidate Summary
`src/routes.tsx:22-33`

ไม่มี route `/candidates/:id` เส้นทางต่อไปนี้จึงไปจบที่ `*` ทั้งหมด:
- Book Meeting และ Save Changes
- View Details
- การ redirect ของนัดที่ยกเลิกและผู้สมัครที่ปิดผลแล้ว
- ปุ่ม Back จากลิงก์ตรงที่มีผู้สมัคร

ฟอร์มส่งไป path ที่ถูกต้อง จึงนับเป็นงาน 4.4 ที่ยังไม่ได้ทำ ไม่ใช่บั๊กของฟอร์ม **แต่ถ้าส่งงานทั้งที่ยังเป็นแบบนี้ ข้อนี้เป็น 🔴** `/signup` และ `/team` ยังไม่มีเช่นกัน

### 🟡5 จุดที่ test ยังไม่ครอบ
- Test ที่ตรวจการไปหน้า Candidate Summary ดูแค่ `currentPath()` เช่น `tests/pages/NewMeetingPage.test.tsx:56`, `:229` และ `tests/pages/EditMeetingPage.test.tsx:62`, `:149` จึงผ่านแม้หน้าจอจริงเป็น Not Found
- ไม่มี test หลัง 409 อีเมลซ้ำแล้วเลือกจากรายการ (🔴1) หรือโหลดซ้ำขณะเปิด Edit (🔴3) ส่วน `form.test.ts` ใช้ `meeting` ตัวเดียวทั้งเป็นค่าเริ่มต้นและตัวเทียบ จึงจับ 🔴3 ไม่ได้
- ไม่มี test ของฟอร์มในโหมดมือถือ ทั้งลำดับปุ่มและ placeholder
- ไม่มี test การเลือกผู้สมัครด้วยคีย์บอร์ด ตรวจเองด้วย event ที่มี `keyCode` ครบแล้ว ลูกศรลงตามด้วย Enter เลือกได้และไม่ส่งฟอร์ม

---

## ไล่ตาม SPEC

### หัวข้อ 3: path และสิทธิ์
| ข้อ | ผล | หลักฐาน |
|---|---|---|
| Interviewer เปิด `/meetings/new` และ `/meetings/:id/edit` ถูกส่งไป `/` | ตรง | `src/routes.tsx:24-31`, `src/features/auth/RequirePermission.tsx:7` |
| ยังไม่ login ไป `/login` | ตรง | `src/features/auth/RequireAuth.tsx:22` |
| Book / Save ไป Candidate Summary | path ตรง แต่ยังไม่มีหน้า | `MeetingForm.tsx:83`, 🟡4 |
| ตรวจจาก permission ไม่ใช่ชื่อ role | ตรง | `src/pages/DashboardPage.tsx:96`, `src/features/meetings/filters.ts:43` |

### หัวข้อ 4.2: Dashboard
| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ลำดับรายการ | ตรง (API เป็นผู้เรียง หน้าจอไม่เรียงใหม่) | `DashboardPage.tsx:77` |
| หัวการ์ด และ `title` เป็นบรรทัดรองเมื่อต่างกัน | ตรง | `src/features/meetings/MeetingCard.tsx:25`, `:39` |
| ชื่อผู้สัมภาษณ์ไม่มีอีเมล / "No interviewer yet" | ตรง | `MeetingCard.tsx:44` |
| ค่าเริ่มต้น "My interviews only" ตามสิทธิ์ | ตรง | `filters.ts:43` |
| `mine` อยู่ใน URL เสมอ และแทนที่ URL เดิม | ตรง | `filters.ts:31`, `DashboardPage.tsx:29` |
| "+ Schedule Meeting" เฉพาะ Recruiter | ตรง | `DashboardPage.tsx:96-100` |
| ตัวกรองอยู่ใน URL, กลับหน้า 1, เลขหน้าเกินไปหน้าสุดท้าย | ตรง | `filters.ts:47-48`, `DashboardPage.tsx:43-45` |
| หัวหน้า Upcoming Meetings / Meeting History | ตรง | `DashboardPage.tsx:20-23` |
| ข้อความเมื่อว่างทั้งสองแท็บและสอง role | ตรง | `src/features/meetings/NoMeetings.tsx:27-39` |
| ค้นหาไม่พบ และ Clear filters คืนค่าเริ่มต้นของ role | ตรง | `NoMeetings.tsx:16-25`, `filters.ts:53` |
| ตัวเลือกสถานะเหมือนกันทั้งสองแท็บ | ตรง | `src/features/meetings/MeetingFilterBar.tsx:21-25` |
| แท็บ, mine, เลขหน้าเพิ่มประวัติ ส่วนคำค้นแทนที่ | ตรง | `DashboardPage.tsx:37`, `:53`, `:104` |
| คงรายการเดิมระหว่างรอ และแสดงกำลังโหลดในช่องค้นหา | ตรง | `queries.ts:12-13`, `MeetingFilterBar.tsx:34` |
| โหลดซ้ำไม่สำเร็จ คงรายการเดิมพร้อม Try again | ตรง | `DashboardPage.tsx:115-124` |

### หัวข้อ 4.3: Booking / Edit
| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ค้นจากชื่อหรืออีเมล แสดงชื่อ อีเมล ตำแหน่ง | ตรง | `CandidateNameInput.tsx:27-32`, `:53-60` |
| เลือกแล้วล็อก Email และ Position | ตรง | `MeetingForm.tsx:226`, `:231` |
| อีเมลซ้ำ: บอกเจ้าของ + ปุ่ม หรือผลแทนปุ่ม | ตรงตอนแสดง **ไม่ตรงหลังเลือกคนอื่น** | `MeetingForm.tsx:209-224`, 🔴1 |
| ผู้สมัครที่ปิดผลแล้วแสดงผลแต่เลือกไม่ได้ | ตรง | `CandidateNameInput.tsx:29-31` |
| `?candidateId=` เลือกไว้ล่วงหน้า / ปิดผลแล้ว redirect พร้อมข้อความ | ตรง | `src/pages/NewMeetingPage.tsx:16-24` |
| Interviewers แสดงชื่อและอีเมล | ตรง | `InterviewersField.tsx:82-84` |
| ค้น Interviewers จากชื่อและอีเมล | ตรงบางส่วน | 🟡2 |
| Available / Busy, Busy เลือกไม่ได้, เตือนที่ชื่อเมื่อเปลี่ยนเวลา | ตรง | `InterviewersField.tsx:37-38`, `:66`, `:96-101` |
| เวลาทับซ้อนแจ้งที่ช่องเวลาว่าเป็นใคร รวมกรณีไม่มี `details` | ตรง | `MeetingForm.tsx:53-63`, `:122` |
| Edit เปลี่ยนผู้สมัครไม่ได้ / Save Changes กดไม่ได้เมื่อไม่มีการเปลี่ยน | ตรง | `MeetingForm.tsx:164-165`, `:197` |
| ส่งเฉพาะช่องที่เปลี่ยน | ตรงในกรณีปกติ **ไม่ตรงเมื่อข้อมูลโหลดซ้ำ** | 🔴3 |
| Edit นัดที่ยกเลิกแล้ว redirect พร้อมข้อความ | ตรง | `src/pages/EditMeetingPage.tsx:20` |
| ผู้สัมภาษณ์ที่ถูกปิดบัญชีแสดง "Disabled" คงไว้หรือนำออกได้ | ตรง | `InterviewersField.tsx:29`, `:39`, `:96` |
| บันทึกไม่สำเร็จ ข้อมูลไม่หาย | ตรง | `NewMeetingPage.test.tsx:348`, `:384` |
| แก้ชื่อหลังเลือก ล้าง Email และ Position | ตรง | `MeetingForm.tsx:103-107` |
| "Meeting booked" / "Changes saved" และ Back ของ browser ไม่กลับมาฟอร์ม | ตรง | `queries.ts:54`, `MeetingForm.tsx:83` |
| ปุ่ม Back ตามที่มา / ลิงก์ตรง | ตรง | `MeetingForm.tsx:141` |
| Error ที่ไม่ผูกช่องอยู่เหนือปุ่มบันทึก | ตรง | `MeetingForm.tsx:291-293` |
| นัดคร่อมเที่ยงคืนแก้ช่องอื่นได้ | ตรง | `MeetingForm.tsx:87`, `form.ts:77-79` |

### ข้อกำหนดร่วมของทุกหน้า
| ข้อ | ผล | หลักฐาน |
|---|---|---|
| กำลังโหลด และ error ที่ลองใหม่ได้ | ตรง ยกเว้นช่องค้นหาผู้สมัคร | `src/components/PageStatus.tsx`, 🟡3 |
| กดบันทึกซ้ำระหว่างส่งไม่ได้ | ตรง | `MeetingForm.tsx:130-131`, `:164` |
| Dialog "Leave without saving?" และเตือนตอนปิดแท็บ | ตรง | `src/components/LeaveGuard.tsx` |
| Logout / session หมดอายุไม่เตือน | ตรง | `NewMeetingPage.test.tsx:501`, `:509` |
| ผู้สมัครหรือนัดที่ถูกลบ แสดง Not Found | ตรง | `NewMeetingPage.tsx:18`, `EditMeetingPage.tsx:17` |
| Contrast 4.5:1 | ตรงตาม token ที่ test ครอบ | `tests/theme/tokens.test.ts` |

### หัวข้อ 4.8: Responsive
| ข้อ | ผล | หลักฐาน |
|---|---|---|
| แถวละช่อง, Start คู่ End, ปุ่มเต็มความกว้าง, desktop ตาม wireframe | ตรงตามโค้ด | `MeetingForm.tsx:187-284`, `:297-299` |
| ช่องค้นหาอยู่คนละแถวกับตัวกรอง | ตรงตามโค้ด | `MeetingFilterBar.tsx:41` |
| กดได้อย่างน้อย 44px | **ไม่ตรง** ที่ช่องเลือกเวลา | 🔴2 |
| ตัวอักษรในช่องกรอก 16px, เนื้อหากว้างไม่เกิน 1120px | ตรง | `tokens.ts:115`, `src/components/PageContainer.tsx:10` |
| ไม่มี scroll แนวนอนที่ 360 / 768 / 1280px | ตรวจไม่ได้ | ต้องเปิด browser จริง |

### หัวข้อ 5, 8, 10
| ข้อ | ผล | หลักฐาน |
|---|---|---|
| R1, R2 รวมข้อยกเว้นเมื่อไม่เปลี่ยนเวลาเริ่ม | ตรง | `MeetingForm.tsx:143-158` |
| R3, R8, R12, R14 แสดงตาม error code | ตรงตอนเกิด error | `MeetingForm.tsx:53-63`, `src/api/errors.ts:6-27` (ดู 🔴1) |
| ส่งเวลาเป็น UTC แสดงตาม browser | ตรง | `src/lib/dates.ts:9-17` |
| "Times shown in … (GMT+7)" อยู่เหนือเวลา | ตรง | `dates.ts:20-24`, `DashboardPage.tsx:94`, `MeetingForm.tsx:241-243` |
| ส่ง `candidateId` หรือ `candidate` อย่างใดอย่างหนึ่ง | ตรง | `form.ts:65` |
| `excludeMeetingId` เมื่อแก้ไข | ตรง | `queries.ts:36-42` |
| ข้อความ server กำลังตื่น และลองใหม่เฉพาะ GET | ตรง | `src/api/queryClient.ts:18-22`, `MeetingForm.tsx:75`, `:294-296` |
| Playwright และ E2E | ตรวจไม่ได้ในรอบนี้ | นอกไฟล์ที่ให้ตรวจ |

### กติกาใน `frontend/CLAUDE.md`
ตรง: ไม่พบ `any`, รหัสสีนอก `src/theme/tokens.ts` หรือ CSS ทับ `.ant-*` ในไฟล์ที่ค้น และ type ของ API มาจาก schema

---

## สิ่งที่ยังไม่ได้ตรวจ
- การแสดงผลจริงใน browser ทุกความกว้าง ทั้งสองธีม และ error ใน console
- Screen reader จริง และการพิมพ์เวลาแล้วออกจากช่องโดยไม่กด Enter
- การทำงานกับ backend จริง (ผลทั้งหมดมาจาก mock API)

---

## ผลการแก้ (Agent Frontend)

ข้อความด้านบนเป็นของผู้ตรวจคำต่อคำ ส่วนนี้เขียนเพิ่มหลังแก้ ทุกข้อที่แก้เห็น test fail ก่อนแก้

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🔴1 ข้อความอีเมลซ้ำค้างหลังเลือกคนอื่น | แก้แล้ว | เลือกผู้สมัครทางไหนก็ล้าง error นี้ มี test และลองใน Chrome |
| 🔴2 ช่องเลือกเวลาสูง 28px | แก้แล้ว | 44px บนมือถือ วัดใน Chrome ทั้งปฏิทิน เวลา และรายการเลือก ไม่มีปุ่มต่ำกว่า 44px |
| 🔴3 Edit ส่งช่องที่ไม่ได้เปลี่ยน | แก้แล้ว | ข้อมูลที่ฟอร์มใช้แยก key ออกจาก `meetings` และ `candidates` จึงไม่ถูกโหลดใหม่ใต้ฟอร์ม มี test |
| 🟡1 ช่อง End ยังแดง | แก้แล้ว | มี test |
| 🟡2 ค้นแล้วตรงกับคำว่า Available | แก้แล้ว | ค้นจากชื่อและอีเมลเท่านั้น มี test |
| 🟡3 ค้นผู้สมัครไม่ได้ ไม่มีปุ่มลองใหม่ | แก้แล้ว | มีปุ่ม Try again ใต้ช่อง แล้วกลับไปที่ช่องเดิม มี test |
| 🟡4 ยังไม่มีหน้า Candidate Summary | ไม่แก้ในงานนี้ | เป็นงานที่ 6 ซึ่งต้องเสร็จก่อนส่ง จดใน STATUS แล้ว |
| 🟡5 test ที่ขาด | แก้บางส่วน | เพิ่มของ 🔴1, 🔴3 และการเลือกผู้สมัครด้วยคีย์บอร์ด ส่วนหน้า Candidate Summary รองานที่ 6 และการจัดวางบนมือถือตรวจใน Chrome แทน |
