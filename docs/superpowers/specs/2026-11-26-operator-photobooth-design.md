# Desain Sistem: HMTI Fair 2026 Operator Photobooth Workstation

**Tanggal:** 26 November 2026  
**Acara:** HMTI Fair 2026 — Pollux Mall Batam Center  
**Operator:** Tim internal (user & rekan operator di laptop booth)

---

## 1. Tujuan & Konteks Operasional

Website ini adalah **meja kerja operator (*Operator Workstation*)** — bukan *self-service kiosk* untuk pengunjung.

### Alur Nyata di Lapangan:
1. Pengunjung membayar ke QRIS Humas di luar website (tidak ada sistem pembayaran di dalam website).
2. Fotografer memotret pengunjung (umumnya **beramai-ramai / grup** dengan properti frame fisik) menggunakan kamera **DSLR/Mirrorless** yang terhubung kabel ke laptop.
3. Foto dari kamera masuk ke laptop operator.
4. Operator menggunakan website ini untuk:
   - Memilih foto yang baru masuk (otomatis dari folder *tethering* atau *drag & drop* manual).
   - Memasukkan foto ke dalam **frame digital 4R HMTI Fair** yang proporsional untuk foto grup.
   - **Mencetak ke printer fisik** (1 atau 2 lembar) melalui *Hot Folder Silent Print Bridge*.
   - **Menampilkan QR Code** bagi pengunjung untuk mengakses hasil foto (skema final Google Drive vs halaman unduh lokal menunggu konfirmasi Humas, sehingga dibuat modular).

---

## 2. Tujuan, Batasan, & Anti-Tujuan

### Tujuan (*Goals*)
- Mempercepat alur kerja operator saat antrean booth ramai: dari foto dijepret DSLR hingga tercetak dan QR tampil dalam hitungan detik.
- Menjaga kualitas foto grup tetap utuh: proporsi **4R Landscape (3:2)** agar wajah pengunjung di pinggir kiri-kanan tidak terpotong.
- Membersihkan seluruh kode dan fitur yang tidak terpakai pada hari-H agar aplikasi ringan, stabil, dan minim potensi error.

### Bukan Tujuan (*Non-Goals*)
- Tidak ada sistem pembayaran, kasir, atau QRIS di dalam website.
- Tidak ada login/registrasi pengguna.
- Tidak ada pengambilan foto lewat webcam browser, *countdown beep*, *pose prompt*, atau **filter warna / brightness / contrast**.

### Anti-Tujuan (*Anti-Goals*)
- Aplikasi tidak boleh macet mencetak jika koneksi Wi-Fi mall lambat atau terputus (*local-first*).
- Operator tidak boleh dipaksa mencari-cari file di File Explorer berulang kali saat antrean sedang padat.

---

## 3. Pendekatan Arsitektur yang Dipilih

### Opsi yang Dipertimbangkan:
1. **Auto Watch-Folder (Tethering Langsung):** Software kamera menyimpan jepretan ke `C:\Photobooth_Incoming`, website memantau folder tersebut secara *real-time*. Sangat cepat untuk antrean padat, tetapi bergantung pada software tethering kamera.
2. **Drag & Drop / File Picker Manual:** Operator menarik foto dari folder laptop ke website. Bisa jalan di kamera/kabel apa saja, tetapi lebih lambat saat antrean ramai.
3. **Gabungan Watch-Folder + Drag & Drop *(Dipilih)*:** Website otomatis memantau `C:\Photobooth_Incoming` dan menampilkan foto terbaru secara *live* di panel kanan, sekaligus menyediakan area *Drag & Drop / Pilih File* sebagai cadangan instan jika tethering bermasalah.

---

## 4. Desain Fitur & Perubahan Sistem

### A. Pembersihan Fitur Tidak Terpakai (*Cleanup*)
Menghapus elemen yang tidak relevan dengan alur DSLR + Operator:
- **Hapus `CameraFeed.tsx`** (webcam `react-webcam`, *device switcher*, *mirror toggle*, *countdown*, *pose prompt*, *flash overlay*).
- **Hapus `audioEffects.ts`** (*countdown beep*, suara shutter sintetis).
- **Hapus seluruh fitur Filter** (preset warna *Natural/Noir/Kodak*, slider *brightness* & *contrast*).
- **Sederhanakan `Home.tsx` & Navigasi:** Fokus langsung pada akses cepat ke Studio Operator, Pilihan Frame, dan Galeri Arsip.

