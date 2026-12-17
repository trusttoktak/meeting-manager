# ผลตรวจ: image ของ frontend และ nginx

**สรุป: ไม่พบ 🔴 และไม่พบ 🟡** ทุกข้อของ spec ที่ตรวจได้ตรงทั้งหมด เหลือ 3 เรื่องที่ตรวจไม่ได้ในรอบนี้ และมีข้อสังเกต 4 ข้อที่ไม่ผิด spec

วันที่ตรวจ: 16 ธ.ค. 2026
ขอบเขต: `frontend/Dockerfile`, `frontend/.dockerignore`, `frontend/nginx/default.conf.template` และไฟล์ที่ build ใช้ ไม่รวมคุณภาพโค้ดใน `src/` และ `tests/`

วิธีตรวจ: build ด้วย `docker build --no-cache` แล้วรัน container จริงคู่กับ backend จำลองที่ตอบกลับ request ที่ได้รับ ไม่ได้ใช้ docker compose และไม่ได้ต่อกับ backend จริง

## ไล่ตาม spec

| ข้อกำหนด | ผล | หลักฐาน |
|---|---|---|
| Build image ได้ | ตรง | build แบบไม่ใช้ cache สำเร็จ ได้ image 91.4 MB |
| เปิด path ลึก ๆ ตรง ๆ แล้วไม่ 404 | ตรง | `default.conf.template:32-34` · `/candidates/123/deep/path` และ `/meetings?tab=a&q=b` ได้ 200 เป็น `index.html` |
| มี `.dockerignore` | ตรง | `.dockerignore:2-12` ตัดทุกอย่างออกก่อน แล้วเปิดเฉพาะไฟล์ที่ build ใช้ จึงไม่มี `.env`, `node_modules`, `audits/` หรือ `sessions/` เข้าไป |
| nginx ฟังที่ `PORT` ค่าเริ่มต้น 8080 | ตรง | `Dockerfile:12`, `default.conf.template:2` · ไม่ตั้งค่าได้ 8080 และตั้ง `PORT=10000` แล้วเปิดได้ที่ 10000 |
| รันด้วย user ที่ไม่ใช่ root | ตรง | `Dockerfile:9` · ใน container เป็น `uid=101(nginx)` ทั้ง master และ worker |
| ส่ง `/api/` ไปที่ `API_UPSTREAM` โดยไม่ตัด `/api` | ตรง | `default.conf.template:14-17` · `/api/v1/a%2Fb%20c/?q=%26x&d=...%2B07:00` ถึง backend ครบทุกตัวอักษร และเปลี่ยน `API_UPSTREAM` เป็น host อื่นแล้วใช้ได้ |
| ส่ง `X-Forwarded-For` และ `X-Forwarded-Proto` | ตรง | `default.conf.template:20-21` · backend ได้รับ `9.9.9.9, 172.19.0.1` และ `http` |
| ใช้กับ `TRUST_PROXY: 1` แล้วได้ IP ที่ถูกต้อง (SPEC 9) | ตรง (จากการอ่านโค้ด) | nginx ต่อ IP จริงไว้ท้ายสุด และ `backend/src/app.ts:15` เชื่อ proxy ชั้นเดียว ผู้ใช้จึงปลอม header เพื่อเลี่ยงการจำกัดจำนวนครั้งไม่ได้ |
| path อื่นที่ไม่ใช่ไฟล์ตอบ `index.html` | ตรง | `default.conf.template:32-34` · ยกเว้นไฟล์ที่ไม่มีจริงใน `/assets/` ซึ่งตอบ 404 โดยตั้งใจ (บรรทัด 24-29) และไม่กระทบหน้าของแอป |
| `index.html` ห้าม cache | ตรง | `default.conf.template:36-38` · ได้ `Cache-Control: no-store` ทั้งที่ `/`, `/index.html` และ path ลึก |
| ไฟล์ใน `assets/` cache ยาวได้ | ตรง | `default.conf.template:26-29` · ได้ `public, max-age=31536000, immutable` ส่วน 404 ไม่ติด header นี้ |
| Build ไม่อ่านไฟล์นอก `frontend/` | ตรง | build โดยใช้ `frontend/` เป็น context สำเร็จ |
| เก็บ type จาก `openapi.yaml` ไว้ใน `src/api/` | ตรง | `src/api/schema.d.ts` ตรงกับที่สร้างใหม่จาก `docs/openapi.yaml` ทุกบรรทัด |
| commit ไฟล์ type นั้นด้วย | ตรวจไม่ได้ | repo ยังไม่มี commit แต่ยืนยันแล้วว่า `.gitignore` ไม่ได้กันไฟล์นี้หรือไฟล์ของ image ไว้ |
| ค่าใน `docker-compose.yml` ตรงกับ image | ตรง | `PORT: 8080`, `API_UPSTREAM: http://backend:3000` และ port `8080:8080` ตรงกับ `Dockerfile:12-13,18` |
| `docker compose up --build` แล้วเปิด `localhost:8080` ได้ (SPEC 10) | ตรวจไม่ได้ | ขอบเขตงานนี้ห้ามใช้ docker compose |
| Browser ติดต่อ nginx จุดเดียว และ cookie ใช้ได้ (SPEC 6) | ตรง | `Set-Cookie` หลายค่า, cookie ขาเข้า, method PATCH, body และ status 409 ผ่าน nginx ครบ |
| Login ผ่าน cookie กับ backend จริง | ตรวจไม่ได้ | ทดสอบกับ backend จำลองเท่านั้น |
| Production ไม่มี mock ติดไป (`frontend/CLAUDE.md`) | ตรง | ค้น `msw` และ `mockServiceWorker` ในไฟล์ที่เสิร์ฟแล้วไม่พบ |
| ไม่มี secret ใน image | ตรง | `ENV` มีแค่ค่าตั้ง nginx และไม่พบรหัสผ่าน demo ในไฟล์ที่เสิร์ฟ |

