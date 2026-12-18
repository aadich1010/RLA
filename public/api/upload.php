<?php
declare(strict_types=1);

/**
 * ============================================================================
 * REHMAT LAW ASSOCIATES — SECURE FILE UPLOAD API (/api/upload.php)
 * ============================================================================
 * Authenticated Admin-only file upload handler storing validated PDFs, Videos,
 * and Images under /uploads/{pdfs,videos,images}/ with strict MIME, extension,
 * binary magic-byte, and file-size enforcement.
 * ============================================================================
 */

require_once __DIR__ . '/config.php';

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
            UPLOAD_ERR_INI_SIZE => 'Uploaded file exceeds the server PHP upload_max_filesize limit.',
            UPLOAD_ERR_FORM_SIZE => 'Uploaded file exceeds the maximum allowed form size.',
            UPLOAD_ERR_PARTIAL => 'File upload was interrupted. Please try again.',
            UPLOAD_ERR_NO_FILE => 'No file was attached to the upload request.',
            UPLOAD_ERR_NO_TMP_DIR => 'Server temporary upload folder is unavailable.',
            UPLOAD_ERR_CANT_WRITE => 'Server could not write uploaded file to disk.',
            UPLOAD_ERR_EXTENSION => 'File upload was blocked by a server PHP extension.',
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

    $ext = strtolower((string)pathinfo($origName, PATHINFO_EXTENSION));
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $detectedMime = strtolower((string)$finfo->file($tmpPath));

    $kind = strtolower(trim($kind));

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
        // Binary magic signature check (%PDF-)
        $fh = fopen($tmpPath, 'rb');
        $header = $fh ? (string)fread($fh, 5) : '';
        if ($fh) fclose($fh);
        if ($header !== '%PDF-') {
            return ['ok' => false, 'error' => 'File content failed PDF binary signature verification.', 'status' => 400];
        }
        $subDir = 'pdfs';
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
            return ['ok' => false, 'error' => 'Invalid video file MIME type detected (' . $detectedMime . ').', 'status' => 400];
        }
        $subDir = 'videos';
        $finalMime = $detectedMime === 'application/octet-stream' ? 'video/mp4' : $detectedMime;
    } elseif ($kind === 'image') {
        $maxBytes = 10 * 1024 * 1024; // 10 MB
        if ($size > $maxBytes) {
            return ['ok' => false, 'error' => 'Image file exceeds the maximum allowed size of 10 MB.', 'status' => 413];
        }
        $allowedExt = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
        if (!in_array($ext, $allowedExt, true)) {
            return ['ok' => false, 'error' => 'Only JPG, PNG, WebP, or GIF images are permitted.', 'status' => 400];
        }
        $allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
        if (!in_array($detectedMime, $allowedMimes, true) || @getimagesize($tmpPath) === false) {
            return ['ok' => false, 'error' => 'File content failed image verification.', 'status' => 400];
        }
        $subDir = 'images';
        $finalMime = $detectedMime;
    } else {
        return ['ok' => false, 'error' => 'Unsupported upload type. Use pdf, video, or image.', 'status' => 400];
    }

    // Build collision-resistant sanitized filename
    $baseStem = (string)pathinfo($origName, PATHINFO_FILENAME);
    $safeStem = strtolower((string)preg_replace('/[^a-zA-Z0-9]+/', '-', $baseStem));
    $safeStem = trim($safeStem, '-');
    $safeStem = substr($safeStem !== '' ? $safeStem : 'rla-file', 0, 56);
    $uniqueToken = bin2hex(random_bytes(6));
    $fileName = sprintf('%s-%d-%s.%s', $safeStem, (int)(microtime(true) * 1000), $uniqueToken, $ext);

    $targetDir = UPLOAD_ROOT_DIR . DIRECTORY_SEPARATOR . $subDir;
    if (!is_dir($targetDir) && !@mkdir($targetDir, 0755, true)) {
        return ['ok' => false, 'error' => 'Server upload directory could not be created. Check /uploads/ permissions (755).', 'status' => 500];
    }

    $destPath = $targetDir . DIRECTORY_SEPARATOR . $fileName;
    if (!@move_uploaded_file($tmpPath, $destPath)) {
        return ['ok' => false, 'error' => 'Failed to move uploaded file into /uploads/ storage.', 'status' => 500];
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
        require_admin();

        if ($method === 'POST') {
            $kind = strtolower(trim((string)($_POST['type'] ?? $_GET['type'] ?? 'pdf')));
            $file = $_FILES['file'] ?? $_FILES['pdfFile'] ?? $_FILES['videoFile'] ?? null;

            if (!is_array($file)) {
                json_error('No file attached in multipart upload.', 400);
            }

            $res = process_validated_upload($file, $kind);
            if (!$res['ok']) {
                json_error($res['error'], $res['status']);
            }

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
            $body = read_json_body(4096);
            $storagePath = isset($body['storagePath']) ? (string)$body['storagePath'] : (string)($_GET['path'] ?? '');
            if ($storagePath === '') {
                json_error('Missing storagePath parameter.', 400);
            }
            delete_uploaded_file_safe($storagePath);
            json_response(['success' => true]);
        }

        json_error('Method not allowed.', 405);
    } catch (Throwable $e) {
        error_log('[RLA API upload.php] ' . $e->getMessage());
        json_error('File upload encountered an unexpected error.', 500);
    }
}
