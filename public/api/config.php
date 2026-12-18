<?php
declare(strict_types=1);

/**
 * ============================================================================
 * REHMAT LAW ASSOCIATES — CENTRALIZED PHP 8.2+ API CONFIGURATION & CORE LIBRARY
 * ============================================================================
 * Engineered for Hostinger Shared Hosting (Apache + PHP 8.2+ + MySQL/MariaDB).
 *
 * DEPLOYMENT:
 *   Update DB_HOST, DB_NAME, DB_USER, DB_PASS, JWT_SECRET, and SITE_URL below
 *   (or create an untracked `config.local.php` beside this file defining them).
 * ============================================================================
 */

// Block direct HTTP execution of config.php
if (basename((string)($_SERVER['SCRIPT_FILENAME'] ?? '')) === 'config.php') {
    http_response_code(403);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'error' => 'Direct access forbidden.']);
    exit;
}

// Optional untracked local override file (for local dev or Hostinger secret isolation)
if (is_file(__DIR__ . '/config.local.php')) {
    require_once __DIR__ . '/config.local.php';
}

// ----------------------------------------------------------------------------
// 1. HOSTINGER MYSQL DATABASE CREDENTIALS
// ----------------------------------------------------------------------------
if (!defined('DB_HOST')) define('DB_HOST', getenv('RLA_DB_HOST') ?: 'localhost');
if (!defined('DB_PORT')) define('DB_PORT', getenv('RLA_DB_PORT') ?: '3306');
if (!defined('DB_NAME')) define('DB_NAME', getenv('RLA_DB_NAME') ?: 'u000000000_rehmatlaw');
if (!defined('DB_USER')) define('DB_USER', getenv('RLA_DB_USER') ?: 'u000000000_rlauser');
if (!defined('DB_PASS')) define('DB_PASS', getenv('RLA_DB_PASS') ?: 'REPLACE_WITH_HOSTINGER_DB_PASSWORD');
if (!defined('DB_CHARSET')) define('DB_CHARSET', 'utf8mb4');

// ----------------------------------------------------------------------------
// 2. SECURITY, JWT & SESSION CONFIGURATION
//    IMPORTANT: Replace JWT_SECRET with a unique 64-char random hex string
//    before deploying to production (see DEPLOYMENT_GUIDE.md).
// ----------------------------------------------------------------------------
if (!defined('JWT_SECRET')) {
    define('JWT_SECRET', getenv('RLA_JWT_SECRET') ?: 'CHANGE_THIS_TO_A_64_CHAR_RANDOM_HEX_SECRET_BEFORE_GOING_LIVE_2026');
}
if (!defined('JWT_TTL_SECONDS')) define('JWT_TTL_SECONDS', 60 * 60 * 12); // 12 hours
if (!defined('ADMIN_COOKIE_NAME')) define('ADMIN_COOKIE_NAME', 'rla_admin_jwt');
if (!defined('MEMBER_COOKIE_NAME')) define('MEMBER_COOKIE_NAME', 'rla_member_jwt');
if (!defined('DEFAULT_ADMIN_EMAIL_DOMAIN')) define('DEFAULT_ADMIN_EMAIL_DOMAIN', 'rehmatlaw.pk');

// ----------------------------------------------------------------------------
// 3. SITE, CORS & UPLOADS CONFIGURATION
// ----------------------------------------------------------------------------
if (!defined('SITE_URL')) define('SITE_URL', getenv('RLA_SITE_URL') ?: '');
if (!defined('ALLOWED_ORIGINS')) {
    // Comma-separated list of allowed origins for CORS, or empty for same-origin only
    define('ALLOWED_ORIGINS', getenv('RLA_ALLOWED_ORIGINS') ?: '');
}
if (!defined('PUBLIC_ROOT_DIR')) define('PUBLIC_ROOT_DIR', dirname(__DIR__));
if (!defined('UPLOAD_ROOT_DIR')) define('UPLOAD_ROOT_DIR', PUBLIC_ROOT_DIR . DIRECTORY_SEPARATOR . 'uploads');
if (!defined('UPLOAD_PUBLIC_PREFIX')) define('UPLOAD_PUBLIC_PREFIX', '/uploads');

