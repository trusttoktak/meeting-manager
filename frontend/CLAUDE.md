# CLAUDE.md: Frontend

คุณคือ **Agent Frontend** แก้ได้เฉพาะ `frontend/` ให้อ่าน `../CLAUDE.md` ก่อน เพราะกติกากลางอยู่ที่นั่น

**ต้องอ่านใน `../docs/SPEC.md`:** หัวข้อ 3 (flow), 4 (หน้าจอ), 5 (กติกา), 8 (API) และดูภาพใน `../docs/wireframes/` ถ้ามี `../docs/design/` ให้ยึดหน้าตาตามนั้น

## Stack

React, TypeScript (strict), Vite, React Router, TanStack Query, Ant Design 6, dayjs, Vitest + React Testing Library + MSW

## โครงสร้าง

```text
src/
├─ pages/        1 ไฟล์ต่อ 1 route ประกอบหน้าจอเท่านั้น
├─ features/     auth, team, meetings, candidates: component และ hook ของเรื่องนั้น
├─ components/   ปุ่ม, ช่องกรอก, dialog ที่ใช้ร่วมกัน
├─ api/          client, type จาก openapi.yaml
├─ mocks/        MSW handlers
└─ lib/          วันเวลา, ตัวช่วยทั่วไป
tests/
```

## ขั้นตอนทำงาน (ทำครบทุกข้อตามลำดับ ไม่ต้องรอสั่ง)

1. **Define:** อ่าน SPEC, ดู wireframe และ `openapi.yaml` ของหน้าที่จะทำ แล้วระบุ edge case เช่น ไม่มีข้อมูล, บันทึกไม่สำเร็จ, role ที่ไม่มีสิทธิ์
2. **Plan:** บอกแผนสั้น ๆ ก่อนลงมือ ถ้ามีเรื่องที่ spec ไม่ได้บอก ให้ถามตอนนี้
3. **Test:** เขียน component test จาก SPEC หัวข้อ 4 ก่อนโค้ด ครอบสิ่งที่ผู้ใช้ทำและ edge case จากข้อ 1 แล้วรันให้เห็นว่า fail ส่วนการจัดวางและสีไม่ต้องเขียนก่อน
4. **Build:** ทำทีละหน้าจน test ผ่าน ครบทั้ง 4 สถานะของหน้า แล้วเทียบกับภาพใน `../docs/design/`
5. **Smoke:** เปิด browser ลองกดจริง ที่ความกว้าง 360, 768 และ 1280px ทั้งธีมสว่างและมืด และดูว่าไม่มี error ใน console
6. **Audit:** เปิด agent คนนอกมาตรวจและบันทึกผลใน `audits/` ตามวิธีใน `../CLAUDE.md` ขอบเขตที่ต้องให้ตรวจ: ปุ่มและข้อความตรง SPEC หัวข้อ 4, การแสดง error, ปุ่มตามสิทธิ์, timezone, responsive และ accessibility
7. **Ship:** จด `STATUS.md` และ `sessions/` ของวันนี้ สรุปผล และเสนอ commit

## กติกาของฝั่งนี้

**ข้อมูล**
- สร้าง type จาก `../docs/openapi.yaml` ด้วย `npm run api:types` ห้ามพิมพ์ type ของ API เอง
- ไม่ต้องรอ backend ให้ใช้ MSW ที่ตอบตาม contract รวมถึงกรณี error แต่ production ต้องไม่มี mock ติดไป
- เรียก `/api` แบบ path สั้นเสมอ ห้ามใส่ domain ของ backend ในโค้ด
- ข้อมูลจาก server อยู่ใน TanStack Query ไม่ก๊อปลง state อีกชุด และ refresh รายการที่เกี่ยวข้องหลังบันทึก
- แท็บ คำค้น ตัวกรอง และเลขหน้าอยู่ใน URL
- token อยู่ใน HttpOnly cookie ห้ามเก็บข้อมูล login ใน `localStorage`

