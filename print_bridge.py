#!/usr/bin/env python3
"""
HMTI Fair 2026 - Silent Print Bridge Daemon
Memantau folder C:\\Photobooth_PrintQueue dan mencetak langsung ke printer Windows via GDI (pywin32 + Pillow).
"""

import os
import sys
import time
import json
import shutil
import argparse
from datetime import datetime

import win32print
import win32ui
from PIL import Image, ImageWin

QUEUE_DIR = r"C:\Photobooth_PrintQueue"
PRINTED_DIR = r"C:\Photobooth_Printed"
ARCHIVE_DIR = r"C:\Photobooth_Archive"

VIRTUAL_PRINTER_KEYWORDS = ("microsoft print to pdf", "onenote", "xps document writer", "fax")


def setup_directories():
    for d in [QUEUE_DIR, PRINTED_DIR, ARCHIVE_DIR]:
        if not os.path.exists(d):
            os.makedirs(d, exist_ok=True)
            print(f"[INIT] Membuat folder: {d}")


def get_target_printer(override_printer=None):
    if override_printer:
        return override_printer
    try:
        name = win32print.GetDefaultPrinter()
        return name if name else None
    except Exception:
        return None


def list_printers():
    flags = win32print.PRINTER_ENUM_LOCAL | win32print.PRINTER_ENUM_CONNECTIONS
    return [p[2] for p in win32print.EnumPrinters(flags)]


def print_image_gdi(file_path, printer_name, copies=1):
    """Cetak gambar langsung ke printer Windows via GDI tanpa dialog popup."""
    if not printer_name:
        print("      ❌ Tidak ada printer default di Windows! Set printer fisik sebagai Default terlebih dahulu.")
        return False

    if any(k in printer_name.lower() for k in VIRTUAL_PRINTER_KEYWORDS):
        print(f"      ⚠️  PERINGATAN: Printer aktif adalah '{printer_name}' (printer virtual, bukan printer fisik!).")
        print("          Set printer foto fisik kamu sebagai Default di Windows Settings -> Printers & scanners.")

    print(f"\n[{datetime.now().strftime('%H:%M:%S')}] 🖨️  Mencetak ke: {printer_name}")
    print(f"      File   : {os.path.basename(file_path)}")
    print(f"      Jumlah : {copies} Lembar")

    try:
        img = Image.open(file_path)
        if img.mode != "RGB":
            img = img.convert("RGB")
    except Exception as e:
        print(f"      ❌ Gagal membuka file gambar: {e}")
        return False

    for i in range(copies):
        print(f"      -> Mengirim lembar {i + 1}/{copies} ke spooler printer...")
        h_dc = None
        try:
            h_dc = win32ui.CreateDC()
            h_dc.CreatePrinterDC(printer_name)

            printable_w = h_dc.GetDeviceCaps(8)   # HORZRES
            printable_h = h_dc.GetDeviceCaps(10)  # VERTRES

            if printable_w <= 0 or printable_h <= 0:
                raise RuntimeError("Ukuran area cetak printer tidak valid (0).")

            img_to_print = img
            # Auto-rotate 90 derajat jika orientasi gambar & kertas berbeda (misal 4R landscape ke kertas portrait)
            img_is_landscape = img_to_print.width >= img_to_print.height
            paper_is_landscape = printable_w >= printable_h
            if img_is_landscape != paper_is_landscape:
                img_to_print = img_to_print.rotate(90, expand=True)

            # Scale proporsional memenuhi area cetak tanpa terpotong (fit)
            scale = min(printable_w / img_to_print.width, printable_h / img_to_print.height)
            draw_w = int(img_to_print.width * scale)
            draw_h = int(img_to_print.height * scale)
            offset_x = (printable_w - draw_w) // 2
            offset_y = (printable_h - draw_h) // 2

            h_dc.StartDoc(os.path.basename(file_path))
            h_dc.StartPage()

            dib = ImageWin.Dib(img_to_print)
            dib.draw(h_dc.GetHandleOutput(), (offset_x, offset_y, offset_x + draw_w, offset_y + draw_h))

            h_dc.EndPage()
            h_dc.EndDoc()
            time.sleep(1.5)
        except Exception as e:
            print(f"      ❌ Gagal mencetak lembar {i + 1}: {e}")
            return False
        finally:
            if h_dc is not None:
                try:
                    h_dc.DeleteDC()
                except Exception:
                    pass

    print("      ✅ Berhasil dikirim ke printer fisik!")
    return True


def process_queue(override_printer=None):
    setup_directories()
    printer_name = get_target_printer(override_printer)
    available = list_printers()

    print("=" * 65)
    print("  📸 HMTI FAIR 2026 - SILENT PRINT BRIDGE DAEMON (GDI)")
    print("=" * 65)
    print(f"  • Folder Antrean : {QUEUE_DIR}")
    print(f"  • Folder Selesai : {PRINTED_DIR}")
    print(f"  • Printer Aktif  : {printer_name or 'TIDAK ADA'}")
    print(f"  • Printer Terdeteksi ({len(available)}):")
    for p in available:
        marker = " <-- AKTIF" if p == printer_name else ""
        print(f"      - {p}{marker}")
    if printer_name and any(k in printer_name.lower() for k in VIRTUAL_PRINTER_KEYWORDS):
        print("\n  ⚠️  CATATAN: Printer aktif masih printer virtual!")
        print("      Colok printer foto, install drivernya, lalu set sebagai Default Printer di Windows.")
    print("=" * 65)
    print("Menunggu foto baru dari booth... (Tekan Ctrl + C untuk berhenti)\n")

    while True:
        try:
            files = sorted(
                f for f in os.listdir(QUEUE_DIR)
                if f.lower().endswith(('.jpg', '.jpeg', '.png'))
            )
            for file_name in files:
                file_path = os.path.join(QUEUE_DIR, file_name)
                base_name = os.path.splitext(file_name)[0]
                meta_path = os.path.join(QUEUE_DIR, base_name + '.json')

                copies = 1
                if os.path.exists(meta_path):
                    try:
                        with open(meta_path, 'r', encoding='utf-8') as mf:
                            meta = json.load(mf)
                            copies = int(meta.get('copies', 1))
                    except Exception:
                        copies = 1

                # Beri sedikit waktu jika file masih ditulis oleh server
                time.sleep(0.5)

                active_printer = get_target_printer(override_printer)
                success = print_image_gdi(file_path, active_printer, copies=copies)

                if success:
                    dest_img = os.path.join(PRINTED_DIR, file_name)
                    if os.path.exists(dest_img):
                        os.remove(dest_img)
                    shutil.move(file_path, dest_img)

                    if os.path.exists(meta_path):
                        dest_meta = os.path.join(PRINTED_DIR, os.path.basename(meta_path))
                        if os.path.exists(dest_meta):
                            os.remove(dest_meta)
                        shutil.move(meta_path, dest_meta)
                else:
                    # Tunggu sebentar sebelum coba ulang agar tidak spam error
                    time.sleep(3)

            time.sleep(1)
        except KeyboardInterrupt:
            print("\n[STOP] Print Bridge dimatikan oleh operator.")
            break
        except Exception as err:
            print(f"[ERROR] {err}")
            time.sleep(2)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description="HMTI Photo Station Silent Print Bridge")
    parser.add_argument("--printer", help="Nama printer Windows spesifik (opsional, default: Default Printer Windows)")
    args = parser.parse_args()
    process_queue(override_printer=args.printer)
