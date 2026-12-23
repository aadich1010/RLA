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
// 2. SECURITY, JWT, CSRF & SESSION CONFIGURATION
//    Priority:
//      1) JWT_SECRET defined in api/config.local.php
//      2) RLA_JWT_SECRET environment variable
//      3) Auto-generated persistent 64-char secret in api/.jwt_secret.php (0600, .htaccess-denied)
// ----------------------------------------------------------------------------
if (!defined('JWT_SECRET') || str_contains(strtoupper((string)JWT_SECRET), 'CHANGE_THIS')) {
    $envJwtSecret = trim((string)(getenv('RLA_JWT_SECRET') ?: ''));
    $resolvedJwtSecret = '';
    if (strlen($envJwtSecret) >= 32 && !str_contains(strtoupper($envJwtSecret), 'CHANGE_THIS')) {
        $resolvedJwtSecret = $envJwtSecret;
    } else {
        $secretFile = __DIR__ . DIRECTORY_SEPARATOR . '.jwt_secret.php';
        if (is_file($secretFile)) {
            $loaded = @include $secretFile;
            if (is_string($loaded) && strlen(trim($loaded)) >= 32) {
                $resolvedJwtSecret = trim($loaded);
            }
        }
        if ($resolvedJwtSecret === '' && is_writable(__DIR__)) {
            $generated = bin2hex(random_bytes(32));
            $fileBody = "<?php\ndeclare(strict_types=1);\nif (!defined('DB_HOST')) { http_response_code(403); exit; }\nreturn '" . $generated . "';\n";
            if (@file_put_contents($secretFile, $fileBody, LOCK_EX) !== false) {
                @chmod($secretFile, 0600);
                $resolvedJwtSecret = $generated;
            }
        }
    }
    if (!defined('JWT_SECRET')) {
        define('JWT_SECRET', $resolvedJwtSecret !== '' ? $resolvedJwtSecret : 'CHANGE_THIS_TO_A_64_CHAR_RANDOM_HEX_SECRET_BEFORE_GOING_LIVE_2026');
    }
}
if (!defined('JWT_ISSUER')) define('JWT_ISSUER', 'rehmat-law-associates');
if (!defined('JWT_AUDIENCE')) define('JWT_AUDIENCE', 'rla-api');
if (!defined('JWT_TTL_SECONDS')) define('JWT_TTL_SECONDS', 60 * 60 * 8); // 8 hours
if (!defined('PASSWORD_RESET_TTL_SECONDS')) define('PASSWORD_RESET_TTL_SECONDS', 60 * 20); // 20 minutes
if (!defined('ADMIN_COOKIE_NAME')) define('ADMIN_COOKIE_NAME', 'rla_admin_jwt');
if (!defined('MEMBER_COOKIE_NAME')) define('MEMBER_COOKIE_NAME', 'rla_member_jwt');
if (!defined('CSRF_COOKIE_NAME')) define('CSRF_COOKIE_NAME', 'rla_csrf_token');
if (!defined('DEFAULT_ADMIN_EMAIL_DOMAIN')) define('DEFAULT_ADMIN_EMAIL_DOMAIN', 'rehmatlaw.pk');
if (!defined('TRUST_PROXY_HEADERS')) {
    define('TRUST_PROXY_HEADERS', filter_var(getenv('RLA_TRUST_PROXY_HEADERS') ?: 'false', FILTER_VALIDATE_BOOLEAN));
}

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
// 4. TRANSACTIONAL EMAIL (RESEND / SMTP) & COURT PORTAL CONFIGURATION
// ----------------------------------------------------------------------------
if (!defined('MAIL_DRIVER')) define('MAIL_DRIVER', getenv('RLA_MAIL_DRIVER') ?: 'auto'); // auto | resend | smtp | mail
if (!defined('RESEND_API_KEY')) define('RESEND_API_KEY', getenv('RESEND_API_KEY') ?: (getenv('RLA_RESEND_API_KEY') ?: ''));
if (!defined('SMTP_HOST')) define('SMTP_HOST', getenv('SMTP_HOST') ?: (getenv('RLA_SMTP_HOST') ?: ''));
if (!defined('SMTP_PORT')) define('SMTP_PORT', (int)(getenv('SMTP_PORT') ?: (getenv('RLA_SMTP_PORT') ?: 587)));
if (!defined('SMTP_USER')) define('SMTP_USER', getenv('SMTP_USER') ?: (getenv('RLA_SMTP_USER') ?: ''));
if (!defined('SMTP_PASS')) define('SMTP_PASS', getenv('SMTP_PASS') ?: (getenv('RLA_SMTP_PASS') ?: ''));
if (!defined('SMTP_ENCRYPTION')) define('SMTP_ENCRYPTION', getenv('SMTP_ENCRYPTION') ?: (getenv('RLA_SMTP_ENCRYPTION') ?: 'tls'));
if (!defined('NOTIFICATION_ADMIN_EMAIL')) define('NOTIFICATION_ADMIN_EMAIL', getenv('RLA_NOTIFICATION_ADMIN_EMAIL') ?: (getenv('NOTIFICATION_ADMIN_EMAIL') ?: ''));
if (!defined('NOTIFICATION_FROM_EMAIL')) define('NOTIFICATION_FROM_EMAIL', getenv('RLA_NOTIFICATION_FROM_EMAIL') ?: (getenv('NOTIFICATION_FROM_EMAIL') ?: 'no-reply@rehmatlawassociates.com'));
if (!defined('NOTIFICATION_FROM_NAME')) define('NOTIFICATION_FROM_NAME', getenv('RLA_NOTIFICATION_FROM_NAME') ?: 'Rehmat Law Associates');
if (!defined('COURT_PORTAL_LIVE_ENABLED')) define('COURT_PORTAL_LIVE_ENABLED', true);
if (!defined('COURT_SYNC_WORKER_KEY')) define('COURT_SYNC_WORKER_KEY', getenv('RLA_COURT_SYNC_WORKER_KEY') ?: '');
if (!defined('COURT_RELAY_URL')) define('COURT_RELAY_URL', getenv('RLA_COURT_RELAY_URL') ?: '');
if (!defined('COURT_RELAY_KEY')) define('COURT_RELAY_KEY', getenv('RLA_COURT_RELAY_KEY') ?: '');
if (!defined('COURT_PROXY_URL')) define('COURT_PROXY_URL', getenv('RLA_COURT_PROXY_URL') ?: '');

