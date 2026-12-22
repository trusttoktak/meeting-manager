# Audit 2026-12-22: compose healthcheck ของ frontend

- **ชั้น:** 2 (Lead · ไฟล์ของ Lead)
- **ที่ตรวจ:** `git diff -- docker-compose.yml` ที่ยังไม่ commit ซึ่งเพิ่ม `healthcheck` ให้ service `frontend`
- **ทำไม:** CI run 50956165201 attempt 3 ล้มที่ขั้น "Check the API, deep links and caching through nginx" ด้วย `curl: (56) Recv failure: Connection reset by peer` ที่ 03:22:34.63 ซึ่งเป็นเวลาเดียวกับที่ nginx เพิ่งเริ่ม worker เพราะ `frontend` ไม่มี healthcheck ทำให้ `docker compose up --wait` จบทันทีที่ container เริ่ม
- **ผู้ตรวจ:** subagent ใหม่ 1 ตัว (ไม่ใช่ fork) ใช้ prompt ตาม `CLAUDE.md`
- **รอบ:** 1

## ผลของผู้ตรวจ (คำต่อคำ)

ผลตรวจ `docker-compose.yml` (diff ที่ยังไม่ commit เพิ่ม `healthcheck` ให้ service `frontend`): **ไม่พบ 🔴** มี 🟡 1 ข้อ

## วิธีตรวจ
- อ่าน `git diff -- docker-compose.yml`, `docs/SPEC.md` หัวข้อ 6 กับ 10, `README.md` ส่วน "Run it locally", `.github/workflows/ci.yml`, `frontend/Dockerfile` และ `frontend/nginx/default.conf.template`
- รัน `docker compose config` ไม่มี error
- ลองคำสั่ง healthcheck จริงใน container ทิ้งได้ ใช้ image `meeting-manager-frontend:latest` ที่มีอยู่ในเครื่อง image นี้ build วันที่ 18 ธ.ค. หลัง commit ล่าสุดของ `frontend/Dockerfile` และ template (17 ธ.ค.) ทำสองแบบ:
  - `docker run --rm` ครั้งเดียว
  - `docker compose up --detach --wait` แยก project ชื่อ `audit-hc-probe` ไม่เปิดพอร์ตออกนอก container แล้ว `down` ลบ container กับ network ทิ้ง
- ไม่ได้แก้ไฟล์ใน repo และไม่ได้แตะ stack `meeting-manager` (ตอนนี้มี `meeting-manager-db-1` รันอยู่)

## SPEC ทีละข้อ

**หัวข้อ 6 สถาปัตยกรรม**

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| Browser → nginx (frontend) → `/api` → backend → PostgreSQL | ตรง | diff ไม่ได้เปลี่ยนโครงนี้ · `docker-compose.yml:44-53` (`API_UPSTREAM: http://backend:3000`) · `frontend/nginx/default.conf.template:16-22` |
| Browser ติดต่อ nginx จุดเดียว ไม่ต้องตั้ง CORS | ตรง | ออกนอกเครื่องได้แค่ `8080:8080` ของ frontend (`docker-compose.yml:49-50`) ส่วน db เปิดที่ `127.0.0.1:5433` เท่านั้น (`docker-compose.yml:12-13`) |
| PostgreSQL 18 รุ่นเดียวกันใน Compose, CI และ Neon | Compose กับ CI ตรง · Neon ตรวจไม่ได้ | `docker-compose.yml:7` · `.github/workflows/ci.yml:24` |
| `docker-compose.yml` อยู่ที่ root | ตรง | — |

**หัวข้อ 10 CI และ deploy**

| ข้อ | ผล | หลักฐาน |
|---|---|---|
| ในเครื่อง `docker compose up --build` แล้วเปิด `http://localhost:8080` | ตรง | `README.md:24-28` ตรงกับ `docker-compose.yml:1,49-50` healthcheck ไม่ได้บล็อกการรันแบบ foreground (ไม่มี service ไหนรอ frontend) ส่วน migration กับ seed อัตโนมัติไม่ได้อยู่ใน diff นี้ ตรวจไม่ได้รอบนี้เพราะไม่ได้เปิด stack จริง |
| CI ลำดับ lint → typecheck → test → build Docker image → E2E | ตรง | `ci.yml:44-48`, `ci.yml:63-69`, `ci.yml:87`, `ci.yml:104-106` |
| `--wait` ใน `ci.yml:87` รอจน frontend พร้อมใช้ก่อนจบ | ตรง | probe แสดง `Container ... Waiting` → `Healthy` → `up rc=0` และ `docker inspect` เห็น test เป็น `wget -q --spider http://127.0.0.1:${PORT}/ \|\| exit 1` แปลว่า `$$` ถูกแปลงเป็น `$` แล้ว (`docker compose config` ยังพิมพ์ `$$` ซึ่งเป็นปกติของคำสั่งนี้) health แรกผ่านประมาณ 4 วินาทีหลัง container เริ่ม ก่อน nginx ฟังพอร์ต wget ได้ `Connection refused` rc=1 ส่วน path 404 ได้ rc=1 แปลว่า check นี้ fail ได้จริง ไม่ได้ผ่านทุกกรณี |
| E2E รันกับ Compose เท่านั้น | ไม่เกี่ยวกับ diff | — |
| CD บน Render | ไม่กระทบ / ตรวจไม่ได้ | Render ใช้ Static Site สำหรับ frontend จึงไม่ใช้ compose นี้ |
| diff นี้ทำให้ job `stack` บน GitHub ผ่าน | **ตรวจไม่ได้** | ยังไม่มี CI run ของ diff นี้ และไม่ได้รัน stack เต็มด้วย `--build` เพราะชนพอร์ต 8080 กับ stack ที่มีอยู่ และเกินขอบเขต "คำสั่งอ่าน" |

