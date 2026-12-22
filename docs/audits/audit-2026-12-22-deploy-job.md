# Audit 2026-12-22: job deploy ใน CI ผ่าน Render Deploy Hook

- **ชั้น:** 2 (Lead · ไฟล์ของ Lead)
- **ที่ตรวจ:** `git diff -- .github/workflows/ci.yml README.md docs/SPEC.md` ที่ยังไม่ commit ซึ่งเพิ่ม job `deploy` ท้าย CI และแก้คำอธิบาย CD
- **ทำไม:** Render ไม่เริ่ม deploy เองตั้งแต่ 19 ธ.ค. แม้ตั้ง Auto-Deploy เป็น "After CI Checks Pass" และ CI ผ่าน (Events ของ static site ไม่มีรายการหลัง `a3951b7` ซึ่งกดเอง) ผู้ใช้เลือกให้ CI เรียก Deploy Hook เอง แล้วปิด Auto-Deploy
- **ผู้ตรวจ:** subagent ใหม่ 1 ตัว (ไม่ใช่ fork) ใช้ prompt ตาม `CLAUDE.md`
- **รอบ:** 1

## ผลของผู้ตรวจ (คำต่อคำ)

# ผลตรวจ: CD ผ่าน Render Deploy Hook (`.github/workflows/ci.yml`, `README.md`, `docs/SPEC.md`)

**สรุป:** ไม่พบ 🔴 · มี 🟡 5 ข้อ

## สิ่งที่รันจริง
- Parse `.github/workflows/ci.yml` ด้วย js-yaml (ใน `frontend/node_modules`) ได้ jobs = `backend, frontend, stack, deploy`, `deploy.needs = [stack]` และ `if = github.event_name == 'push' && github.ref == 'refs/heads/main'`
- จำลองการต่อ URL ใน bash: `https://api.render.com/deploy/srv-abc?key=xyz` ต่อด้วย `&ref=0123abc` ได้ `https://api.render.com/deploy/srv-abc?key=xyz&ref=0123abc` ตรงกับรูปแบบในเอกสาร Render
- ทดสอบ curl 8.12 ด้วย `--fail --silent --show-error` กับ URL ที่มี `key=SECRETVALUE`: ข้อความ error ที่ออกคือ `curl: (22) The requested URL returned error: 422` และ `curl: (6) Could not resolve host: ...` ไม่มี query string หรือ key ติดออกมา
- `git grep` และ grep ใน working tree หา `api.render.com`, `deploy/srv-` และ `srv-xxxxxx`: ไม่พบ
- `pdftotext docs/SPEC.pdf` (ผลอยู่ใน 🟡4)
- ในเครื่องไม่มี actionlint, shellcheck และ gh จึงตรวจ syntax ของ Actions, ตรวจว่าตั้ง secret บน GitHub แล้วหรือยัง และดู run จริงไม่ได้
- ไม่มี test อัตโนมัติของ workflow นี้ให้รัน

## ไล่ spec ทีละข้อ

**SPEC หัวข้อ 10**
1. CI ทุก PR: lint → typecheck → test → build Docker image → E2E: **ตรง** `.github/workflows/ci.yml:3-6, 45-48, 66-69, 87, 104-106`
2. CD เมื่อ merge เข้า `main` จะ deploy เมื่อ CI ผ่านครบเท่านั้น: **ตรง**
   - `ci.yml:120` deploy ต้องรอ `stack` และ `ci.yml:73` stack ต้องรอ `backend` กับ `frontend` จึงขึ้นกับทุก job
   - `ci.yml:121` ไม่มี status function ทำให้ GitHub ใส่ `success()` ให้เอง job จึงไม่รันเมื่อ job ก่อนหน้า fail หรือถูกยกเลิก
   - event `pull_request` ถูกข้าม
