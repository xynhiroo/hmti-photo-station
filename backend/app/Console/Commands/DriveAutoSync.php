<?php

namespace App\Console\Commands;

use App\Services\GoogleDriveService;
use Illuminate\Console\Command;
use Throwable;

class DriveAutoSync extends Command
{
    protected $signature = 'drive:auto-sync {--day= : Override hari acara (1 atau 2)}';
    protected $description = 'Memantau C:\\Photobooth_Incoming dan otomatis mengupload foto mentah ke Google Drive (Foto Bersama Day 1 / Day 2)';

    public function handle(GoogleDriveService $drive): int
    {
        $incomingDir = 'C:\\Photobooth_Incoming';
        $statePath = storage_path('app/drive_synced_raw.json');
        $dayOverride = $this->option('day') ? (int) $this->option('day') : null;

        if (!is_dir($incomingDir)) {
            @mkdir($incomingDir, 0777, true);
        }

        $this->info("[DriveSync] Memantau folder: {$incomingDir}");
        $this->info('[DriveSync] Tekan Ctrl+C untuk berhenti.');

        $synced = $this->readState($statePath);

        while (true) {
            if (!$drive->isConnected()) {
                $this->warn('[DriveSync] Google Drive belum terhubung. Menunggu login via tombol Hubungkan Google Drive...');
                sleep(5);
                continue;
            }

            $files = glob($incomingDir . DIRECTORY_SEPARATOR . '*.{jpg,jpeg,png,JPG,JPEG,PNG}', GLOB_BRACE) ?: [];
            usort($files, fn ($a, $b) => filemtime($a) <=> filemtime($b));

            foreach ($files as $filePath) {
                $fileName = basename($filePath);
                $size = @filesize($filePath);
                if ($size === false || $size === 0) {
                    continue;
                }

                // Skip if already synced with same file size
                if (isset($synced[$fileName]) && $synced[$fileName]['size'] === $size) {
                    continue;
                }

                // Wait briefly to ensure camera tethering finished writing the file
                usleep(400000);
                clearstatcache(true, $filePath);
                $newSize = @filesize($filePath);
                if ($newSize !== $size) {
                    continue;
                }

                try {
                    $result = $drive->uploadRawToSharedFolder($filePath, $dayOverride);
                    $synced[$fileName] = [
                        'size' => $size,
                        'day' => $result['day'],
                        'uploaded_at' => date('c'),
                    ];
                    $this->writeState($statePath, $synced);
                    $this->info("[DriveSync] OK {$fileName} -> {$result['folder_name']}");
                } catch (Throwable $e) {
                    $this->error("[DriveSync] Gagal upload {$fileName}: {$e->getMessage()}");
                }
            }

            sleep(3);
        }
    }

    private function readState(string $path): array
    {
        if (!file_exists($path)) {
            return [];
        }
        $decoded = json_decode((string) @file_get_contents($path), true);
        return is_array($decoded) ? $decoded : [];
    }

    private function writeState(string $path, array $state): void
    {
        $dir = dirname($path);
        if (!is_dir($dir)) {
            @mkdir($dir, 0777, true);
        }
        file_put_contents($path, json_encode($state, JSON_PRETTY_PRINT));
    }
}