ข้อสังเกตที่ไม่ใช่ปัญหา:
- ใช้ `127.0.0.1` ถูกแล้ว ผมลอง `http://localhost:${PORT}/` ในภาพเดียวกัน ได้ `Connection refused` rc=1 เพราะ `listen ${PORT};` (`frontend/nginx/default.conf.template:2`) ฟังแค่ IPv4 แต่ busybox wget ไป `::1` ก่อน
- ใช้ `${PORT}` จาก env ของ container ทำให้ check ตาม `listen` ของ nginx เสมอ (`frontend/Dockerfile:12`, `docker-compose.yml:47`)
- `wget` ใน image เป็น busybox (`/usr/bin/wget -> /bin/busybox`) มาจาก base `nginxinc/nginx-unprivileged:stable-alpine` (`frontend/Dockerfile:9`) ใช้ได้ตอนนี้

## ปัญหา

### 🟡 1. healthcheck เขียน access log ทุก 2 วินาทีไปตลอด
- **อยู่ที่:** `docker-compose.yml:57` (`interval: 2s`) และไม่มี `start_period` หรือ `start_interval`
- **หลักฐาน:** `interval` ใช้ตลอดอายุ container ไม่ใช่แค่ตอนเริ่ม ใน probe 12 วินาที `docker compose logs` มีบรรทัด `127.0.0.1 - - [...] "GET / HTTP/1.1" 200 1379 "-" "Wget" "-"` 6 บรรทัด และ backend ไม่ log request (`backend/src` ไม่มี pino-http) ก่อนแก้หน้าจอจึงเงียบหลังเริ่มระบบ
- **กรณีที่ทำให้พัง:**
  - คนตรวจที่รัน `docker compose up --build` แบบ foreground ตาม `README.md:25` จะเห็นบรรทัด Wget ขึ้นทุก 2 วินาทีไม่หยุด (ประมาณ 1,800 บรรทัดต่อชั่วโมง) ดูเหมือนระบบมีอะไรวนอยู่ และกลบ log จริงของ backend
  - ใน CI ขั้น "Show container logs" (`ci.yml:114-116`) ที่มีไว้หาสาเหตุเวลา fail จะมีบรรทัดเหล่านี้แทรกเป็นร้อยบรรทัดตามเวลาที่ E2E รัน ทำให้หา error จริงยากขึ้น
- **ทางแก้ที่ลองแล้วใน container ทิ้งได้:**
  - แก้ใน compose อย่างเดียว ใช้ `interval: 30s`, `timeout: 3s`, `retries: 3`, `start_period: 40s`, `start_interval: 1s` แล้ว `up --wait` จบที่ `Healthy` ภายในประมาณ 1.3 วินาที หลังจากนั้นมี log แค่ 1 บรรทัดต่อ 30 วินาที ต้องใช้ Docker Engine 25 ขึ้นไป (API 1.44) ในเครื่องนี้เป็น 27.5 ส่วน runner ของ GitHub ไม่ได้ตรวจ
  - อีกทางคือปิด access log ของ request นี้ใน nginx แต่เป็นไฟล์ใน `frontend/` ซึ่งเป็นงานของ Agent Frontend

## Test
diff นี้เป็น config จึงไม่มี test ใหม่ และใน repo ไม่มี test ที่ตรวจ healthcheck ของ compose สิ่งที่พิสูจน์ได้ตอนนี้คือ probe ข้างบน ส่วน CI run จริงของ diff นี้ยังไม่มี

## สิ่งที่สร้างระหว่างตรวจ
มีไฟล์ compose ชั่วคราวหนึ่งไฟล์ใน scratchpad ของ session นี้ อยู่นอก repo ส่วน container และ network ชื่อ `audit-hc-probe` ลบหมดแล้ว (`docker compose down` ตอบ Removed)

## Lead: แก้แล้ว / ไม่แก้

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 log ทุก 2 วินาที | แก้แล้ว | ใช้ค่าที่ผู้ตรวจลองไว้ เปลี่ยนแค่ `start_period` เป็น 60s เพื่อเผื่อเครื่องช้า: `start_period: 60s`, `start_interval: 1s`, `interval: 30s`, `timeout: 3s`, `retries: 3` และเพิ่ม comment ว่าทำไม ส่วนการปิด access log ใน nginx ไม่ทำ เพราะเป็นไฟล์ของ frontend และแก้ใน compose ได้แล้ว |
| ตรวจไม่ได้: job `stack` บน GitHub | รอ CI | จะเห็นผลใน CI run ของ push ถัดไป และใน E2E ที่ Lead รันจาก clone ก่อน push ซึ่งใช้ `docker compose up --wait` แบบเดียวกัน |
| Docker Engine 25+ สำหรับ `start_interval` บน runner | รอ CI | ถ้า runner รุ่นเก่ากว่า จะเห็นได้ใน CI: ขั้น `docker compose up` ล้ม หรือ engine ข้าม `start_interval` ซึ่งทำให้ check แรกเลื่อนไปที่ 30 วินาที ยังอยู่ใน `--wait-timeout 180` และยังรอจน nginx ตอบเหมือนเดิม |