// ----------------------------------------------------------------------------
// 5. GLOBAL RUNTIME HARDENING
// ----------------------------------------------------------------------------
ini_set('display_errors', '0');
ini_set('log_errors', '1');
ini_set('expose_php', '0');
error_reporting(E_ALL);
date_default_timezone_set('UTC');
if (function_exists('header_remove')) {
    @header_remove('X-Powered-By');
}

// Resilient UTF-8 fallback if PHP mbstring extension is disabled in local/shared runtimes
if (!function_exists('mb_strlen')) {
    function mb_strlen(string $string, ?string $encoding = null): int
    {
        return strlen($string);
    }
}
if (!function_exists('mb_substr')) {
    function mb_substr(string $string, int $start, ?int $length = null, ?string $encoding = null): string
    {
        return $length === null ? substr($string, $start) : substr($string, $start, $length);
    }
}

// ----------------------------------------------------------------------------
// 6. CORS, SECURITY HEADERS, CSRF & JSON RESPONSE HELPERS
// ----------------------------------------------------------------------------
function is_local_dev_host(): bool
{
    $host = strtolower(trim((string)($_SERVER['HTTP_HOST'] ?? $_SERVER['SERVER_NAME'] ?? '')));
    $hostOnly = (string)preg_replace('/:\d+$/', '', $host);
    return in_array($hostOnly, ['localhost', '127.0.0.1', '::1', '[::1]'], true);
}

function is_jwt_secret_secure(): bool
{
    $secret = trim((string)JWT_SECRET);
    if (strlen($secret) < 32) {
        return false;
    }
    $upper = strtoupper($secret);
    foreach (['CHANGE_THIS', 'REPLACE_WITH', 'PASTE_YOUR', 'DEFAULT_SECRET'] as $marker) {
        if (str_contains($upper, $marker)) {
            return false;
        }
    }
    return true;
}

function assert_secure_jwt_secret(): void
{
    if (is_jwt_secret_secure()) {
        return;
    }
    if (is_local_dev_host()) {
        error_log('[RLA Security Warning] Using default JWT_SECRET on localhost. Configure a 64-char random hex JWT_SECRET in api/config.local.php before deploying.');
        return;
    }
    error_log('[RLA Security Critical] Refusing authentication because JWT_SECRET is not configured with a strong production secret.');
    json_error('Server authentication security configuration is incomplete. Contact the system administrator.', 503);
}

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

function get_allowed_origins_list(): array
{
    $raw = array_filter(array_map('trim', explode(',', (string)ALLOWED_ORIGINS)));
    if (SITE_URL !== '') {
        $siteOrigin = rtrim(trim((string)SITE_URL), '/');
        if ($siteOrigin !== '' && !in_array($siteOrigin, $raw, true)) {
            $raw[] = $siteOrigin;
        }
    }
    return array_values(array_unique($raw));
}