3. job สุดท้ายชื่อ `deploy`: **ตรง** `ci.yml:119`
4. เรียก Deploy Hook ของทั้งสองบริการ: **ตรง** `ci.yml:127-128, 135-137`
   - ใช้ POST ซึ่ง Render รับได้ (ทั้ง GET และ POST โดยไม่ต้องมี header)
   - shell เริ่มต้นบน ubuntu เป็น `bash -e` ถ้า curl ตัวแรก fail จะหยุดทันทีโดยไม่เรียกตัวที่สอง
5. ส่ง commit ที่ CI ทดสอบแล้ว (`ref`): **ตรง** `ci.yml:136` (`"$hook&ref=$GITHUB_SHA"`)
   - ใน event push ค่า `GITHUB_SHA` คือ commit เดียวกับที่ `actions/checkout` ของ backend, frontend และ stack ใช้ (`ci.yml:38, 57, 79` ไม่ได้ระบุ ref)
   - การต่อด้วย `&` ถูกต้อง เพราะ hook URL ของ Render มี `?key=` อยู่แล้ว
6. URL ของ hook เก็บเป็น GitHub secret: **ตรง** `ci.yml:127-128`
   - ส่งผ่าน `env:` ไม่ได้แทรก `${{ secrets.* }}` ลงใน script ตรง ๆ
   - ไม่พบ URL ใน repo
   - ว่าตั้ง secret บน GitHub แล้วหรือยัง **ตรวจไม่ได้** (ไม่มี gh)
7. ปิด Auto-Deploy บน Render: **ตรวจไม่ได้** เพราะตั้งใน dashboard และไม่มี `render.yaml` ใน repo
   - หมายเหตุ: render.com/docs/deploys ระบุว่าการ deploy commit เจาะจงผ่าน deploy hook จะปิด auto-deploy ของบริการนั้นให้เอง
8. เหตุผลว่า "After CI Checks Pass" ไม่เริ่ม deploy: **ตรวจไม่ได้** เพราะเป็นพฤติกรรมของ Render
9. Deploy online (Static Site กับ Web Service แบบ Docker): **ตรงตามเอกสาร แต่ทดสอบกับบริการจริงไม่ได้**
   - ทั้งสองบริการ deploy จาก Git
   - Render ตอบ 400 กับ `ref` เฉพาะบริการที่ไม่ได้ deploy จาก Git จึงใช้ `ref` ได้ทั้งคู่
10. E2E ห้ามรันกับเว็บที่ deploy แล้ว: **ตรง** `ci.yml:77` (`E2E_BASE_URL` ชี้ไปที่ `localhost:8080`) และ deploy รันหลัง stack

**SPEC หัวข้อ 9 (secret)**
11. ไม่มี secret ใน repo: **ตรง** (ผล grep ด้านบน)
12. secret ไม่หลุดใน log: **ตรง**
    - ไม่ `echo` URL และไม่มี `set -x`
    - `--output /dev/null` ทิ้ง body ไป
    - ข้อความ error ของ curl ไม่พิมพ์ URL (ทดสอบแล้ว)
    - GitHub mask ค่า secret ให้อีกชั้น
13. `docs/SPEC.md:759` เขียนว่า "ส่วน secret กำหนดในหน้าเว็บของ Render เท่านั้น": **ไม่ตรง** กับ `docs/SPEC.md:745` ที่ตอนนี้มี secret อยู่บน GitHub ด้วย (ดู 🟡2)

**README หัวข้อ "Tests and CI"**
14. `README.md:94` ส่วนที่อธิบาย CI: **ตรง** กับ `ci.yml` (ทุก PR และทุก push เข้า main, lint/typecheck/test/build, ตรวจ API types, Compose, nginx, E2E และเก็บ artifact 14 วันที่ `ci.yml:113`)
15. "a last job calls the deploy hook of both services with the commit CI tested": **ตรง** `ci.yml:119-137`
16. "Auto-Deploy is off on Render": **ตรวจไม่ได้**
17. `docs/USER_GUIDE.md:192` และ `docs/USER_GUIDE.th.md:192` เขียนว่า "Render deploys only after CI passes on main": ยังถูกต้อง ไม่ต้องแก้

## ปัญหา

### 🔴 ต้องแก้
ไม่พบ

