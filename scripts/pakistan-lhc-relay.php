<?php
declare(strict_types=1);

/**
 * ============================================================================
 * REHMAT LAW ASSOCIATES — PAKISTAN COURT PORTAL RELAY (scripts/pakistan-lhc-relay.php)
 * ============================================================================
 * Optional 24/7 single-file PHP relay for Pakistan-IP shared hosting or VPS.
 *
 * WHY THIS EXISTS:
 *   Hostinger's overseas datacenter IPs are blocked by data.lhc.gov.pk's
 *   Pakistan geo-firewall. Placing this single file on any Pakistan-IP PHP host
 *   lets your Hostinger API (api/cases.php) fetch LHC HTML server-side, apply
 *   strict exact-match filtering (removing partial matches like 61918/25), and
 *   cache verified results in MySQL for 12 hours — 24/7 with no office PC needed.
 *
 * SETUP:
 *   1. Replace RELAY_SECRET below with a strong random string.
 *   2. Upload this file to your Pakistan-IP PHP host (e.g., https://relay.example.pk/lhc-relay.php).
 *   3. In Hostinger's public_html/api/config.local.php, add:
 *        define('COURT_RELAY_URL', 'https://relay.example.pk/lhc-relay.php');
 *        define('COURT_RELAY_KEY', 'SAME_SECRET_AS_BELOW');
 * ============================================================================
 */

const RELAY_SECRET = 'REPLACE_WITH_STRONG_RANDOM_RELAY_KEY';

ini_set('display_errors', '0');
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

// 1. Authenticate caller via X-Court-Relay-Key header
$providedKey = trim((string)($_SERVER['HTTP_X_COURT_RELAY_KEY'] ?? ''));
if (
    RELAY_SECRET === '' ||
    RELAY_SECRET === 'REPLACE_WITH_STRONG_RANDOM_RELAY_KEY' ||
    $providedKey === '' ||
    !hash_equals(RELAY_SECRET, $providedKey)
) {
    http_response_code(403);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'Unauthorized relay request.']);
    exit;
}

// 2. Strictly allowlist official public court portal URLs only (SSRF protection)
$targetUrl = trim((string)($_GET['url'] ?? ''));
$parts = parse_url($targetUrl);
$scheme = strtolower((string)($parts['scheme'] ?? ''));
$host = strtolower((string)($parts['host'] ?? ''));
$path = (string)($parts['path'] ?? '');

$allowed = false;
if ($scheme === 'https' && $host === 'data.lhc.gov.pk') {
    $allowedPaths = [
        '/dynamic/case_status_result.php',
        '/dynamic/cause_list_urgent2_result.php',
        '/dynamic/cause_list_supply_result.php',
        '/dynamic/cause_list_regular_result.php',
        '/dynamic/diary_objection_result.php',
    ];
    $allowed = in_array($path, $allowedPaths, true);
} elseif ($scheme === 'https' && $host === 'scp.gov.pk' && $path === '/CauseListSearch') {
    $allowed = true;
}

if (!$allowed) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'Disallowed target URL.']);
    exit;
}

if (!function_exists('curl_init')) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'PHP cURL extension unavailable.']);
    exit;
}

$ch = curl_init($targetUrl);
$opts = [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_CONNECTTIMEOUT => 4,
    CURLOPT_TIMEOUT => 8,
    CURLOPT_NOSIGNAL => true,
    CURLOPT_SSL_VERIFYPEER => true,
    CURLOPT_ENCODING => '',
    CURLOPT_USERAGENT => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    CURLOPT_HTTPHEADER => [
        'Accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language: en-US,en;q=0.9',
        'Referer: https://data.lhc.gov.pk/case_management/last_hearing_status',
    ],
];
if (defined('CURL_HTTP_VERSION_1_1')) {
    $opts[CURLOPT_HTTP_VERSION] = CURL_HTTP_VERSION_1_1;
}
if (defined('CURL_IPRESOLVE_V4')) {
    $opts[CURLOPT_IPRESOLVE] = CURL_IPRESOLVE_V4;
}
curl_setopt_array($ch, $opts);

$body = curl_exec($ch);
$errno = curl_errno($ch);
$httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
$contentType = (string)(curl_getinfo($ch, CURLINFO_CONTENT_TYPE) ?: 'text/html; charset=utf-8');
curl_close($ch);

if ($errno !== 0 || $body === false) {
    http_response_code(502);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'Upstream court portal unreachable.', 'errno' => $errno]);
    exit;
}

http_response_code($httpCode >= 200 && $httpCode < 600 ? $httpCode : 200);
header('Content-Type: ' . $contentType);
echo (string)$body;
