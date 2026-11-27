<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use RuntimeException;

class GoogleDriveService
{
    private string $tokenPath;
    private string $counterPath;
    private string $foldersPath;

    public function __construct()
    {
        $this->tokenPath = storage_path('app/google_drive_tokens.json');
        $this->counterPath = storage_path('app/drive_session_counter.txt');
        $this->foldersPath = storage_path('app/google_drive_folders.json');
    }

    public function isConfigured(): bool
    {
        return !empty(config('services.google_drive.client_id'))
            && !empty(config('services.google_drive.client_secret'));
    }

    public function isConnected(): bool
    {
        $tokens = $this->readTokens();
        return !empty($tokens['refresh_token']);
    }

    public function getConnectedEmail(): ?string
    {
        $tokens = $this->readTokens();
        return $tokens['email'] ?? null;
    }

    public function getAuthUrl(): string
    {
        if (!$this->isConfigured()) {
            throw new RuntimeException('GOOGLE_DRIVE_CLIENT_ID dan GOOGLE_DRIVE_CLIENT_SECRET belum diisi di backend/.env');
        }

        $query = http_build_query([
            'client_id' => config('services.google_drive.client_id'),
            'redirect_uri' => config('services.google_drive.redirect_uri'),
            'response_type' => 'code',
            'scope' => 'https://www.googleapis.com/auth/drive.file',
            'access_type' => 'offline',
            'prompt' => 'consent',
        ]);

        return 'https://accounts.google.com/o/oauth2/v2/auth?' . $query;
    }

    public function handleCallback(string $code): array
    {
        $response = Http::asForm()->post('https://oauth2.googleapis.com/token', [
            'code' => $code,
            'client_id' => config('services.google_drive.client_id'),
            'client_secret' => config('services.google_drive.client_secret'),
            'redirect_uri' => config('services.google_drive.redirect_uri'),
            'grant_type' => 'authorization_code',
        ]);

        if (!$response->successful()) {
            throw new RuntimeException('Gagal menukar kode OAuth Google: ' . $response->body());
        }

        $data = $response->json();
        $existing = $this->readTokens();
        $refreshToken = $data['refresh_token'] ?? ($existing['refresh_token'] ?? null);

        if (!$refreshToken) {
            throw new RuntimeException('Refresh token tidak diterima dari Google. Coba hubungkan ulang dengan prompt consent.');
        }

        $email = $this->fetchAccountEmail($data['access_token']) ?? ($existing['email'] ?? null);

        $saved = [
            'access_token' => $data['access_token'],
            'refresh_token' => $refreshToken,
            'expires_at' => time() + (int) ($data['expires_in'] ?? 3500),
            'email' => $email,
        ];

        $this->writeTokens($saved);
        return $saved;
    }

    public function disconnect(): void
    {
        if (file_exists($this->tokenPath)) {
            @unlink($this->tokenPath);
        }
        if (file_exists($this->foldersPath)) {
            @unlink($this->foldersPath);
        }
    }

    public function resolveEventDay(?int $override = null): int
    {
        if ($override === 1 || $override === 2) {
            return $override;
        }
        return date('Y-m-d') >= '2026-11-29' ? 2 : 1;
    }

    public function ensureFolderStructure(): array
    {
        $cached = $this->readJsonFile($this->foldersPath);
        if (
            !empty($cached['root_id']) &&
            !empty($cached['day1_id']) &&
            !empty($cached['day2_id']) &&
            !empty($cached['frame_root_id'])
        ) {
            return $cached;
        }

        $accessToken = $this->getValidAccessToken();
        $configuredRoot = config('services.google_drive.root_folder_id');
        $rootId = !empty($configuredRoot)
            ? $configuredRoot
            : ($cached['root_id'] ?? $this->createFolder($accessToken, 'HMTI Fair Station'));

        $day1Id = $cached['day1_id'] ?? $this->createFolder($accessToken, 'Foto Bersama Day 1', $rootId, true);
        $day2Id = $cached['day2_id'] ?? $this->createFolder($accessToken, 'Foto Bersama Day 2', $rootId, true);
        $frameRootId = $cached['frame_root_id'] ?? $this->createFolder($accessToken, 'Foto Frame', $rootId, false);

        $structure = [
            'root_id' => $rootId,
            'day1_id' => $day1Id,
            'day2_id' => $day2Id,
            'frame_root_id' => $frameRootId,
        ];

        $this->writeJsonFile($this->foldersPath, $structure);
        return $structure;
    }