### 🟡 ควรปรับ

**🟡1 เรียก hook ทีละตัวโดยไม่มี retry ทำให้ deploy ได้ครึ่งเดียว หรือ CI แดงจากเหตุชั่วคราว** (`ci.yml:135-137`)
- กรณี ก: api.render.com ตอบ 5xx หรือ timeout ชั่วครู่ job ก็ fail และ CI บน main แดงทั้งที่ test ผ่าน (ขัดกับ SPEC 12 "CI ผ่านบน `main`") ต้องกด re-run เอง
- กรณี ข: hook ของ backend ตอบ 200 แต่ของ frontend fail เช่น secret ของ frontend พิมพ์ผิดหรือถูก Regenerate จนได้ 404
  - backend ขึ้น commit ใหม่ แต่ frontend ค้างที่ commit เก่า
  - ถ้า commit นั้นเปลี่ยน API เว็บที่ deploy อยู่จะพัง และจะเป็นแบบนี้ทุกครั้งจนกว่าจะแก้ secret
- แนวทางแก้:
  - เพิ่ม `--retry 3` ซึ่ง retry เมื่อ timeout, 408, 429 และ 5xx การยิงซ้ำด้วย `ref` เดิมไม่เสียหาย เพราะ policy Wait จะรวมเป็นครั้งเดียว ส่วน Override จะเริ่ม commit เดิมใหม่
  - ตรวจรูปแบบของ secret ทั้งสองตัว (`https://api.render.com/deploy/srv-*?key=*`) ก่อนเรียกตัวแรก

**🟡2 SPEC ขัดกันเองเรื่องที่เก็บ secret** (`docs/SPEC.md:759` กับ `docs/SPEC.md:745`)
- บรรทัด 759 บอกว่า secret อยู่ใน Render "เท่านั้น" แต่บรรทัด 745 บอกให้เก็บ hook URL เป็น GitHub secret
- กรณีพัง: คนที่ตั้งระบบตาม SPEC อ่านบรรทัด 759 แล้วตั้งค่าแค่บน Render ผลคือ job deploy fail ด้วยข้อความ "Set the repository secrets ..." (`ci.yml:131`)
- แนวทางแก้: เขียนแยกว่า secret ของแอปตั้งในหน้าเว็บของ Render ส่วน URL ของ Deploy Hook เก็บเป็น GitHub secret

**🟡3 Re-run ของ run เก่าบน main จะ deploy commit เก่าทับ commit ใหม่** (`ci.yml:11-13, 119-137`)
- กรณีพัง:
  - run ของ commit A fail เพราะ E2E flaky
  - push B แล้ว B ผ่านและ deploy ขึ้นไป
  - ต่อมามีคนกด "Re-run failed jobs" ของ A จน A ผ่าน job deploy จะส่ง `ref=A`
  - เว็บจึงถอยกลับไปเป็น A ขณะที่ main อยู่ที่ B
- run ใหม่กว่าที่กำลังทำงานใน concurrency group เดียวกัน (`cancel-in-progress: true`) อาจถูกยกเลิกไปด้วย
- แนวทางแก้: ก่อนเรียก hook ให้เทียบ `GITHUB_SHA` กับ head ปัจจุบันของ main (เช่น `git ls-remote "https://github.com/$GITHUB_REPOSITORY" refs/heads/main`) ถ้าไม่ตรงให้ข้ามและแสดง notice

**🟡4 `docs/SPEC.pdf` (ยังไม่ได้ track) ยังเป็นข้อความ CD แบบเก่า**
- `pdftotext` พบข้อความ: "โดยตั้ง Auto-Deploy ของทั้งสองบริการบน Render เป็น "After CI Checks Pass" ซึ่งรอให้ GitHub checks ของ commit นั้นบน main ผ่านก่อน"
- เวลาแก้ไฟล์ล่าสุดคือ 12:15 ส่วน `docs/SPEC.md` คือ 13:13
- กรณีพัง: ถ้า commit PDF นี้ไปพร้อมชุดนี้ คนอ่าน PDF จะเห็น CD แบบเก่าที่ขัดกับ SPEC.md และ ci.yml
- ไฟล์นี้อยู่นอก diff ที่ส่งมา แต่อยู่ใน working tree

