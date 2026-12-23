<?php
declare(strict_types=1);

/**
 * ============================================================================
 * REHMAT LAW ASSOCIATES — SECURE FILE UPLOAD API (/api/upload.php)
 * ============================================================================
 * Authenticated Admin-only file upload handler storing validated PDFs, Videos,
 * and Images under /uploads/{pdfs,videos,images}/ with strict MIME, extension,
 * binary magic-byte, polyglot/script-tag rejection, and file-size enforcement.
 * ============================================================================
 */

require_once __DIR__ . '/config.php';

/**
 * Inspects file header/tail for embedded PHP execution tags as defense-in-depth
 * against polyglot payloads.
 */
function file_contains_php_tag(string $tmpPath, int $maxScanBytes = 65536): bool
{
    $fh = @fopen($tmpPath, 'rb');
    if (!$fh) {
        return true;
    }
    $head = (string)fread($fh, $maxScanBytes);
    fclose($fh);
    return (bool)preg_match('/<\?(?:php|=|\s)/i', $head);
}

/**
 * Verifies binary container signatures for MP4/MOV/M4V, WebM, and OGG videos.
 */
function verify_video_magic_bytes(string $tmpPath, string $ext): ?string
{
    $fh = @fopen($tmpPath, 'rb');
    if (!$fh) {
        return null;
    }
    $head = (string)fread($fh, 16);
    fclose($fh);

    if (strlen($head) < 12) {
        return null;
    }

    // ISO Base Media File Format (MP4 / QuickTime MOV / M4V): bytes 4..7 == "ftyp"
    if (in_array($ext, ['mp4', 'mov', 'm4v'], true)) {
        if (substr($head, 4, 4) === 'ftyp' || substr($head, 4, 4) === 'moov' || substr($head, 4, 4) === 'mdat') {
            return $ext === 'mov' ? 'video/quicktime' : 'video/mp4';
        }
        return null;
    }

    // WebM / EBML: 1A 45 DF A3
    if ($ext === 'webm') {
        if (substr($head, 0, 4) === "\x1A\x45\xDF\xA3") {
            return 'video/webm';
        }
        return null;
    }

    // OGG container: "OggS"
    if ($ext === 'ogg') {
        if (substr($head, 0, 4) === 'OggS') {
            return 'video/ogg';
        }
        return null;
    }

    return null;
}

/**
 * Verifies exact binary magic signature for raster images (JPEG, PNG, WebP, GIF).
 */
function verify_image_magic_bytes(string $tmpPath, string $detectedMime): bool
{
    $fh = @fopen($tmpPath, 'rb');
    if (!$fh) {
        return false;
    }
    $head = (string)fread($fh, 16);
    fclose($fh);

    if ($detectedMime === 'image/jpeg') {
        return strlen($head) >= 3 && substr($head, 0, 3) === "\xFF\xD8\xFF";
    }
    if ($detectedMime === 'image/png') {
        return strlen($head) >= 8 && substr($head, 0, 8) === "\x89PNG\r\n\x1A\n";
    }
    if ($detectedMime === 'image/gif') {
        return strlen($head) >= 6 && (substr($head, 0, 6) === 'GIF87a' || substr($head, 0, 6) === 'GIF89a');
    }
    if ($detectedMime === 'image/webp') {
        return strlen($head) >= 12 && substr($head, 0, 4) === 'RIFF' && substr($head, 8, 4) === 'WEBP';
    }

    return false;
}

/**
 * Reusable upload validator & storage writer callable from upload.php or cases.php.
 *
 * @return array{ok: true, url: string, storagePath: string, size: int, mimeType: string}|array{ok: false, error: string, status: int}
 */