function is_origin_allowed(string $origin): bool
{
    $origin = trim($origin);
    if ($origin === '') {
        return false;
    }
    $parts = parse_url($origin);
    if (!is_array($parts) || empty($parts['scheme']) || empty($parts['host'])) {
        return false;
    }
    $scheme = strtolower((string)$parts['scheme']);
    if (!in_array($scheme, ['http', 'https'], true)) {
        return false;
    }

    $normalizedOrigin = $scheme . '://' . strtolower((string)$parts['host']) . (!empty($parts['port']) ? ':' . (int)$parts['port'] : '');
    $host = strtolower(trim((string)($_SERVER['HTTP_HOST'] ?? '')));
    $originHostPort = strtolower((string)$parts['host']) . (!empty($parts['port']) ? ':' . (int)$parts['port'] : '');

    if ($host !== '' && strcasecmp($originHostPort, $host) === 0) {
        return true;
    }

    // Permit localhost/127.0.0.1 CORS ONLY when the API server itself is running locally
    if (is_local_dev_host() && (bool)preg_match('#^https?://(localhost|127\.0\.0\.1)(:\d+)?$#i', $normalizedOrigin)) {
        return true;
    }

    foreach (get_allowed_origins_list() as $allowed) {
        if (strcasecmp(rtrim($allowed, '/'), $normalizedOrigin) === 0) {
            return true;
        }
    }

    return false;
}

function resolve_public_site_url(): string
{
    if (trim((string)SITE_URL) !== '' && is_safe_url((string)SITE_URL)) {
        return rtrim(trim((string)SITE_URL), '/');
    }
    $scheme = is_https_request() ? 'https' : 'http';
    $host = trim((string)($_SERVER['HTTP_HOST'] ?? 'rehmatlawassociates.com'));
    if ($host === '' || !preg_match('/^[a-z0-9.-]+(:\d{1,5})?$/i', $host)) {
        $host = 'rehmatlawassociates.com';
    }
    return $scheme . '://' . $host;
}

function ensure_csrf_cookie(bool $forceRotate = false): string
{
    $existing = trim((string)($_COOKIE[CSRF_COOKIE_NAME] ?? ''));
    if (!$forceRotate && preg_match('/^[a-f0-9]{64}$/', $existing)) {
        return $existing;
    }
    $token = bin2hex(random_bytes(32));
    setcookie(CSRF_COOKIE_NAME, $token, [
        'expires' => time() + JWT_TTL_SECONDS,
        'path' => '/',
        'secure' => is_https_request(),
        'httponly' => false, // Readable by same-origin SPA to send in X-CSRF-Token header
        'samesite' => 'Strict',
    ]);
    $_COOKIE[CSRF_COOKIE_NAME] = $token;
    return $token;
}

function is_programmatic_non_cookie_auth(): bool
{
    $hasWorkerKey = trim((string)($_SERVER['HTTP_X_SYNC_WORKER_KEY'] ?? '')) !== '';
    $hasBearer = extract_bearer_token() !== null;
    $hasAuthCookie = !empty($_COOKIE[ADMIN_COOKIE_NAME]) || !empty($_COOKIE[MEMBER_COOKIE_NAME]);
    return ($hasWorkerKey || $hasBearer) && !$hasAuthCookie;
}

/**
 * Enforces strict Origin/Referer validation and double-submit CSRF token verification
 * for all state-changing requests (POST, PUT, PATCH, DELETE).
 */
function verify_csrf_and_origin(bool $requireCsrfToken = true): void
{
    $method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
    if (in_array($method, ['GET', 'HEAD', 'OPTIONS'], true)) {
        return;
    }

    // 1. Validate Origin / Referer whenever sent by the client (blocks cross-site form/fetch forgery)
    $origin = trim((string)($_SERVER['HTTP_ORIGIN'] ?? ''));
    if ($origin !== '') {
        if (!is_origin_allowed($origin)) {
            json_error('Cross-origin request blocked by security policy.', 403);
        }
    } else {
        $referer = trim((string)($_SERVER['HTTP_REFERER'] ?? ''));
        if ($referer !== '') {
            $refParts = parse_url($referer);
            if (is_array($refParts) && !empty($refParts['scheme']) && !empty($refParts['host'])) {
                $refOrigin = strtolower((string)$refParts['scheme']) . '://' . strtolower((string)$refParts['host'])
                    . (!empty($refParts['port']) ? ':' . (int)$refParts['port'] : '');
                if (!is_origin_allowed($refOrigin)) {
                    json_error('Cross-site referer blocked by security policy.', 403);
                }
            }
        }
    }

    if (!$requireCsrfToken) {
        return;
    }

    // Non-cookie programmatic clients (sync worker using X-Sync-Worker-Key or Bearer token) are immune to cookie CSRF
    if (is_programmatic_non_cookie_auth()) {
        return;
    }

    $cookieToken = trim((string)($_COOKIE[CSRF_COOKIE_NAME] ?? ''));
    $headerToken = trim((string)($_SERVER['HTTP_X_CSRF_TOKEN'] ?? ''));

    if (
        $cookieToken === '' ||
        $headerToken === '' ||
        !preg_match('/^[a-f0-9]{64}$/', $cookieToken) ||
        !hash_equals($cookieToken, $headerToken)
    ) {
        json_error('CSRF security token missing or invalid. Please refresh the page and try again.', 403, [
            'code' => 'CSRF_INVALID',
        ]);
    }
}