    public function getSharedFolderUrl(?int $day = null): ?string
    {
        if (!$this->isConnected()) {
            return null;
        }
        $structure = $this->ensureFolderStructure();
        $resolvedDay = $this->resolveEventDay($day);
        $folderId = $resolvedDay === 2 ? $structure['day2_id'] : $structure['day1_id'];
        return "https://drive.google.com/drive/folders/{$folderId}";
    }

    public function uploadRawToSharedFolder(string $filePath, ?int $day = null): array
    {
        if (!file_exists($filePath)) {
            throw new RuntimeException("File tidak ditemukan: {$filePath}");
        }

        $bytes = @file_get_contents($filePath);
        if ($bytes === false) {
            throw new RuntimeException("Gagal membaca file: {$filePath}");
        }

        $accessToken = $this->getValidAccessToken();
        $structure = $this->ensureFolderStructure();
        $resolvedDay = $this->resolveEventDay($day);
        $targetFolderId = $resolvedDay === 2 ? $structure['day2_id'] : $structure['day1_id'];
        $folderLabel = $resolvedDay === 2 ? 'Foto Bersama Day 2' : 'Foto Bersama Day 1';

        $fileName = basename($filePath);
        $ext = strtolower(pathinfo($fileName, PATHINFO_EXTENSION));
        $mimeType = $ext === 'png' ? 'image/png' : 'image/jpeg';

        $this->uploadBinaryFile($accessToken, $targetFolderId, $fileName, $mimeType, $bytes);

        return [
            'file_name' => $fileName,
            'day' => $resolvedDay,
            'folder_name' => $folderLabel,
            'folder_url' => "https://drive.google.com/drive/folders/{$targetFolderId}",
        ];
    }

    public function peekNextSessionName(): string
    {
        $current = file_exists($this->counterPath)
            ? (int) trim((string) @file_get_contents($this->counterPath))
            : 0;
        return $this->formatSessionName($current + 1);
    }

    /**
     * Create a sequential folder (HMTI_Fair_0001, ...) and upload framed + raw photos into it.
     *
     * @param  string[]  $rawFilePaths
     */
    public function uploadSession(string $framedBytes, string $framedExtension, array $rawFilePaths = []): array
    {
        $accessToken = $this->getValidAccessToken();
        $structure = $this->ensureFolderStructure();
        $sessionNumber = $this->reserveNextSessionNumber();
        $sessionName = $this->formatSessionName($sessionNumber);

        // 1. Create folder HMTI_Fair_xxxx inside "Foto Frame"
        $folderId = $this->createFolder($accessToken, $sessionName, $structure['frame_root_id'], true);

        $uploadedFiles = [];

        // 3. Upload framed photo
        $framedName = "{$sessionName}_frame.{$framedExtension}";
        $mimeType = $framedExtension === 'png' ? 'image/png' : 'image/jpeg';
        $this->uploadBinaryFile($accessToken, $folderId, $framedName, $mimeType, $framedBytes);
        $uploadedFiles[] = $framedName;

        // 4. Upload raw camera files used in this session
        foreach (array_values(array_unique($rawFilePaths)) as $index => $rawPath) {
            if (!is_string($rawPath) || !file_exists($rawPath)) {
                continue;
            }
            $rawBytes = @file_get_contents($rawPath);
            if ($rawBytes === false) {
                continue;
            }
            $rawBaseName = basename($rawPath);
            $ext = strtolower(pathinfo($rawBaseName, PATHINFO_EXTENSION));
            $rawMime = $ext === 'png' ? 'image/png' : 'image/jpeg';
            $targetName = sprintf('%s_raw_%02d_%s', $sessionName, $index + 1, $rawBaseName);

            $this->uploadBinaryFile($accessToken, $folderId, $targetName, $rawMime, $rawBytes);
            $uploadedFiles[] = $targetName;
        }

        return [
            'session_name' => $sessionName,
            'folder_id' => $folderId,
            'drive_url' => "https://drive.google.com/drive/folders/{$folderId}",
            'uploaded_files' => $uploadedFiles,
        ];
    }