// ----------------------------------------------------------------------------
// 4. OPTIONAL EMAIL NOTIFICATION & COURT PORTAL CONFIGURATION
// ----------------------------------------------------------------------------
if (!defined('NOTIFICATION_ADMIN_EMAIL')) define('NOTIFICATION_ADMIN_EMAIL', getenv('RLA_NOTIFICATION_ADMIN_EMAIL') ?: '');
if (!defined('NOTIFICATION_FROM_EMAIL')) define('NOTIFICATION_FROM_EMAIL', getenv('RLA_NOTIFICATION_FROM_EMAIL') ?: 'no-reply@rehmatlaw.pk');
if (!defined('COURT_PORTAL_LIVE_ENABLED')) define('COURT_PORTAL_LIVE_ENABLED', true);
if (!defined('COURT_SYNC_WORKER_KEY')) define('COURT_SYNC_WORKER_KEY', getenv('RLA_COURT_SYNC_WORKER_KEY') ?: '');

// ----------------------------------------------------------------------------
// 5. GLOBAL RUNTIME HARDENING
// ----------------------------------------------------------------------------
ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);
date_default_timezone_set('UTC');

// ----------------------------------------------------------------------------
// 6. CORS, SECURITY HEADERS & JSON RESPONSE HELPERS
// ----------------------------------------------------------------------------
function is_https_request(): bool
{
    if (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off') {
        return true;
    }
    if ((int)($_SERVER['SERVER_PORT'] ?? 0) === 443) {
        return true;
    }
    $forwardedProto = strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? ''));
    return $forwardedProto === 'https';
}

function apply_api_headers(bool $allowPublicCache = false): void
{
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('X-Robots-Tag: noindex, nofollow');

    if ($allowPublicCache) {
        header('Cache-Control: public, max-age=30');
    } else {
        header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
        header('Pragma: no-cache');
        header('Expires: 0');
    }

    // Strict CORS reflection only for explicitly allowed origins or same-host dev origins
    $origin = trim((string)($_SERVER['HTTP_ORIGIN'] ?? ''));
    if ($origin !== '') {
        $allowedList = array_filter(array_map('trim', explode(',', ALLOWED_ORIGINS)));
        $host = (string)($_SERVER['HTTP_HOST'] ?? '');
        $isLocalDev = (bool)preg_match('#^https?://(localhost|127\.0\.0\.1)(:\d+)?$#i', $origin);
        $isSameHost = $host !== '' && (strcasecmp(parse_url($origin, PHP_URL_HOST) . (parse_url($origin, PHP_URL_PORT) ? ':' . parse_url($origin, PHP_URL_PORT) : ''), $host) === 0);

        if ($isSameHost || $isLocalDev || in_array($origin, $allowedList, true)) {
            header('Access-Control-Allow-Origin: ' . $origin);
            header('Access-Control-Allow-Credentials: true');
            header('Vary: Origin');
        }
    }

    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Sync-Worker-Key');

    if (strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET')) === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

function json_response(array $payload, int $status = 200, array $extraHeaders = []): never
{
    http_response_code($status);
    foreach ($extraHeaders as $key => $val) {
        header($key . ': ' . $val);
    }
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function json_error(string $message, int $status = 400, array $extra = []): never
{
    json_response(array_merge(['success' => false, 'error' => $message], $extra), $status);
}

/**
 * Safely reads and decodes a bounded JSON request body.
 */
function read_json_body(int $maxBytes = 262144): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    if (strlen($raw) > $maxBytes) {
        json_error('Request payload exceeds allowed size limit.', 413);
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        json_error('Invalid JSON request payload.', 400);
    }
    return $decoded;
}

// ----------------------------------------------------------------------------
// 7. PDO MYSQL CONNECTION SINGLETON
// ----------------------------------------------------------------------------
function get_db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=%s',
        DB_HOST,
        DB_PORT,
        DB_NAME,
        DB_CHARSET
    );

    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
            PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci, time_zone = '+00:00'",
        ]);
    } catch (PDOException $e) {
        error_log('[RLA API] Database connection failed: ' . $e->getMessage());
        json_error(
            'Database service is temporarily unavailable. Verify Hostinger MySQL credentials in api/config.php.',
            503
        );
    }

    return $pdo;
}

/**
 * Returns the PDO connection if MySQL is available, or null when running in
 * live-portal-only mode (e.g., local preview without MySQL or transient DB outage).
 */