function apply_api_headers(bool $allowPublicCache = false): void
{
    if (function_exists('header_remove')) {
        @header_remove('X-Powered-By');
    }
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
    header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
    header('X-Robots-Tag: noindex, nofollow');
    if (is_https_request()) {
        header('Strict-Transport-Security: max-age=31536000; includeSubDomains; preload');
    }

    if ($allowPublicCache) {
        header('Cache-Control: public, max-age=30');
    } else {
        header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
        header('Pragma: no-cache');
        header('Expires: 0');
    }

    // Strict CORS reflection ONLY for authorized origins (never reflects localhost in production)
    $origin = trim((string)($_SERVER['HTTP_ORIGIN'] ?? ''));
    $originPermitted = $origin !== '' && is_origin_allowed($origin);
    if ($originPermitted) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Access-Control-Allow-Credentials: true');
        header('Vary: Origin');
        header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Sync-Worker-Key, X-CSRF-Token, X-Client-Mode');
    }

    if (strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET')) === 'OPTIONS') {
        if ($origin !== '' && !$originPermitted) {
            http_response_code(403);
            exit;
        }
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

    $pdoOpts = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];
    if (defined('PDO::MYSQL_ATTR_INIT_COMMAND')) {
        $pdoOpts[PDO::MYSQL_ATTR_INIT_COMMAND] = "SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci, time_zone = '+00:00'";
    }

    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, $pdoOpts);
    } catch (PDOException $e) {
        error_log('[RLA API] Database connection failed: ' . $e->getMessage());
        json_error(
            'Database service is temporarily unavailable. Please try again shortly.',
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

    $pdoOpts = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_TIMEOUT => 3,
    ];
    if (defined('PDO::MYSQL_ATTR_INIT_COMMAND')) {
        $pdoOpts[PDO::MYSQL_ATTR_INIT_COMMAND] = "SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci, time_zone = '+00:00'";
    }

    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, $pdoOpts);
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
    if (!is_jwt_secret_secure() && !is_local_dev_host()) {
        return '';
    }
    return hash_hmac('sha256', 'rla-court-sync-worker-v1', JWT_SECRET);
}

function is_valid_sync_worker_request(): bool
{
    $provided = trim((string)($_SERVER['HTTP_X_SYNC_WORKER_KEY'] ?? ''));
    $expected = get_court_sync_worker_key();
    if ($provided !== '' && $expected !== '' && hash_equals($expected, $provided)) {
        return true;
    }
    return get_authenticated_admin() !== null;
}