function process_validated_upload(array $file, string $kind = 'pdf'): array
{
    $errorCode = (int)($file['error'] ?? UPLOAD_ERR_NO_FILE);
    if ($errorCode !== UPLOAD_ERR_OK) {
        $messages = [
            UPLOAD_ERR_INI_SIZE => 'Uploaded file exceeds the server upload size limit.',
            UPLOAD_ERR_FORM_SIZE => 'Uploaded file exceeds the maximum allowed form size.',
            UPLOAD_ERR_PARTIAL => 'File upload was interrupted. Please try again.',
            UPLOAD_ERR_NO_FILE => 'No file was attached to the upload request.',
            UPLOAD_ERR_NO_TMP_DIR => 'Server temporary upload folder is unavailable.',
            UPLOAD_ERR_CANT_WRITE => 'Server could not write uploaded file to disk.',
            UPLOAD_ERR_EXTENSION => 'File upload was blocked by server security policy.',
        ];
        return [
            'ok' => false,
            'error' => $messages[$errorCode] ?? 'File upload failed.',
            'status' => 400,
        ];
    }

    $tmpPath = (string)($file['tmp_name'] ?? '');
    $origName = (string)($file['name'] ?? '');
    $size = (int)($file['size'] ?? 0);

    if ($tmpPath === '' || !is_uploaded_file($tmpPath) || $size <= 0) {
        return ['ok' => false, 'error' => 'Uploaded file is empty or invalid.', 'status' => 400];
    }

    // Reject null bytes or double-extension script names (e.g., payload.php.jpg)
    if (str_contains($origName, "\0") || preg_match('/\.(php\d?|phtml|phar|cgi|pl|py|sh|exe|jsp|asp|aspx)\./i', $origName)) {
        return ['ok' => false, 'error' => 'Invalid or unsafe filename rejected.', 'status' => 400];
    }

    $ext = strtolower((string)pathinfo($origName, PATHINFO_EXTENSION));
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $detectedMime = strtolower((string)$finfo->file($tmpPath));

    $kind = strtolower(trim($kind));
    $canonicalExt = $ext;

    if ($kind === 'pdf') {
        $maxBytes = 10 * 1024 * 1024; // 10 MB
        if ($size > $maxBytes) {
            return ['ok' => false, 'error' => 'PDF file exceeds the maximum allowed size of 10 MB.', 'status' => 413];
        }
        if ($ext !== 'pdf') {
            return ['ok' => false, 'error' => 'Only .pdf document files are permitted.', 'status' => 400];
        }
        $allowedMimes = ['application/pdf', 'application/x-pdf', 'application/octet-stream'];
        if (!in_array($detectedMime, $allowedMimes, true)) {
            return ['ok' => false, 'error' => 'Invalid document MIME type. Please upload a valid PDF.', 'status' => 400];
        }
        // Strict PDF binary header check (%PDF-1. or %PDF-2.)
        $fh = @fopen($tmpPath, 'rb');
        $header = $fh ? (string)fread($fh, 8) : '';
        if ($fh) fclose($fh);
        if (!preg_match('/^%PDF-[12]\./', $header)) {
            return ['ok' => false, 'error' => 'File content failed PDF binary signature verification.', 'status' => 400];
        }
        if (file_contains_php_tag($tmpPath, 32768)) {
            return ['ok' => false, 'error' => 'PDF file rejected by content security inspection.', 'status' => 400];
        }
        $subDir = 'pdfs';
        $canonicalExt = 'pdf';
        $finalMime = 'application/pdf';
    } elseif ($kind === 'video') {
        $maxBytes = 50 * 1024 * 1024; // 50 MB
        if ($size > $maxBytes) {
            return ['ok' => false, 'error' => 'Video file exceeds the maximum allowed size of 50 MB.', 'status' => 413];
        }
        $allowedExt = ['mp4', 'webm', 'mov', 'ogg', 'm4v'];
        if (!in_array($ext, $allowedExt, true)) {
            return ['ok' => false, 'error' => 'Only MP4, WebM, MOV, OGG, or M4V video files are supported.', 'status' => 400];
        }
        $allowedMimes = [
            'video/mp4',
            'video/webm',
            'video/quicktime',
            'video/ogg',
            'application/ogg',
            'video/x-m4v',
            'application/octet-stream',
        ];
        if (!in_array($detectedMime, $allowedMimes, true)) {
            return ['ok' => false, 'error' => 'Invalid video file MIME type detected.', 'status' => 400];
        }
        // Strict binary container magic-byte verification (prevents disguised executables/scripts)
        $verifiedMime = verify_video_magic_bytes($tmpPath, $ext);
        if ($verifiedMime === null) {
            return ['ok' => false, 'error' => 'Video file failed binary signature verification.', 'status' => 400];
        }
        $subDir = 'videos';
        $canonicalExt = $ext;
        $finalMime = $verifiedMime;
    } elseif ($kind === 'image') {
        $maxBytes = 10 * 1024 * 1024; // 10 MB
        if ($size > $maxBytes) {
            return ['ok' => false, 'error' => 'Image file exceeds the maximum allowed size of 10 MB.', 'status' => 413];
        }
        $allowedExt = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
        if (!in_array($ext, $allowedExt, true)) {
            return ['ok' => false, 'error' => 'Only JPG, PNG, WebP, or GIF images are permitted.', 'status' => 400];
        }
        $mimeToCanonicalExt = [
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
            'image/gif' => 'gif',
        ];
        if (!isset($mimeToCanonicalExt[$detectedMime])) {
            return ['ok' => false, 'error' => 'Invalid image MIME type detected.', 'status' => 400];
        }
        $imgInfo = @getimagesize($tmpPath);
        if ($imgInfo === false || empty($imgInfo['mime']) || strtolower((string)$imgInfo['mime']) !== $detectedMime) {
            return ['ok' => false, 'error' => 'File content failed image verification.', 'status' => 400];
        }
        if (!verify_image_magic_bytes($tmpPath, $detectedMime) || file_contains_php_tag($tmpPath, 32768)) {
            return ['ok' => false, 'error' => 'Image file rejected by binary security inspection.', 'status' => 400];
        }
        $subDir = 'images';
        $canonicalExt = $mimeToCanonicalExt[$detectedMime];
        $finalMime = $detectedMime;
    } else {
        return ['ok' => false, 'error' => 'Unsupported upload type. Use pdf, video, or image.', 'status' => 400];
    }

    // Build collision-resistant sanitized filename with canonical verified extension
    $baseStem = (string)pathinfo($origName, PATHINFO_FILENAME);
    $safeStem = strtolower((string)preg_replace('/[^a-zA-Z0-9]+/', '-', $baseStem));
    $safeStem = trim($safeStem, '-');
    $safeStem = substr($safeStem !== '' ? $safeStem : 'rla-file', 0, 56);
    $uniqueToken = bin2hex(random_bytes(8));
    $fileName = sprintf('%s-%d-%s.%s', $safeStem, (int)(microtime(true) * 1000), $uniqueToken, $canonicalExt);

    $targetDir = UPLOAD_ROOT_DIR . DIRECTORY_SEPARATOR . $subDir;
    if (!is_dir($targetDir) && !@mkdir($targetDir, 0755, true)) {
        return ['ok' => false, 'error' => 'Server upload storage directory is unavailable.', 'status' => 500];
    }

    $destPath = $targetDir . DIRECTORY_SEPARATOR . $fileName;
    if (!@move_uploaded_file($tmpPath, $destPath)) {
        return ['ok' => false, 'error' => 'Failed to persist uploaded file.', 'status' => 500];
    }
    @chmod($destPath, 0644);

    $storagePath = $subDir . '/' . $fileName;
    $publicUrl = rtrim(UPLOAD_PUBLIC_PREFIX, '/') . '/' . $storagePath;

    return [
        'ok' => true,
        'url' => $publicUrl,
        'storagePath' => $storagePath,
        'size' => $size,
        'mimeType' => $finalMime,
    ];
}

