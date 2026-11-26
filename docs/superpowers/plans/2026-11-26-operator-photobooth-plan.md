# HMTI Photo Station (Operator Workstation) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convert the cloned photobooth codebase into a fast, lightweight **Tethered Event Photo Station** for laptop operators using DSLR/Mirrorless cameras, 4R Landscape (3:2) group-photo frames, Watch-Folder + Drag & Drop input, and silent 4R printing + modular QR distribution.

**Architecture:** Laravel 12 backend exposes a safe local watch-folder endpoint (`C:\Photobooth_Incoming`) alongside existing Hot Folder print queue (`C:\Photobooth_PrintQueue`). React 19 + Vite 8 frontend drops all webcam, audio, filter, and sticker bloat, replacing it with a split-screen operator workstation supporting click-to-assign slots, drag-and-drop fallback, keyboard shortcuts, and 1800×1200 px (300 DPI 4R Landscape) frame rendering.

**Tech Stack:** React 19, TypeScript, Vite 8, Tailwind CSS v4, html-to-image, qrcode.react, Laravel 12 (PHP 8.2+), Python (`print_bridge.py`).

**Spec:** `docs/superpowers/specs/2026-11-26-operator-photobooth-design.md`

## Global Constraints
- No payment, cashier, or QRIS features inside the website.
- No login or registration gates.
- No browser webcam, countdown, shutter audio, filters, brightness/contrast sliders, or sticker stamps.
- Output print canvas locked to 300 DPI 4R (`1800×1200 px` Landscape at `pixelRatio: 2` from `900×600 px` DOM, or `1200×1800 px` Portrait for Twin Strips) with safe bleed margins.
- Must work offline/local-first for printing (`C:\Photobooth_PrintQueue`).

## Review Focus
1. Path traversal on `GET /api/incoming-photos/{filename}` — must sanitize filename with `basename()` and reject `..` or non-image extensions.
2. Empty or non-existent `C:\Photobooth_Incoming` folder on fresh operator laptop — backend must auto-create the directory and return `[]` gracefully instead of 500.
3. Large DSLR JPEG files (5–15 MB each) dropped into browser — drag-and-drop / file picker must read efficiently via `URL.createObjectURL` (revoking old URLs) rather than huge base64 strings until final composite export.
4. `TemplateRenderer` Landscape (`900×600`) vs Portrait (`600×900`) scaling in preview containers — must scale cleanly without clipping or horizontal overflow on `1366×768` laptop screens.
5. `Ctrl+Enter` keyboard shortcut when QR modal is open or when slots are incomplete — must guard against double-triggering print jobs while `isProcessing` is true.

---

### Task 1: Backend Watch-Folder API (`C:\Photobooth_Incoming`)

**Files:**
- Modify: `backend/app/Http/Controllers/PhotoController.php`
- Modify: `backend/routes/api.php`

**Interfaces:**
- Produces: `GET /api/incoming-photos` -> `{ folder: string, files: Array<{ name: string, url: string, modified_at: number }> }`
- Produces: `GET /api/incoming-photos/{filename}` -> binary image response

- [ ] **Step 1: Add `incomingPhotos` and `serveIncomingPhoto` methods in `backend/app/Http/Controllers/PhotoController.php`**
  Read `C:\Photobooth_Incoming` (create with `mkdir(..., 0777, true)` if missing), collect files matching `/\.(jpe?g|png|webp)$/i`, sort descending by `filemtime`, slice top 24, return JSON with `url('api/incoming-photos/' . rawurlencode($name))`. In `serveIncomingPhoto($filename)`, use `basename($filename)`, verify extension and `file_exists`, and return `response()->file($path)`.
- [ ] **Step 2: Register routes in `backend/routes/api.php`**
  Add `Route::get('/incoming-photos', [PhotoController::class, 'incomingPhotos']);` and `Route::get('/incoming-photos/{filename}', [PhotoController::class, 'serveIncomingPhoto']);`.
- [ ] **Step 3: Verify PHP syntax**
  Run: `php -l backend/app/Http/Controllers/PhotoController.php; php -l backend/routes/api.php`
  Expected: `No syntax errors detected` for both files.

---

### Task 2: Remove Unused Webcam, Audio, Filter & Sticker Bloat

**Files:**
- Delete: `frontend/src/components/CameraFeed.tsx`
- Delete: `frontend/src/utils/audioEffects.ts`

- [ ] **Step 1: Delete `CameraFeed.tsx` and `audioEffects.ts`**
  Remove both files cleanly from `frontend/src/`.