    private function uploadBinaryFile(string $accessToken, string $folderId, string $fileName, string $mimeType, string $bytes): void
    {
        $metadata = json_encode([
            'name' => $fileName,
            'parents' => [$folderId],
        ]);

        $boundary = 'hmti_drive_' . bin2hex(random_bytes(8));
        $body = "--{$boundary}\r\n"
            . "Content-Type: application/json; charset=UTF-8\r\n\r\n"
            . "{$metadata}\r\n"
            . "--{$boundary}\r\n"
            . "Content-Type: {$mimeType}\r\n\r\n"
            . $bytes . "\r\n"
            . "--{$boundary}--";

        $res = Http::withToken($accessToken)
            ->withBody($body, "multipart/related; boundary={$boundary}")
            ->timeout(45)
            ->post('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name');

        if (!$res->successful()) {
            throw new RuntimeException("Gagal mengupload {$fileName} ke Drive: " . $res->body());
        }
    }

    private function getValidAccessToken(): string
    {
        $tokens = $this->readTokens();
        if (empty($tokens['refresh_token'])) {
            throw new RuntimeException('Akun Google Drive belum dihubungkan.');
        }

        if (!empty($tokens['access_token']) && ($tokens['expires_at'] ?? 0) > time() + 60) {
            return $tokens['access_token'];
        }

        $res = Http::asForm()->post('https://oauth2.googleapis.com/token', [
            'client_id' => config('services.google_drive.client_id'),
            'client_secret' => config('services.google_drive.client_secret'),
            'refresh_token' => $tokens['refresh_token'],
            'grant_type' => 'refresh_token',
        ]);

        if (!$res->successful()) {
            throw new RuntimeException('Gagal memperbarui token Google Drive: ' . $res->body());
        }

        $data = $res->json();
        $tokens['access_token'] = $data['access_token'];
        $tokens['expires_at'] = time() + (int) ($data['expires_in'] ?? 3500);
        $this->writeTokens($tokens);

        return $tokens['access_token'];
    }

    private function fetchAccountEmail(string $accessToken): ?string
    {
        $res = Http::withToken($accessToken)
            ->get('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)');
        if ($res->successful()) {
            return $res->json('user.emailAddress');
        }
        return null;
    }

    private function reserveNextSessionNumber(): int
    {
        $dir = dirname($this->counterPath);
        if (!is_dir($dir)) {
            @mkdir($dir, 0777, true);
        }

        $fp = fopen($this->counterPath, 'c+');
        if ($fp === false) {
            throw new RuntimeException('Tidak dapat membuka counter sesi Drive.');
        }

        try {
            flock($fp, LOCK_EX);
            $content = stream_get_contents($fp);
            $current = (int) trim((string) $content);
            $next = $current + 1;
            ftruncate($fp, 0);
            rewind($fp);
            fwrite($fp, (string) $next);
            fflush($fp);
            return $next;
        } finally {
            flock($fp, LOCK_UN);
            fclose($fp);
        }
    }

    private function formatSessionName(int $number): string
    {
        return 'HMTI_Fair_' . str_pad((string) $number, 4, '0', STR_PAD_LEFT);
    }

    private function createFolder(string $accessToken, string $name, ?string $parentId = null, bool $makePublic = false): string
    {
        $payload = [
            'name' => $name,
            'mimeType' => 'application/vnd.google-apps.folder',
        ];
        if (!empty($parentId)) {
            $payload['parents'] = [$parentId];
        }

        $folderRes = Http::withToken($accessToken)
            ->post('https://www.googleapis.com/drive/v3/files?fields=id,name', $payload);

        if (!$folderRes->successful()) {
            throw new RuntimeException("Gagal membuat folder {$name} di Google Drive: " . $folderRes->body());
        }

        $folderId = $folderRes->json('id');

        if ($makePublic) {
            $permRes = Http::withToken($accessToken)
                ->post("https://www.googleapis.com/drive/v3/files/{$folderId}/permissions", [
                    'role' => 'reader',
                    'type' => 'anyone',
                ]);

            if (!$permRes->successful()) {
                throw new RuntimeException("Gagal membuka akses publik folder {$name}: " . $permRes->body());
            }
        }

        return $folderId;
    }

    private function readTokens(): array
    {
        return $this->readJsonFile($this->tokenPath);
    }

    private function writeTokens(array $tokens): void
    {
        $this->writeJsonFile($this->tokenPath, $tokens);
    }

    private function readJsonFile(string $path): array
    {
        if (!file_exists($path)) {
            return [];
        }
        $decoded = json_decode((string) @file_get_contents($path), true);
        return is_array($decoded) ? $decoded : [];
    }

    private function writeJsonFile(string $path, array $data): void
    {
        $dir = dirname($path);
        if (!is_dir($dir)) {
            @mkdir($dir, 0777, true);
        }
        file_put_contents($path, json_encode($data, JSON_PRETTY_PRINT));
    }
}