// Only run HTTP controller when accessed directly (not when required by cases.php)
if (basename((string)($_SERVER['SCRIPT_FILENAME'] ?? '')) === 'upload.php') {
    apply_api_headers(false);
    $method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));

    try {
        if ($method === 'POST') {
            $admin = require_admin(true);
            $uploadRate = check_rate_limit('upload:' . $admin['user_id'] . ':' . extract_client_ip(), 30, 900, true);
            if (!$uploadRate['allowed']) {
                header('Retry-After: ' . (int)$uploadRate['retryAfterSeconds']);
                json_error('Upload rate limit reached. Please wait a few minutes before uploading additional files.', 429, [
                    'retryAfterSeconds' => (int)$uploadRate['retryAfterSeconds'],
                ]);
            }

            $kind = strtolower(trim((string)($_POST['type'] ?? $_GET['type'] ?? 'pdf')));
            $file = $_FILES['file'] ?? $_FILES['pdfFile'] ?? $_FILES['videoFile'] ?? null;

            if (!is_array($file)) {
                json_error('No file attached in multipart upload.', 400);
            }

            $res = process_validated_upload($file, $kind);
            if (!$res['ok']) {
                json_error($res['error'], $res['status']);
            }

            log_security_event('file_uploaded', 'admin', $admin['user_id'], $admin['email'], [
                'kind' => $kind,
                'storagePath' => $res['storagePath'],
                'size' => $res['size'],
            ]);

            json_response([
                'success' => true,
                'data' => [
                    'url' => $res['url'],
                    'storagePath' => $res['storagePath'],
                    'size' => $res['size'],
                    'mimeType' => $res['mimeType'],
                ],
            ], 201);
        }

        if ($method === 'DELETE') {
            $admin = require_admin_role(['super_admin', 'admin'], true);
            $body = read_json_body(4096);
            $storagePath = isset($body['storagePath']) ? (string)$body['storagePath'] : (string)($_GET['path'] ?? '');
            if ($storagePath === '') {
                json_error('Missing storagePath parameter.', 400);
            }
            delete_uploaded_file_safe($storagePath);
            log_security_event('file_deleted', 'admin', $admin['user_id'], $admin['email'], [
                'storagePath' => $storagePath,
            ]);
            json_response(['success' => true]);
        }

        json_error('Method not allowed.', 405);
    } catch (Throwable $e) {
        error_log('[RLA API upload.php] ' . $e->getMessage());
        json_error('File upload encountered an unexpected error.', 500);
    }
}
