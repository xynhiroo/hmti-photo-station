<?php

namespace App\Http\Controllers;

use App\Services\GoogleDriveService;
use Illuminate\Http\Request;
use Throwable;

class GoogleDriveController extends Controller
{
    public function __construct(private GoogleDriveService $drive) {}

    public function status()
    {
        $connected = $this->drive->isConnected();
        $sharedDay = $this->drive->resolveEventDay();
        $sharedFolderUrl = null;

        if ($connected) {
            try {
                $sharedFolderUrl = $this->drive->getSharedFolderUrl($sharedDay);
            } catch (Throwable) {
                $sharedFolderUrl = null;
            }
        }

        return response()->json([
            'configured' => $this->drive->isConfigured(),
            'connected' => $connected,
            'email' => $this->drive->getConnectedEmail(),
            'next_session' => $this->drive->peekNextSessionName(),
            'shared_day' => $sharedDay,
            'shared_folder_url' => $sharedFolderUrl,
        ]);
    }

    public function auth()
    {
        try {
            return redirect()->away($this->drive->getAuthUrl());
        } catch (Throwable $e) {
            return response(
                '<h2>Konfigurasi Google Drive Belum Lengkap</h2><p>' . e($e->getMessage()) . '</p>',
                400
            );
        }
    }

    public function callback(Request $request)
    {
        if ($request->has('error')) {
            return response(
                '<h2>Otorisasi Dibatalkan</h2><p>' . e($request->query('error')) . '</p>',
                400
            );
        }

        $code = $request->query('code');
        if (!$code) {
            return response('<h2>Kode OAuth tidak ditemukan.</h2>', 400);
        }

        try {
            $tokens = $this->drive->handleCallback($code);
            $email = e($tokens['email'] ?? 'Akun Google HMTI Fair');
            return response(<<<HTML
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Google Drive Terhubung — HMTI Photo Station</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #07090e; color: #f8fafc; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; }
    .card { background: #111827; border: 1px solid rgba(251,191,36,0.4); border-radius: 20px; padding: 32px; max-width: 440px; text-align: center; }
    h1 { color: #fbbf24; font-size: 22px; margin: 0 0 12px; }
    p { color: #cbd5e1; font-size: 14px; line-height: 1.6; }
    .badge { display: inline-block; background: rgba(16,185,129,0.2); color: #6ee7b7; padding: 6px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; margin-bottom: 16px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">BERHASIL TERHUBUNG</div>
    <h1>Google Drive Siap Dipakai!</h1>
    <p>Akun <strong>{$email}</strong> sudah terhubung.<br/>Tab ini akan tertutup otomatis atau silakan tutup dan kembali ke <strong>Meja Operator</strong>.</p>
  </div>
  <script>setTimeout(() => { window.close(); }, 1800);</script>
</body>
</html>
HTML);
        } catch (Throwable $e) {
            return response('<h2>Gagal Menghubungkan Google Drive</h2><p>' . e($e->getMessage()) . '</p>', 500);
        }
    }

    public function disconnect()
    {
        $this->drive->disconnect();
        return response()->json(['success' => true]);
    }
}