// ----------------------------------------------------------------------------
// 7B. SECURITY SCHEMA AUTO-PROVISIONING (REVOCATION, PASSWORD RESETS, AUDIT)
// ----------------------------------------------------------------------------
function ensure_security_tables(PDO $pdo): void
{
    static $initialized = false;
    if ($initialized) {
        return;
    }
    $initialized = true;

    try {
        $pdo->exec(
            "CREATE TABLE IF NOT EXISTS `rate_limits` (
              `bucket_key` VARCHAR(191) NOT NULL,
              `hits` INT UNSIGNED NOT NULL DEFAULT 1,
              `window_expires_at` DATETIME NOT NULL,
              PRIMARY KEY (`bucket_key`),
              KEY `idx_rate_limits_expires` (`window_expires_at`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );

        $pdo->exec(
            "CREATE TABLE IF NOT EXISTS `revoked_tokens` (
              `jti` VARCHAR(64) NOT NULL,
              `scope` ENUM('admin', 'member') NOT NULL,
              `user_id` CHAR(36) NULL DEFAULT NULL,
              `expires_at` DATETIME NOT NULL,
              `revoked_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
              PRIMARY KEY (`jti`),
              KEY `idx_revoked_tokens_expires` (`expires_at`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );

        $pdo->exec(
            "CREATE TABLE IF NOT EXISTS `user_token_invalidations` (
              `scope` ENUM('admin', 'member') NOT NULL,
              `user_id` CHAR(36) NOT NULL,
              `invalidated_before` DATETIME NOT NULL,
              `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
              PRIMARY KEY (`scope`, `user_id`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );

        $pdo->exec(
            "CREATE TABLE IF NOT EXISTS `password_reset_tokens` (
              `id` CHAR(36) NOT NULL,
              `scope` ENUM('admin', 'member') NOT NULL,
              `user_id` CHAR(36) NOT NULL,
              `email` VARCHAR(254) NOT NULL,
              `token_hash` CHAR(64) NOT NULL,
              `requested_ip` VARCHAR(64) NOT NULL DEFAULT '',
              `expires_at` DATETIME NOT NULL,
              `used_at` DATETIME NULL DEFAULT NULL,
              `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
              PRIMARY KEY (`id`),
              UNIQUE KEY `uq_password_reset_token_hash` (`token_hash`),
              KEY `idx_password_reset_user` (`scope`, `user_id`, `used_at`),
              KEY `idx_password_reset_expires` (`expires_at`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );

        $pdo->exec(
            "CREATE TABLE IF NOT EXISTS `security_audit_logs` (
              `id` CHAR(36) NOT NULL,
              `event_type` VARCHAR(64) NOT NULL,
              `actor_scope` VARCHAR(16) NULL DEFAULT NULL,
              `actor_id` CHAR(36) NULL DEFAULT NULL,
              `actor_email` VARCHAR(254) NULL DEFAULT NULL,
              `ip_address` VARCHAR(64) NOT NULL DEFAULT '',
              `details` TEXT NULL DEFAULT NULL,
              `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
              PRIMARY KEY (`id`),
              KEY `idx_security_audit_event_time` (`event_type`, `created_at`),
              KEY `idx_security_audit_actor` (`actor_scope`, `actor_id`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );
    } catch (Throwable $e) {
        error_log('[RLA Security] Failed ensuring security tables: ' . $e->getMessage());
    }
}

function log_security_event(
    string $eventType,
    ?string $actorScope = null,
    ?string $actorId = null,
    ?string $actorEmail = null,
    array $details = []
): void {
    try {
        $pdo = get_db_optional();
        if ($pdo === null) {
            return;
        }
        ensure_security_tables($pdo);
        $stmt = $pdo->prepare(
            'INSERT INTO security_audit_logs (id, event_type, actor_scope, actor_id, actor_email, ip_address, details)
             VALUES (:id, :evt, :scope, :aid, :email, :ip, :details)'
        );
        $stmt->execute([
            ':id' => generate_uuid_v4(),
            ':evt' => substr(sanitize_text($eventType, 64), 0, 64),
            ':scope' => $actorScope !== null ? substr($actorScope, 0, 16) : null,
            ':aid' => ($actorId !== null && is_valid_uuid($actorId)) ? $actorId : null,
            ':email' => $actorEmail !== null ? sanitize_nullable($actorEmail, 254) : null,
            ':ip' => substr(extract_client_ip(), 0, 64),
            ':details' => count($details) > 0 ? json_encode($details, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : null,
        ]);
    } catch (Throwable) {
        // Never disrupt user flows if audit table write fails
    }
}

// ----------------------------------------------------------------------------
// 8. PURE-PHP HS256 JWT AUTHENTICATION, REVOCATION, RBAC & COOKIE MANAGEMENT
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
    assert_secure_jwt_secret();
    $now = time();
    $header = base64url_encode((string)json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
    $payloadData = array_merge($claims, [
        'jti' => bin2hex(random_bytes(16)),
        'iss' => JWT_ISSUER,
        'aud' => JWT_AUDIENCE,
        'iat' => $now,
        'nbf' => $now,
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
    if (!is_jwt_secret_secure() && !is_local_dev_host()) {
        return null;
    }
    [$headerB64, $payloadB64, $sigB64] = explode('.', $token, 3);

    $headerJson = base64url_decode($headerB64);
    $header = json_decode($headerJson, true);
    if (!is_array($header) || ($header['alg'] ?? '') !== 'HS256' || ($header['typ'] ?? '') !== 'JWT') {
        return null;
    }

    $expectedSig = base64url_encode(hash_hmac('sha256', $headerB64 . '.' . $payloadB64, JWT_SECRET, true));
    if (!hash_equals($expectedSig, $sigB64)) {
        return null;
    }

    $payloadJson = base64url_decode($payloadB64);
    $payload = json_decode($payloadJson, true);
    if (!is_array($payload)) {
        return null;
    }

    $now = time();
    if (!isset($payload['exp']) || !is_numeric($payload['exp']) || (int)$payload['exp'] < $now) {
        return null;
    }
    if (isset($payload['nbf']) && is_numeric($payload['nbf']) && (int)$payload['nbf'] > $now + 5) {
        return null;
    }
    if (isset($payload['iss']) && (string)$payload['iss'] !== JWT_ISSUER) {
        return null;
    }
    if (isset($payload['aud']) && (string)$payload['aud'] !== JWT_AUDIENCE) {
        return null;
    }
    return $payload;
}

function is_jwt_revoked(PDO $pdo, array $claims): bool
{
    ensure_security_tables($pdo);

    try {
        // 1. Check explicit per-token JTI revocation (logout)
        $jti = isset($claims['jti']) && is_string($claims['jti']) ? trim($claims['jti']) : '';
        if ($jti !== '') {
            $stmt = $pdo->prepare('SELECT 1 FROM revoked_tokens WHERE jti = :jti LIMIT 1');
            $stmt->execute([':jti' => $jti]);
            if ($stmt->fetchColumn()) {
                return true;
            }
        }

        // 2. Check user-wide token invalidation timestamp (password reset / password change)
        $scope = isset($claims['scope']) ? (string)$claims['scope'] : '';
        $sub = isset($claims['sub']) ? (string)$claims['sub'] : '';
        $iat = isset($claims['iat']) && is_numeric($claims['iat']) ? (int)$claims['iat'] : 0;
        if (in_array($scope, ['admin', 'member'], true) && $sub !== '') {
            $invStmt = $pdo->prepare(
                'SELECT invalidated_before FROM user_token_invalidations WHERE scope = :sc AND user_id = :uid LIMIT 1'
            );
            $invStmt->execute([':sc' => $scope, ':uid' => $sub]);
            $invalidatedBefore = $invStmt->fetchColumn();
            if ($invalidatedBefore) {
                $cutoffTs = strtotime((string)$invalidatedBefore . ' UTC');
                if ($cutoffTs !== false && $iat <= $cutoffTs) {
                    return true;
                }
            }
        }
    } catch (Throwable $e) {
        error_log('[RLA Security] Token revocation lookup failed: ' . $e->getMessage());
    }

    return false;
}

function revoke_jwt_token(?string $token, string $scope, ?string $userId = null): void
{
    $claims = jwt_decode($token);
    if (!$claims) {
        return;
    }
    $jti = isset($claims['jti']) && is_string($claims['jti']) ? trim($claims['jti']) : '';
    if ($jti === '') {
        return;
    }
    try {
        $pdo = get_db_optional();
        if ($pdo === null) {
            return;
        }
        ensure_security_tables($pdo);
        $expTs = isset($claims['exp']) && is_numeric($claims['exp']) ? (int)$claims['exp'] : (time() + JWT_TTL_SECONDS);
        $stmt = $pdo->prepare(
            'INSERT INTO revoked_tokens (jti, scope, user_id, expires_at)
             VALUES (:jti, :sc, :uid, :exp)
             ON DUPLICATE KEY UPDATE expires_at = VALUES(expires_at)'
        );
        $stmt->execute([
            ':jti' => substr($jti, 0, 64),
            ':sc' => $scope === 'member' ? 'member' : 'admin',
            ':uid' => $userId ?? (isset($claims['sub']) ? (string)$claims['sub'] : null),
            ':exp' => gmdate('Y-m-d H:i:s', $expTs),
        ]);
        // Opportunistic cleanup of expired revocation entries
        if (random_int(1, 20) === 1) {
            $pdo->exec('DELETE FROM revoked_tokens WHERE expires_at < UTC_TIMESTAMP()');
        }
    } catch (Throwable $e) {
        error_log('[RLA Security] Failed revoking token: ' . $e->getMessage());
    }
}

function invalidate_all_user_tokens(PDO $pdo, string $scope, string $userId, ?int $beforeTimestamp = null): void
{
    ensure_security_tables($pdo);
    $ts = $beforeTimestamp ?? time();
    $stmt = $pdo->prepare(
        'INSERT INTO user_token_invalidations (scope, user_id, invalidated_before)
         VALUES (:sc, :uid, :before_dt)
         ON DUPLICATE KEY UPDATE invalidated_before = VALUES(invalidated_before)'
    );
    $stmt->execute([
        ':sc' => $scope === 'member' ? 'member' : 'admin',
        ':uid' => $userId,
        ':before_dt' => gmdate('Y-m-d H:i:s', $ts),
    ]);
}

function set_auth_cookie(string $name, string $value, int $ttlSeconds = JWT_TTL_SECONDS): void
{
    setcookie($name, $value, [
        'expires' => $ttlSeconds > 0 ? time() + $ttlSeconds : time() - 3600,
        'path' => '/',
        'secure' => is_https_request(),
        'httponly' => true,
        'samesite' => 'Strict',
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
        if (is_jwt_revoked($pdo, $claims)) {
            return null;
        }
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

function require_admin(bool $enforceCsrf = true): array
{
    $admin = get_authenticated_admin();
    if (!$admin) {
        json_error('Unauthorized administrator access. Please sign in to the Counsel Portal.', 401);
    }
    if ($enforceCsrf) {
        verify_csrf_and_origin(true);
    }
    return $admin;
}

/**
 * Enforces Role-Based Access Control (RBAC) across admin endpoints.
 * Roles: 'super_admin', 'admin', 'clerk'.
 */
function require_admin_role(array $allowedRoles, bool $enforceCsrf = true): array
{
    $admin = require_admin($enforceCsrf);
    if (!in_array($admin['role'], $allowedRoles, true)) {
        log_security_event('rbac_denied', 'admin', $admin['user_id'], $admin['email'], [
            'role' => $admin['role'],
            'requiredRoles' => $allowedRoles,
            'uri' => (string)($_SERVER['REQUEST_URI'] ?? ''),
            'method' => (string)($_SERVER['REQUEST_METHOD'] ?? ''),
        ]);
        json_error(
            'Insufficient permissions. This action requires elevated administrator privileges.',
            403
        );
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
        if (is_jwt_revoked($pdo, $claims)) {
            return null;
        }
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

function require_member_editor(bool $enforceCsrf = true): array
{
    $member = get_authenticated_member();
    if (!$member) {
        json_error('Unauthorized. Please sign in via DevOps Live Website Editor.', 401);
    }
    if ($enforceCsrf) {
        verify_csrf_and_origin(true);
    }
    return $member;
}

function verify_admin_password_for_user(string $userId, string $plainPassword): bool
{
    if ($plainPassword === '' || strlen($plainPassword) > 128) {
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

function verify_member_password_for_user(string $userId, string $plainPassword): bool
{
    if ($plainPassword === '' || strlen($plainPassword) > 128) {
        return false;
    }
    $pdo = get_db();
    $stmt = $pdo->prepare('SELECT password_hash FROM member_users WHERE user_id = :uid AND is_active = 1 LIMIT 1');
    $stmt->execute([':uid' => $userId]);
    $row = $stmt->fetch();
    if (!$row || empty($row['password_hash'])) {
        return false;
    }
    return password_verify($plainPassword, (string)$row['password_hash']);
}

/**
 * Enforces enterprise strong password policy:
 *  - 8 to 72 characters (72-byte ceiling protects bcrypt from truncation & DoS)
 *  - At least 1 uppercase letter, 1 lowercase letter, 1 digit, and 1 special character
 */
function validate_strong_password(string $password): array
{
    $errors = [];
    $len = strlen($password);
    if ($len < 8) {
        $errors[] = 'Password must be at least 8 characters long.';
    }
    if ($len > 72) {
        $errors[] = 'Password must not exceed 72 characters.';
    }
    if (!preg_match('/[A-Z]/', $password)) {
        $errors[] = 'Password must include at least one uppercase letter (A-Z).';
    }
    if (!preg_match('/[a-z]/', $password)) {
        $errors[] = 'Password must include at least one lowercase letter (a-z).';
    }
    if (!preg_match('/[0-9]/', $password)) {
        $errors[] = 'Password must include at least one number (0-9).';
    }
    if (!preg_match('/[^A-Za-z0-9\s]/', $password)) {
        $errors[] = 'Password must include at least one special character (e.g., !@#$%^&*).';
    }
    if (preg_match('/[\x00-\x1F\x7F]/', $password)) {
        $errors[] = 'Password contains invalid control characters.';
    }
    return [
        'valid' => count($errors) === 0,
        'errors' => $errors,
    ];
}

function is_password_policy_compliant(string $password): bool
{
    return validate_strong_password($password)['valid'];
}

function hash_password_strong(string $password): string
{
    if (defined('PASSWORD_ARGON2ID')) {
        $hash = @password_hash($password, PASSWORD_ARGON2ID, [
            'memory_cost' => 65536,
            'time_cost' => 3,
            'threads' => 1,
        ]);
        if (is_string($hash) && $hash !== '') {
            return $hash;
        }
    }
    return password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
}

// ----------------------------------------------------------------------------
// 9. RATE LIMITING (ATOMIC MYSQL-BACKED FOR SHARED HOSTING)
// ----------------------------------------------------------------------------
function extract_client_ip(): string
{
    // Only trust proxy forwarding headers when explicitly enabled behind a trusted proxy/CDN
    if (defined('TRUST_PROXY_HEADERS') && TRUST_PROXY_HEADERS === true) {
        $proxyCandidates = [
            $_SERVER['HTTP_CF_CONNECTING_IP'] ?? '',
            $_SERVER['HTTP_X_FORWARDED_FOR'] ?? '',
        ];
        foreach ($proxyCandidates as $raw) {
            $first = trim(explode(',', (string)$raw)[0]);
            if ($first !== '' && filter_var($first, FILTER_VALIDATE_IP)) {
                return $first;
            }
        }
    }

    $remote = trim((string)($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'));
    return filter_var($remote, FILTER_VALIDATE_IP) ? $remote : '0.0.0.0';
}

function check_rate_limit(string $bucketKey, int $maxHits, int $windowSeconds, bool $increment = true): array
{
    try {
        $pdo = get_db();
        ensure_security_tables($pdo);
        $now = time();
        $key = substr($bucketKey, 0, 191);

        if ($increment) {
            $expStr = gmdate('Y-m-d H:i:s', $now + $windowSeconds);
            $upsert = $pdo->prepare(
                'INSERT INTO rate_limits (bucket_key, hits, window_expires_at)
                 VALUES (:k, 1, :exp_ins)
                 ON DUPLICATE KEY UPDATE
                   hits = IF(window_expires_at <= UTC_TIMESTAMP(), 1, hits + 1),
                   window_expires_at = IF(window_expires_at <= UTC_TIMESTAMP(), :exp_upd, window_expires_at)'
            );
            $upsert->execute([
                ':k' => $key,
                ':exp_ins' => $expStr,
                ':exp_upd' => $expStr,
            ]);
        }

        $stmt = $pdo->prepare('SELECT hits, window_expires_at FROM rate_limits WHERE bucket_key = :k LIMIT 1');
        $stmt->execute([':k' => $key]);
        $row = $stmt->fetch();

        if (!$row) {
            return [
                'allowed' => true,
                'hits' => 0,
                'remaining' => $maxHits,
                'retryAfterSeconds' => 0,
                'lockedUntil' => null,
            ];
        }

        $expiresAt = strtotime((string)$row['window_expires_at'] . ' UTC');
        if ($expiresAt === false || $expiresAt <= $now) {
            return [
                'allowed' => true,
                'hits' => 0,
                'remaining' => $maxHits,
                'retryAfterSeconds' => 0,
                'lockedUntil' => null,
            ];
        }

        $hits = (int)$row['hits'];
        $retryAfter = max(1, $expiresAt - $now);
        $lockedUntilIso = gmdate('Y-m-d\TH:i:s\Z', $expiresAt);

        // When incrementing, allow hits 1..$maxHits and block starting at > $maxHits (or >= $maxHits when peeking before attempt)
        $isBlocked = $increment ? ($hits > $maxHits) : ($hits >= $maxHits);
        if ($isBlocked) {
            return [
                'allowed' => false,
                'hits' => $hits,
                'remaining' => 0,
                'retryAfterSeconds' => $retryAfter,
                'lockedUntil' => $lockedUntilIso,
            ];
        }

        return [
            'allowed' => true,
            'hits' => $hits,
            'remaining' => max(0, $maxHits - $hits),
            'retryAfterSeconds' => 0,
            'lockedUntil' => null,
        ];
    } catch (Throwable $e) {
        error_log('[RLA Security] Rate limit error: ' . $e->getMessage());
        return [
            'allowed' => true,
            'hits' => 0,
            'remaining' => $maxHits,
            'retryAfterSeconds' => 0,
            'lockedUntil' => null,
        ];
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

/**
 * Sanitizes multi-line text while preserving intentional line breaks and stripping
 * dangerous control characters (also resolves missing helper in content.php).
 */
function sanitize_multiline(?string $value, int $maxLength = 5000): string
{
    if ($value === null) {
        return '';
    }
    $normalized = str_replace(["\r\n", "\r"], "\n", $value);
    $clean = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $normalized) ?? '';
    $clean = trim($clean);
    if (mb_strlen($clean, 'UTF-8') > $maxLength) {
        $clean = mb_substr($clean, 0, $maxLength, 'UTF-8');
    }
    return $clean;
}

function escape_like_pattern(string $value): string
{
    return str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $value);
}

function mask_email_address(string $email): string
{
    $parts = explode('@', $email, 2);
    if (count($parts) !== 2) {
        return '***';
    }
    [$local, $domain] = $parts;
    $localMasked = strlen($local) <= 2
        ? substr($local, 0, 1) . '***'
        : substr($local, 0, 2) . str_repeat('*', min(6, max(2, strlen($local) - 2)));
    return $localMasked . '@' . $domain;
}

function is_safe_google_maps_embed_url(?string $raw): bool
{
    if ($raw === null || trim($raw) === '') {
        return false;
    }
    $parts = parse_url(trim($raw));
    if (!is_array($parts)) {
        return false;
    }
    $scheme = strtolower((string)($parts['scheme'] ?? ''));
    $host = strtolower((string)($parts['host'] ?? ''));
    $path = (string)($parts['path'] ?? '');
    if ($scheme !== 'https') {
        return false;
    }
    return in_array($host, ['www.google.com', 'maps.google.com', 'google.com'], true)
        && (str_starts_with($path, '/maps/embed') || str_starts_with($path, '/maps'));
}

function is_safe_object_position(?string $raw): bool
{
    if ($raw === null || trim($raw) === '') {
        return false;
    }
    $trimmed = trim($raw);
    return (bool)preg_match('/^(top|bottom|center|left|right|\d{1,3}%)(?:\s+(top|bottom|center|left|right|\d{1,3}%))?$/i', $trimmed);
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
    $rootReal = realpath(UPLOAD_ROOT_DIR);
    if ($rootReal === false) {
        return;
    }
    $fullPath = UPLOAD_ROOT_DIR . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $clean);
    $fileReal = realpath($fullPath);
    if ($fileReal === false || !is_file($fileReal)) {
        return;
    }
    $prefix = rtrim($rootReal, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR;
    if (!str_starts_with($fileReal, $prefix)) {
        return;
    }
    @unlink($fileReal);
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