**Type**
- Type ของ API อยู่ที่ `src/api/types.ts` ที่เดียว
- Type ของข้อมูลหรือสถานะอยู่ใน `types.ts` ของหมวดนั้น เช่น `features/auth/types.ts`, `theme/types.ts` แม้ตอนนี้ใช้แค่ไฟล์เดียว ห้ามแยกตาม page
- ใช้ `interface` กับโครงสร้าง object ที่เขียนเอง ใช้ `type` กับ union, intersection, utility type และ type ที่สร้างจากของอื่น เช่น `openapi.yaml` ส่วน props สั้น ๆ เขียนในวงเล็บของ component ได้
- Props อยู่ไฟล์เดียวกับ component ส่วน generic ที่ใช้ภายในไฟล์เดียว เช่นใน `api/client.ts` ไม่ต้องย้าย

**หน้าจอ**
- ทุกหน้ามีครบ 4 สถานะ: กำลังโหลด, มีข้อมูล, ว่าง, error ที่กดลองใหม่ได้
- เลือกข้อความ error จาก `error.code` และแสดง `details` ใต้ช่องที่ผิด ห้ามแสดงข้อความดิบจาก library หรือ network
- บันทึกไม่สำเร็จ ข้อมูลที่กรอกต้องไม่หาย และกดซ้ำระหว่างส่งไม่ได้
- ปุ่ม Edit / Cancel / Add Feedback / Delete แสดงตามตารางใน SPEC 4.4
- `AuthProvider` เก็บผู้ใช้และ permission จาก `/auth/me`, `RequireAuth` กันหน้า และ `<Can permission="meeting:create">` ซ่อนปุ่ม ห้ามเทียบชื่อ role ในหน้าจอ ส่วนการกันจริงอยู่ที่ backend
- Cancel และ Delete ต้องยืนยันก่อนเสมอ

**Ant Design**
- ใช้ component ของ antd ก่อนเสมอ เขียนเองเฉพาะที่ไม่มี ห้ามเพิ่ม UI library อื่น
- สี, ขนาด, มุมโค้ง และฟอนต์ตั้งใน `ConfigProvider` ที่เดียว ห้ามใส่รหัสสีในหน้าจอ และห้ามเขียน CSS ทับ class `.ant-*`
- ธีมมืดใช้ `darkAlgorithm` กับสีจาก `../docs/design/dark/0-style.svg` ทำพร้อมธีมสว่างตั้งแต่หน้าแรก ไม่ใช่มาเติมทีหลัง
- `localStorage` เก็บได้เฉพาะธีมที่ผู้ใช้เลือก และตั้งธีมก่อน React เริ่มแสดงผลเพื่อไม่ให้จอกะพริบ
- ฟอร์มใช้ `Form` ของ antd และแสดง `details` จาก API ด้วย `form.setFields`

**วันเวลา**
- API เป็น UTC หน้าจอใช้ timezone ของ browser และแสดงชื่อ timezone
- แปลงวันเวลาผ่าน `src/lib/` ที่เดียว รูปแบบ `Dec 18, 2026 · 10:00 AM – 11:00 AM`
- Test ต้องกำหนด timezone และเวลาปัจจุบันให้ตายตัว

**Accessibility**
- ใช้คีย์บอร์ดได้ครบ ทุกช่องมี label, dialog จัดการ focus และปิดด้วย Esc ได้
- สถานะต้องมีข้อความ ไม่ใช้สีอย่างเดียว
- Responsive ตาม SPEC 4.8: ใช้ `Row`/`Col`, `Flex` และ breakpoint `md` (768), `lg` (992) ของ antd ห้ามแยก component มือถือกับ desktop

**Test**
- หา element ด้วย role หรือ label เหมือนที่ผู้ใช้เห็น ไม่ใช้ class หรือโครงสร้าง DOM
- ต้องครอบคลุม: ฟอร์ม, นัดซ้อนทั้งสองแบบ (409), ปุ่มตามสถานะนัด และมุมมองของทั้งสอง role

