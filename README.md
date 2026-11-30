# P4P Log — Gen Sx (บันทึกคะแนน P4P ที่ดึงจาก HosXP / EndoSmart / Opnote ไม่ได้)

Front end: `index.html` (ไฟล์เดียว, GitHub Pages) · Backend: Google Apps Script `Code.gs` → Google Sheet **P4P-Manual-Log**
https://docs.google.com/spreadsheets/d/15Z0GLHJfP0mqUL4HjVK1YVoiOM4RiC8Zknd2k6_6yn8/edit

## ติดตั้ง (ครั้งเดียว)
1. เปิด Sheet P4P-Manual-Log → Extensions ▸ Apps Script → ลบโค้ดเดิม วาง `Code.gs` → Save
2. เลือกฟังก์ชัน `test_` → Run → อนุญาตสิทธิ์ (ดู log ว่ามี items 14 รายการ)
3. Deploy ▸ New deployment ▸ Web app — Execute as: **Me**, Who has access: **Anyone** → คัดลอก URL ที่ลงท้าย `/exec`
4. ใน `index.html` ใส่ URL ใน `const API_URL = '...'`
5. อัปโหลด `index.html` ขึ้น repo GitHub (เช่น `p4p-log`) → Settings ▸ Pages ▸ branch main
6. ส่งลิงก์ให้แพทย์ทั้ง 9 ท่าน → ครั้งแรกเลือกชื่อตัวเอง (จำไว้ในเครื่อง) → "Add to Home Screen"

ถ้าแก้ `Code.gs` ภายหลัง: Deploy ▸ Manage deployments ▸ Edit ▸ Version: New version (URL เดิม)

## แท็บใน Sheet
- **Log** — 1 แถว/การบันทึก: id, timestamp, วันที่, เดือน (yyyy-mm), แพทย์, code, รายการ, หมวด, จำนวน, หน่วย, คะแนนต่อหน่วย, คะแนนรวม, HN, หมายเหตุ
- **Items** — 14 รายการ + คะแนน (จาก P4P-Sx-Tem) แก้คะแนน/ปิดรายการ (active = N) ได้ที่นี่ แอปดึงใหม่ทุกครั้งที่เปิด; คะแนนคำนวณฝั่ง server และบันทึกคะแนน ณ วันที่บันทึกไว้ในแถว
- **Surgeons** — รายชื่อแพทย์ (active = N เพื่อซ่อน)
- **Summary** — QUERY pivot: คะแนนรวม เดือน × แพทย์ × หมวด (A) และจำนวนครั้ง/ชม. ต่อ code (G) — ใช้กรอกแถวใน P4P-Sx template (คอลัมน์ "แถวใน P4P-Sx-Tem" ใน Items)

## พฤติกรรมแอป
- แตะรายการ → (ปรับจำนวน/ชม.) → บันทึก = 2 แตะ; รายการรายชั่วโมงจำชั่วโมงล่าสุดไว้
- เลือก วันนี้ / เมื่อวาน / วันที่ใดก็ได้; ดูรายการย้อนหลังรายเดือน ลบได้เฉพาะรายการของตนเอง
- ออฟไลน์: เก็บคิวในเครื่อง (⏳ รอส่ง) ส่งอัตโนมัติเมื่อออนไลน์ — id ไม่ซ้ำ ส่งซ้ำไม่เกิดแถวซ้ำ
- ไม่มี API_URL = โหมดทดลอง (เก็บในเครื่อง)