function get_db_optional(): ?PDO
{
    static $attempted = false;
    static $pdo = null;

    if ($pdo instanceof PDO) {
        return $pdo;
    }
    if ($attempted) {
        return null;
    }
    $attempted = true;

    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=%s',
        DB_HOST,
        DB_PORT,
        DB_NAME,
        DB_CHARSET
    );

    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
            PDO::ATTR_TIMEOUT => 3,
            PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci, time_zone = '+00:00'",
        ]);
        return $pdo;
    } catch (Throwable $e) {
        error_log('[RLA API] Optional DB connection unavailable: ' . $e->getMessage());
        return null;
    }
}

function get_court_sync_worker_key(): string
{
    if (defined('COURT_SYNC_WORKER_KEY') && trim((string)COURT_SYNC_WORKER_KEY) !== '') {
        return trim((string)COURT_SYNC_WORKER_KEY);
    }
    return hash_hmac('sha256', 'rla-court-sync-worker-v1', JWT_SECRET);
}

function is_valid_sync_worker_request(): bool
{
    $provided = trim((string)($_SERVER['HTTP_X_SYNC_WORKER_KEY'] ?? ''));
    if ($provided !== '' && hash_equals(get_court_sync_worker_key(), $provided)) {
        return true;
    }
    return get_authenticated_admin() !== null;
}