**🟡5 (ความสำคัญต่ำ) fork ของ repo จะได้ CI แดง** (`ci.yml:121, 130-133`)
- repo ต้องเป็น public ตาม SPEC 12 ถ้ามีคน fork เปิด Actions แล้ว push เข้า main ของ fork job deploy จะ `exit 1` เพราะไม่มี secret ทั้งที่ test ผ่านหมด
- แนวทางแก้: เพิ่ม `github.repository == '<owner>/<repo>'` ใน `if:` ของ job deploy

## ข้อสังเกตที่ไม่ใช่ข้อบกพร่องตาม spec
- ทั้งสองข้อด้านล่างเป็นแบบเดียวกับตอนที่ใช้ Auto-Deploy ไม่ได้เกิดจาก diff นี้
- HTTP 200 จาก hook แปลว่า "deploy has started" เท่านั้น job deploy เขียวไม่ได้แปลว่า build และ deploy บน Render สำเร็จ
- Static Site build เสร็จเร็วกว่า backend ที่เป็น Docker จึงมีช่วงสั้น ๆ ที่ frontend ใหม่คุยกับ backend เก่า
- ไม่มี test ที่ไม่ได้พิสูจน์อะไร เพราะ diff นี้ไม่มี test

## Lead: แก้แล้ว / ไม่แก้

| ข้อ | ผล | รายละเอียด |
|---|---|---|
| 🟡1 ไม่มี retry / deploy ได้ครึ่งเดียว | แก้แล้ว | เพิ่ม `--retry 3` และตรวจรูปแบบ `https://api.render.com/deploy/srv-...?key=...` ของ secret ทั้งสองตัวก่อนเรียกตัวแรก |
| 🟡2 SPEC ขัดกันเรื่องที่เก็บ secret | แก้แล้ว | `docs/SPEC.md` หัวข้อ 10 บรรทัดท้าย: secret ของแอปอยู่ใน Render ส่วน URL ของ Deploy Hook เป็น GitHub secret พร้อมชื่อทั้งสอง |
| 🟡3 re-run ของ commit เก่า deploy ทับ | แก้แล้ว | ก่อนเรียก hook เทียบ `GITHUB_SHA` กับ head ของ `main` จาก `git ls-remote` ถ้าไม่ตรงให้ข้ามพร้อม notice ถ้าอ่าน head ไม่ได้ให้ fail · วันนี้เคย re-run run เก่าจริง จึงแก้ |
| 🟡4 SPEC.pdf เก่า | แก้แล้ว | สร้าง `docs/SPEC.pdf` ใหม่หลังแก้ SPEC (ไฟล์นี้ไม่ขึ้น git) |
| 🟡5 CI ของ fork แดง | ไม่แก้ | ผลกระทบต่ำ เกิดเฉพาะคนที่ fork แล้วเปิด Actions บน `main` ของ fork และข้อความ error บอกชัดว่าขาด secret ตามกติกาจนส่งงาน (🟡 นอก flow หลักไม่แก้) |

**ลองหลังแก้ (Lead):** ดึงสคริปต์ของขั้น deploy จาก `ci.yml` มารันกับ server จำลองในเครื่อง (เปลี่ยนเฉพาะ host ในรูปแบบที่ตรวจ) และอ่าน head ของ `main` จาก GitHub จริง ได้ผลครบ 4 กรณี: commit ที่เป็น head เรียก hook ทั้งสองพร้อม `&ref=<sha>` · commit เก่าข้ามพร้อม notice และ exit 0 · hook ผิดรูปแบบ exit 1 โดยไม่เรียก hook ใด · ขาด secret exit 1 · server จำลองได้ POST เฉพาะกรณีแรก

ไม่มี 🔴 จึงไม่เปิดผู้ตรวจซ้ำ