- [ ] **Step 2: Verify files are removed**
  Check `git status -s` shows deletions.

---

### Task 3: 4R Landscape (3:2) Group-Photo Templates & Previews

**Files:**
- Modify: `frontend/src/components/TemplateRenderer.tsx`
- Modify: `frontend/src/pages/Templates.tsx`

**Interfaces:**
- Produces: `TemplateData` with `orientation: 'landscape' | 'portrait'`, `TEMPLATES` (IDs 1–4), and `TemplateRenderer` supporting `900×600` (Landscape) and `600×900` (Portrait) without `stamps` prop.

- [ ] **Step 1: Rewrite `frontend/src/components/TemplateRenderer.tsx`**
  - ID 1: `Grand Patriarch Landscape` (1 photo slot, 3:2, `w-[900px] h-[600px]`, thin outer stained-glass border + HMTI/Polibatam/Permikomnas logos + footer so group photos & physical frame stay unobstructed).
  - ID 2: `Gobi & Crystal Landscape` (1 photo slot, 3:2, `w-[900px] h-[600px]`, Gobi mascot & Infinity Stones on outer frame corners).
  - ID 3: `Royal Quad Landscape (2x2)` (4 photo slots, 3:2 grid, `w-[900px] h-[600px]`).
  - ID 4: `Twin Strips (2x6 Cut)` (3 photo slots per strip, `w-[600px] h-[900px]` portrait).
  - Remove `PlacedStamp` and sticker rendering. Add `onSlotClick?: (index: number) => void` prop so operator can click a filled slot to clear/replace it.
- [ ] **Step 2: Update `frontend/src/pages/Templates.tsx`**
  Render scaled previews properly for both `900×600` landscape and `600×900` portrait templates.

---

### Task 4: Operator Photo Station (`Photobooth.tsx`)

**Files:**
- Modify: `frontend/src/pages/Photobooth.tsx`

**Interfaces:**
- Consumes: `GET /api/incoming-photos`, `POST /api/photos/print-queue`, `POST /api/photos/reprint-last`, `TemplateRenderer`.

- [ ] **Step 1: Rewrite `frontend/src/pages/Photobooth.tsx` as Split-Screen Operator Workstation**
  - Left/Main Area: Selected 4R frame preview (`TemplateRenderer`), "Sesi Baru (Clear)" button, Copy selector (1 / 2 lembar), "Cetak & Tampilkan QR" (`Ctrl+Enter` shortcut), "Reprint Terakhir", and Fullscreen Kiosk toggle.
  - Right Panel:
    1. Frame selector (4 templates with orientation & pose count).
    2. **Foto Masuk (`C:\Photobooth_Incoming`)**: Auto-polls every 2s, manual Refresh button, folder status indicator, 24 latest thumbnails; clicking a thumbnail fills the next empty slot (or replaces if 1-photo frame).
    3. **Drag & Drop / Pilih File**: Dropzone + `<input type="file" multiple accept="image/*" />` creating object URLs (with cleanup) so operator can drop DSLR photos from any folder.
  - QR Modal: Displays QR Code + copy link + optional **"Link Google Drive Sesi (Opsional)"** input that live-updates the QR code value if Humas provides a Drive folder URL. `Esc` closes modal.
  - Zero filter state, zero webcam, zero audio, zero stickers.

---

### Task 5: Update `Home.tsx`, `Navbar.tsx`, `README.md` & Verify Build

**Files:**
- Modify: `frontend/src/pages/Home.tsx`
- Modify: `frontend/src/components/Navbar.tsx`
- Modify: `README.md`

- [ ] **Step 1: Update `Home.tsx` and `Navbar.tsx`**
  Keep the colorful stained glass window & crystals on `Home.tsx`, update copy to describe the DSLR Operator Photo Station workflow, and keep interactive 4R Landscape frame previews.
- [ ] **Step 2: Update `README.md`**
  Document the Tethered Event Photo Station workflow (`C:\Photobooth_Incoming` watch folder + `C:\Photobooth_PrintQueue` silent print bridge), operator keyboard shortcuts, and 4R Landscape templates.
- [ ] **Step 3: Verify TypeScript, Vite Build & PHP Syntax**
  Run `npx tsc -b --noEmit`, `npm run build`, and `php -l`.
- [ ] **Step 4: Commit & Push to `https://github.com/xynhiroo/hmti-photo-station.git`**
  Stage, commit cleanly by feature, and push to `origin main`.