## กรณีผิดปกติที่ลองแล้วทำงานถูก

- เปิด container โดยยังไม่มี backend: nginx เริ่มได้ หน้าเว็บเปิดได้ และ `/api/` ตอบ 502
- Backend ถูกสร้างใหม่และได้ IP ใหม่: กลับมาใช้ได้เองโดยไม่ต้อง restart nginx (เช็กครั้งเดียว 12 วินาทีหลัง backend กลับมา)
- รันบน network เริ่มต้นของ Docker ที่ไม่มี host ชื่อ `backend`: หน้าเว็บยังเปิดได้
- `docker stop` จบใน 1 วินาที
- `typecheck` และ `lint` ผ่าน, `test` ผ่าน 67 ข้อ

## ปัญหาที่พบ

- 🔴 ต้องแก้: ไม่พบ
- 🟡 ควรปรับ: ไม่พบ

## ข้อสังเกต (ไม่ผิด spec ไม่จำเป็นต้องแก้)

1. ถ้าตั้ง `API_UPSTREAM` แบบมี `/` ท้าย เช่น `http://backend:3000/` ทุก request ของ API จะไปที่ `/` ของ backend โดยไม่มีข้อความเตือน (ลองแล้วเป็นจริง) ค่าใน Compose ไม่มี `/` ท้าย และมี comment บอกไว้ที่ `default.conf.template:10`
2. `X-Forwarded-Proto` มาจากการเชื่อมต่อที่ nginx เห็นเอง ถ้าวันหนึ่งมี proxy ที่ทำ HTTPS อยู่หน้า nginx ค่านี้จะเป็น `http` เสมอ ตอนนี้ไม่กระทบ เพราะ SPEC 10 ให้ deploy หน้าเว็บด้วย Render Static Site ซึ่งไม่ใช้ image นี้
3. `/50x.html` ที่ติดมากับ image ของ nginx ยังเปิดได้ เป็นหน้า error ทั่วไป ไม่มีข้อมูลสำคัญ
4. ไม่มี test อัตโนมัติใน `frontend/tests/` ที่ตรวจ nginx หรือ image ดังนั้น test 67 ข้อที่ผ่านไม่ได้พิสูจน์ส่วนนี้ ส่วน CI ที่อ่าน (80 บรรทัดแรกของ workflow) build ทั้งระบบและเรียก `/api/health` ผ่าน nginx แต่ยังไม่เห็นขั้นที่ตรวจ path ลึกหรือ header ของ cache

ลบ container, network และ image ชื่อ `audit-fe-*` หมดแล้ว อาจเหลือ build cache ของ Docker และ image `node:24-alpine` ที่ใช้รัน backend จำลอง ไม่ได้แก้ไฟล์ใดในโปรเจกต์

---

# การแก้ไข (เขียนโดย Agent Frontend)

ไม่มีข้อที่ต้องแก้ ข้อสังเกตข้อ 4 แจ้ง Lead แล้ว เพราะ CI อยู่นอกเขตของ frontend