// ----------------------------------------------------------------------------
// 8. PURE-PHP HS256 JWT AUTHENTICATION & COOKIE MANAGEMENT
// ----------------------------------------------------------------------------
function base64url_encode(string $data): string
{
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64url_decode(string $data): string
{
    $remainder = strlen($data) % 4;
    if ($remainder > 0) {
        $data .= str_repeat('=', 4 - $remainder);
    }
    $decoded = base64_decode(strtr($data, '-_', '+/'), true);
    return $decoded === false ? '' : $decoded;
}

function jwt_encode(array $claims, int $ttlSeconds = JWT_TTL_SECONDS): string
{
    $now = time();
    $header = base64url_encode((string)json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
    $payloadData = array_merge($claims, [
        'iat' => $now,
        'exp' => $now + $ttlSeconds,
    ]);
    $payload = base64url_encode((string)json_encode($payloadData));
    $signature = base64url_encode(hash_hmac('sha256', $header . '.' . $payload, JWT_SECRET, true));
    return $header . '.' . $payload . '.' . $signature;
}

function jwt_decode(?string $token): ?array
{
    if (!$token || substr_count($token, '.') !== 2) {
        return null;
    }
    [$headerB64, $payloadB64, $sigB64] = explode('.', $token, 3);
    $expectedSig = base64url_encode(hash_hmac('sha256', $headerB64 . '.' . $payloadB64, JWT_SECRET, true));
    if (!hash_equals($expectedSig, $sigB64)) {
        return null;
    }
    $payloadJson = base64url_decode($payloadB64);
    $payload = json_decode($payloadJson, true);
    if (!is_array($payload)) {
        return null;
    }
    if (isset($payload['exp']) && (int)$payload['exp'] < time()) {
        return null;
    }
    return $payload;
}

function set_auth_cookie(string $name, string $value, int $ttlSeconds = JWT_TTL_SECONDS): void
{
    setcookie($name, $value, [
        'expires' => $ttlSeconds > 0 ? time() + $ttlSeconds : time() - 3600,
        'path' => '/',
        'secure' => is_https_request(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function clear_auth_cookie(string $name): void
{
    set_auth_cookie($name, '', -3600);
}

function extract_bearer_token(): ?string
{
    $header = (string)($_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    if (preg_match('/^Bearer\s+(.+)$/i', trim($header), $m)) {
        return trim($m[1]);
    }
    return null;
}

function get_authenticated_admin(): ?array
{
    $token = extract_bearer_token() ?? ($_COOKIE[ADMIN_COOKIE_NAME] ?? null);
    $claims = jwt_decode($token);
    if (!$claims || ($claims['scope'] ?? '') !== 'admin' || empty($claims['sub'])) {
        return null;
    }

    try {
        $pdo = get_db();
        $stmt = $pdo->prepare(
            'SELECT id, user_id, email, full_name, role, is_active
             FROM admin_users
             WHERE user_id = :uid AND is_active = 1
             LIMIT 1'
        );
        $stmt->execute([':uid' => (string)$claims['sub']]);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }
        return [
            'id' => (string)$row['id'],
            'user_id' => (string)$row['user_id'],
            'email' => (string)$row['email'],
            'full_name' => (string)$row['full_name'],
            'role' => (string)$row['role'],
        ];
    } catch (Throwable) {
        return null;
    }
}

function require_admin(): array
{
    $admin = get_authenticated_admin();
    if (!$admin) {
        json_error('Unauthorized administrator access. Please sign in to the Counsel Portal.', 401);
    }
    return $admin;
}

function get_authenticated_member(): ?array
{
    $token = extract_bearer_token() ?? ($_COOKIE[MEMBER_COOKIE_NAME] ?? null);
    $claims = jwt_decode($token);
    if (!$claims || ($claims['scope'] ?? '') !== 'member' || empty($claims['sub'])) {
        return null;
    }

    try {
        $pdo = get_db();
        $stmt = $pdo->prepare(
            'SELECT id, user_id, email, full_name, is_active
             FROM member_users
             WHERE user_id = :uid AND is_active = 1
             LIMIT 1'
        );
        $stmt->execute([':uid' => (string)$claims['sub']]);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }
        return [
            'id' => (string)$row['id'],
            'user_id' => (string)$row['user_id'],
            'email' => (string)$row['email'],
            'full_name' => (string)$row['full_name'],
            'role' => 'member',
        ];
    } catch (Throwable) {
        return null;
    }
}

function require_member_editor(): array
{
    $member = get_authenticated_member();
    if (!$member) {
        json_error('Unauthorized. Please sign in via DevOps Live Website Editor.', 401);
    }
    return $member;
}

function verify_admin_password_for_user(string $userId, string $plainPassword): bool
{
    if ($plainPassword === '') {
        return false;
    }
    $pdo = get_db();
    $stmt = $pdo->prepare('SELECT password_hash FROM admin_users WHERE user_id = :uid AND is_active = 1 LIMIT 1');
    $stmt->execute([':uid' => $userId]);
    $row = $stmt->fetch();
    if (!$row || empty($row['password_hash'])) {
        return false;
    }
    return password_verify($plainPassword, (string)$row['password_hash']);
}

// ----------------------------------------------------------------------------
// 9. RATE LIMITING (MYSQL-BACKED FOR SHARED HOSTING)
// ----------------------------------------------------------------------------
function extract_client_ip(): string
{
    $candidates = [
        $_SERVER['HTTP_CF_CONNECTING_IP'] ?? '',
        $_SERVER['HTTP_X_FORWARDED_FOR'] ?? '',
        $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0',
    ];
    foreach ($candidates as $raw) {
        $first = trim(explode(',', (string)$raw)[0]);
        if ($first !== '' && filter_var($first, FILTER_VALIDATE_IP)) {
            return $first;
        }
    }
    return '0.0.0.0';
}

function check_rate_limit(string $bucketKey, int $maxHits, int $windowSeconds, bool $increment = true): array
{
    try {
        $pdo = get_db();
        $now = time();
        $nowStr = gmdate('Y-m-d H:i:s', $now);

        $stmt = $pdo->prepare('SELECT hits, window_expires_at FROM rate_limits WHERE bucket_key = :k LIMIT 1');
        $stmt->execute([':k' => substr($bucketKey, 0, 191)]);
        $row = $stmt->fetch();

        if (!$row || strtotime((string)$row['window_expires_at'] . ' UTC') <= $now) {
            if ($increment) {
                $expStr = gmdate('Y-m-d H:i:s', $now + $windowSeconds);
                $upsert = $pdo->prepare(
                    'INSERT INTO rate_limits (bucket_key, hits, window_expires_at)
                     VALUES (:k, 1, :exp)
                     ON DUPLICATE KEY UPDATE hits = 1, window_expires_at = VALUES(window_expires_at)'
                );
                $upsert->execute([':k' => substr($bucketKey, 0, 191), ':exp' => $expStr]);
            }
            return ['allowed' => true, 'remaining' => max(0, $maxHits - 1), 'retryAfterSeconds' => 0];
        }

        $hits = (int)$row['hits'];
        $expiresAt = strtotime((string)$row['window_expires_at'] . ' UTC');
        $retryAfter = max(1, $expiresAt - $now);

        if ($hits >= $maxHits) {
            return ['allowed' => false, 'remaining' => 0, 'retryAfterSeconds' => $retryAfter];
        }

        if ($increment) {
            $upd = $pdo->prepare('UPDATE rate_limits SET hits = hits + 1 WHERE bucket_key = :k');
            $upd->execute([':k' => substr($bucketKey, 0, 191)]);
            $hits += 1;
        }

        return ['allowed' => true, 'remaining' => max(0, $maxHits - $hits), 'retryAfterSeconds' => 0];
    } catch (Throwable) {
        // Non-fatal fallback if rate_limits table isn't created yet
        return ['allowed' => true, 'remaining' => $maxHits, 'retryAfterSeconds' => 0];
    }
}

function clear_rate_limit(string $bucketKey): void
{
    try {
        $pdo = get_db();
        $stmt = $pdo->prepare('DELETE FROM rate_limits WHERE bucket_key = :k');
        $stmt->execute([':k' => substr($bucketKey, 0, 191)]);
    } catch (Throwable) {
        // Ignore
    }
}

// ----------------------------------------------------------------------------
// 10. DATA SANITIZATION, UUID, DATES & DOMAIN CONSTANTS
// ----------------------------------------------------------------------------
function generate_uuid_v4(): string
{
    $bytes = random_bytes(16);
    $bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
    $bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($bytes), 4));
}

function sanitize_text(?string $value, int $maxLength = 5000): string
{
    if ($value === null) {
        return '';
    }
    $clean = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $value) ?? '';
    $clean = trim($clean);
    if (mb_strlen($clean, 'UTF-8') > $maxLength) {
        $clean = mb_substr($clean, 0, $maxLength, 'UTF-8');
    }
    return $clean;
}

function sanitize_nullable(?string $value, int $maxLength = 5000): ?string
{
    $clean = sanitize_text($value, $maxLength);
    return $clean === '' ? null : $clean;
}

function is_valid_uuid(?string $value): bool
{
    return $value !== null && (bool)preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $value);
}

function is_valid_iso_date(?string $value): bool
{
    if ($value === null || !preg_match('/^\d{4}-\d{2}-\d{2}$/', trim($value))) {
        return false;
    }
    [$y, $m, $d] = array_map('intval', explode('-', trim($value)));
    return checkdate($m, $d, $y);
}

function normalize_iso_date(?string $value): ?string
{
    if ($value === null) return null;
    $trimmed = trim($value);
    return is_valid_iso_date($trimmed) ? $trimmed : null;
}

function to_iso_timestamp(?string $mysqlDatetime): ?string
{
    if ($mysqlDatetime === null || trim($mysqlDatetime) === '') {
        return null;
    }
    $ts = strtotime($mysqlDatetime . (str_contains($mysqlDatetime, 'T') ? '' : ' UTC'));
    if ($ts === false) {
        return $mysqlDatetime;
    }
    return gmdate('Y-m-d\TH:i:s\Z', $ts);
}

function resolve_login_email(string $identifier): string
{
    $lower = strtolower(trim($identifier));
    if ($lower === '') return '';
    return str_contains($lower, '@') ? $lower : $lower . '@' . DEFAULT_ADMIN_EMAIL_DOMAIN;
}

function is_safe_url(?string $raw): bool
{
    if ($raw === null || trim($raw) === '') return false;
    $trimmed = trim($raw);
    if (str_starts_with($trimmed, '/')) {
        return !str_starts_with($trimmed, '//');
    }
    $scheme = strtolower((string)parse_url($trimmed, PHP_URL_SCHEME));
    return in_array($scheme, ['http', 'https'], true);
}

function normalize_previous_hearing_dates(mixed $rawDates, ?string $singleFallback = null): array
{
    $list = [];
    if (is_array($rawDates)) {
        $list = $rawDates;
    } elseif (is_string($rawDates) && trim($rawDates) !== '') {
        $trimmed = trim($rawDates);
        if (str_starts_with($trimmed, '[')) {
            $decoded = json_decode($trimmed, true);
            if (is_array($decoded)) {
                $list = $decoded;
            }
        } else {
            $list = preg_split('/[,\n;|]+/', $trimmed) ?: [];
        }
    }

    $seen = [];
    $clean = [];
    foreach ($list as $item) {
        if (!is_string($item)) continue;
        $d = trim($item);
        if (is_valid_iso_date($d) && !isset($seen[$d])) {
            $seen[$d] = true;
            $clean[] = $d;
        }
    }

    if (count($clean) === 0 && $singleFallback !== null && is_valid_iso_date($singleFallback)) {
        $clean[] = trim($singleFallback);
    }

    return array_slice($clean, 0, 200);
}

function get_latest_previous_date(array $dates): ?string
{
    if (count($dates) === 0) return null;
    $latest = $dates[0];
    foreach ($dates as $d) {
        if ($d > $latest) $latest = $d;
    }
    return $latest;
}

function parse_case_number_and_year(string $rawCaseNumber, ?string $fallbackYear = null): array
{
    $normalized = strtoupper(trim((string)preg_replace('/\s+/', ' ', $rawCaseNumber)));
    $currentYear = (int)gmdate('Y');
    $safeFallback = ($fallbackYear !== null && preg_match('/^\d{4}$/', trim($fallbackYear)))
        ? trim($fallbackYear)
        : (string)$currentYear;

    if (preg_match('/^(.+?)\s*\/\s*(\d{2}|\d{4})$/', $normalized, $m)) {
        $base = trim($m[1]);
        $rawYear = $m[2];
        $resolvedYear = $rawYear;
        if (strlen($rawYear) === 2) {
            $twoDigit = (int)$rawYear;
            $currTwo = $currentYear % 100;
            $resolvedYear = ($twoDigit <= $currTwo + 1) ? ('20' . $rawYear) : ('19' . $rawYear);
        }
        $numYear = (int)$resolvedYear;
        if ($base !== '' && $numYear >= 1947 && $numYear <= $currentYear + 1) {
            return ['caseNumber' => $base, 'caseYear' => $resolvedYear];
        }
    }

    return ['caseNumber' => $normalized, 'caseYear' => $safeFallback];
}

function extract_youtube_id(?string $input): ?string
{
    if ($input === null || trim($input) === '') return null;
    $trimmed = trim($input);
    $url = preg_match('#^https?://#i', $trimmed) ? $trimmed : 'https://' . $trimmed;
    $parts = parse_url($url);
    if (!is_array($parts) || empty($parts['host'])) return null;

    $host = strtolower((string)$parts['host']);
    $allowedHosts = [
        'youtube.com', 'www.youtube.com', 'm.youtube.com',
        'youtu.be', 'www.youtu.be',
        'youtube-nocookie.com', 'www.youtube-nocookie.com',
    ];
    if (!in_array($host, $allowedHosts, true)) return null;

    $candidate = null;
    $pathSegments = array_values(array_filter(explode('/', (string)($parts['path'] ?? ''))));
    parse_str((string)($parts['query'] ?? ''), $queryParams);

    if ($host === 'youtu.be' || $host === 'www.youtu.be') {
        $candidate = $pathSegments[0] ?? null;
    } else {
        if (($pathSegments[0] ?? '') === 'watch' && !empty($queryParams['v'])) {
            $candidate = (string)$queryParams['v'];
        } elseif (in_array($pathSegments[0] ?? '', ['embed', 'shorts', 'live'], true) && !empty($pathSegments[1])) {
            $candidate = $pathSegments[1];
        } elseif (!empty($queryParams['v'])) {
            $candidate = (string)$queryParams['v'];
        }
    }

    if ($candidate !== null && preg_match('/^[A-Za-z0-9_-]{11}$/', $candidate)) {
        return $candidate;
    }
    return null;
}

function get_courts_catalog(): array
{
    return [
        'LHC' => ['name' => 'Lahore High Court', 'short' => 'LHC', 'portal' => 'https://data.lhc.gov.pk/case_management/last_hearing_status'],
        'LHC_MULTAN' => ['name' => 'Multan Bench (LHC)', 'short' => 'Multan Bench', 'portal' => 'https://data.lhc.gov.pk/case_management/last_hearing_status'],
        'LHC_RAWALPINDI' => ['name' => 'Rawalpindi Bench (LHC)', 'short' => 'Rawalpindi Bench', 'portal' => 'https://data.lhc.gov.pk/case_management/last_hearing_status'],
        'LHC_BAHAWALPUR' => ['name' => 'Bahawalpur Bench (LHC)', 'short' => 'Bahawalpur Bench', 'portal' => 'https://data.lhc.gov.pk/case_management/last_hearing_status'],
        'SCP' => ['name' => 'Supreme Court of Pakistan', 'short' => 'SCP', 'portal' => 'https://scp.gov.pk/OnlineCaseInformation'],
        'FCC' => ['name' => 'Federal Constitutional Court', 'short' => 'FCC', 'portal' => null],
        'DSC_LHR' => ['name' => 'District & Sessions Courts Lahore', 'short' => 'District Courts Lahore', 'portal' => 'https://dsj.punjab.gov.pk/'],
        'BOR' => ['name' => 'Board of Revenue (BOR)', 'short' => 'BOR', 'portal' => null],
        'PCD_SECRETARY' => ['name' => 'PCD Secretary Court', 'short' => 'PCD Secretary Court', 'portal' => null],
        'RACS' => ['name' => 'Regulatory Authority Cooperative Societies', 'short' => 'Regulatory Authority Cooperative Societies', 'portal' => null],
        'RCS' => ['name' => 'RCS Court', 'short' => 'RCS Court', 'portal' => null],
        'DRCS' => ['name' => 'DRCS Court', 'short' => 'DRCS Court', 'portal' => null],
        'CRCS' => ['name' => 'CRCS Court', 'short' => 'CRCS Court', 'portal' => null],
        'ARCS' => ['name' => 'ARCS Court', 'short' => 'ARCS Court', 'portal' => null],
        'SESSION_COURT' => ['name' => 'Session Court', 'short' => 'Session Court', 'portal' => 'https://dsj.punjab.gov.pk/'],
        'CIVIL_COURT' => ['name' => 'Civil Court', 'short' => 'Civil Court', 'portal' => 'https://dsj.punjab.gov.pk/'],
        'DISTRICT_COURT' => ['name' => 'District Court', 'short' => 'District Court', 'portal' => 'https://dsj.punjab.gov.pk/'],
        'MODEL_TOWN_COURT' => ['name' => 'Model Town Court', 'short' => 'Model Town Court', 'portal' => 'https://dsj.punjab.gov.pk/'],
        'JUDICIAL_COMPLEX' => ['name' => 'Judicial Complex', 'short' => 'Judicial Complex', 'portal' => 'https://dsj.punjab.gov.pk/'],
        'DEFAMATION_TRIBUNAL' => ['name' => 'Defamation Tribunal', 'short' => 'Defamation Tribunal', 'portal' => null],
        'LABOUR_COURT' => ['name' => 'Labour Court', 'short' => 'Labour Court', 'portal' => null],
        'PST' => ['name' => 'Punjab Service Tribunal (PST)', 'short' => 'PST', 'portal' => null],
        'FST' => ['name' => 'Federal Service Tribunal (FST)', 'short' => 'FST', 'portal' => null],
        'DRUGS_COURT' => ['name' => 'Drugs Court', 'short' => 'Drugs Court', 'portal' => null],
        'OTHER_COURTS' => ['name' => 'Other Courts', 'short' => 'Other Courts', 'portal' => null],
    ];
}

function get_court_code_by_name(?string $courtName): ?string
{
    if ($courtName === null || trim($courtName) === '') return null;
    $target = strtolower(trim($courtName));
    foreach (get_courts_catalog() as $code => $meta) {
        if (strtolower($meta['name']) === $target || strtolower($meta['short']) === $target) {
            return $code;
        }
    }
    return null;
}

function get_linked_court_codes(string $courtCode): array
{
    if ($courtCode === 'DSC_LHR') {
        return ['DSC_LHR', 'SESSION_COURT', 'CIVIL_COURT', 'DISTRICT_COURT', 'MODEL_TOWN_COURT', 'JUDICIAL_COMPLEX'];
    }
    return [$courtCode];
}

function get_linked_court_names(string $courtCode): array
{
    $catalog = get_courts_catalog();
    $names = [];
    foreach (get_linked_court_codes($courtCode) as $c) {
        if (isset($catalog[$c])) {
            $names[] = $catalog[$c]['name'];
        }
    }
    return $names;
}

function get_case_for_options(): array
{
    return [
        'Reply',
        'Notice',
        'Argument',
        'Proclamation',
        'Evidence Plaintiff',
        'Evidence Defendant',
        'Cross Examination',
        '12(2) CPC',
    ];
}

/**
 * Removes an uploaded file safely from UPLOAD_ROOT_DIR if storage path is valid.
 */
function delete_uploaded_file_safe(?string $storagePath): void
{
    if ($storagePath === null || trim($storagePath) === '') return;
    $clean = ltrim(str_replace('\\', '/', trim($storagePath)), '/');
    if (str_contains($clean, '..')) return;
    if (!preg_match('#^(pdfs|videos|images|judgments)/[a-z0-9][a-z0-9._-]*\.[a-z0-9]{2,5}$#i', $clean)) {
        return;
    }
    $fullPath = UPLOAD_ROOT_DIR . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $clean);
    if (is_file($fullPath)) {
        @unlink($fullPath);
    }
}