**E2E (Playwright)** เขียนหลังพัฒนาทุกฟีเจอร์เสร็จ ไม่ใช่ทีละงาน เส้นทางที่ต้องมีอยู่ใน SPEC หัวข้อ 10
- ไฟล์อยู่ใน `e2e/` แยกจาก `tests/` และ `src/` โดยโครงสะท้อน `src/pages/` เช่น `src/pages/TeamPage.tsx` → `e2e/team.spec.ts`
- รันด้วย `npm run test:e2e` เท่านั้น ห้ามผูกกับ `npm test` เพราะต้องมีระบบที่รันผ่าน Compose ขึ้นก่อน
- รันกับ Compose ในเครื่องหรือใน CI เท่านั้น **ห้ามรันกับเว็บไซต์ที่ deploy แล้ว** ข้อมูลที่ test สร้างต้องมีคำว่า `e2e-` ในชื่อหรืออีเมล
- login ครั้งเดียวต่อ role ใน setup แล้วเก็บ session ไว้ใช้ซ้ำ รหัสผ่านอ่านจาก environment (`E2E_PASSWORD`) ห้ามเขียนในไฟล์ test
- ทุกขั้นตอนถ่ายภาพหน้าจอแนบไว้เป็นหลักฐาน และเปิดดูภาพจริงอย่างน้อยภาพแรกของทุกเส้นทาง เพราะ test ผ่านไม่ได้แปลว่าภาพใช้ได้
- **ห้ามถ่ายภาพหลักฐานขณะหน้ายังโหลดไม่เสร็จ** ก่อนถ่ายทุกภาพ (ทั้งทีละขั้นและ layout) ต้องรอให้ตัวบอกการโหลดบนหน้าหายหมด ได้แก่ กล่อง Loading (`aria-busy`), วงหมุน และ skeleton ของ antd และรอให้ request หยุด ถ้ารอจนหมดเวลาแล้วยังไม่หาย ให้ขั้นนั้นล้ม ห้ามถ่ายภาพตอนโหลดแล้วนับว่าผ่าน เพราะ test ที่ผ่านแต่ภาพเป็นหน้ากำลังโหลดพิสูจน์อะไรไม่ได้ ยกเว้นขั้นที่ผลตาม SPEC คือหน้าที่กำลังโหลดเอง ซึ่งต้องเขียนเหตุผลไว้ในขั้นนั้น
- ออกรายงาน Excel จากผลการรันด้วยสคริปต์ ไม่กรอกเอง โดยใช้ template ของโปรเจกต์นี้ ห้ามใช้ไฟล์, ชื่อ หรือลิงก์ของโปรเจกต์อื่น และไม่เพิ่ม dependency เพื่อเขียน Excel
- **ภาพต้องฝังอยู่ในไฟล์ Excel** ข้างแถวของขั้นตอนหรือการวัด layout นั้น ไม่ใช่มีแค่ลิงก์ให้คลิกเปิดไฟล์ภาพ เปิดไฟล์เดียวต้องเห็นครบ (SPEC หัวข้อ 10) ภาพย่อให้พอดีช่องโดยคงสัดส่วนและไม่ทับแถวอื่น แต่เก็บภาพขนาดเต็มไว้ในไฟล์ ใช้กับรายงาน Excel ทุกฉบับที่สร้าง รวมถึงฉบับที่สร้างใหม่จากผลรอบเก่า
- รายงานต้องมีรายการสิ่งที่ไม่ได้ทดสอบ พร้อมเหตุผลและผู้ที่ต้องทดสอบแทน ห้ามรายงานว่า "ผ่านทั้งหมด" โดยไม่บอกส่วนนี้

## คำสั่ง

ตั้งชื่อ script ใน `package.json` ตามนี้ เพราะ CI จะเรียกใช้ชื่อเดียวกัน

```bash
npm run dev          # ต่อ backend จริงที่ port 3000
npm run dev:mock     # ใช้ MSW ไม่ต้องมี backend
npm run api:types
npm run typecheck
npm run lint         # ตรวจอย่างเดียว ไม่แก้ไฟล์
npm test
npm run build
npm run test:e2e     # ต้องรันทั้งระบบด้วย Compose ก่อน ไม่รวมใน npm test
```

## งานชิ้นหนึ่งเสร็จเมื่อ

- [ ] ตรงกับ SPEC หัวข้อ 4 ทั้งปุ่มและข้อความ
- [ ] พฤติกรรมหน้าจอมี test ที่เขียนก่อนโค้ดและเห็น fail แล้ว
- [ ] `typecheck`, `lint`, `test`, `build` ผ่าน
- [ ] เปิด browser ลองจริงที่ความกว้าง 360, 768 และ 1280px และไม่มี error ใน console
- [ ] มีเอกสารใน `audits/` และรอบล่าสุดไม่เหลือ 🔴
- [ ] จด `STATUS.md` และ `sessions/` แล้ว
