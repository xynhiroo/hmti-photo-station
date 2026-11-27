# 📸 HMTI Photo Station — Operator Workstation (DSLR + 4R Print)

> **Sistem Cetak Instan & Pengelola Frame Photobooth HMTI Fair 2026**  
> **Alur Lapangan:** Kamera Sony a6400 (Kabel Micro-USB Tethering) ➔ Laptop Operator ➔ Frame 4R Landscape ➔ Printer + QR Code + Monitor Display  
> **Lokasi Acara:** Pollux Mall Batam Center (28–29 November 2026)

*(Catatan: Untuk versi Self-Service Webcam Kiosk, lihat repo terpisah `photobooth-ietecs`.)*

---

## 🌟 Fitur Utama Operator

- **Watch-Folder Otomatis (`C:\Photobooth_Incoming`):** Backend membaca foto terbaru dari software tethering kamera (**Sony Imaging Edge Desktop - Remote** / *Canon EOS Utility / Nikon NX Tether*) secara otomatis setiap 2 detik.
- **Display Pengunjung (`/display`):** Halaman slideshow full-screen auto-refresh untuk monitor eksternal (Extended Display) yang menghadap pengunjung.
- **Cadangan Drag & Drop Instan:** Operator bisa menarik file foto langsung dari File Explorer ke layar jika tethering tidak aktif.
- **Frame 4R Landscape 3:2 (1800 × 1200 px @ 300 DPI):** Dirancang khusus agar foto rame-rame (*group photo*) dan frame fisik di booth tetap utuh tanpa terpotong di kiri/kanan.
- **Silent Print Bridge (`C:\Photobooth_PrintQueue`):** Mengirim hasil akhir ke printer foto default Windows melalui `print_bridge.py` tanpa dialog popup browser.
- **Kontrol Cepat Hari-H:**
  - Klik foto masuk ➔ otomatis mengisi slot kosong.
  - Klik foto di dalam frame ➔ hapus/ganti slot tersebut.
  - Tombol **Sesi Baru** (1 klik reset), pilih **1 / 2 Lembar**, **Reprint Terakhir**, serta shortcut **`Ctrl+Enter`** untuk cetak dan **`Esc`** untuk tutup modal.
- **Google Drive Auto-Upload & QR Code:** Setiap sesi cetak otomatis mengupload foto frame + foto mentahnya ke folder berurutan `HMTI Fair Station/Foto Frame/HMTI_Fair_xxxx`, lalu QR Code langsung mengarah ke folder Google Drive grup tersebut.
- **Link Foto Bersama Day 1 / Day 2:** Tombol 1-klik **Salin Link Foto Bersama Day X** di top bar operator untuk dibagikan ke grup WA pengunjung yang hanya mengambil soft copy tanpa cetak/frame.

---

## 🚀 Cara Menjalankan di Hari Acara

Buka **3 terminal** (atau **4** jika mengaktifkan auto-sync Foto Bersama):

### 1. Backend API (Laravel)
```bash
cd backend
composer install
php artisan migrate
php artisan serve --port=8000
```

### 2. Silent Print Bridge (Python Daemon)
```bash
pip install watchdog pywin32
python print_bridge.py
```

### 3. Frontend Operator Workstation (React + Vite)
```bash
cd frontend
npm install
npm run dev
```

### 4. Auto-Sync Foto Mentah ke Google Drive (Opsional, untuk "Foto Bersama")
```bash
cd backend
php artisan drive:auto-sync
```
*(Otomatis mengupload semua foto mentah dari `C:\Photobooth_Incoming` ke folder `HMTI Fair Station/Foto Bersama Day 1` atau `Day 2` berdasarkan tanggal, sedangkan foto ber-frame + mentah per grup tetap masuk ke `HMTI Fair Station/Foto Frame/HMTI_Fair_xxxx`.)*

Buka `http://localhost:5173/booth` di Google Chrome (untuk monitor pengunjung buka `http://localhost:5173/display`), lalu set kamera **Sony a6400** ke mode `USB Connection: PC Remote` dan arahkan **Sony Imaging Edge Desktop (Remote)** agar menyimpan foto ke `C:\Photobooth_Incoming`.