/**
 * Formats a MySQL rla_cases row into the exact JSON contract expected by the React frontend.
 */
function format_rla_case_row(array $row, bool $includePrivateFields = true): array
{
    $prevDates = normalize_previous_hearing_dates($row['previous_hearing_dates'] ?? null, $row['previous_hearing_date'] ?? null);
    $out = [
        'id' => (string)$row['id'],
        'serial_number' => (int)$row['serial_number'],
        'court_code' => $row['court_code'] !== null ? (string)$row['court_code'] : null,
        'court_name' => $row['court_name'] !== null ? (string)$row['court_name'] : null,
        'case_number' => $row['case_number'] !== null ? (string)$row['case_number'] : null,
        'case_year' => $row['case_year'] !== null ? (string)$row['case_year'] : null,
        'year' => $row['year'] !== null ? (string)$row['year'] : null,
        'case_title' => $row['case_title'] !== null ? (string)$row['case_title'] : '',
        'petitioner_name' => $row['petitioner_name'] !== null ? (string)$row['petitioner_name'] : null,
        'respondent_name' => $row['respondent_name'] !== null ? (string)$row['respondent_name'] : null,
        'petitioner_bold' => (bool)$row['petitioner_bold'],
        'respondent_bold' => (bool)$row['respondent_bold'],
        'petitioner_vs_respondent' => $row['petitioner_vs_respondent'] !== null ? (string)$row['petitioner_vs_respondent'] : null,
        'location' => $row['location'] !== null ? (string)$row['location'] : null,
        'previous_hearing_date' => $row['previous_hearing_date'] !== null ? (string)$row['previous_hearing_date'] : get_latest_previous_date($prevDates),
        'previous_hearing_dates' => $prevDates,
        'current_hearing_date' => $row['current_hearing_date'] !== null ? (string)$row['current_hearing_date'] : null,
        'next_hearing_date' => $row['next_hearing_date'] !== null ? (string)$row['next_hearing_date'] : null,
        'case_for' => $row['case_for'] !== null ? (string)$row['case_for'] : null,
        'category' => $row['category'] !== null ? (string)$row['category'] : null,
        'summary' => $row['summary'] !== null ? (string)$row['summary'] : null,
        'outcome' => $row['outcome'] !== null ? (string)$row['outcome'] : null,
        'pdf_url' => $row['pdf_url'] !== null ? (string)$row['pdf_url'] : null,
        'pdf_storage_path' => $row['pdf_storage_path'] !== null ? (string)$row['pdf_storage_path'] : null,
        'is_published' => (bool)$row['is_published'],
        'bench_judge' => $row['bench_judge'] !== null ? (string)$row['bench_judge'] : null,
        'case_status' => $row['case_status'] !== null ? (string)$row['case_status'] : null,
        'source_type' => (string)($row['source_type'] ?: 'manual'),
        'source_portal_url' => $row['source_portal_url'] !== null ? (string)$row['source_portal_url'] : null,
        'clerk_notes' => $row['clerk_notes'] !== null ? (string)$row['clerk_notes'] : null,
        'last_synced_at' => to_iso_timestamp($row['last_synced_at'] ?? null),
        'created_at' => to_iso_timestamp($row['created_at'] ?? null),
        'updated_at' => to_iso_timestamp($row['updated_at'] ?? null),
    ];

    if ($includePrivateFields) {
        $out['referred_by_name'] = $row['referred_by_name'] !== null ? (string)$row['referred_by_name'] : null;
        $out['referred_by_phone'] = $row['referred_by_phone'] !== null ? (string)$row['referred_by_phone'] : null;
        $out['created_by'] = $row['created_by'] !== null ? (string)$row['created_by'] : null;
        $out['updated_by'] = $row['updated_by'] !== null ? (string)$row['updated_by'] : null;
    }

    return $out;
}