### B. Sistem Frame 4R Landscape (3:2) untuk Foto Rame-rame
Mengganti atau menyesuaikan kanvas `TemplateRenderer.tsx` agar mendukung foto grup DSLR:
- **Ukuran Kanvas Cetak:** **4R Landscape `900 × 600 px`** di layar (dirender `pixelRatio: 2` menjadi **`1800 × 1200 px` / 300 DPI**) dengan *safe bleed margin* untuk printer.
- **Template Utama yang Disediakan:**
  1. **Grand Patriarch Landscape (1 Foto Penuh 3:2):** Bingkai tipis HMTI Fair + ornamen kaca patri & logo di tepian, sehingga foto rame-rame dan frame fisik di booth tetap terlihat penuh tanpa terpotong.
  2. **Gobi & Crystal Landscape (1 Foto Penuh 3:2):** Variasi ceria dengan maskot Gobi The Guardian dan kristal elemen di sudut bingkai.
  3. **Royal Quad Landscape (2×2 Grid — 4 Foto 3:2):** Untuk grup kecil atau pengunjung yang ingin 4 pose berbeda dalam satu lembar 4R Landscape.
  4. **Twin Strips 2×6 (Opsional Portrait 3 Foto):** Tetap dipertahankan sebagai opsi tambahan jika ada pasangan/2 orang yang ingin strip dibagi dua.

### C. Fitur Kemudahan Operator di Lapangan
1. **Panel "Foto Masuk (Watch Folder)" + Drag & Drop:**
   - Backend Laravel menyediakan endpoint `GET /api/incoming-photos` yang membaca folder `C:\Photobooth_Incoming` (diurutkan dari terbaru) dan menyajikan gambarnya ke panel operator.
   - Polling ringan otomatis (misal setiap 2 detik) + tombol **Refresh Manual** + indikator status folder.
   - Zona **Drag & Drop / Browse File** di panel yang sama agar operator bisa langsung menaruh file dari mana saja.
2. **Klik-untuk-Isi & Tukar Slot Cepat:**
   - Klik foto di panel kanan -> otomatis masuk ke slot frame yang kosong berikutnya.
   - Klik foto di dalam slot frame -> langsung mengosongkan slot tersebut untuk diganti (atau hapus dengan 1 klik).
3. **Satu Klik "Sesi Baru" (*Clear Canvas*):**
   - Mengosongkan semua slot foto di frame tanpa menyentuh file asli di folder kamera, siap melayani pengunjung berikutnya.
4. **Cetak Fisik & Kontrol Operator:**
   - Pilihan **1 Lembar** atau **2 Lembar**.
   - Tombol **Cetak & Simpan** -> kirim ke `C:\Photobooth_PrintQueue` (via `print_bridge.py`).
   - Tombol **Reprint Terakhir** jika printer kertas macet.
   - *Shortcut Keyboard* operator: `Ctrl+Enter` (Cetak), `Esc` (Tutup Modal).
5. **Modal QR Code Modular (Siap untuk Google Drive / Lokal):**
   - Setelah cetak berhasil, tampilkan QR Code + tombol salin link.
   - Disediakan kolom input opsional **"Ganti/Tempel Link Google Drive Sesi"** di dalam modal (sebagai solusi instan jika Humas membagikan link folder Drive per pengunjung secara manual, sambil menunggu kepastian skema auto-upload Drive dari Humas).

---

## 5. Yang Diserahkan ke Implementor (*Builder*)

- Penentuan batas jumlah file terbaru yang ditampilkan di `GET /api/incoming-photos` (disarankan 24 foto terbaru agar browser tetap ringan).
- Detail CSS layout split-screen studio operator agar nyaman di layar laptop standar (1366×768 dan 1920×1080).
- Validasi tipe file gambar (`jpg`, `jpeg`, `png`, `webp`) pada endpoint folder masuk dan *drag & drop*.
