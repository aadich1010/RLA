<?php
declare(strict_types=1);

/**
 * ============================================================================
 * REHMAT LAW ASSOCIATES — CASES, TRACKING, DOCKET & ARCHIVE API (/api/cases.php)
 * ============================================================================
 * Public:
 *   POST/GET /api/cases.php?action=track       -> Public Case Tracking (Forum/RLA Cases, Case No./Party/CNIC)
 *
 * Admin (Counsel Portal JWT required):
 *   GET    /api/cases.php?action=dashboard     -> Overview KPI metrics & 14-day inquiry trend
 *   GET    /api/cases.php?resource=rla         -> Paginated RLA Cases docket + nextSerialNumber
 *   POST   /api/cases.php?resource=rla         -> Create / Update RLA Case (multipart PDF or JSON)
 *   PATCH  /api/cases.php?resource=rla         -> Toggle is_published
 *   DELETE /api/cases.php?resource=rla         -> Password-verified archive & delete RLA Case
 *
 *   GET    /api/cases.php?resource=tracked     -> Paginated Tracked Cases
 *   POST   /api/cases.php?resource=tracked     -> Save manual tracked case (?action=lookup / ?action=refresh)
 *   DELETE /api/cases.php?resource=tracked     -> Password-verified archive & delete Tracked Case
 *
 *   GET    /api/cases.php?resource=deleted     -> Paginated Deleted Records Archive
 *   POST   /api/cases.php?resource=deleted&action=restore -> Restore archived record
 *   DELETE /api/cases.php?resource=deleted     -> Password-verified permanent purge (+ delete uploaded files)
 * ============================================================================
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/upload.php';

apply_api_headers(false);

$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
$action = strtolower(trim((string)($_GET['action'] ?? '')));
$resource = strtolower(trim((string)($_GET['resource'] ?? 'rla')));

const CACHE_WINDOW_SECONDS = 43200; // 12 hours

// ----------------------------------------------------------------------------
// ROW FORMATTERS & NORMALIZERS
// ----------------------------------------------------------------------------
function format_tracked_case_row(array $row): array
{
    return [
        'id' => (string)$row['id'],
        'court_code' => (string)$row['court_code'],
        'court_name' => (string)$row['court_name'],
        'case_number' => (string)$row['case_number'],
        'case_year' => (string)$row['case_year'],
        'case_title' => $row['case_title'] !== null ? (string)$row['case_title'] : null,
        'petitioner_vs_respondent' => $row['petitioner_vs_respondent'] !== null ? (string)$row['petitioner_vs_respondent'] : null,
        'next_hearing_date' => $row['next_hearing_date'] !== null ? (string)$row['next_hearing_date'] : null,
        'bench_judge' => $row['bench_judge'] !== null ? (string)$row['bench_judge'] : null,
        'case_status' => $row['case_status'] !== null ? (string)$row['case_status'] : null,
        'source_type' => (string)($row['source_type'] ?: 'manual'),
        'source_portal_url' => $row['source_portal_url'] !== null ? (string)$row['source_portal_url'] : null,
        'clerk_notes' => $row['clerk_notes'] !== null ? (string)$row['clerk_notes'] : null,
        'last_synced_at' => to_iso_timestamp($row['last_synced_at'] ?? null),
        'updated_by' => $row['updated_by'] !== null ? (string)$row['updated_by'] : null,
        'created_at' => to_iso_timestamp($row['created_at'] ?? null),
        'updated_at' => to_iso_timestamp($row['updated_at'] ?? null),
    ];
}

function format_deleted_record_row(array $row): array
{
    $decoded = is_string($row['record_data']) ? json_decode($row['record_data'], true) : $row['record_data'];
    return [
        'id' => (string)$row['id'],
        'source_table' => (string)$row['source_table'],
        'source_record_id' => (string)$row['source_record_id'],
        'serial_number' => $row['serial_number'] !== null ? (int)$row['serial_number'] : null,
        'case_number' => $row['case_number'] !== null ? (string)$row['case_number'] : null,
        'title' => (string)($row['title'] ?? ''),
        'court_name' => $row['court_name'] !== null ? (string)$row['court_name'] : null,
        'location' => $row['location'] !== null ? (string)$row['location'] : null,
        'record_data' => is_array($decoded) ? $decoded : [],
        'deleted_by' => $row['deleted_by'] !== null ? (string)$row['deleted_by'] : null,
        'deleted_by_email' => $row['deleted_by_email'] !== null ? (string)$row['deleted_by_email'] : null,
        'deleted_at' => to_iso_timestamp($row['deleted_at'] ?? null),
    ];
}

function normalize_rla_to_tracker_item(array $rlaRow): array
{
    $parts = array_values(array_filter([
        trim((string)($rlaRow['petitioner_name'] ?? '')),
        trim((string)($rlaRow['respondent_name'] ?? '')),
    ]));
    $combinedParties = implode(' V/s ', $parts);
    $resolvedParties = $combinedParties !== ''
        ? $combinedParties
        : (trim((string)($rlaRow['petitioner_vs_respondent'] ?? '')) ?: (trim((string)($rlaRow['case_title'] ?? '')) ?: null));

    $caseNumber = trim((string)($rlaRow['case_number'] ?? '')) ?: null;
    $resolvedTitle = trim((string)($rlaRow['case_title'] ?? ''))
        ?: ($resolvedParties ?: ($caseNumber ? "Case No. {$caseNumber}" : "RLA Case #{$rlaRow['serial_number']}"));

    $resolvedYear = trim((string)($rlaRow['year'] ?? '')) ?: (trim((string)($rlaRow['case_year'] ?? '')) ?: null);
    $caseFor = $rlaRow['case_for'] ?? null;
    $resolvedStatus = trim((string)($rlaRow['case_status'] ?? ''))
        ?: (trim((string)($rlaRow['outcome'] ?? '')) ?: ($caseFor ? "Fixed for {$caseFor}" : null));

    $resolvedCourtName = trim((string)($rlaRow['court_name'] ?? '')) ?: 'RLA Cases';
    $prevDates = $rlaRow['previous_hearing_dates'] ?? [];

    return [
        'id' => $rlaRow['id'],
        'recordKind' => 'rla_case',
        'serialNumber' => (int)$rlaRow['serial_number'],
        'courtCode' => get_court_code_by_name($resolvedCourtName) ?? $rlaRow['court_code'],
        'courtName' => $resolvedCourtName,
        'caseNumber' => $caseNumber,
        'caseYear' => $resolvedYear,
        'caseTitle' => $resolvedTitle,
        'petitionerName' => $rlaRow['petitioner_name'],
        'respondentName' => $rlaRow['respondent_name'],
        'petitionerBold' => (bool)$rlaRow['petitioner_bold'],
        'respondentBold' => (bool)$rlaRow['respondent_bold'],
        'petitionerVsRespondent' => $resolvedParties,
        'previousHearingDate' => get_latest_previous_date($prevDates) ?? $rlaRow['previous_hearing_date'],
        'previousHearingDates' => $prevDates,
        'currentHearingDate' => $rlaRow['current_hearing_date'],
        'nextHearingDate' => $rlaRow['next_hearing_date'],
        'caseFor' => $caseFor,
        'location' => $rlaRow['location'],
        'benchJudge' => $rlaRow['bench_judge'],
        'caseStatus' => $resolvedStatus,
        'category' => $rlaRow['category'],
        'summary' => $rlaRow['summary'],
        'outcome' => $rlaRow['outcome'],
        'clerkNotes' => $rlaRow['clerk_notes'],
        'pdfUrl' => is_safe_url($rlaRow['pdf_url'] ?? null) ? $rlaRow['pdf_url'] : null,
        'isPublished' => (bool)$rlaRow['is_published'],
        'sourceType' => 'rla_docket',
        'sourcePortalUrl' => is_safe_url($rlaRow['source_portal_url'] ?? null) ? $rlaRow['source_portal_url'] : null,
        'lastSyncedAt' => $rlaRow['last_synced_at'] ?? $rlaRow['updated_at'],
        'updatedAt' => $rlaRow['updated_at'],
    ];
}

function normalize_tracked_to_tracker_item(array $row): array
{
    $resolvedTitle = trim((string)($row['case_title'] ?? ''))
        ?: (trim((string)($row['petitioner_vs_respondent'] ?? ''))
            ?: ('Case No. ' . $row['case_number'] . (!empty($row['case_year']) ? ' / ' . $row['case_year'] : '')));

    return [
        'id' => $row['id'],
        'recordKind' => 'tracked_case',
        'serialNumber' => null,
        'courtCode' => $row['court_code'],
        'courtName' => $row['court_name'],
        'caseNumber' => $row['case_number'],
        'caseYear' => $row['case_year'],
        'caseTitle' => $resolvedTitle,
        'petitionerVsRespondent' => $row['petitioner_vs_respondent'],
        'previousHearingDate' => null,
        'previousHearingDates' => [],
        'currentHearingDate' => null,
        'nextHearingDate' => $row['next_hearing_date'],
        'caseFor' => null,
        'location' => null,
        'benchJudge' => $row['bench_judge'],
        'caseStatus' => $row['case_status'],
        'category' => null,
        'summary' => null,
        'outcome' => null,
        'clerkNotes' => $row['clerk_notes'],
        'pdfUrl' => null,
        'sourceType' => $row['source_type'] === 'court_portal' ? 'court_portal' : 'manual',
        'sourcePortalUrl' => is_safe_url($row['source_portal_url'] ?? null) ? $row['source_portal_url'] : null,
        'lastSyncedAt' => $row['last_synced_at'] ?? $row['updated_at'],
        'updatedAt' => $row['updated_at'],
    ];
}

function tracker_item_to_legacy_row(array $item, string $fallbackCourtCode = 'LHC'): array
{
    return [
        'id' => $item['id'],
        'court_code' => $item['courtCode'] ?? $fallbackCourtCode,
        'court_name' => $item['courtName'],
        'case_number' => $item['caseNumber'] ?? ($item['serialNumber'] ? 'Sr. ' . $item['serialNumber'] : '—'),
        'case_year' => $item['caseYear'] ?? '',
        'case_title' => $item['caseTitle'],
        'petitioner_vs_respondent' => $item['petitionerVsRespondent'],
        'next_hearing_date' => $item['nextHearingDate'],
        'bench_judge' => $item['benchJudge'] ?? $item['location'],
        'case_status' => $item['caseStatus'],
        'source_type' => $item['sourceType'] === 'court_portal' ? 'court_portal' : 'manual',
        'source_portal_url' => $item['sourcePortalUrl'],
        'clerk_notes' => $item['clerkNotes'] ?? $item['summary'],
        'last_synced_at' => $item['lastSyncedAt'],
        'updated_by' => null,
        'created_at' => $item['updatedAt'],
        'updated_at' => $item['updatedAt'],
    ];
}

function compact_token(string $val): string
{
    return strtoupper((string)preg_replace('/[\s.]+/', '', $val));
}

function has_explicit_year_suffix(string $raw): bool
{
    $trimmed = trim($raw);
    return (bool)preg_match('#/\s*(\d{2}|\d{4})\s*$#', $trimmed)
        || (bool)preg_match('#-\s*[A-Z]\s*-\s*(\d{2}|\d{4})\s*$#i', $trimmed);
}

function build_dedup_key(?string $caseNumber, ?string $caseYear): ?string
{
    if ($caseNumber === null || trim($caseNumber) === '') return null;
    $parsed = parse_case_number_and_year($caseNumber, $caseYear);
    $base = compact_token($parsed['caseNumber']);
    if ($base === '') return null;
    $resolvedYear = (has_explicit_year_suffix($caseNumber) || ($caseYear !== null && preg_match('/^\d{4}$/', trim($caseYear))))
        ? $parsed['caseYear']
        : '';
    return $base . '::' . $resolvedYear;
}

function merge_rla_and_tracked_items(array $rlaItem, array $trackedItem): array
{
    if ($trackedItem['sourceType'] === 'court_portal') {
        return array_merge($trackedItem, [
            'serialNumber' => $rlaItem['serialNumber'],
            'caseTitle' => $trackedItem['caseTitle'] ?: $rlaItem['caseTitle'],
            'petitionerName' => $rlaItem['petitionerName'] ?? null,
            'respondentName' => $rlaItem['respondentName'] ?? null,
            'petitionerBold' => $rlaItem['petitionerBold'] ?? false,
            'respondentBold' => $rlaItem['respondentBold'] ?? false,
            'petitionerVsRespondent' => $trackedItem['petitionerVsRespondent'] ?: $rlaItem['petitionerVsRespondent'],
            'previousHearingDate' => $rlaItem['previousHearingDate'],
            'previousHearingDates' => $rlaItem['previousHearingDates'],
            'currentHearingDate' => $rlaItem['currentHearingDate'],
            'nextHearingDate' => $trackedItem['nextHearingDate'] ?: $rlaItem['nextHearingDate'],
            'caseFor' => $rlaItem['caseFor'],
            'location' => $rlaItem['location'],
            'category' => $rlaItem['category'],
            'summary' => $rlaItem['summary'],
            'outcome' => $rlaItem['outcome'],
            'pdfUrl' => $rlaItem['pdfUrl'],
            'isPublished' => $rlaItem['isPublished'] ?? true,
            'clerkNotes' => $trackedItem['clerkNotes'] ?: $rlaItem['clerkNotes'],
        ]);
    }

    return array_merge($rlaItem, [
        'benchJudge' => $rlaItem['benchJudge'] ?: $trackedItem['benchJudge'],
        'caseStatus' => $rlaItem['caseStatus'] ?: $trackedItem['caseStatus'],
        'clerkNotes' => $rlaItem['clerkNotes'] ?: $trackedItem['clerkNotes'],
        'sourcePortalUrl' => $rlaItem['sourcePortalUrl'] ?: $trackedItem['sourcePortalUrl'],
        'nextHearingDate' => $rlaItem['nextHearingDate'] ?: $trackedItem['nextHearingDate'],
    ]);
}

function merge_court_list_items(array $rlaRows, array $trackedRows): array
{
    $rlaItems = array_map('normalize_rla_to_tracker_item', $rlaRows);
    $trackedItems = array_map('normalize_tracked_to_tracker_item', $trackedRows);

    $indexByKey = [];
    $seenIds = [];
    $combined = [];

    foreach ($rlaItems as $item) {
        if (isset($seenIds[$item['id']])) continue;
        $key = build_dedup_key($item['caseNumber'], $item['caseYear']);
        if ($key !== null && isset($indexByKey[$key])) continue;
        $seenIds[$item['id']] = true;
        if ($key !== null) {
            $indexByKey[$key] = count($combined);
        }
        $combined[] = $item;
    }

    foreach ($trackedItems as $tItem) {
        $key = build_dedup_key($tItem['caseNumber'], $tItem['caseYear']);
        if ($key !== null && isset($indexByKey[$key])) {
            $idx = $indexByKey[$key];
            $combined[$idx] = merge_rla_and_tracked_items($combined[$idx], $tItem);
            continue;
        }
        $combined[] = $tItem;
    }

    return $combined;
}

function normalize_short_year_token(string $token): string
{
    $t = strtoupper(trim($token, "[] \t\n\r"));
    if (preg_match('/^(CM\/\d+\/\d+)\s*\/\s*(\d{2,4})$/i', $t, $m)) {
        return strtoupper($m[1]) . '/' . substr($m[2], -2);
    }
    if (preg_match('/^(\d+-[A-Z])-(\d{2,4})$/i', $t, $m)) {
        return strtoupper($m[1]) . '-' . substr($m[2], -2);
    }
    if (preg_match('/^(\d+)\s*\/\s*(\d{2,4})$/', $t, $m)) {
        return $m[1] . '/' . substr($m[2], -2);
    }
    return $t;
}

function lhc_extract_case_identifier(string $candidate): string
{
    $clean = trim(str_replace(['[', ']'], ' ', (string)preg_replace('/\s+/', ' ', $candidate)));
    if ($clean === '') return '';

    // 1. CM format: CM/1/78808/26, CM/1/1918/2025, CM/1/68-B-25
    if (preg_match('/(?:^|[\s(\[])(CM\/\d+\/\d+(?:-[A-Z])?(?:[\/\-]\d{2,4})?)(?:$|[\s)\]])/i', $clean, $m)) {
        return normalize_short_year_token($m[1]);
    }
    // 2. Dash-branch format: 68-B-25 or 68-B-2025
    if (preg_match('/(?:^|[\s(\[])(\d+-[A-Z]-\d{2,4})(?:$|[\s)\]])/i', $clean, $m)) {
        return normalize_short_year_token($m[1]);
    }
    // 3. Standard number/year format: 1918/25 or 78821/2026
    if (preg_match('/(?:^|[\s(\[])(\d+\/\d{2,4})(?:$|[\s)\]])/', $clean, $m)) {
        return normalize_short_year_token($m[1]);
    }
    // 4. Plain digits token (no slash/CM prefix)
    if (preg_match('/(?:^|[\s(\[])(\d+)(?:$|[\s)\]])/', $clean, $m)) {
        return $m[1];
    }
    return strtoupper($clean);
}

/**
 * Strict matcher:
 * - For case numbers (queries containing digits), requires an exact case-number match
 *   (no partial/substring matches like 61918/25 or CM/1/1918/25 when searching 1918/25).
 * - For CNIC (13 digits), matches exact normalized digits.
 * - For party names (letters only), matches case title / party names.
 */
function score_case_match(
    string $queryRaw,
    ?string $candidateCaseNumber,
    ?string $candidateYear,
    ?string $candidateTitle = null,
    ?string $candidateParties = null,
    ?string $candidateExtra = null
): int {
    $qNorm = strtoupper(trim((string)preg_replace('/\s+/', ' ', $queryRaw)));
    if ($qNorm === '') return 0;

    $queryHasDigits = (bool)preg_match('/\d/', $qNorm);
    $qDigitsOnly = preg_replace('/\D+/', '', $qNorm) ?? '';
    $isCnicQuery = (bool)preg_match('/^\d{5}-?\d{7}-?\d$/', $qNorm) || (strlen($qDigitsOnly) === 13 && !str_contains($qNorm, '/'));

    if ($candidateCaseNumber !== null && trim($candidateCaseNumber) !== '' && !$isCnicQuery) {
        $cNorm = strtoupper(trim((string)preg_replace('/\s+/', ' ', $candidateCaseNumber)));
        $candYear = trim((string)($candidateYear ?? ''));
        $qHasYear = has_explicit_year_suffix($qNorm);
        $cHasYear = has_explicit_year_suffix($cNorm);
        $qParsed = parse_case_number_and_year($qNorm);
        $cParsed = parse_case_number_and_year($cNorm, $candYear !== '' ? $candYear : null);

        if ($qNorm === $cNorm) {
            return 100;
        }
        if ($candYear !== '' && preg_match('/^\d{4}$/', $candYear)) {
            if ($qNorm === "{$cNorm}/{$candYear}" || $qNorm === "{$cNorm}/" . substr($candYear, -2)) {
                return 100;
            }
        }
        if ($qHasYear) {
            $candEffYear = ($cHasYear || preg_match('/^\d{4}$/', $candYear)) ? $cParsed['caseYear'] : null;
            if ($qParsed['caseNumber'] === $cParsed['caseNumber'] && $candEffYear === $qParsed['caseYear']) {
                return 100;
            }
            if (compact_token($qParsed['caseNumber']) === compact_token($cParsed['caseNumber']) && $candEffYear === $qParsed['caseYear']) {
                return 90;
            }
            if ($candEffYear !== null && $candEffYear !== $qParsed['caseYear']) {
                return 0;
            }
            // Exact case-number identifier match ignoring optional case-type prefix (e.g. "1918/25" matches "W.P. 1918" + year 2025,
            // but NEVER matches "61918/25" or "CM/1/1918/25")
            $qIdent = lhc_extract_case_identifier($qNorm);
            $cCombined = $cHasYear ? $cNorm : ($candEffYear !== null ? "{$cNorm}/{$candEffYear}" : $cNorm);
            $cIdent = lhc_extract_case_identifier($cCombined);
            if ($qIdent !== '' && $cIdent === $qIdent) {
                return 85;
            }
            return 0;
        }

        if ($qNorm === $cParsed['caseNumber']) {
            return 85;
        }
        if (compact_token($qNorm) === compact_token($cNorm) || compact_token($qNorm) === compact_token($cParsed['caseNumber'])) {
            return 80;
        }
        // Strict identifier match without year (e.g. "1918" matches "W.P. 1918/25", NEVER "61918/25" or "CM/1/1918/25")
        if ($queryHasDigits && lhc_matches_case_token($cNorm, $qNorm)) {
            return 75;
        }
    }

    // CNIC exact 13-digit match
    if ($isCnicQuery) {
        $haystack = strtoupper(trim(($candidateTitle ?? '') . ' ' . ($candidateParties ?? '') . ' ' . ($candidateExtra ?? '')));
        $hDigits = preg_replace('/\D+/', '', $haystack) ?? '';
        if ($hDigits !== '' && str_contains($hDigits, $qDigitsOnly)) {
            return 90;
        }
        return 0;
    }

    // Party name search (only when query contains no digits, so numeric case searches stay strictly exact)
    if (!$queryHasDigits && strlen($qNorm) >= 3) {
        $haystack = strtoupper(trim(($candidateTitle ?? '') . ' ' . ($candidateParties ?? '') . ' ' . ($candidateExtra ?? '')));
        if ($haystack !== '' && str_contains($haystack, $qNorm)) {
            return 30;
        }
    }

    return 0;
}

function pick_top_matches(array $rows, string $queryRaw, callable $extractor): array
{
    $bestScore = 0;
    $scored = [];
    foreach ($rows as $row) {
        $meta = $extractor($row);
        $s = score_case_match(
            $queryRaw,
            $meta['caseNumber'] ?? null,
            $meta['year'] ?? null,
            $meta['title'] ?? null,
            $meta['parties'] ?? null,
            $meta['extra'] ?? null
        );
        if ($s > 0) {
            $scored[] = ['row' => $row, 'score' => $s];
            if ($s > $bestScore) $bestScore = $s;
        }
    }
    if ($bestScore === 0) {
        return ['bestScore' => 0, 'matches' => []];
    }
    $matches = [];
    foreach ($scored as $entry) {
        if ($entry['score'] === $bestScore) {
            $matches[] = $entry['row'];
        }
    }
    return ['bestScore' => $bestScore, 'matches' => $matches];
}

function item_to_additional_match(array $item): array
{
    $hearing = $item['nextHearingDate'] ?: ($item['currentHearingDate'] ?: 'To be fixed');
    return [
        'caseTitle' => $item['caseNumber']
            ? ($item['caseNumber'] . (!empty($item['caseYear']) ? ' / ' . $item['caseYear'] : ''))
            : $item['caseTitle'],
        'petitionerVsRespondent' => $item['petitionerVsRespondent'] ?: $item['caseTitle'],
        'benchJudge' => $item['benchJudge'] ?: ($item['location'] ?: $item['courtName']),
        'hearingDate' => $hearing,
        'caseStatus' => $item['caseStatus'] ?: ($item['caseFor'] ? 'For: ' . $item['caseFor'] : '—'),
        'location' => $item['location'] ?: $item['courtName'],
    ];
}

function is_within_12h_cache(?string $isoOrMysqlTs): bool
{
    if ($isoOrMysqlTs === null || trim($isoOrMysqlTs) === '') return false;
    $ts = strtotime($isoOrMysqlTs . (str_contains($isoOrMysqlTs, 'T') ? '' : ' UTC'));
    if ($ts === false) return false;
    return (time() - $ts) < CACHE_WINDOW_SECONDS;
}

function compute_cache_valid_until(?string $isoOrMysqlTs): ?string
{
    if ($isoOrMysqlTs === null || trim($isoOrMysqlTs) === '') return null;
    $ts = strtotime($isoOrMysqlTs . (str_contains($isoOrMysqlTs, 'T') ? '' : ' UTC'));
    if ($ts === false) return null;
    return gmdate('Y-m-d\TH:i:s\Z', $ts + CACHE_WINDOW_SECONDS);
}

// ----------------------------------------------------------------------------
// LIVE PUBLIC COURT PORTAL ADAPTER (LHC 5-Source Parallel + SCP Public Adapter)
// ----------------------------------------------------------------------------
const LHC_PORTAL_URLS = [
    'last_hearing' => 'https://data.lhc.gov.pk/case_management/last_hearing_status',
    'urgent' => 'https://data.lhc.gov.pk/case_management/urgent_cause_list',
    'supplementary' => 'https://data.lhc.gov.pk/case_management/supplementary_cause_list',
    'regular' => 'https://data.lhc.gov.pk/case_management/regular_cause_list',
    'diary_objection' => 'https://data.lhc.gov.pk/case_management/diary_objection_cases',
    'roster' => 'https://data.lhc.gov.pk/case_management/roster_of_sittings',
];

const LHC_FALLBACK_IPV4 = '103.226.217.162';
const LHC_DNS_CACHE_TTL_SECONDS = 21600; // 6 hours
const LHC_DIRECT_BLOCK_TTL_SECONDS = 600; // 10 minutes negative reachability cache

function lhc_dns_cache_file(): string
{
    return rtrim(sys_get_temp_dir(), "\\/") . DIRECTORY_SEPARATOR . 'rla_lhc_dns_v1_' . substr(md5(__DIR__), 0, 8) . '.json';
}

/**
 * Resolves data.lhc.gov.pk via DNS-over-HTTPS (Google DoH / Cloudflare DoH) with a 6-hour
 * local cache and verified fallback IP. Fixes Hostinger's local DNS resolver timing out on
 * ns1.pitb.gov.pk while keeping full TLS SNI + DigiCert certificate verification via CURLOPT_RESOLVE.
 */
function resolve_lhc_host_ipv4(bool $forceRefresh = false): string
{
    static $memoIp = null;
    if (!$forceRefresh && $memoIp !== null) {
        return $memoIp;
    }

    $cacheFile = lhc_dns_cache_file();
    if (!$forceRefresh && is_file($cacheFile)) {
        $raw = @file_get_contents($cacheFile);
        if (is_string($raw) && $raw !== '') {
            $cached = json_decode($raw, true);
            if (
                is_array($cached) &&
                !empty($cached['ip']) &&
                filter_var((string)$cached['ip'], FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) &&
                isset($cached['expiresAt']) &&
                (int)$cached['expiresAt'] > time()
            ) {
                $memoIp = (string)$cached['ip'];
                return $memoIp;
            }
        }
    }

    $resolved = '';
    if (function_exists('curl_init')) {
        $dohProviders = [
            ['https://dns.google/resolve?name=data.lhc.gov.pk&type=A', ['Accept: application/dns-json']],
            ['https://cloudflare-dns.com/dns-query?name=data.lhc.gov.pk&type=A', ['Accept: application/dns-json']],
        ];
        foreach ($dohProviders as [$dohUrl, $dohHeaders]) {
            $ch = curl_init($dohUrl);
            $opts = [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_CONNECTTIMEOUT => 2,
                CURLOPT_TIMEOUT => 3,
                CURLOPT_NOSIGNAL => true,
                CURLOPT_SSL_VERIFYPEER => true,
                CURLOPT_HTTPHEADER => $dohHeaders,
            ];
            if (defined('CURL_IPRESOLVE_V4')) {
                $opts[CURLOPT_IPRESOLVE] = CURL_IPRESOLVE_V4;
            }
            if (defined('CURLSSLOPT_NATIVE_CA') && empty(ini_get('curl.cainfo')) && empty(ini_get('openssl.cafile'))) {
                $opts[CURLOPT_SSL_OPTIONS] = CURLSSLOPT_NATIVE_CA;
            }
            curl_setopt_array($ch, $opts);
            $resp = curl_exec($ch);
            $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);

            if (is_string($resp) && $code >= 200 && $code < 300) {
                $json = json_decode($resp, true);
                if (is_array($json) && !empty($json['Answer']) && is_array($json['Answer'])) {
                    foreach ($json['Answer'] as $ans) {
                        if (is_array($ans) && (int)($ans['type'] ?? 0) === 1 && !empty($ans['data'])) {
                            $candidate = trim((string)$ans['data']);
                            if (filter_var($candidate, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) {
                                $resolved = $candidate;
                                break 2;
                            }
                        }
                    }
                }
            }
        }
    }

    $ttl = $resolved !== '' ? LHC_DNS_CACHE_TTL_SECONDS : 600;
    $finalIp = $resolved !== '' ? $resolved : LHC_FALLBACK_IPV4;
    $payload = json_encode([
        'ip' => $finalIp,
        'source' => $resolved !== '' ? 'doh' : 'fallback',
        'expiresAt' => time() + $ttl,
    ]);
    if (is_string($payload)) {
        @file_put_contents($cacheFile, $payload, LOCK_EX);
    }

    $memoIp = $finalIp;
    return $finalIp;
}

function has_configured_court_relay(): bool
{
    return defined('COURT_RELAY_URL')
        && trim((string)COURT_RELAY_URL) !== ''
        && is_safe_url((string)COURT_RELAY_URL)
        && !str_starts_with(trim((string)COURT_RELAY_URL), '/');
}

function has_configured_court_proxy(): bool
{
    if (!defined('COURT_PROXY_URL')) {
        return false;
    }
    $proxy = trim((string)COURT_PROXY_URL);
    return $proxy !== '' && (bool)preg_match('#^(https?|socks5h?|socks4a?)://#i', $proxy);
}

function has_pakistan_bridge_config(): bool
{
    return has_configured_court_relay() || has_configured_court_proxy();
}

function resolve_court_fetch_url(string $targetUrl): string
{
    if (!has_configured_court_relay()) {
        return $targetUrl;
    }
    $relayBase = trim((string)COURT_RELAY_URL);
    $sep = str_contains($relayBase, '?') ? '&' : '?';
    return $relayBase . $sep . 'url=' . rawurlencode($targetUrl);
}

function lhc_direct_block_cache_file(): string
{
    return rtrim(sys_get_temp_dir(), "\\/") . DIRECTORY_SEPARATOR . 'rla_lhc_direct_block_v2_' . substr(md5(__DIR__), 0, 8) . '.json';
}

function is_lhc_direct_temporarily_blocked(): bool
{
    if (has_pakistan_bridge_config()) {
        return false;
    }
    $file = lhc_direct_block_cache_file();
    if (!is_file($file)) {
        return false;
    }
    $raw = @file_get_contents($file);
    if (!is_string($raw) || $raw === '') {
        return false;
    }
    $data = json_decode($raw, true);
    return is_array($data) && isset($data['blockedUntil']) && (int)$data['blockedUntil'] > time();
}

function mark_lhc_direct_blocked(int $errno, string $detail): void
{
    if (has_pakistan_bridge_config()) {
        return;
    }
    $payload = json_encode([
        'blockedAt' => time(),
        'blockedUntil' => time() + LHC_DIRECT_BLOCK_TTL_SECONDS,
        'errno' => $errno,
        'detail' => substr($detail, 0, 200),
    ]);
    if (is_string($payload)) {
        @file_put_contents(lhc_direct_block_cache_file(), $payload, LOCK_EX);
    }
}

function clear_lhc_direct_blocked(): void
{
    $file = lhc_direct_block_cache_file();
    if (is_file($file)) {
        @unlink($file);
    }
}

function create_court_curl_handle(string $url, ?array $postFields = null, int $timeoutSec = 8, int $connectTimeoutSec = 4)
{
    $effectiveUrl = resolve_court_fetch_url($url);
    $ch = curl_init($effectiveUrl);
    $headers = [
        'Accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language: en-US,en;q=0.9',
        'Cache-Control: no-cache',
        'Connection: keep-alive',
    ];
    if (has_configured_court_relay() && defined('COURT_RELAY_KEY') && trim((string)COURT_RELAY_KEY) !== '') {
        $headers[] = 'X-Court-Relay-Key: ' . trim((string)COURT_RELAY_KEY);
    }
    if (stripos($url, 'data.lhc.gov.pk') !== false) {
        $headers[] = 'Referer: https://data.lhc.gov.pk/case_management/last_hearing_status';
    }
    $safeTimeout = max(2, $timeoutSec);
    $safeConnectTimeout = max(1, min($connectTimeoutSec, $safeTimeout));
    $opts = [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_MAXREDIRS => 3,
        CURLOPT_CONNECTTIMEOUT => $safeConnectTimeout,
        CURLOPT_TIMEOUT => $safeTimeout,
        CURLOPT_NOSIGNAL => true,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_ENCODING => '',
        CURLOPT_USERAGENT => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        CURLOPT_HTTPHEADER => $headers,
    ];
    if (defined('CURL_HTTP_VERSION_1_1')) {
        $opts[CURLOPT_HTTP_VERSION] = CURL_HTTP_VERSION_1_1;
    }
    if (defined('CURL_IPRESOLVE_V4')) {
        $opts[CURLOPT_IPRESOLVE] = CURL_IPRESOLVE_V4;
    }
    if (has_configured_court_proxy() && !has_configured_court_relay()) {
        $opts[CURLOPT_PROXY] = trim((string)COURT_PROXY_URL);
    }
    if (!has_pakistan_bridge_config() && stripos($url, 'data.lhc.gov.pk') !== false && defined('CURLOPT_RESOLVE')) {
        $lhcIp = resolve_lhc_host_ipv4();
        if ($lhcIp !== '') {
            $opts[CURLOPT_RESOLVE] = [
                "data.lhc.gov.pk:443:{$lhcIp}",
                "data.lhc.gov.pk:80:{$lhcIp}",
            ];
        }
    }
    if (defined('CURLSSLOPT_NATIVE_CA') && empty(ini_get('curl.cainfo')) && empty(ini_get('openssl.cafile'))) {
        $opts[CURLOPT_SSL_OPTIONS] = CURLSSLOPT_NATIVE_CA;
    }
    curl_setopt_array($ch, $opts);
    if ($postFields !== null) {
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($postFields));
    }
    return $ch;
}

function evaluate_court_curl_response($body, int $errno, int $httpCode, bool $allowRecaptchaScript = false, string $errorText = ''): array
{
    if ($errno === 28) {
        return ['ok' => false, 'reason' => 'timeout', 'body' => '', 'errno' => $errno, 'httpCode' => $httpCode, 'error' => $errorText];
    }
    if ($errno !== 0 || $body === false || $httpCode < 200 || $httpCode >= 400) {
        $reason = ($httpCode === 403 || $httpCode === 429) ? 'captcha_or_blocked' : 'http_error';
        return ['ok' => false, 'reason' => $reason, 'body' => '', 'errno' => $errno, 'httpCode' => $httpCode, 'error' => $errorText];
    }
    $strBody = (string)$body;
    $lower = strtolower($strBody);
    if (!$allowRecaptchaScript && (str_contains($lower, 'g-recaptcha') || str_contains($lower, 'h-captcha') || str_contains($lower, 'cf-turnstile') || str_contains($lower, 'cloudflare ray id'))) {
        return ['ok' => false, 'reason' => 'captcha_or_blocked', 'body' => '', 'errno' => $errno, 'httpCode' => $httpCode, 'error' => 'Blocked by anti-bot challenge'];
    }
    return ['ok' => true, 'reason' => 'ok', 'body' => $strBody, 'errno' => 0, 'httpCode' => $httpCode, 'error' => ''];
}

function http_fetch_court_portal(string $url, ?array $postFields = null, int $timeoutSec = 8, bool $allowRecaptchaScript = false, int $connectTimeoutSec = 4): array
{
    if (!function_exists('curl_init')) {
        return ['ok' => false, 'reason' => 'http_error', 'body' => '', 'errno' => -1, 'httpCode' => 0, 'error' => 'PHP cURL extension unavailable'];
    }
    $ch = create_court_curl_handle($url, $postFields, $timeoutSec, $connectTimeoutSec);
    $body = curl_exec($ch);
    $errno = curl_errno($ch);
    $errorText = curl_error($ch);
    $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    return evaluate_court_curl_response($body, $errno, $httpCode, $allowRecaptchaScript, $errorText);
}

/**
 * Fetches court portal URLs sequentially over a single reused HTTP/1.1 Keep-Alive
 * cURL handle within a strict wall-clock deadline.
 *
 * Why single-socket Keep-Alive instead of 5-11 simultaneous curl_multi sockets?
 *   1. data.lhc.gov.pk runs Apache with `Connection: Keep-Alive (max=500)`, so
 *      reusing 1 TCP+TLS socket finishes all 5 LHC queries in ~2.5-3.5s total.
 *   2. Bursting 5+ concurrent sockets triggers LHC's perimeter firewall/IPS to
 *      drop TCP SYN packets for ~2 minutes.
 *   3. Failing fast on the very first connect error/timeout caps unreachable
 *      hosting environments at ~4s total — preventing HTTP 504 Gateway Timeouts.
 */
function http_fetch_court_urls_keepalive(
    array $urlMap,
    float $deadline,
    int $connectTimeoutSec = 4,
    array $perKeyMaxTimeout = [],
    bool $failFastOnFirstConnectError = true,
    &$sharedCh = null
): array {
    if (!function_exists('curl_init') || count($urlMap) === 0) {
        $out = [];
        foreach ($urlMap as $key => $_url) {
            $out[$key] = ['ok' => false, 'reason' => 'http_error', 'body' => '', 'errno' => -1, 'httpCode' => 0, 'error' => 'PHP cURL extension unavailable'];
        }
        return $out;
    }

    $results = [];
    $attemptCount = 0;
    $consecutiveNetFailures = 0;

    foreach ($urlMap as $key => $url) {
        $remaining = $deadline - microtime(true);
        if ($remaining < 1.5) {
            $results[$key] = [
                'ok' => false,
                'reason' => 'timeout',
                'body' => '',
                'errno' => 28,
                'httpCode' => 0,
                'error' => 'Live lookup time budget exhausted',
            ];
            break;
        }

        $attemptCount++;
        $reqMax = isset($perKeyMaxTimeout[$key]) ? (int)$perKeyMaxTimeout[$key] : 6;
        $reqTimeout = max(2, min($reqMax, (int)ceil($remaining)));
        $reqConnect = max(1, min($connectTimeoutSec, $reqTimeout));

        if ($sharedCh === null) {
            $sharedCh = create_court_curl_handle($url, null, $reqTimeout, $reqConnect);
        } else {
            curl_setopt($sharedCh, CURLOPT_URL, resolve_court_fetch_url($url));
            curl_setopt($sharedCh, CURLOPT_CONNECTTIMEOUT, $reqConnect);
            curl_setopt($sharedCh, CURLOPT_TIMEOUT, $reqTimeout);
        }

        $body = curl_exec($sharedCh);
        $errno = curl_errno($sharedCh);
        $errorText = curl_error($sharedCh);
        $httpCode = (int)curl_getinfo($sharedCh, CURLINFO_HTTP_CODE);
        $eval = evaluate_court_curl_response($body, $errno, $httpCode, false, $errorText);
        $results[$key] = $eval;

        if ($httpCode === 0 && !$eval['ok']) {
            $consecutiveNetFailures++;
            // Reset broken socket before any further attempt
            curl_close($sharedCh);
            $sharedCh = null;

            // Fail fast if the very first probe could not connect or timed out without an HTTP response
            if ($failFastOnFirstConnectError && $attemptCount === 1) {
                break;
            }
            if ($consecutiveNetFailures >= 2) {
                break;
            }
        } else {
            $consecutiveNetFailures = 0;
        }
    }

    return $results;
}

/**
 * Fetches multiple court URLs simultaneously via curl_multi with a strict deadline.
 */
function http_fetch_court_urls_parallel(array $urlMap, int $timeoutSec = 8): array
{
    if (!function_exists('curl_multi_init') || count($urlMap) === 0) {
        $deadline = microtime(true) + max(4, $timeoutSec);
        $ch = null;
        try {
            return http_fetch_court_urls_keepalive($urlMap, $deadline, 4, [], true, $ch);
        } finally {
            if ($ch !== null) {
                curl_close($ch);
            }
        }
    }

    $mh = curl_multi_init();
    $handles = [];
    foreach ($urlMap as $key => $url) {
        $ch = create_court_curl_handle($url, null, $timeoutSec, 4);
        curl_multi_add_handle($mh, $ch);
        $handles[$key] = $ch;
    }

    $running = null;
    $deadline = microtime(true) + $timeoutSec + 1.0;
    do {
        $status = curl_multi_exec($mh, $running);
        if ($running > 0) {
            if (microtime(true) >= $deadline) {
                break;
            }
            if (curl_multi_select($mh, 0.25) === -1) {
                usleep(10000);
            }
        }
    } while ($running > 0 && $status === CURLM_OK);

    $results = [];
    foreach ($handles as $key => $ch) {
        $body = curl_multi_getcontent($ch);
        $errno = curl_errno($ch);
        $errorText = curl_error($ch);
        $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $results[$key] = evaluate_court_curl_response($body, $errno, $httpCode, false, $errorText);
        curl_multi_remove_handle($mh, $ch);
        curl_close($ch);
    }
    curl_multi_close($mh);

    return $results;
}

function lhc_clean_html_text(string $htmlFragment, string $brReplacement = ' '): string
{
    $withBreaks = preg_replace('/<br\s*\/?>/i', $brReplacement, $htmlFragment) ?? $htmlFragment;
    $plain = html_entity_decode(strip_tags($withBreaks), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    return trim((string)preg_replace('/\s+/', ' ', $plain));
}

function build_lhc_search_token(string $caseNumber, string $caseYear): string
{
    $cleaned = trim((string)preg_replace('/\s+/', ' ', $caseNumber));
    $cleaned = trim($cleaned, "[]");
    $shortYear = (strlen(trim($caseYear)) >= 2) ? substr(trim($caseYear), -2) : '';

    // 1. Preserve CM format: "CM/1/44082/24", "Service CM/2/71336/26", or "CM/1/44082/2024"
    if (preg_match('/(CM\/\d+\/\d+)\s*\/\s*(\d{2,4})$/i', $cleaned, $m)) {
        return strtoupper($m[1]) . '/' . substr($m[2], -2);
    }
    // 2. Preserve CM format without year: "CM/1/44082" + year "2024" -> "CM/1/44082/24"
    if (preg_match('/(CM\/\d+\/\d+)$/i', $cleaned, $m)) {
        return $shortYear !== '' ? (strtoupper($m[1]) . '/' . $shortYear) : strtoupper($m[1]);
    }
    // 3. Preserve dash-branch format used on Supplementary/Regional lists: "68-B-25" or "68-B-2025"
    if (preg_match('/(\d+-[A-Z])-(\d{2,4})$/i', $cleaned, $m)) {
        return strtoupper($m[1]) . '-' . substr($m[2], -2);
    }
    // 4. Preserve explicit numeric/year format: "78821/26" or "W.P. 78821/2026"
    if (preg_match('/(\d+)\s*\/\s*(\d{2,4})$/', $cleaned, $m)) {
        return $m[1] . '/' . substr($m[2], -2);
    }
    // 5. Fallback: last digit group + 2-digit year
    if (preg_match_all('/\d+/', $cleaned, $matches) && !empty($matches[0])) {
        $lastDigits = end($matches[0]);
        if ($shortYear !== '') {
            return $lastDigits . '/' . $shortYear;
        }
        return (string)$lastDigits;
    }

    return $cleaned;
}

function lhc_matches_case_token(string $candidate, string $searchToken): bool
{
    $normToken = normalize_short_year_token($searchToken);
    if ($normToken === '') return true;

    $extracted = lhc_extract_case_identifier($candidate);
    if ($extracted === '') return false;

    // Exact full identifier match (e.g., "1918/25" === "1918/25", "CM/1/78808/26" === "CM/1/78808/26", "68-B-25" === "68-B-25")
    if ($extracted === $normToken) {
        return true;
    }

    // If user searched WITHOUT an explicit year suffix (e.g. "1918" or "CM/1/78808"),
    // allow exact base + any year suffix ONLY (NEVER "61918/25" and NEVER "CM/1/1918/25" for "1918")
    $tokenHasYear = (bool)preg_match('/(?:\/\d{2,4}|-[A-Z]-\d{2,4})$/i', $normToken);
    if (!$tokenHasYear) {
        $quoted = preg_quote($normToken, '/');
        if (str_starts_with($normToken, 'CM/')) {
            return (bool)preg_match('/^' . $quoted . '\/\d{2,4}$/i', $extracted);
        }
        return (bool)preg_match('/^' . $quoted . '(?:\/\d{2,4}|-[A-Z]-\d{2,4})$/i', $extracted);
    }

    return false;
}

function lhc_location_to_court_code(string $location): string
{
    $lower = strtolower(trim($location));
    if (str_contains($lower, 'rawalpindi') || str_contains($lower, 'rwp')) return 'LHC_RAWALPINDI';
    if (str_contains($lower, 'multan')) return 'LHC_MULTAN';
    if (str_contains($lower, 'bahawalpur') || str_contains($lower, 'bwp')) return 'LHC_BAHAWALPUR';
    return 'LHC';
}

function lhc_parse_last_hearing_rows(string $html, string $searchToken, bool $isPartySearch = false): array
{
    if (stripos($html, 'No Record Found') !== false || stripos($html, '<table') === false) {
        return [];
    }

    $dom = new DOMDocument();
    @$dom->loadHTML('<?xml encoding="UTF-8">' . $html);
    $tables = $dom->getElementsByTagName('table');

    $currentJudge = '';
    $allRows = [];

    foreach ($tables as $tableEl) {
        $h3s = $tableEl->getElementsByTagName('h3');
        if ($h3s->length > 0 && $tableEl->getElementsByTagName('td')->length === 0) {
            $judgeHtml = $dom->saveHTML($h3s->item(0));
            $judgeText = lhc_clean_html_text((string)$judgeHtml, ' — ');
            if ($judgeText !== '') {
                $currentJudge = $judgeText;
            }
            continue;
        }

        $trs = $tableEl->getElementsByTagName('tr');
        if ($trs->length === 0) continue;
        $tds = $trs->item(0)->getElementsByTagName('td');
        if ($tds->length < 5) continue;

        $caseTitle = lhc_clean_html_text((string)$dom->saveHTML($tds->item(0)), ' ');
        $location = lhc_clean_html_text((string)$dom->saveHTML($tds->item(1)), ' ');
        $parties = lhc_clean_html_text((string)$dom->saveHTML($tds->item(2)), ' ');
        $rawDate = lhc_clean_html_text((string)$dom->saveHTML($tds->item(3)), ' ');
        $shortResult = lhc_clean_html_text((string)$dom->saveHTML($tds->item(4)), ' ');

        if ($caseTitle === '' || stripos($caseTitle, 'Case #') === 0) continue;

        $allRows[] = [
            'caseTitle' => $caseTitle,
            'petitionerVsRespondent' => $parties !== '' ? $parties : 'Not listed on portal',
            'benchJudge' => $currentJudge !== ''
                ? ($location !== '' ? "{$currentJudge} ({$location})" : $currentJudge)
                : ($location !== '' ? $location : 'Lahore High Court Bench'),
            'rawDate' => $rawDate,
            'hearingDate' => $rawDate !== '' ? "{$rawDate} (Last Recorded Hearing)" : 'Not recorded on portal',
            'caseStatus' => $shortResult !== '' ? $shortResult : 'Recorded on LHC Portal (short order pending)',
            'location' => $location !== '' ? $location : 'Lahore',
            'portalUrl' => LHC_PORTAL_URLS['last_hearing'],
        ];
    }

    if (count($allRows) === 0) return [];

    if (!$isPartySearch) {
        $filtered = array_values(array_filter($allRows, fn($r) => lhc_matches_case_token($r['caseTitle'], $searchToken)));
        if (count($filtered) === 0) return [];
        $allRows = $filtered;
    }

    // Prefer main case over CM unless user specifically queried CM/...
    $queryIsCm = (bool)preg_match('/^CM\//i', trim($searchToken));
    usort($allRows, function ($a, $b) use ($queryIsCm) {
        $aIsCm = preg_match('/\bCM\//i', $a['caseTitle']) ? 1 : 0;
        $bIsCm = preg_match('/\bCM\//i', $b['caseTitle']) ? 1 : 0;
        return $queryIsCm ? ($bIsCm <=> $aIsCm) : ($aIsCm <=> $bIsCm);
    });

    return array_slice($allRows, 0, 20);
}

function lhc_parse_cause_list_rows(
    string $html,
    string $searchToken,
    string $listLabel,
    string $defaultLocation,
    string $portalUrl,
    bool $isPartySearch = false
): array {
    if (stripos($html, 'No Record Found') !== false || stripos($html, '<table') === false) {
        return [];
    }

    $dom = new DOMDocument();
    @$dom->loadHTML('<?xml encoding="UTF-8">' . $html);
    $tables = $dom->getElementsByTagName('table');

    $currentDate = '';
    $currentBench = '';
    $currentLocation = $defaultLocation;
    $allRows = [];

    foreach ($tables as $tableEl) {
        $ths = $tableEl->getElementsByTagName('th');
        if ($ths->length === 1) {
            $thHtml = (string)$dom->saveHTML($ths->item(0));
            $segments = preg_split('/<br\s*\/?>/i', $thHtml) ?: [];
            $lines = [];
            foreach ($segments as $seg) {
                $cleanLine = lhc_clean_html_text($seg, ' ');
                if ($cleanLine !== '') $lines[] = $cleanLine;
            }
            if (!empty($lines[0]) && preg_match('/^\d{2}-\d{2}-\d{4}$/', $lines[0])) {
                $currentDate = $lines[0];
                $currentBench = implode(' — ', array_slice($lines, 1));
                if (preg_match('/\[(Rawalpindi|Multan|Bahawalpur|Lahore)\]/i', $currentBench, $locM)) {
                    $currentLocation = ucfirst(strtolower($locM[1]));
                }
                continue;
            }
        }

        $trs = $tableEl->getElementsByTagName('tr');
        if ($trs->length === 0) continue;
        $tds = $trs->item(0)->getElementsByTagName('td');
        if ($tds->length < 6) continue;

        $category = lhc_clean_html_text((string)$dom->saveHTML($tds->item(1)), ' ');
        $caseNoRaw = lhc_clean_html_text((string)$dom->saveHTML($tds->item(2)), ' ');
        $caseNo = trim($caseNoRaw, "[] \t\n\r");
        $parties = lhc_clean_html_text((string)$dom->saveHTML($tds->item(3)), ' ');
        $lawyers = lhc_clean_html_text((string)$dom->saveHTML($tds->item(4)), ' ');

        // Supplementary Cause List has 7 columns (td[5]=Issue Date, td[6]=Remarks); Urgent/Regular have 6 (td[5]=Remarks)
        $issueDate = '';
        if ($tds->length >= 7) {
            $issueDate = lhc_clean_html_text((string)$dom->saveHTML($tds->item(5)), ' ');
            $remarks = lhc_clean_html_text((string)$dom->saveHTML($tds->item(6)), ' ');
        } else {
            $remarks = lhc_clean_html_text((string)$dom->saveHTML($tds->item(5)), ' ');
        }

        if ($caseNo === '' || !preg_match('/\d/', $caseNo)) continue;
        if (stripos($category, 'Legend') !== false || stripos($caseNo, 'Old Cause List') !== false) continue;

        $catParts = array_slice(array_map('trim', explode(' - ', $category)), 0, 2);
        $shortCategory = implode(' — ', array_filter($catParts));
        $caseTitle = $shortCategory !== '' ? "{$shortCategory} ({$caseNo})" : $caseNo;

        $hearingDate = $currentDate !== ''
            ? "{$currentDate} ({$listLabel} Cause List)"
            : ($issueDate !== '' ? "{$issueDate} ({$listLabel} Cause List)" : "Fixed on {$listLabel} Cause List");

        $allRows[] = [
            'caseTitle' => $caseTitle,
            'caseNo' => $caseNo,
            'petitionerVsRespondent' => $parties !== '' ? $parties : 'Not listed on portal',
            'benchJudge' => $currentBench !== ''
                ? "{$currentBench} ({$currentLocation})"
                : "Lahore High Court Bench ({$currentLocation})",
            'rawDate' => $currentDate ?: $issueDate,
            'hearingDate' => $hearingDate,
            'listLabel' => $listLabel,
            'lawyers' => $lawyers,
            'remarks' => $remarks,
            'location' => $currentLocation,
            'portalUrl' => $portalUrl,
        ];
    }

    if (count($allRows) === 0) return [];

    if (!$isPartySearch) {
        $filtered = array_values(array_filter($allRows, fn($r) => lhc_matches_case_token($r['caseNo'], $searchToken)));
        if (count($filtered) === 0) return [];
        $allRows = $filtered;
    }

    $queryIsCm = (bool)preg_match('/^CM\//i', trim($searchToken));
    usort($allRows, function ($a, $b) use ($queryIsCm) {
        $aIsCm = preg_match('/\bCM\//i', $a['caseNo']) ? 1 : 0;
        $bIsCm = preg_match('/\bCM\//i', $b['caseNo']) ? 1 : 0;
        return $queryIsCm ? ($bIsCm <=> $aIsCm) : ($aIsCm <=> $bIsCm);
    });

    return array_slice($allRows, 0, 20);
}

function lhc_parse_diary_objection_rows(string $html, string $diaryNeedle, string $benchLocation, bool $isPartySearch = false): array
{
    if (stripos($html, 'Total Cases <b>(0)</b>') !== false || stripos($html, '<table') === false) {
        return [];
    }

    $dom = new DOMDocument();
    @$dom->loadHTML('<?xml encoding="UTF-8">' . $html);

    $diaryDate = '';
    $h2s = $dom->getElementsByTagName('h2');
    if ($h2s->length > 0) {
        $h2Text = lhc_clean_html_text((string)$dom->saveHTML($h2s->item(0)), ' ');
        if (preg_match('/\b(\d{2}-\d{2}-\d{4})\b/', $h2Text, $dm) && $dm[1] !== '01-01-1970') {
            $diaryDate = $dm[1];
        }
    }

    $rows = [];
    foreach ($dom->getElementsByTagName('tr') as $tr) {
        $tds = $tr->getElementsByTagName('td');
        if ($tds->length < 4) continue;
        $diaryNo = lhc_clean_html_text((string)$dom->saveHTML($tds->item(0)), ' ');
        $title = lhc_clean_html_text((string)$dom->saveHTML($tds->item(1)), ' ');
        $lawyers = lhc_clean_html_text((string)$dom->saveHTML($tds->item(2)), ' ');
        $againstOrder = lhc_clean_html_text((string)$dom->saveHTML($tds->item(3)), ' ');

        if ($diaryNo === '' || !preg_match('/\d/', $diaryNo)) continue;
        $cleanDiaryNo = ltrim(strtoupper(trim($diaryNo)), '# ');
        $cleanNeedle = ltrim(strtoupper(trim($diaryNeedle)), '# ');
        if (!$isPartySearch && $cleanNeedle !== '' && $cleanDiaryNo !== $cleanNeedle) {
            continue;
        }

        $statusParts = ['Diary Objection Case'];
        if ($againstOrder !== '') $statusParts[] = "Against: {$againstOrder}";
        if ($lawyers !== '') $statusParts[] = "Counsel: {$lawyers}";

        $rows[] = [
            'caseTitle' => "Diary Objection #{$diaryNo}",
            'caseNo' => $diaryNo,
            'petitionerVsRespondent' => $title !== '' ? $title : 'Diary Objection Matter',
            'benchJudge' => "LHC Office Objection Branch ({$benchLocation})",
            'rawDate' => $diaryDate,
            'hearingDate' => $diaryDate !== '' ? "{$diaryDate} (Diary Objection)" : 'Diary Objection Pending',
            'listLabel' => 'Diary Objection',
            'lawyers' => $lawyers,
            'remarks' => implode(' • ', $statusParts),
            'location' => $benchLocation,
            'portalUrl' => LHC_PORTAL_URLS['diary_objection'],
        ];
    }

    return array_slice($rows, 0, 20);
}

function lhc_merge_all_results(array $lastHearingRows, array $causeListRows, array $objectionRows, string $fallbackCourtCode, bool $isPartySearch = false): ?array
{
    $activeListRows = array_merge($causeListRows, $objectionRows);
    if (count($lastHearingRows) === 0 && count($activeListRows) === 0) {
        return null;
    }

    $primaryLast = $lastHearingRows[0] ?? null;
    $primaryActive = $activeListRows[0] ?? null;
    $additionalMatches = [];
    $seenKeys = [];

    $canMergePrimary = $primaryLast !== null && $primaryActive !== null && (
        !$isPartySearch || lhc_matches_case_token($primaryLast['caseTitle'], $primaryActive['caseNo'])
    );

    if ($canMergePrimary) {
        $statusParts = [$primaryLast['caseStatus']];
        if ($primaryLast['rawDate'] !== '') {
            $statusParts[] = "Last Hearing: {$primaryLast['rawDate']}";
        }
        $listDesc = $primaryActive['listLabel'] === 'Diary Objection'
            ? $primaryActive['remarks']
            : ($primaryActive['remarks'] !== ''
                ? "{$primaryActive['listLabel']} Cause List ({$primaryActive['remarks']})"
                : "Fixed on {$primaryActive['listLabel']} Cause List");
        $statusParts[] = $listDesc;
        if (!empty($primaryActive['lawyers']) && !str_contains($listDesc, 'Counsel:')) {
            $statusParts[] = "Counsel: {$primaryActive['lawyers']}";
        }

        $seenKeys[strtolower($primaryLast['caseTitle'])] = true;
        $seenKeys[strtolower($primaryActive['listLabel'] . '::' . $primaryActive['caseNo'])] = true;

        foreach (array_slice($activeListRows, 1) as $row) {
            $k = strtolower($row['listLabel'] . '::' . $row['caseNo'] . '::' . $row['rawDate']);
            if (isset($seenKeys[$k])) continue;
            $seenKeys[$k] = true;
            $additionalMatches[] = [
                'caseTitle' => $row['caseTitle'],
                'petitionerVsRespondent' => $row['petitionerVsRespondent'],
                'benchJudge' => $row['benchJudge'],
                'hearingDate' => $row['hearingDate'],
                'caseStatus' => $row['listLabel'] === 'Diary Objection'
                    ? $row['remarks']
                    : ($row['remarks'] !== '' ? "{$row['listLabel']} Cause List ({$row['remarks']})" : "Fixed on {$row['listLabel']} Cause List"),
                'location' => $row['location'],
            ];
        }

        foreach (array_slice($lastHearingRows, 1) as $row) {
            $k = strtolower($row['caseTitle']);
            if (isset($seenKeys[$k])) continue;
            $seenKeys[$k] = true;
            $additionalMatches[] = [
                'caseTitle' => $row['caseTitle'],
                'petitionerVsRespondent' => $row['petitionerVsRespondent'],
                'benchJudge' => $row['benchJudge'],
                'hearingDate' => $row['hearingDate'],
                'caseStatus' => $row['caseStatus'],
                'location' => $row['location'],
            ];
        }

        $resolvedLoc = $primaryActive['location'] ?: $primaryLast['location'];
        return [
            'caseTitle' => sanitize_nullable($primaryLast['caseTitle'], 300),
            'petitionerVsRespondent' => sanitize_nullable($primaryActive['petitionerVsRespondent'] ?: $primaryLast['petitionerVsRespondent'], 320),
            'nextHearingDate' => sanitize_nullable($primaryActive['hearingDate'], 120),
            'benchJudge' => sanitize_nullable($primaryActive['benchJudge'] ?: $primaryLast['benchJudge'], 240),
            'caseStatus' => sanitize_nullable(implode(' • ', $statusParts), 300),
            'resolvedCourtCode' => lhc_location_to_court_code($resolvedLoc) ?: $fallbackCourtCode,
            'officialPortalUrl' => $primaryActive['portalUrl'],
            'additionalMatches' => count($additionalMatches) > 0 ? array_slice($additionalMatches, 0, 12) : null,
        ];
    }

    if ($primaryActive !== null) {
        $primaryStatus = $primaryActive['listLabel'] === 'Diary Objection'
            ? $primaryActive['remarks']
            : ($primaryActive['remarks'] !== ''
                ? "Fixed on LHC {$primaryActive['listLabel']} Cause List ({$primaryActive['remarks']})"
                : "Fixed on LHC {$primaryActive['listLabel']} Cause List");
        if (!empty($primaryActive['lawyers']) && !str_contains($primaryStatus, 'Counsel:')) {
            $primaryStatus .= " • Counsel: {$primaryActive['lawyers']}";
        }

        foreach (array_slice($activeListRows, 1, 10) as $row) {
            $additionalMatches[] = [
                'caseTitle' => $row['caseTitle'],
                'petitionerVsRespondent' => $row['petitionerVsRespondent'],
                'benchJudge' => $row['benchJudge'],
                'hearingDate' => $row['hearingDate'],
                'caseStatus' => $row['listLabel'] === 'Diary Objection'
                    ? $row['remarks']
                    : ($row['remarks'] !== '' ? "{$row['listLabel']} Cause List ({$row['remarks']})" : "Fixed on {$row['listLabel']} Cause List"),
                'location' => $row['location'],
            ];
        }
        // When primaryActive and primaryLast are distinct cases (e.g. party-name search), list Last Hearing matches cleanly without mixing fields
        foreach ($lastHearingRows as $row) {
            if (count($additionalMatches) >= 12) break;
            $additionalMatches[] = [
                'caseTitle' => $row['caseTitle'],
                'petitionerVsRespondent' => $row['petitionerVsRespondent'],
                'benchJudge' => $row['benchJudge'],
                'hearingDate' => $row['hearingDate'],
                'caseStatus' => $row['caseStatus'],
                'location' => $row['location'],
            ];
        }

        return [
            'caseTitle' => sanitize_nullable($primaryActive['caseTitle'], 300),
            'petitionerVsRespondent' => sanitize_nullable($primaryActive['petitionerVsRespondent'], 320),
            'nextHearingDate' => sanitize_nullable($primaryActive['hearingDate'], 120),
            'benchJudge' => sanitize_nullable($primaryActive['benchJudge'], 240),
            'caseStatus' => sanitize_nullable($primaryStatus, 300),
            'resolvedCourtCode' => lhc_location_to_court_code($primaryActive['location']) ?: $fallbackCourtCode,
            'officialPortalUrl' => $primaryActive['portalUrl'],
            'additionalMatches' => count($additionalMatches) > 0 ? $additionalMatches : null,
        ];
    }

    $primary = $primaryLast;
    foreach (array_slice($lastHearingRows, 1, 12) as $row) {
        $additionalMatches[] = [
            'caseTitle' => $row['caseTitle'],
            'petitionerVsRespondent' => $row['petitionerVsRespondent'],
            'benchJudge' => $row['benchJudge'],
            'hearingDate' => $row['hearingDate'],
            'caseStatus' => $row['caseStatus'],
            'location' => $row['location'],
        ];
    }

    return [
        'caseTitle' => sanitize_nullable($primary['caseTitle'], 300),
        'petitionerVsRespondent' => sanitize_nullable($primary['petitionerVsRespondent'], 320),
        'nextHearingDate' => sanitize_nullable($primary['hearingDate'], 120),
        'benchJudge' => sanitize_nullable($primary['benchJudge'], 240),
        'caseStatus' => sanitize_nullable($primary['caseStatus'], 300),
        'resolvedCourtCode' => lhc_location_to_court_code($primary['location']) ?: $fallbackCourtCode,
        'officialPortalUrl' => $primary['portalUrl'],
        'additionalMatches' => count($additionalMatches) > 0 ? $additionalMatches : null,
    ];
}

function attempt_live_court_lookup(
    string $courtCode,
    string $caseNumber,
    string $caseYear,
    string $lhcListFilter = 'all',
    float $maxBudgetSec = 14.0
): array {
    $catalog = get_courts_catalog();
    $portalUrl = $catalog[$courtCode]['portal'] ?? null;

    if (!COURT_PORTAL_LIVE_ENABLED) {
        return ['success' => false, 'reason' => 'disabled_by_config', 'officialPortalUrl' => $portalUrl, 'data' => null];
    }

    $budget = max(4.0, min(16.0, $maxBudgetSec));
    $deadline = microtime(true) + $budget;

    // 1. Lahore High Court — Live 5-Source Keep-Alive Adapter:
    //    Urgent Cause List + Supplementary Cause List + Regular Cause List + Diary Objection Cases + Last Hearing Status
    $lhcSeatConfig = [
        'LHC' => ['bench' => 'L', 'location' => 'All', 'label' => 'Lahore', 'fallbackBenches' => ['R', 'M', 'B']],
        'LHC_RAWALPINDI' => ['bench' => 'R', 'location' => 'RWPAbid', 'label' => 'Rawalpindi', 'fallbackBenches' => []],
        'LHC_MULTAN' => ['bench' => 'M', 'location' => 'Mulriaz', 'label' => 'Multan', 'fallbackBenches' => []],
        'LHC_BAHAWALPUR' => ['bench' => 'B', 'location' => 'bwpsaeed', 'label' => 'Bahawalpur', 'fallbackBenches' => []],
    ];

    if (isset($lhcSeatConfig[$courtCode])) {
        $seat = $lhcSeatConfig[$courtCode];
        $allowedLists = ['all', 'urgent', 'supplementary', 'regular', 'diary_objection', 'last_hearing'];
        $listMode = in_array($lhcListFilter, $allowedLists, true) ? $lhcListFilter : 'all';
        $activePortalUrl = ($listMode !== 'all' && isset(LHC_PORTAL_URLS[$listMode]))
            ? LHC_PORTAL_URLS[$listMode]
            : LHC_PORTAL_URLS['last_hearing'];

        $hasDigits = (bool)preg_match('/\d/', $caseNumber);
        $isPartySearch = !$hasDigits;
        $searchToken = $isPartySearch ? trim($caseNumber) : build_lhc_search_token($caseNumber, $caseYear);

        $tokenLen = function_exists('mb_strlen') ? mb_strlen($searchToken, 'UTF-8') : strlen($searchToken);
        if ($searchToken === '' || ($isPartySearch && $tokenLen < 3)) {
            return ['success' => false, 'reason' => 'case_not_found_in_html', 'officialPortalUrl' => $activePortalUrl, 'data' => null];
        }

        // Fast-fail in <1ms when this overseas hosting server was recently confirmed blocked by LHC geo-firewall,
        // allowing the frontend to load the live official LHC portal directly via the visitor's browser immediately.
        if (is_lhc_direct_temporarily_blocked()) {
            return [
                'success' => false,
                'reason' => 'host_geo_blocked',
                'officialPortalUrl' => $activePortalUrl,
                'data' => null,
            ];
        }

        // Extract primary digits for Diary Objection search (e.g. CM/1/44082/24 -> 44082)
        $diaryDigits = '';
        if (!$isPartySearch) {
            if (preg_match('/(?:^|[\/\-])(\d{2,7})(?:[\/\-]\d{2,4})?$/', trim($caseNumber), $dm)) {
                $diaryDigits = $dm[1];
            } elseif (preg_match('/\d+/', $caseNumber, $dm)) {
                $diaryDigits = $dm[0];
            }
        }

        $caseParam = $isPartySearch ? '' : $searchToken;
        $partyParam = $isPartySearch ? $searchToken : '';
        $locParam = $seat['location'];
        $primaryBench = $seat['bench'];

        // Order fastest cause lists first so TCP/TLS reachability is verified in ~200ms
        // (or fails fast in <=4s if geo-blocked), then reuse the warm Keep-Alive socket
        // for the heavier historical last_hearing query.
        $batchUrls = [];
        if ($listMode === 'all' || $listMode === 'urgent') {
            $batchUrls['urgent'] = 'https://data.lhc.gov.pk/dynamic/cause_list_urgent2_result.php?' . http_build_query([
                'courtName' => 'All Courts',
                'bench' => '',
                'location' => $locParam,
                'caseNumber' => $caseParam,
                'lawyerCode' => '',
                'lawyerName' => '',
                'partyName' => $partyParam,
                'lawyer_cnic' => '',
                'lawyer_mobile' => '',
            ]);
        }
        if ($listMode === 'all' || $listMode === 'supplementary') {
            $batchUrls['supplementary'] = 'https://data.lhc.gov.pk/dynamic/cause_list_supply_result.php?' . http_build_query([
                'format1' => 'court',
                'issueDate' => '',
                'hearingDate' => '',
                'courtName' => 'All Courts',
                'bench' => '',
                'color' => '0',
                'location' => $locParam,
                'caseNumber' => $caseParam,
                'lawyerCode' => '',
                'lawyerName' => '',
                'partyName' => $partyParam,
                'lawyer_cnic' => '',
                'lawyer_mobile' => '',
            ]);
        }
        if ($listMode === 'all' || $listMode === 'regular') {
            $batchUrls['regular'] = 'https://data.lhc.gov.pk/dynamic/cause_list_regular_result.php?' . http_build_query([
                'weekDay' => '0',
                'courtName' => 'All Courts',
                'color' => '0',
                'location' => $locParam,
                'bench' => '',
                'caseNumber' => $caseParam,
                'lawyerCode' => '',
                'lawyerName' => '',
                'partyName' => $partyParam,
                'lawyer_cnic' => '',
                'lawyer_mobile' => '',
            ]);
        }
        if ($listMode === 'all' || $listMode === 'diary_objection') {
            $batchUrls['diary_objection'] = 'https://data.lhc.gov.pk/dynamic/diary_objection_result.php?' . http_build_query([
                'bench' => $primaryBench,
                'diaryNumber' => $isPartySearch ? '' : $diaryDigits,
                'diaryDate' => '',
                'lawyerCode' => '',
                'lawyerName' => '',
                'partyName' => $partyParam,
            ]);
        }
        if ($listMode === 'all' || $listMode === 'last_hearing') {
            $batchUrls['last_hearing'] = 'https://data.lhc.gov.pk/dynamic/case_status_result.php?' . http_build_query([
                'courtName' => 'All Courts',
                'bench' => $primaryBench,
                'caseNumber' => $caseParam,
                'hearingDate' => '',
                'partyName' => $partyParam,
            ]);
        }

        $perKeyMaxTimeout = [
            'urgent' => 5,
            'supplementary' => 5,
            'regular' => 5,
            'diary_objection' => 5,
            'last_hearing' => 8,
        ];
        $connectTimeout = $budget <= 6.0 ? 3 : 4;
        $sharedCh = null;

        try {
            $responses = http_fetch_court_urls_keepalive(
                $batchUrls,
                $deadline,
                $connectTimeout,
                $perKeyMaxTimeout,
                true,
                $sharedCh
            );

            $anyOk = false;
            $firstErrorReason = 'http_error';
            $firstErrorDetail = '';
            $firstErrno = 0;
            $firstHttpCode = 0;
            foreach ($responses as $r) {
                if ($r['ok']) {
                    $anyOk = true;
                } else {
                    $firstErrorReason = $r['reason'];
                    if ($firstErrno === 0) {
                        $firstErrno = (int)($r['errno'] ?? 0);
                        $firstHttpCode = (int)($r['httpCode'] ?? 0);
                    }
                    if ($firstErrorDetail === '' && !empty($r['error'])) {
                        $firstErrorDetail = (string)$r['error'];
                    }
                }
            }

            if (!$anyOk) {
                if ($firstHttpCode === 0 && in_array($firstErrno, [6, 7, 28], true)) {
                    mark_lhc_direct_blocked($firstErrno, $firstErrorDetail);
                    $firstErrorReason = 'host_geo_blocked';
                }
                error_log("[RLA LHC Live] Endpoints failed ({$firstErrorReason}): {$firstErrorDetail}");
                return [
                    'success' => false,
                    'reason' => $firstErrorReason,
                    'detail' => $firstErrorDetail,
                    'officialPortalUrl' => $activePortalUrl,
                    'data' => null,
                ];
            }

            clear_lhc_direct_blocked();

            $lastHearingRows = (!empty($responses['last_hearing']['ok']))
                ? lhc_parse_last_hearing_rows($responses['last_hearing']['body'], $searchToken, $isPartySearch)
                : [];
            $urgentRows = (!empty($responses['urgent']['ok']))
                ? lhc_parse_cause_list_rows($responses['urgent']['body'], $searchToken, 'Urgent', $seat['label'], LHC_PORTAL_URLS['urgent'], $isPartySearch)
                : [];
            $supplyRows = (!empty($responses['supplementary']['ok']))
                ? lhc_parse_cause_list_rows($responses['supplementary']['body'], $searchToken, 'Supplementary', $seat['label'], LHC_PORTAL_URLS['supplementary'], $isPartySearch)
                : [];
            $regularRows = (!empty($responses['regular']['ok']))
                ? lhc_parse_cause_list_rows($responses['regular']['body'], $searchToken, 'Regular', $seat['label'], LHC_PORTAL_URLS['regular'], $isPartySearch)
                : [];
            $objectionRows = (!empty($responses['diary_objection']['ok']))
                ? lhc_parse_diary_objection_rows($responses['diary_objection']['body'], $diaryDigits, $seat['label'], $isPartySearch)
                : [];

            // If "Lahore High Court" (All Benches) selected and Last Hearing / Diary Objection had no hit on Principal Seat (L),
            // check regional benches R, M, B politely on the same Keep-Alive socket while time budget allows.
            if (
                !empty($seat['fallbackBenches']) &&
                count($lastHearingRows) === 0 &&
                ($listMode === 'all' || $listMode === 'last_hearing' || $listMode === 'diary_objection') &&
                ($deadline - microtime(true)) >= 2.5
            ) {
                $benchLabels = ['R' => 'Rawalpindi', 'M' => 'Multan', 'B' => 'Bahawalpur'];
                foreach ($seat['fallbackBenches'] as $rb) {
                    if (($deadline - microtime(true)) < 2.0) {
                        break;
                    }
                    if ($listMode === 'all' || $listMode === 'last_hearing') {
                        $lhUrl = 'https://data.lhc.gov.pk/dynamic/case_status_result.php?' . http_build_query([
                            'courtName' => 'All Courts',
                            'bench' => $rb,
                            'caseNumber' => $caseParam,
                            'hearingDate' => '',
                            'partyName' => $partyParam,
                        ]);
                        $regRes = http_fetch_court_urls_keepalive(["lh_{$rb}" => $lhUrl], $deadline, 3, ["lh_{$rb}" => 4], false, $sharedCh);
                        if (!empty($regRes["lh_{$rb}"]['ok'])) {
                            $found = lhc_parse_last_hearing_rows($regRes["lh_{$rb}"]['body'], $searchToken, $isPartySearch);
                            if (count($found) > 0) {
                                $lastHearingRows = $found;
                                break;
                            }
                        } elseif (($regRes["lh_{$rb}"]['httpCode'] ?? 0) === 0) {
                            break;
                        }
                    }
                    if (
                        count($objectionRows) === 0 &&
                        ($listMode === 'diary_objection' || $listMode === 'all') &&
                        ($deadline - microtime(true)) >= 2.0
                    ) {
                        $objUrl = 'https://data.lhc.gov.pk/dynamic/diary_objection_result.php?' . http_build_query([
                            'bench' => $rb,
                            'diaryNumber' => $isPartySearch ? '' : $diaryDigits,
                            'diaryDate' => '',
                            'lawyerCode' => '',
                            'lawyerName' => '',
                            'partyName' => $partyParam,
                        ]);
                        $objRes = http_fetch_court_urls_keepalive(["obj_{$rb}" => $objUrl], $deadline, 3, ["obj_{$rb}" => 4], false, $sharedCh);
                        if (!empty($objRes["obj_{$rb}"]['ok'])) {
                            $foundObj = lhc_parse_diary_objection_rows($objRes["obj_{$rb}"]['body'], $diaryDigits, $benchLabels[$rb] ?? 'Lahore', $isPartySearch);
                            if (count($foundObj) > 0) {
                                $objectionRows = $foundObj;
                            }
                        } elseif (($objRes["obj_{$rb}"]['httpCode'] ?? 0) === 0) {
                            break;
                        }
                    }
                }
            }
        } finally {
            if ($sharedCh !== null) {
                curl_close($sharedCh);
            }
        }

        // Priority order: Urgent > Supplementary > Regular > Diary Objection > Last Hearing
        $causeListRows = array_merge($urgentRows, $supplyRows, $regularRows);
        $merged = lhc_merge_all_results($lastHearingRows, $causeListRows, $objectionRows, $courtCode, $isPartySearch);

        if ($merged !== null) {
            return [
                'success' => true,
                'reason' => 'live_parsed',
                'officialPortalUrl' => $merged['officialPortalUrl'] ?? $activePortalUrl,
                'data' => $merged,
            ];
        }

        return ['success' => false, 'reason' => 'case_not_found_in_html', 'officialPortalUrl' => $activePortalUrl, 'data' => null];
    }

    // 2. Supreme Court of Pakistan active cause list JSON in hidden input #MainContent_hfJsonData
    if ($courtCode === 'SCP') {
        $scpTimeout = max(4, min(8, (int)floor($budget)));
        $resp = http_fetch_court_portal('https://scp.gov.pk/CauseListSearch', null, $scpTimeout, true, 4);
        if (!$resp['ok']) {
            return ['success' => false, 'reason' => $resp['reason'], 'officialPortalUrl' => $portalUrl, 'data' => null];
        }
        if (preg_match('/id=["\']MainContent_hfJsonData["\'][^>]*value=["\']([^"\']+)["\']/i', $resp['body'], $m)) {
            $jsonStr = html_entity_decode($m[1], ENT_QUOTES | ENT_HTML5, 'UTF-8');
            $decoded = json_decode($jsonStr, true);
            if (is_array($decoded) && isset($decoded['Groups']) && is_array($decoded['Groups'])) {
                $needle = compact_token($caseNumber);
                foreach ($decoded['Groups'] as $group) {
                    $benchHeader = sanitize_text(str_replace(["\r\n", "\n"], ' — ', (string)($group['Header'] ?? '')), 200);
                    foreach ($group['SubGroups'] ?? [] as $sub) {
                        $subLines = array_values(array_filter(array_map('trim', preg_split('/\r?\n/', (string)($sub['SubHeader'] ?? '')) ?: [])));
                        $hDate = $subLines[0] ?? '';
                        $listCode = $subLines[1] ?? '';
                        foreach ($sub['Cases'] ?? [] as $item) {
                            $cNoRaw = trim((string)preg_replace('/\s+/', ' ', (string)($item['CaseNo'] ?? '')));
                            $cNo = compact_token($cNoRaw);
                            $needleRegex = '/(?:^|[^0-9])' . preg_quote($needle, '/') . '(?:$|[^0-9])/i';
                            $yearOk = $caseYear === '' || (bool)preg_match('/(?:^|[^0-9])' . preg_quote($caseYear, '/') . '(?:$|[^0-9])/', $cNo);
                            if ($cNo !== '' && ($cNo === $needle || preg_match($needleRegex, $cNo)) && $yearOk) {
                                $fixTime = trim((string)($item['FixTime'] ?? ''));
                                $nextHearing = trim($hDate . ($fixTime !== '' ? " at {$fixTime}" : '') . ($listCode !== '' ? " ({$listCode})" : ''));
                                $sr = trim((string)($item['SNoDisp'] ?? ''));
                                return [
                                    'success' => true,
                                    'reason' => 'live_parsed',
                                    'officialPortalUrl' => $portalUrl,
                                    'data' => [
                                        'caseTitle' => sanitize_nullable($cNoRaw, 300),
                                        'petitionerVsRespondent' => sanitize_nullable((string)($item['PartiesName'] ?? ''), 320),
                                        'nextHearingDate' => sanitize_nullable($nextHearing, 120),
                                        'benchJudge' => sanitize_nullable($benchHeader ?: 'Supreme Court of Pakistan Bench', 240),
                                        'caseStatus' => sanitize_nullable($sr !== '' ? "Fixed on Supreme Court Cause List (Sr. #{$sr})" : 'Fixed on Supreme Court Cause List', 240),
                                        'resolvedCourtCode' => 'SCP',
                                        'additionalMatches' => null,
                                    ],
                                ];
                            }
                        }
                    }
                }
            }
        }
        return ['success' => false, 'reason' => 'case_not_found_in_html', 'officialPortalUrl' => $portalUrl, 'data' => null];
    }

    return ['success' => false, 'reason' => 'endpoint_unconfigured', 'officialPortalUrl' => $portalUrl, 'data' => null];
}

function upsert_tracked_case_record(PDO $pdo, array $payload): array
{
    $safeCourtName = sanitize_text((string)($payload['court_name'] ?? 'Lahore High Court'), 160) ?: 'Lahore High Court';
    $safeCaseNumber = sanitize_text((string)($payload['case_number'] ?? ''), 80);
    $rawYear = trim((string)($payload['case_year'] ?? ''));
    $safeCaseYear = preg_match('/^\d{4}$/', $rawYear) ? $rawYear : gmdate('Y');
    $safeCaseTitle = sanitize_nullable(isset($payload['case_title']) ? (string)$payload['case_title'] : null, 300);
    $safeParties = sanitize_nullable(isset($payload['petitioner_vs_respondent']) ? (string)$payload['petitioner_vs_respondent'] : null, 320);
    $safeNextHearing = sanitize_nullable(isset($payload['next_hearing_date']) ? (string)$payload['next_hearing_date'] : null, 100);
    $safeBench = sanitize_nullable(isset($payload['bench_judge']) ? (string)$payload['bench_judge'] : null, 200);
    $safeStatus = sanitize_nullable(isset($payload['case_status']) ? (string)$payload['case_status'] : null, 200);
    $safePortalUrl = sanitize_nullable(isset($payload['source_portal_url']) ? (string)$payload['source_portal_url'] : null, 500);
    $safeNotes = isset($payload['clerk_notes']) ? sanitize_nullable((string)$payload['clerk_notes'], 2000) : null;

    $check = $pdo->prepare(
        'SELECT id FROM tracked_cases WHERE court_code = :cc AND case_number = :cn AND case_year = :cy LIMIT 1'
    );
    $check->execute([
        ':cc' => $payload['court_code'],
        ':cn' => $safeCaseNumber,
        ':cy' => $safeCaseYear,
    ]);
    $existingId = $check->fetchColumn();
    $targetId = $existingId ? (string)$existingId : generate_uuid_v4();

    if ($existingId) {
        $stmt = $pdo->prepare(
            'UPDATE tracked_cases
             SET court_name = :court_name, case_title = :case_title,
                 petitioner_vs_respondent = :parties, next_hearing_date = :next_hearing,
                 bench_judge = :bench, case_status = :status, source_type = :src_type,
                 source_portal_url = :portal_url, clerk_notes = COALESCE(:clerk_notes, clerk_notes),
                 last_synced_at = :synced_at, updated_by = :updated_by
             WHERE id = :id'
        );
        $stmt->execute([
            ':court_name' => $safeCourtName,
            ':case_title' => $safeCaseTitle,
            ':parties' => $safeParties,
            ':next_hearing' => $safeNextHearing,
            ':bench' => $safeBench,
            ':status' => $safeStatus,
            ':src_type' => $payload['source_type'],
            ':portal_url' => $safePortalUrl,
            ':clerk_notes' => $safeNotes,
            ':synced_at' => $payload['last_synced_at'],
            ':updated_by' => $payload['updated_by'] ?? null,
            ':id' => $targetId,
        ]);
    } else {
        $stmt = $pdo->prepare(
            'INSERT INTO tracked_cases
             (id, court_code, court_name, case_number, case_year, case_title, petitioner_vs_respondent,
              next_hearing_date, bench_judge, case_status, source_type, source_portal_url, clerk_notes, last_synced_at, updated_by)
             VALUES
             (:id, :court_code, :court_name, :case_number, :case_year, :case_title, :parties,
              :next_hearing, :bench, :status, :src_type, :portal_url, :clerk_notes, :synced_at, :updated_by)'
        );
        $stmt->execute([
            ':id' => $targetId,
            ':court_code' => $payload['court_code'],
            ':court_name' => $safeCourtName,
            ':case_number' => $safeCaseNumber,
            ':case_year' => $safeCaseYear,
            ':case_title' => $safeCaseTitle,
            ':parties' => $safeParties,
            ':next_hearing' => $safeNextHearing,
            ':bench' => $safeBench,
            ':status' => $safeStatus,
            ':src_type' => $payload['source_type'],
            ':portal_url' => $safePortalUrl,
            ':clerk_notes' => $safeNotes,
            ':synced_at' => $payload['last_synced_at'],
            ':updated_by' => $payload['updated_by'] ?? null,
        ]);
    }

    $fetch = $pdo->prepare('SELECT * FROM tracked_cases WHERE id = :id LIMIT 1');
    $fetch->execute([':id' => $targetId]);
    return format_tracked_case_row($fetch->fetch());
}

// ----------------------------------------------------------------------------
// PAKISTAN CHAMBERS COURT SYNC WORKER QUEUE HELPERS
// ----------------------------------------------------------------------------
function is_court_sync_worker_online(?PDO $pdo): bool
{
    if ($pdo === null) {
        return false;
    }
    try {
        $stmt = $pdo->query(
            'SELECT 1 FROM court_sync_workers WHERE last_seen_at >= (UTC_TIMESTAMP() - INTERVAL 45 SECOND) LIMIT 1'
        );
        return (bool)$stmt->fetchColumn();
    } catch (Throwable) {
        return false;
    }
}

function dispatch_live_lookup_via_worker(
    ?PDO $pdo,
    string $courtCode,
    string $caseNumber,
    string $caseYear,
    string $lhcListFilter = 'all',
    ?string $requestedBy = null
): ?array {
    if ($pdo === null || !is_court_sync_worker_online($pdo)) {
        return null;
    }

    $catalog = get_courts_catalog();
    $portalUrl = $catalog[$courtCode]['portal'] ?? null;

    try {
        $jobId = generate_uuid_v4();
        $jobCaseNumber = sanitize_text($caseNumber, 80);
        $jobCaseYear = preg_match('/^\d{4}$/', trim($caseYear)) ? trim($caseYear) : '';

        $ins = $pdo->prepare(
            "INSERT INTO court_sync_jobs (id, court_code, case_number, case_year, auto_save, status, requested_by)
             VALUES (:id, :cc, :cn, :cy, 0, 'pending', :req_by)"
        );
        $ins->execute([
            ':id' => $jobId,
            ':cc' => $courtCode,
            ':cn' => $jobCaseNumber,
            ':cy' => $jobCaseYear,
            ':req_by' => $requestedBy,
        ]);

        // Poll up to 9 seconds (36 x 250ms) for the Lahore Chambers PC worker to complete
        $poll = $pdo->prepare('SELECT status, result_payload, error_message FROM court_sync_jobs WHERE id = :id LIMIT 1');
        $deadline = microtime(true) + 9.0;
        while (microtime(true) < $deadline) {
            usleep(250000);
            $poll->execute([':id' => $jobId]);
            $job = $poll->fetch();
            if (!$job) break;

            $st = (string)$job['status'];
            if ($st === 'completed') {
                $decoded = is_string($job['result_payload']) ? json_decode($job['result_payload'], true) : null;
                if (is_array($decoded)) {
                    return [
                        'success' => true,
                        'reason' => 'worker_live_parsed',
                        'officialPortalUrl' => (isset($decoded['officialPortalUrl']) && is_safe_url((string)$decoded['officialPortalUrl']))
                            ? (string)$decoded['officialPortalUrl']
                            : $portalUrl,
                        'data' => $decoded,
                    ];
                }
                return null;
            }
            if ($st === 'not_found') {
                return [
                    'success' => false,
                    'reason' => 'case_not_found_in_html',
                    'officialPortalUrl' => $portalUrl,
                    'data' => null,
                ];
            }
            if ($st === 'failed') {
                return null;
            }
        }
    } catch (Throwable $e) {
        error_log('[RLA Worker Dispatch] ' . $e->getMessage());
    }

    return null;
}

function run_live_court_lookup_with_worker(
    ?PDO $pdo,
    string $courtCode,
    string $caseNumber,
    string $caseYear,
    string $lhcListFilter = 'all',
    ?string $requestedBy = null
): array {
    $startedAt = microtime(true);
    $workerResult = dispatch_live_lookup_via_worker($pdo, $courtCode, $caseNumber, $caseYear, $lhcListFilter, $requestedBy);
    if ($workerResult !== null) {
        return $workerResult;
    }

    // Enforce a strict combined 15s wall-clock budget across worker + direct lookup
    // so shared-hosting gateways (30s timeout) never return HTTP 504.
    $elapsed = microtime(true) - $startedAt;
    $remainingBudget = 15.0 - $elapsed;
    if ($remainingBudget < 4.0) {
        $catalog = get_courts_catalog();
        return [
            'success' => false,
            'reason' => 'timeout',
            'officialPortalUrl' => $catalog[$courtCode]['portal'] ?? null,
            'data' => null,
        ];
    }

    return attempt_live_court_lookup($courtCode, $caseNumber, $caseYear, $lhcListFilter, $remainingBudget);
}

// ============================================================================
// MAIN ROUTE DISPATCHER
// ============================================================================
try {
    // ========================================================================
    // 0. DIAGNOSTIC HEALTH CHECK (?action=lhc-health — Admin RBAC Protected)
    // ========================================================================
    if ($action === 'lhc-health' && $method === 'GET') {
        require_admin_role(['super_admin', 'admin'], false);
        $pdoOpt = get_db_optional();
        $workerOnline = is_court_sync_worker_online($pdoOpt);
        $startedAt = microtime(true);
        $resolvedLhcIp = resolve_lhc_host_ipv4(true);
        $probeUrl = 'https://data.lhc.gov.pk/dynamic/case_status_result.php?' . http_build_query([
            'courtName' => 'All Courts',
            'bench' => 'L',
            'caseNumber' => 'CM/2/71336/26',
            'hearingDate' => '',
            'partyName' => '',
        ]);
        $probe = http_fetch_court_portal($probeUrl, null, 8, false, 5);
        $latencyMs = (int)round((microtime(true) - $startedAt) * 1000);
        if ($probe['ok']) {
            clear_lhc_direct_blocked();
        }

        $recommendation = $probe['ok']
            ? 'Direct LHC live lookup from this web server is operational.'
            : ($workerOnline
                ? 'Direct LHC connection from this server failed, but Pakistan Chambers Sync Worker is ONLINE and handling live lookups.'
                : 'This hosting server cannot reach data.lhc.gov.pk directly (Pakistan geo-firewall). Visitors automatically see the live official LHC portal directly via their browser, and you may optionally run start-court-sync.bat or configure COURT_RELAY_URL for server-side caching.');

        json_response([
            'success' => true,
            'directLhcReachable' => (bool)$probe['ok'],
            'resolvedLhcIp' => $resolvedLhcIp,
            'reason' => $probe['reason'],
            'httpCode' => $probe['httpCode'] ?? 0,
            'curlErrno' => $probe['errno'] ?? 0,
            'curlError' => $probe['error'] ?? '',
            'latencyMs' => $latencyMs,
            'databaseConnected' => $pdoOpt !== null,
            'syncWorkerOnline' => $workerOnline,
            'recommendation' => $recommendation,
        ]);
    }

    // ========================================================================
    // 0B. PAKISTAN CHAMBERS COURT SYNC WORKER ENDPOINTS
    // ========================================================================
    if ($action === 'worker-heartbeat' && $method === 'POST') {
        if (!is_valid_sync_worker_request()) {
            json_error('Unauthorized sync worker key.', 401);
        }
        $pdo = get_db();
        $body = read_json_body(8192);
        $workerId = sanitize_text((string)($body['workerId'] ?? 'pk-chambers-worker'), 120) ?: 'pk-chambers-worker';
        $label = sanitize_text((string)($body['label'] ?? 'Lahore Chambers Sync Worker'), 200) ?: 'Lahore Chambers Sync Worker';
        $metadata = isset($body['metadata']) && is_array($body['metadata'])
            ? json_encode($body['metadata'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
            : null;

        $stmt = $pdo->prepare(
            'INSERT INTO court_sync_workers (worker_id, label, last_seen_at, metadata)
             VALUES (:wid, :lbl, UTC_TIMESTAMP(), :meta)
             ON DUPLICATE KEY UPDATE label = VALUES(label), last_seen_at = UTC_TIMESTAMP(), metadata = VALUES(metadata)'
        );
        $stmt->execute([':wid' => $workerId, ':lbl' => $label, ':meta' => $metadata]);
        json_response(['success' => true, 'serverTimeUtc' => gmdate('Y-m-d\TH:i:s\Z')]);
    }

    if ($action === 'worker-poll' && $method === 'POST') {
        if (!is_valid_sync_worker_request()) {
            json_error('Unauthorized sync worker key.', 401);
        }
        $pdo = get_db();

        // Mark stale processing jobs (>30s) as failed so queue stays clean
        $pdo->exec(
            "UPDATE court_sync_jobs
             SET status = 'failed', error_message = 'Worker timed out', completed_at = UTC_TIMESTAMP()
             WHERE status = 'processing' AND updated_at < (UTC_TIMESTAMP() - INTERVAL 30 SECOND)"
        );

        $sel = $pdo->query(
            "SELECT id, court_code, case_number, case_year, auto_save
             FROM court_sync_jobs
             WHERE status = 'pending' AND created_at >= (UTC_TIMESTAMP() - INTERVAL 60 SECOND)
             ORDER BY created_at ASC
             LIMIT 3"
        );
        $pending = $sel->fetchAll();
        $claimed = [];
        $upd = $pdo->prepare("UPDATE court_sync_jobs SET status = 'processing' WHERE id = :id AND status = 'pending'");
        foreach ($pending as $job) {
            $upd->execute([':id' => $job['id']]);
            if ($upd->rowCount() > 0) {
                $claimed[] = [
                    'id' => (string)$job['id'],
                    'courtCode' => (string)$job['court_code'],
                    'caseNumber' => (string)$job['case_number'],
                    'caseYear' => (string)$job['case_year'],
                    'autoSave' => (bool)$job['auto_save'],
                ];
            }
        }
        json_response(['success' => true, 'jobs' => $claimed]);
    }

    if ($action === 'worker-complete' && $method === 'POST') {
        if (!is_valid_sync_worker_request()) {
            json_error('Unauthorized sync worker key.', 401);
        }
        $pdo = get_db();
        $body = read_json_body(65536);
        $jobId = trim((string)($body['jobId'] ?? ''));
        if (!is_valid_uuid($jobId)) {
            json_error('Invalid job identifier.', 400);
        }
        $status = strtolower(trim((string)($body['status'] ?? 'failed')));
        if (!in_array($status, ['completed', 'not_found', 'failed'], true)) {
            $status = 'failed';
        }
        $payloadJson = isset($body['result']) && is_array($body['result'])
            ? json_encode($body['result'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
            : null;
        $errMsg = sanitize_nullable(isset($body['error']) ? (string)$body['error'] : null, 1000);

        $stmt = $pdo->prepare(
            'UPDATE court_sync_jobs
             SET status = :st, result_payload = :payload, error_message = :err, completed_at = UTC_TIMESTAMP()
             WHERE id = :id'
        );
        $stmt->execute([
            ':st' => $status,
            ':payload' => $payloadJson,
            ':err' => $errMsg,
            ':id' => $jobId,
        ]);
        json_response(['success' => true]);
    }

    // ========================================================================
    // A. PUBLIC CASE TRACKING (?action=track)
    // ========================================================================
    if ($action === 'track' && ($method === 'POST' || $method === 'GET')) {
        if ($method === 'POST') {
            verify_csrf_and_origin(false);
        }
        $pdo = get_db_optional();

        if ($pdo !== null) {
            $clientIp = extract_client_ip();
            $rate = check_rate_limit('track-case:' . $clientIp, 40, 300, true);
            if (!$rate['allowed']) {
                json_error(
                    "Rate limit exceeded. Please wait {$rate['retryAfterSeconds']} seconds before trying again.",
                    429
                );
            }
        }

        $input = $method === 'POST' ? read_json_body(8192) : $_GET;
        $selectedForum = trim((string)($input['court'] ?? 'RLA_CASES'));
        $rawCaseNumber = trim((string)($input['caseNumber'] ?? $input['query'] ?? ''));
        $lhcListFilter = strtolower(trim((string)($input['lhcList'] ?? 'all')));
        if (!in_array($lhcListFilter, ['all', 'urgent', 'supplementary', 'regular', 'diary_objection', 'last_hearing'], true)) {
            $lhcListFilter = 'all';
        }

        $catalog = get_courts_catalog();
        $isRlaForum = $selectedForum === 'RLA_CASES';
        if (!$isRlaForum && !isset($catalog[$selectedForum])) {
            json_error('Please select a valid court forum or RLA Cases.', 400);
        }
        if (strlen($rawCaseNumber) > 80 || ($rawCaseNumber !== '' && !preg_match('/^[A-Za-z0-9\s\/.,#():-]+$/', $rawCaseNumber))) {
            json_error('Case number may only contain letters, digits, spaces, hyphens, slashes, and dots.', 400);
        }

        $isAdminSession = $pdo !== null && get_authenticated_admin() !== null;
        $pubClause = $isAdminSession ? '' : 'WHERE is_published = 1';

        // PATH A: RLA_CASES selected
        if ($isRlaForum) {
            if ($pdo === null) {
                json_response([
                    'found' => false,
                    'mode' => $rawCaseNumber === '' ? 'list' : 'single',
                    'forumLabel' => 'RLA Cases',
                    'source' => 'not_found',
                    'liveVerificationAvailable' => false,
                    'isManualRecord' => true,
                    'cacheValidUntil' => null,
                    'officialPortalUrl' => null,
                    'notice' => 'RLA Cases chambers database is not connected in this environment. Select Lahore High Court or Supreme Court of Pakistan with a case number for live portal lookup.',
                    'record' => null,
                    'records' => [],
                    'totalCount' => 0,
                ]);
            }
            $stmt = $pdo->query("SELECT * FROM rla_cases {$pubClause} ORDER BY serial_number ASC LIMIT 1000");
            $rlaRows = array_map(fn($r) => format_rla_case_row($r, false), $stmt->fetchAll());

            if ($rawCaseNumber === '') {
                $items = array_map('normalize_rla_to_tracker_item', $rlaRows);
                $count = count($items);
                json_response([
                    'found' => $count > 0,
                    'mode' => 'list',
                    'forumLabel' => 'RLA Cases',
                    'source' => $count > 0 ? 'rla_docket' : 'not_found',
                    'liveVerificationAvailable' => false,
                    'isManualRecord' => true,
                    'cacheValidUntil' => null,
                    'officialPortalUrl' => null,
                    'notice' => $count > 0
                        ? "Displaying all {$count} case" . ($count === 1 ? '' : 's') . ' registered in the Rehmat Law Associates (RLA) Cases docket.'
                        : 'No RLA cases are currently available to display. Please contact our chambers clerk for assistance.',
                    'record' => null,
                    'records' => $items,
                    'totalCount' => $count,
                ]);
            }

            $matchRes = pick_top_matches($rlaRows, $rawCaseNumber, fn($r) => [
                'caseNumber' => $r['case_number'],
                'year' => $r['year'] ?? $r['case_year'],
                'title' => $r['case_title'],
                'parties' => $r['petitioner_vs_respondent'] ?: trim(($r['petitioner_name'] ?? '') . ' ' . ($r['respondent_name'] ?? '')),
                'extra' => ($r['summary'] ?? '') . ' ' . ($r['clerk_notes'] ?? ''),
            ]);

            if (count($matchRes['matches']) === 0) {
                json_response([
                    'found' => false,
                    'mode' => 'single',
                    'forumLabel' => 'RLA Cases',
                    'source' => 'not_found',
                    'liveVerificationAvailable' => false,
                    'isManualRecord' => true,
                    'cacheValidUntil' => null,
                    'officialPortalUrl' => null,
                    'notice' => "No RLA case matching \"{$rawCaseNumber}\" was found in the RLA Cases docket. Leave the Case Number field blank and click Track Case Status to browse all RLA cases.",
                    'record' => null,
                    'detailItem' => null,
                ]);
            }

            $matchedItems = array_map('normalize_rla_to_tracker_item', $matchRes['matches']);
            $primary = $matchedItems[0];
            $extras = count($matchedItems) > 1 ? array_map('item_to_additional_match', array_slice($matchedItems, 1)) : null;

            json_response([
                'found' => true,
                'mode' => 'single',
                'forumLabel' => 'RLA Cases',
                'source' => 'rla_docket',
                'liveVerificationAvailable' => false,
                'isManualRecord' => true,
                'cacheValidUntil' => null,
                'officialPortalUrl' => $primary['sourcePortalUrl'],
                'notice' => 'Displaying verified chambers docket details from the Rehmat Law Associates RLA Cases register.',
                'record' => tracker_item_to_legacy_row($primary),
                'detailItem' => $primary,
                'additionalMatches' => $extras,
            ]);
        }

        // PATH B: Specific Court Forum selected
        $courtCode = $selectedForum;
        $courtMeta = $catalog[$courtCode];
        $officialPortalUrl = $courtMeta['portal'];
        $linkedCodes = get_linked_court_codes($courtCode);
        $linkedNames = get_linked_court_names($courtCode);

        $courtTrackedRows = [];
        $courtRlaRows = [];
        if ($pdo !== null) {
            try {
                // Fetch linked tracked_cases
                $codePlaceholders = implode(',', array_fill(0, count($linkedCodes), '?'));
                $tStmt = $pdo->prepare("SELECT * FROM tracked_cases WHERE court_code IN ({$codePlaceholders}) ORDER BY updated_at DESC LIMIT 500");
                $tStmt->execute($linkedCodes);
                $courtTrackedRows = array_map('format_tracked_case_row', $tStmt->fetchAll());

                // Fetch linked rla_cases
                $rlaWhere = "LOWER(court_name) IN (" . implode(',', array_fill(0, count($linkedNames), 'LOWER(?)')) . ")";
                if (!$isAdminSession) {
                    $rlaWhere .= ' AND is_published = 1';
                }
                $rStmt = $pdo->prepare("SELECT * FROM rla_cases WHERE {$rlaWhere} ORDER BY serial_number ASC LIMIT 1000");
                $rStmt->execute($linkedNames);
                $courtRlaRows = array_map(fn($r) => format_rla_case_row($r, false), $rStmt->fetchAll());
            } catch (Throwable $dbErr) {
                error_log('[RLA Track DB Read] ' . $dbErr->getMessage());
            }
        }

        // B1: Blank case number -> full list for this court
        if ($rawCaseNumber === '') {
            $merged = merge_court_list_items($courtRlaRows, $courtTrackedRows);
            $count = count($merged);
            $hasPortal = false;
            foreach ($merged as $m) {
                if ($m['sourceType'] === 'court_portal') {
                    $hasPortal = true;
                    break;
                }
            }

            json_response([
                'found' => $count > 0,
                'mode' => 'list',
                'forumLabel' => $courtMeta['name'],
                'source' => $count > 0 ? 'court_list' : 'not_found',
                'liveVerificationAvailable' => $hasPortal,
                'isManualRecord' => $count > 0 ? !$hasPortal : false,
                'cacheValidUntil' => null,
                'officialPortalUrl' => $officialPortalUrl,
                'notice' => $count === 0
                    ? "No cases are currently registered under {$courtMeta['name']} in our chambers docket or case tracker. Enter a specific case number above to search live portals (where supported) or contact our chambers clerk."
                    : ($courtCode === 'DSC_LHR'
                        ? "Displaying all {$count} case" . ($count === 1 ? '' : 's') . ' linked to District & Sessions Courts Lahore (including District, Session, Civil, Model Town, and Judicial Complex forums).'
                        : "Displaying all {$count} case" . ($count === 1 ? '' : 's') . " registered under {$courtMeta['name']}. Click any case to view full details, or enter a case number above to inspect a single matter."),
                'record' => null,
                'records' => $merged,
                'totalCount' => $count,
            ]);
        }

        // B2: Specific Case Number / Party Name / CNIC
        $trackedMatch = pick_top_matches($courtTrackedRows, $rawCaseNumber, fn($r) => [
            'caseNumber' => $r['case_number'],
            'year' => $r['case_year'],
            'title' => $r['case_title'],
            'parties' => $r['petitioner_vs_respondent'],
            'extra' => $r['clerk_notes'],
        ]);
        $rlaMatch = pick_top_matches($courtRlaRows, $rawCaseNumber, fn($r) => [
            'caseNumber' => $r['case_number'],
            'year' => $r['year'] ?? $r['case_year'],
            'title' => $r['case_title'],
            'parties' => $r['petitioner_vs_respondent'] ?: trim(($r['petitioner_name'] ?? '') . ' ' . ($r['respondent_name'] ?? '')),
            'extra' => ($r['summary'] ?? '') . ' ' . ($r['clerk_notes'] ?? ''),
        ]);

        $existingTracked = $trackedMatch['matches'][0] ?? null;
        $existingRla = $rlaMatch['matches'][0] ?? null;
        $bestDocketItem = $existingRla ? normalize_rla_to_tracker_item($existingRla) : null;

        // Fresh 12-hour external cache hit (bypassed when a specific LHC list filter is chosen so live list filtering is exact)
        if (
            $lhcListFilter === 'all' &&
            $existingTracked &&
            $existingTracked['source_type'] === 'court_portal' &&
            is_within_12h_cache($existingTracked['last_synced_at'])
        ) {
            $tItem = normalize_tracked_to_tracker_item($existingTracked);
            $detail = $bestDocketItem ? merge_rla_and_tracked_items($bestDocketItem, $tItem) : $tItem;
            json_response([
                'found' => true,
                'mode' => 'single',
                'forumLabel' => $existingTracked['court_name'],
                'source' => 'cache_fresh',
                'liveVerificationAvailable' => true,
                'isManualRecord' => false,
                'cacheValidUntil' => compute_cache_valid_until($existingTracked['last_synced_at']),
                'officialPortalUrl' => $existingTracked['source_portal_url'] ?: $officialPortalUrl,
                'notice' => 'Showing verified court-portal data cached within the last 12 hours.',
                'record' => $existingTracked,
                'detailItem' => $detail,
            ]);
        }

        // Attempt live court lookup (supports case numbers, CM/..., diary numbers, and LHC party names!)
        $isLhcForum = in_array($courtCode, ['LHC', 'LHC_RAWALPINDI', 'LHC_MULTAN', 'LHC_BAHAWALPUR'], true);
        $hasExplicitYear = has_explicit_year_suffix($rawCaseNumber);
        $parsedLookup = $hasExplicitYear
            ? parse_case_number_and_year($rawCaseNumber)
            : ($existingTracked
                ? ['caseNumber' => $existingTracked['case_number'], 'caseYear' => $existingTracked['case_year']]
                : ($bestDocketItem
                    ? parse_case_number_and_year($bestDocketItem['caseNumber'] ?: $rawCaseNumber, $bestDocketItem['caseYear'])
                    : parse_case_number_and_year($rawCaseNumber)));

        $rawLen = function_exists('mb_strlen') ? mb_strlen($rawCaseNumber, 'UTF-8') : strlen($rawCaseNumber);
        $hasDigitsInQuery = (bool)preg_match('/\d/', $rawCaseNumber);
        $canRunLive = $hasDigitsInQuery || ($isLhcForum && $rawLen >= 3);
        $liveCaseInput = $hasDigitsInQuery ? $parsedLookup['caseNumber'] : $rawCaseNumber;
        // Only send a year suffix to LHC if user explicitly typed a year or matched a DB case; otherwise search across all years!
        $liveYearInput = $hasDigitsInQuery && ($hasExplicitYear || $existingTracked !== null || $bestDocketItem !== null)
            ? $parsedLookup['caseYear']
            : '';

        $liveResult = $canRunLive
            ? run_live_court_lookup_with_worker($pdo, $courtCode, $liveCaseInput, $liveYearInput, $lhcListFilter)
            : ['success' => false, 'reason' => 'not_case_number', 'officialPortalUrl' => $officialPortalUrl, 'data' => null];

        if ($liveResult['success'] && is_array($liveResult['data'])) {
            $nowMysql = gmdate('Y-m-d H:i:s');
            $nowIso = gmdate('Y-m-d\TH:i:s\Z');
            $targetCode = $liveResult['data']['resolvedCourtCode'] ?? $courtCode;
            $targetName = $catalog[$targetCode]['name'] ?? $courtMeta['name'];

            $shouldCacheInDb = $pdo !== null && $lhcListFilter === 'all' && $hasDigitsInQuery;
            $cachedInDb = false;
            $saved = null;

            if ($shouldCacheInDb) {
                try {
                    $saved = upsert_tracked_case_record($pdo, [
                        'court_code' => $targetCode,
                        'court_name' => $targetName,
                        'case_number' => $parsedLookup['caseNumber'],
                        'case_year' => $parsedLookup['caseYear'],
                        'case_title' => $liveResult['data']['caseTitle'] ?? ($existingTracked['case_title'] ?? null),
                        'petitioner_vs_respondent' => $liveResult['data']['petitionerVsRespondent'] ?? ($existingTracked['petitioner_vs_respondent'] ?? null),
                        'next_hearing_date' => $liveResult['data']['nextHearingDate'] ?? ($existingTracked['next_hearing_date'] ?? null),
                        'bench_judge' => $liveResult['data']['benchJudge'] ?? ($existingTracked['bench_judge'] ?? null),
                        'case_status' => $liveResult['data']['caseStatus'] ?? ($existingTracked['case_status'] ?? null),
                        'source_type' => 'court_portal',
                        'source_portal_url' => $liveResult['officialPortalUrl'] ?: $officialPortalUrl,
                        'last_synced_at' => $nowMysql,
                        'updated_by' => null,
                    ]);
                    $cachedInDb = true;
                } catch (Throwable $cacheErr) {
                    error_log('[RLA Track Cache Upsert] ' . $cacheErr->getMessage());
                }
            }

            if ($saved === null) {
                $saved = [
                    'id' => generate_uuid_v4(),
                    'court_code' => $targetCode,
                    'court_name' => $targetName,
                    'case_number' => $liveCaseInput,
                    'case_year' => $liveYearInput,
                    'case_title' => $liveResult['data']['caseTitle'] ?? null,
                    'petitioner_vs_respondent' => $liveResult['data']['petitionerVsRespondent'] ?? null,
                    'next_hearing_date' => $liveResult['data']['nextHearingDate'] ?? null,
                    'bench_judge' => $liveResult['data']['benchJudge'] ?? null,
                    'case_status' => $liveResult['data']['caseStatus'] ?? null,
                    'source_type' => 'court_portal',
                    'source_portal_url' => $liveResult['officialPortalUrl'] ?: $officialPortalUrl,
                    'clerk_notes' => null,
                    'last_synced_at' => $nowIso,
                    'updated_by' => null,
                    'created_at' => $nowIso,
                    'updated_at' => $nowIso,
                ];
            }

            // Preserve full untruncated live fields on the response item even when DB columns truncated to fit
            $tItem = normalize_tracked_to_tracker_item($saved);
            if (!empty($liveResult['data']['caseTitle'])) $tItem['caseTitle'] = $liveResult['data']['caseTitle'];
            if (!empty($liveResult['data']['petitionerVsRespondent'])) $tItem['petitionerVsRespondent'] = $liveResult['data']['petitionerVsRespondent'];
            if (!empty($liveResult['data']['nextHearingDate'])) $tItem['nextHearingDate'] = $liveResult['data']['nextHearingDate'];
            if (!empty($liveResult['data']['benchJudge'])) $tItem['benchJudge'] = $liveResult['data']['benchJudge'];
            if (!empty($liveResult['data']['caseStatus'])) $tItem['caseStatus'] = $liveResult['data']['caseStatus'];

            $detail = $bestDocketItem ? merge_rla_and_tracked_items($bestDocketItem, $tItem) : $tItem;
            $listNoticeSuffix = $lhcListFilter !== 'all'
                ? ' (' . ucwords(str_replace('_', ' ', $lhcListFilter)) . ')'
                : ' across Urgent, Supplementary, Regular, Diary Objections & Last Hearing Status';

            json_response([
                'found' => true,
                'mode' => 'single',
                'forumLabel' => $targetName,
                'source' => 'live_court_portal',
                'liveVerificationAvailable' => true,
                'isManualRecord' => false,
                'cacheValidUntil' => $cachedInDb ? compute_cache_valid_until($nowIso) : null,
                'officialPortalUrl' => $saved['source_portal_url'] ?: $officialPortalUrl,
                'notice' => $isLhcForum
                    ? "Live record retrieved from the official {$targetName} portal{$listNoticeSuffix}."
                    : "Live record retrieved from the official {$targetName} portal and cached for 12 hours.",
                'record' => $saved,
                'detailItem' => $detail,
                'additionalMatches' => $liveResult['data']['additionalMatches'] ?? null,
            ]);
        }

        // Fallback to RLA Docket match
        if ($bestDocketItem && (!$existingTracked || $existingTracked['source_type'] === 'manual' || $rlaMatch['bestScore'] > $trackedMatch['bestScore'])) {
            $detail = $existingTracked
                ? merge_rla_and_tracked_items($bestDocketItem, normalize_tracked_to_tracker_item($existingTracked))
                : $bestDocketItem;
            $extras = count($rlaMatch['matches']) > 1
                ? array_map(fn($r) => item_to_additional_match(normalize_rla_to_tracker_item($r)), array_slice($rlaMatch['matches'], 1))
                : null;

            json_response([
                'found' => true,
                'mode' => 'single',
                'forumLabel' => $detail['courtName'],
                'source' => 'rla_docket',
                'liveVerificationAvailable' => false,
                'isManualRecord' => true,
                'cacheValidUntil' => null,
                'officialPortalUrl' => $detail['sourcePortalUrl'] ?: $officialPortalUrl,
                'notice' => "Displaying verified chambers docket details from Rehmat Law Associates ({$detail['courtName']}).",
                'record' => tracker_item_to_legacy_row($detail, $courtCode),
                'detailItem' => $detail,
                'additionalMatches' => $extras,
            ]);
        }

        // Fallback to existing Tracked Case record
        if ($existingTracked) {
            $isManual = $existingTracked['source_type'] === 'manual';
            $tItem = normalize_tracked_to_tracker_item($existingTracked);
            $detail = $bestDocketItem ? merge_rla_and_tracked_items($bestDocketItem, $tItem) : $tItem;
            $extras = count($trackedMatch['matches']) > 1
                ? array_map(fn($r) => item_to_additional_match(normalize_tracked_to_tracker_item($r)), array_slice($trackedMatch['matches'], 1))
                : null;

            json_response([
                'found' => true,
                'mode' => 'single',
                'forumLabel' => $existingTracked['court_name'],
                'source' => $isManual ? 'manual_fallback' : 'stale_cache_fallback',
                'liveVerificationAvailable' => false,
                'isManualRecord' => $isManual,
                'cacheValidUntil' => null,
                'officialPortalUrl' => $existingTracked['source_portal_url'] ?: $officialPortalUrl,
                'notice' => $isManual
                    ? 'Live automated verification is unavailable for this forum. Displaying the latest clerk-maintained case record verified internally by Rehmat Law Associates.'
                    : 'Live court portal refresh is currently unavailable. Displaying the most recently synchronized record from our database.',
                'record' => $existingTracked,
                'detailItem' => $detail,
                'additionalMatches' => $extras,
            ]);
        }

        // Not found vs Live Portal Unreachable
        $liveReason = (string)($liveResult['reason'] ?? '');
        $portalUnreachable = in_array($liveReason, ['timeout', 'http_error', 'captcha_or_blocked', 'host_geo_blocked'], true);
        $notFoundNotice = $portalUnreachable
            ? "Could not reach the official {$courtMeta['name']} live portal from the web hosting server right now ({$liveReason}). This usually happens when the court server restricts overseas hosting IPs or is temporarily busy. Use the Official Court Portal button below, or ensure the Lahore Chambers Sync Worker is running."
            : "No matching record was found for \"{$rawCaseNumber}\" under {$courtMeta['name']}. Leave Case Number blank to browse all registered {$courtMeta['name']} cases or contact our chambers clerk.";

        json_response([
            'found' => false,
            'mode' => 'single',
            'forumLabel' => $courtMeta['name'],
            'source' => 'not_found',
            'liveVerificationAvailable' => !$portalUnreachable && ($isLhcForum || $courtCode === 'SCP'),
            'liveFailureReason' => $portalUnreachable ? $liveReason : null,
            'isManualRecord' => false,
            'cacheValidUntil' => null,
            'officialPortalUrl' => $officialPortalUrl,
            'notice' => $notFoundNotice,
            'record' => null,
            'detailItem' => null,
        ]);
    }

    // All remaining endpoints require active MySQL database
    $pdo = get_db();

    // ========================================================================
    // B. ADMIN DASHBOARD METRICS (?action=dashboard)
    // ========================================================================
    if ($action === 'dashboard' && $method === 'GET') {
        require_admin();

        $totalInquiries = (int)$pdo->query('SELECT COUNT(*) FROM inquiries')->fetchColumn();
        $pendingInquiries = (int)$pdo->query("SELECT COUNT(*) FROM inquiries WHERE status = 'pending'")->fetchColumn();
        $totalRlaCases = (int)$pdo->query('SELECT COUNT(*) FROM rla_cases')->fetchColumn();
        $activeTrackedCases = (int)$pdo->query('SELECT COUNT(*) FROM tracked_cases')->fetchColumn();
        $publishedVideos = (int)$pdo->query('SELECT COUNT(*) FROM legal_videos WHERE is_published = 1')->fetchColumn();

        $recentInqRows = $pdo->query('SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 5')->fetchAll();
        $recentInquiries = array_map(fn($row) => [
            'id' => (string)$row['id'],
            'full_name' => (string)$row['full_name'],
            'phone' => (string)$row['phone'],
            'email' => $row['email'] !== null ? (string)$row['email'] : null,
            'practice_area' => $row['practice_area'] !== null ? (string)$row['practice_area'] : null,
            'message' => (string)$row['message'],
            'status' => (string)$row['status'],
            'internal_notes' => $row['internal_notes'] !== null ? (string)$row['internal_notes'] : null,
            'reviewed_by' => $row['reviewed_by'] !== null ? (string)$row['reviewed_by'] : null,
            'created_at' => to_iso_timestamp($row['created_at']),
            'updated_at' => to_iso_timestamp($row['updated_at']),
        ], $recentInqRows);

        $recentTrackedRows = $pdo->query('SELECT * FROM tracked_cases ORDER BY updated_at DESC LIMIT 5')->fetchAll();
        $recentTrackedCases = array_map('format_tracked_case_row', $recentTrackedRows);

        // 14-day inquiry activity trend
        $countsByDay = [];
        for ($i = 13; $i >= 0; $i--) {
            $ts = strtotime("-{$i} days");
            $countsByDay[gmdate('Y-m-d', $ts)] = 0;
        }
        $since = gmdate('Y-m-d 00:00:00', strtotime('-13 days'));
        $tStmt = $pdo->prepare('SELECT DATE(created_at) AS day_key, COUNT(*) AS cnt FROM inquiries WHERE created_at >= :since GROUP BY DATE(created_at)');
        $tStmt->execute([':since' => $since]);
        foreach ($tStmt->fetchAll() as $r) {
            $k = (string)$r['day_key'];
            if (array_key_exists($k, $countsByDay)) {
                $countsByDay[$k] = (int)$r['cnt'];
            }
        }

        $inquiryTrend = [];
        foreach ($countsByDay as $dateKey => $count) {
            $inquiryTrend[] = [
                'date' => $dateKey,
                'label' => gmdate('d M', strtotime($dateKey . ' UTC')),
                'count' => $count,
            ];
        }

        json_response([
            'success' => true,
            'data' => [
                'totalInquiries' => $totalInquiries,
                'pendingInquiries' => $pendingInquiries,
                'totalRlaCases' => $totalRlaCases,
                'activeTrackedCases' => $activeTrackedCases,
                'publishedVideos' => $publishedVideos,
                'inquiryTrend' => $inquiryTrend,
                'recentInquiries' => $recentInquiries,
                'recentTrackedCases' => $recentTrackedCases,
            ],
        ]);
    }

    // ========================================================================
    // C. ADMIN: RLA CASES CRUD (?resource=rla)
    // ========================================================================
    if ($resource === 'rla') {
        $admin = require_admin();

        if ($method === 'GET') {
            $search = sanitize_text((string)($_GET['search'] ?? ''), 120);
            $dateFilter = trim((string)($_GET['date'] ?? ''));
            $courtFilter = sanitize_text((string)($_GET['court'] ?? ''), 160);
            $page = max(1, (int)($_GET['page'] ?? 1));
            $pageSize = min(100, max(1, (int)($_GET['pageSize'] ?? 50)));
            $offset = ($page - 1) * $pageSize;

            $where = [];
            $params = [];

            if ($search !== '') {
                $like = '%' . escape_like_pattern($search) . '%';
                $where[] = '(case_number LIKE :s1 OR case_title LIKE :s2 OR petitioner_name LIKE :s3 OR respondent_name LIKE :s4 OR referred_by_name LIKE :s5 OR referred_by_phone LIKE :s6)';
                $params[':s1'] = $like;
                $params[':s2'] = $like;
                $params[':s3'] = $like;
                $params[':s4'] = $like;
                $params[':s5'] = $like;
                $params[':s6'] = $like;
            }

            if (is_valid_iso_date($dateFilter)) {
                $where[] = '(previous_hearing_date = :d1 OR current_hearing_date = :d2 OR next_hearing_date = :d3 OR previous_hearing_dates LIKE :d4)';
                $params[':d1'] = $dateFilter;
                $params[':d2'] = $dateFilter;
                $params[':d3'] = $dateFilter;
                $params[':d4'] = '%"' . $dateFilter . '"%';
            }

            if ($courtFilter !== '') {
                $matchedCode = get_court_code_by_name($courtFilter);
                if ($matchedCode === 'DSC_LHR') {
                    $linkedNames = get_linked_court_names('DSC_LHR');
                    $inKeys = [];
                    foreach ($linkedNames as $idx => $ln) {
                        $k = ':cn_' . $idx;
                        $inKeys[] = "LOWER({$k})";
                        $params[$k] = $ln;
                    }
                    $where[] = 'LOWER(court_name) IN (' . implode(',', $inKeys) . ')';
                } else {
                    $where[] = 'LOWER(court_name) = LOWER(:court_name)';
                    $params[':court_name'] = $courtFilter;
                }
            }

            $whereSql = count($where) > 0 ? 'WHERE ' . implode(' AND ', $where) : '';

            $cStmt = $pdo->prepare("SELECT COUNT(*) FROM rla_cases {$whereSql}");
            $cStmt->execute($params);
            $total = (int)$cStmt->fetchColumn();

            $lStmt = $pdo->prepare(
                "SELECT * FROM rla_cases {$whereSql} ORDER BY serial_number ASC LIMIT :limit OFFSET :offset"
            );
            foreach ($params as $k => $v) {
                $lStmt->bindValue($k, $v, PDO::PARAM_STR);
            }
            $lStmt->bindValue(':limit', $pageSize, PDO::PARAM_INT);
            $lStmt->bindValue(':offset', $offset, PDO::PARAM_INT);
            $lStmt->execute();

            $items = array_map(fn($r) => format_rla_case_row($r, true), $lStmt->fetchAll());
            $maxSerial = (int)$pdo->query('SELECT COALESCE(MAX(serial_number), 0) FROM rla_cases')->fetchColumn();

            json_response([
                'success' => true,
                'data' => [
                    'items' => $items,
                    'total' => $total,
                    'page' => $page,
                    'pageSize' => $pageSize,
                    'totalPages' => (int)ceil($total / $pageSize),
                ],
                'nextSerialNumber' => $maxSerial + 1,
            ]);
        }

        if ($method === 'PATCH' || ($method === 'POST' && $action === 'toggle-publish')) {
            $body = read_json_body(4096);
            $id = trim((string)($body['id'] ?? ''));
            if (!is_valid_uuid($id)) json_error('Invalid case identifier.', 400);
            $isPublished = !empty($body['isPublished']) ? 1 : 0;

            $stmt = $pdo->prepare('UPDATE rla_cases SET is_published = :pub, updated_by = :uid WHERE id = :id');
            $stmt->execute([':pub' => $isPublished, ':uid' => $admin['user_id'], ':id' => $id]);
            json_response(['success' => true]);
        }

        if ($method === 'POST' || $method === 'PUT') {
            $contentType = strtolower((string)($_SERVER['CONTENT_TYPE'] ?? ''));
            $isMultipart = str_contains($contentType, 'multipart/form-data');
            $in = $isMultipart ? $_POST : read_json_body(65536);

            $id = isset($in['id']) && is_string($in['id']) && trim($in['id']) !== '' ? trim($in['id']) : null;
            if ($id !== null && !is_valid_uuid($id)) {
                json_error('Invalid RLA case identifier.', 400);
            }

            $existing = null;
            if ($id !== null) {
                $exStmt = $pdo->prepare('SELECT * FROM rla_cases WHERE id = :id LIMIT 1');
                $exStmt->execute([':id' => $id]);
                $existing = $exStmt->fetch() ?: null;
                if (!$existing) {
                    json_error('RLA case record not found.', 404);
                }
            }

            $caseNumber = sanitize_nullable(isset($in['caseNumber']) ? (string)$in['caseNumber'] : null, 120);
            $petitionerName = sanitize_nullable(isset($in['petitionerName']) ? (string)$in['petitionerName'] : null, 150);
            $respondentName = sanitize_nullable(isset($in['respondentName']) ? (string)$in['respondentName'] : null, 150);
            $petitionerBold = filter_var($in['petitionerBold'] ?? false, FILTER_VALIDATE_BOOLEAN);
            $respondentBold = filter_var($in['respondentBold'] ?? false, FILTER_VALIDATE_BOOLEAN);
            $referredByName = sanitize_nullable(isset($in['referredByName']) ? (string)$in['referredByName'] : null, 160);
            $referredByPhone = sanitize_nullable(isset($in['referredByPhone']) ? (string)$in['referredByPhone'] : null, 40);
            $courtName = sanitize_nullable(isset($in['courtName']) ? (string)$in['courtName'] : null, 160);
            $caseFor = sanitize_nullable(isset($in['caseFor']) ? (string)$in['caseFor'] : null, 60);
            if ($caseFor !== null && !in_array($caseFor, get_case_for_options(), true)) {
                json_error('Please select a valid Case For option.', 400);
            }

            // Support array field `previousHearingDates[]` from FormData or JSON array
            $rawPrevDates = $in['previousHearingDates'] ?? [];
            $singlePrevFallback = isset($in['previousHearingDate']) ? (string)$in['previousHearingDate'] : null;
            $resolvedPrevDates = normalize_previous_hearing_dates($rawPrevDates, $singlePrevFallback);
            $latestPrevDate = get_latest_previous_date($resolvedPrevDates);

            $currentHearingDate = normalize_iso_date(isset($in['currentHearingDate']) ? (string)$in['currentHearingDate'] : null);
            $nextHearingDate = normalize_iso_date(isset($in['nextHearingDate']) ? (string)$in['nextHearingDate'] : null);
            $location = sanitize_nullable(isset($in['location']) ? (string)$in['location'] : null, 200);
            $yearRaw = sanitize_nullable(isset($in['year']) ? (string)$in['year'] : null, 10);
            if ($yearRaw !== null && !preg_match('/^\d{4}$/', $yearRaw)) {
                json_error('Year must be a 4-digit year (e.g., 2026).', 400);
            }
            $category = sanitize_nullable(isset($in['category']) ? (string)$in['category'] : null, 120);
            $summary = sanitize_nullable(isset($in['summary']) ? (string)$in['summary'] : null, 4000);
            $outcome = sanitize_nullable(isset($in['outcome']) ? (string)$in['outcome'] : null, 500);
            $isPublished = !isset($in['isPublished']) || filter_var($in['isPublished'], FILTER_VALIDATE_BOOLEAN);
            $removePdf = filter_var($in['removePdf'] ?? false, FILTER_VALIDATE_BOOLEAN);

            $nextPdfUrl = $existing ? ($existing['pdf_url'] ?: null) : null;
            $nextStoragePath = $existing ? ($existing['pdf_storage_path'] ?: null) : null;
            $oldStorageToDelete = null;

            if ($removePdf && $nextStoragePath !== null) {
                $oldStorageToDelete = $nextStoragePath;
                $nextPdfUrl = null;
                $nextStoragePath = null;
            }

            // Handle PDF file upload if attached
            if ($isMultipart && isset($_FILES['pdfFile']) && (int)($_FILES['pdfFile']['size'] ?? 0) > 0) {
                $upload = process_validated_upload($_FILES['pdfFile'], 'pdf');
                if (!$upload['ok']) {
                    json_error($upload['error'], $upload['status']);
                }
                if ($existing && !empty($existing['pdf_storage_path'])) {
                    $oldStorageToDelete = (string)$existing['pdf_storage_path'];
                }
                $nextPdfUrl = $upload['url'];
                $nextStoragePath = $upload['storagePath'];
            }

            $formattedTitle = ($petitionerName && $respondentName)
                ? "{$petitionerName} V/s {$respondentName}"
                : ($petitionerName ?: ($respondentName ?: ''));

            $courtCode = get_court_code_by_name($courtName);
            $prevDatesJson = json_encode($resolvedPrevDates, JSON_UNESCAPED_SLASHES);

            $fields = [
                ':court_code' => $courtCode,
                ':court_name' => $courtName,
                ':case_number' => $caseNumber,
                ':case_year' => $yearRaw,
                ':year' => $yearRaw,
                ':case_title' => $formattedTitle,
                ':petitioner_name' => $petitionerName,
                ':respondent_name' => $respondentName,
                ':petitioner_bold' => $petitionerBold ? 1 : 0,
                ':respondent_bold' => $respondentBold ? 1 : 0,
                ':pvr' => $formattedTitle !== '' ? $formattedTitle : null,
                ':ref_name' => $referredByName,
                ':ref_phone' => $referredByPhone,
                ':location' => $location,
                ':prev_date' => $latestPrevDate,
                ':prev_dates' => $prevDatesJson,
                ':curr_date' => $currentHearingDate,
                ':next_date' => $nextHearingDate,
                ':case_for' => $caseFor,
                ':category' => $category,
                ':summary' => $summary,
                ':outcome' => $outcome,
                ':pdf_url' => $nextPdfUrl,
                ':pdf_path' => $nextStoragePath,
                ':is_published' => $isPublished ? 1 : 0,
                ':updated_by' => $admin['user_id'],
            ];

            if ($id !== null) {
                $fields[':id'] = $id;
                $stmt = $pdo->prepare(
                    "UPDATE rla_cases SET
                      court_code = :court_code, court_name = :court_name, case_number = :case_number,
                      case_year = :case_year, year = :year, case_title = :case_title,
                      petitioner_name = :petitioner_name, respondent_name = :respondent_name,
                      petitioner_bold = :petitioner_bold, respondent_bold = :respondent_bold,
                      petitioner_vs_respondent = :pvr, referred_by_name = :ref_name, referred_by_phone = :ref_phone,
                      location = :location, previous_hearing_date = :prev_date, previous_hearing_dates = :prev_dates,
                      current_hearing_date = :curr_date, next_hearing_date = :next_date, case_for = :case_for,
                      category = :category, summary = :summary, outcome = :outcome,
                      pdf_url = :pdf_url, pdf_storage_path = :pdf_path, is_published = :is_published,
                      source_type = 'manual', updated_by = :updated_by
                     WHERE id = :id"
                );
                $stmt->execute($fields);
                $savedId = $id;
            } else {
                $savedId = generate_uuid_v4();
                $fields[':id'] = $savedId;
                $fields[':created_by'] = $admin['user_id'];
                $stmt = $pdo->prepare(
                    "INSERT INTO rla_cases
                     (id, court_code, court_name, case_number, case_year, year, case_title,
                      petitioner_name, respondent_name, petitioner_bold, respondent_bold,
                      petitioner_vs_respondent, referred_by_name, referred_by_phone, location,
                      previous_hearing_date, previous_hearing_dates, current_hearing_date, next_hearing_date,
                      case_for, category, summary, outcome, pdf_url, pdf_storage_path, is_published,
                      source_type, created_by, updated_by)
                     VALUES
                     (:id, :court_code, :court_name, :case_number, :case_year, :year, :case_title,
                      :petitioner_name, :respondent_name, :petitioner_bold, :respondent_bold,
                      :pvr, :ref_name, :ref_phone, :location,
                      :prev_date, :prev_dates, :curr_date, :next_date,
                      :case_for, :category, :summary, :outcome, :pdf_url, :pdf_path, :is_published,
                      'manual', :created_by, :updated_by)"
                );
                $stmt->execute($fields);
            }

            if ($oldStorageToDelete !== null && $oldStorageToDelete !== $nextStoragePath) {
                delete_uploaded_file_safe($oldStorageToDelete);
            }

            $fetch = $pdo->prepare('SELECT * FROM rla_cases WHERE id = :id LIMIT 1');
            $fetch->execute([':id' => $savedId]);
            $row = $fetch->fetch();

            json_response([
                'success' => true,
                'data' => $row ? format_rla_case_row($row, true) : null,
            ], $id ? 200 : 201);
        }

        if ($method === 'DELETE') {
            $admin = require_admin_role(['super_admin', 'admin'], true);
            $pwBucket = 'admin-verify-pw:' . $admin['user_id'] . ':' . extract_client_ip();
            $pwRate = check_rate_limit($pwBucket, 5, 900, false);
            if (!$pwRate['allowed']) {
                header('Retry-After: ' . (int)$pwRate['retryAfterSeconds']);
                json_error('Too many incorrect password attempts. Please wait before retrying.', 429, [
                    'retryAfterSeconds' => (int)$pwRate['retryAfterSeconds'],
                ]);
            }

            $body = read_json_body(8192);
            $id = trim((string)($body['id'] ?? $_GET['id'] ?? ''));
            $adminPassword = (string)($body['adminPassword'] ?? '');

            if (!is_valid_uuid($id)) json_error('Invalid RLA case identifier.', 400);
            if (!verify_admin_password_for_user($admin['user_id'], $adminPassword)) {
                check_rate_limit($pwBucket, 5, 900, true);
                json_error('Incorrect administrator password. Delete cancelled.', 403);
            }
            clear_rate_limit($pwBucket);

            $stmt = $pdo->prepare('SELECT * FROM rla_cases WHERE id = :id LIMIT 1');
            $stmt->execute([':id' => $id]);
            $existing = $stmt->fetch();
            if (!$existing) json_error('RLA case not found.', 404);

            $formatted = format_rla_case_row($existing, true);
            $title = $formatted['case_title']
                ?: ($formatted['petitioner_vs_respondent']
                    ?: ($formatted['case_number'] ? 'Case ' . $formatted['case_number'] : 'Case ' . $formatted['serial_number']));

            $pdo->beginTransaction();
            try {
                $archive = $pdo->prepare(
                    "INSERT INTO deleted_records
                     (id, source_table, source_record_id, serial_number, case_number, title, court_name, location, record_data, deleted_by, deleted_by_email)
                     VALUES
                     (:id, 'rla_cases', :source_id, :serial_no, :case_no, :title, :court_name, :location, :record_data, :deleted_by, :deleted_by_email)"
                );
                $archive->execute([
                    ':id' => generate_uuid_v4(),
                    ':source_id' => $formatted['id'],
                    ':serial_no' => $formatted['serial_number'],
                    ':case_no' => $formatted['case_number'],
                    ':title' => $title,
                    ':court_name' => $formatted['court_name'],
                    ':location' => $formatted['location'],
                    ':record_data' => json_encode($formatted, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                    ':deleted_by' => $admin['user_id'],
                    ':deleted_by_email' => $admin['email'],
                ]);

                $del = $pdo->prepare('DELETE FROM rla_cases WHERE id = :id');
                $del->execute([':id' => $id]);
                $pdo->commit();
            } catch (Throwable $txErr) {
                $pdo->rollBack();
                throw $txErr;
            }

            json_response(['success' => true]);
        }

        json_error('Method not allowed.', 405);
    }

    // ========================================================================
    // D. ADMIN: TRACKED CASES CRUD (?resource=tracked)
    // ========================================================================
    if ($resource === 'tracked') {
        $admin = require_admin();
        $catalog = get_courts_catalog();

        if ($method === 'GET') {
            $search = sanitize_text((string)($_GET['search'] ?? ''), 120);
            $court = trim((string)($_GET['court'] ?? 'all'));
            $page = max(1, (int)($_GET['page'] ?? 1));
            $pageSize = min(50, max(1, (int)($_GET['pageSize'] ?? 10)));
            $offset = ($page - 1) * $pageSize;

            $where = [];
            $params = [];

            if ($court !== '' && $court !== 'all' && isset($catalog[$court])) {
                $codes = get_linked_court_codes($court);
                $inKeys = [];
                foreach ($codes as $idx => $cc) {
                    $k = ':cc_' . $idx;
                    $inKeys[] = $k;
                    $params[$k] = $cc;
                }
                $where[] = 'court_code IN (' . implode(',', $inKeys) . ')';
            }

            if ($search !== '') {
                $like = '%' . escape_like_pattern($search) . '%';
                if (preg_match('#^(.+?)\s*/\s*(\d{2}|\d{4})$#', $search, $m)) {
                    $baseLike = '%' . escape_like_pattern(trim($m[1])) . '%';
                    $where[] = '(case_number LIKE :s1 OR case_number LIKE :s2 OR case_title LIKE :s3 OR petitioner_vs_respondent LIKE :s4 OR bench_judge LIKE :s5)';
                    $params[':s1'] = $like;
                    $params[':s2'] = $baseLike;
                    $params[':s3'] = $like;
                    $params[':s4'] = $like;
                    $params[':s5'] = $like;
                } else {
                    $where[] = '(case_number LIKE :s1 OR case_title LIKE :s2 OR petitioner_vs_respondent LIKE :s3 OR bench_judge LIKE :s4)';
                    $params[':s1'] = $like;
                    $params[':s2'] = $like;
                    $params[':s3'] = $like;
                    $params[':s4'] = $like;
                }
            }

            $whereSql = count($where) > 0 ? 'WHERE ' . implode(' AND ', $where) : '';

            $cStmt = $pdo->prepare("SELECT COUNT(*) FROM tracked_cases {$whereSql}");
            $cStmt->execute($params);
            $total = (int)$cStmt->fetchColumn();

            $lStmt = $pdo->prepare(
                "SELECT * FROM tracked_cases {$whereSql} ORDER BY updated_at DESC LIMIT :limit OFFSET :offset"
            );
            foreach ($params as $k => $v) {
                $lStmt->bindValue($k, $v, PDO::PARAM_STR);
            }
            $lStmt->bindValue(':limit', $pageSize, PDO::PARAM_INT);
            $lStmt->bindValue(':offset', $offset, PDO::PARAM_INT);
            $lStmt->execute();

            $items = array_map('format_tracked_case_row', $lStmt->fetchAll());

            json_response([
                'success' => true,
                'data' => [
                    'items' => $items,
                    'total' => $total,
                    'page' => $page,
                    'pageSize' => $pageSize,
                    'totalPages' => (int)ceil($total / $pageSize),
                ],
                'syncWorkerOnline' => is_court_sync_worker_online($pdo),
            ]);
        }

        // Live Court Lookup from Admin Tracker
        if ($method === 'POST' && $action === 'lookup') {
            $body = read_json_body(16384);
            $courtCode = trim((string)($body['courtCode'] ?? 'LHC'));
            $rawNumber = trim((string)($body['caseNumber'] ?? ''));
            $fallbackYear = isset($body['caseYear']) ? trim((string)$body['caseYear']) : null;
            $autoSave = !isset($body['autoSave']) || (bool)$body['autoSave'];

            if (!isset($catalog[$courtCode])) json_error('Unsupported court code.', 400);
            if ($rawNumber === '' || strlen($rawNumber) > 80 || !preg_match('/^[A-Za-z0-9\s\/.-]+$/', $rawNumber)) {
                json_error('Please enter a valid case number (e.g., 62386/26 or 12470).', 400);
            }

            $parsed = parse_case_number_and_year($rawNumber, $fallbackYear);
            $courtMeta = $catalog[$courtCode];
            $live = run_live_court_lookup_with_worker(
                $pdo,
                $courtCode,
                $parsed['caseNumber'],
                has_explicit_year_suffix($rawNumber) || ($fallbackYear !== null && $fallbackYear !== '') ? $parsed['caseYear'] : '',
                'all',
                $admin['user_id']
            );

            if ($live['success'] && is_array($live['data'])) {
                $nowMysql = gmdate('Y-m-d H:i:s');
                $nowIso = gmdate('Y-m-d\TH:i:s\Z');
                $targetCode = $live['data']['resolvedCourtCode'] ?? $courtCode;
                $targetName = $catalog[$targetCode]['name'] ?? $courtMeta['name'];

                if ($autoSave) {
                    $saved = upsert_tracked_case_record($pdo, [
                        'court_code' => $targetCode,
                        'court_name' => $targetName,
                        'case_number' => $parsed['caseNumber'],
                        'case_year' => $parsed['caseYear'],
                        'case_title' => $live['data']['caseTitle'],
                        'petitioner_vs_respondent' => $live['data']['petitionerVsRespondent'],
                        'next_hearing_date' => $live['data']['nextHearingDate'],
                        'bench_judge' => $live['data']['benchJudge'],
                        'case_status' => $live['data']['caseStatus'],
                        'source_type' => 'court_portal',
                        'source_portal_url' => $live['officialPortalUrl'],
                        'last_synced_at' => $nowMysql,
                        'updated_by' => $admin['user_id'],
                    ]);

                    json_response([
                        'success' => true,
                        'data' => [
                            'found' => true,
                            'saved' => true,
                            'source' => 'live_court_portal',
                            'reason' => $live['reason'],
                            'message' => "Live record fetched from {$targetName} and saved to tracked registry.",
                            'officialPortalUrl' => $live['officialPortalUrl'],
                            'parsedCaseNumber' => $parsed['caseNumber'],
                            'parsedYear' => $parsed['caseYear'],
                            'record' => $saved,
                            'additionalMatches' => $live['data']['additionalMatches'] ?? null,
                        ],
                    ]);
                }

                json_response([
                    'success' => true,
                    'data' => [
                        'found' => true,
                        'saved' => false,
                        'source' => 'live_court_portal',
                        'reason' => $live['reason'],
                        'message' => "Live details retrieved from {$targetName}.",
                        'officialPortalUrl' => $live['officialPortalUrl'],
                        'parsedCaseNumber' => $parsed['caseNumber'],
                        'parsedYear' => $parsed['caseYear'],
                        'record' => [
                            'id' => 'live-preview',
                            'court_code' => $targetCode,
                            'court_name' => $targetName,
                            'case_number' => $parsed['caseNumber'],
                            'case_year' => $parsed['caseYear'],
                            'case_title' => $live['data']['caseTitle'],
                            'petitioner_vs_respondent' => $live['data']['petitionerVsRespondent'],
                            'next_hearing_date' => $live['data']['nextHearingDate'],
                            'bench_judge' => $live['data']['benchJudge'],
                            'case_status' => $live['data']['caseStatus'],
                            'source_type' => 'court_portal',
                            'source_portal_url' => $live['officialPortalUrl'],
                            'clerk_notes' => null,
                            'last_synced_at' => $nowIso,
                            'updated_by' => $admin['user_id'],
                            'created_at' => $nowIso,
                            'updated_at' => $nowIso,
                        ],
                        'additionalMatches' => $live['data']['additionalMatches'] ?? null,
                    ],
                ]);
            }

            // Fallback to existing DB record
            $exStmt = $pdo->prepare(
                'SELECT * FROM tracked_cases WHERE court_code = :cc AND case_number = :cn AND case_year = :cy LIMIT 1'
            );
            $exStmt->execute([':cc' => $courtCode, ':cn' => $parsed['caseNumber'], ':cy' => $parsed['caseYear']]);
            $existing = $exStmt->fetch();
            if ($existing) {
                $formatted = format_tracked_case_row($existing);
                json_response([
                    'success' => true,
                    'data' => [
                        'found' => true,
                        'saved' => true,
                        'source' => 'database_existing',
                        'reason' => $live['reason'],
                        'message' => "Live portal did not return an updated record ({$live['reason']}); showing existing saved record.",
                        'officialPortalUrl' => $formatted['source_portal_url'] ?: $courtMeta['portal'],
                        'parsedCaseNumber' => $parsed['caseNumber'],
                        'parsedYear' => $parsed['caseYear'],
                        'record' => $formatted,
                    ],
                ]);
            }

            json_response([
                'success' => true,
                'data' => [
                    'found' => false,
                    'saved' => false,
                    'source' => 'not_found',
                    'reason' => $live['reason'],
                    'message' => "No matching live record was returned from {$courtMeta['name']} ({$live['reason']}). You can save a clerk-maintained entry manually below.",
                    'officialPortalUrl' => $courtMeta['portal'],
                    'parsedCaseNumber' => $parsed['caseNumber'],
                    'parsedYear' => $parsed['caseYear'],
                    'record' => null,
                ],
            ]);
        }

        // Refresh existing tracked case
        if ($method === 'POST' && $action === 'refresh') {
            $body = read_json_body(4096);
            $id = trim((string)($body['id'] ?? ''));
            if (!is_valid_uuid($id)) json_error('Invalid tracked case identifier.', 400);

            $stmt = $pdo->prepare('SELECT * FROM tracked_cases WHERE id = :id LIMIT 1');
            $stmt->execute([':id' => $id]);
            $existing = $stmt->fetch();
            if (!$existing) json_error('Tracked case not found.', 404);

            $live = run_live_court_lookup_with_worker(
                $pdo,
                (string)$existing['court_code'],
                (string)$existing['case_number'],
                (string)$existing['case_year'],
                'all',
                $admin['user_id']
            );
            if ($live['success'] && is_array($live['data'])) {
                $upd = $pdo->prepare(
                    "UPDATE tracked_cases
                     SET case_title = COALESCE(:ct, case_title),
                         petitioner_vs_respondent = COALESCE(:pvr, petitioner_vs_respondent),
                         next_hearing_date = COALESCE(:nhd, next_hearing_date),
                         bench_judge = COALESCE(:bj, bench_judge),
                         case_status = COALESCE(:cs, case_status),
                         source_type = 'court_portal',
                         source_portal_url = COALESCE(:spu, source_portal_url),
                         last_synced_at = :synced,
                         updated_by = :uid
                     WHERE id = :id"
                );
                $upd->execute([
                    ':ct' => $live['data']['caseTitle'],
                    ':pvr' => $live['data']['petitionerVsRespondent'],
                    ':nhd' => $live['data']['nextHearingDate'],
                    ':bj' => $live['data']['benchJudge'],
                    ':cs' => $live['data']['caseStatus'],
                    ':spu' => $live['officialPortalUrl'],
                    ':synced' => gmdate('Y-m-d H:i:s'),
                    ':uid' => $admin['user_id'],
                    ':id' => $id,
                ]);
                json_response([
                    'success' => true,
                    'data' => [
                        'refreshedFromPortal' => true,
                        'message' => 'Synchronized directly from configured public court portal.',
                    ],
                ]);
            }

            json_response([
                'success' => true,
                'data' => [
                    'refreshedFromPortal' => false,
                    'message' => 'External court portal did not return live data for this case (portal restriction, timeout, or unmatched record). Existing values preserved.',
                ],
            ]);
        }

        // Create / Update manual Tracked Case
        if ($method === 'POST' || $method === 'PUT') {
            $body = read_json_body(32768);
            $id = isset($body['id']) && is_string($body['id']) && trim($body['id']) !== '' ? trim($body['id']) : null;
            if ($id !== null && !is_valid_uuid($id)) json_error('Invalid tracked case id.', 400);

            $courtCode = trim((string)($body['courtCode'] ?? 'LHC'));
            if (!isset($catalog[$courtCode])) json_error('Invalid court code.', 400);

            $rawCaseNo = sanitize_text((string)($body['caseNumber'] ?? ''), 80);
            $rawYear = trim((string)($body['caseYear'] ?? ''));
            if ($rawCaseNo === '' || !preg_match('/^[A-Za-z0-9\s\/.-]+$/', $rawCaseNo)) {
                json_error('Case number is required and may only contain letters, digits, hyphens, slashes, and dots.', 400);
            }
            if (!preg_match('/^\d{4}$/', $rawYear)) {
                json_error('Year must be a 4-digit number.', 400);
            }

            $parsed = parse_case_number_and_year($rawCaseNo, $rawYear);
            $portalUrl = trim((string)($body['sourcePortalUrl'] ?? ''));
            if ($portalUrl !== '' && !is_safe_url($portalUrl)) {
                json_error('Please provide a valid http:// or https:// portal URL.', 400);
            }

            $payload = [
                'court_code' => $courtCode,
                'court_name' => $catalog[$courtCode]['name'],
                'case_number' => $parsed['caseNumber'],
                'case_year' => $parsed['caseYear'],
                'case_title' => sanitize_nullable(isset($body['caseTitle']) ? (string)$body['caseTitle'] : null, 300),
                'petitioner_vs_respondent' => sanitize_nullable(isset($body['petitionerVsRespondent']) ? (string)$body['petitionerVsRespondent'] : null, 300),
                'next_hearing_date' => sanitize_nullable(isset($body['nextHearingDate']) ? (string)$body['nextHearingDate'] : null, 100),
                'bench_judge' => sanitize_nullable(isset($body['benchJudge']) ? (string)$body['benchJudge'] : null, 200),
                'case_status' => sanitize_nullable(isset($body['caseStatus']) ? (string)$body['caseStatus'] : null, 200),
                'source_type' => 'manual',
                'source_portal_url' => $portalUrl !== '' ? $portalUrl : null,
                'clerk_notes' => sanitize_nullable(isset($body['clerkNotes']) ? (string)$body['clerkNotes'] : null, 2000),
                'last_synced_at' => gmdate('Y-m-d H:i:s'),
                'updated_by' => $admin['user_id'],
            ];

            if ($id !== null) {
                $stmt = $pdo->prepare(
                    "UPDATE tracked_cases SET
                      court_code = :cc, court_name = :cn, case_number = :num, case_year = :yr,
                      case_title = :ct, petitioner_vs_respondent = :pvr, next_hearing_date = :nhd,
                      bench_judge = :bj, case_status = :cs, source_type = 'manual',
                      source_portal_url = :spu, clerk_notes = :notes, last_synced_at = :synced, updated_by = :uid
                     WHERE id = :id"
                );
                try {
                    $stmt->execute([
                        ':cc' => $payload['court_code'],
                        ':cn' => $payload['court_name'],
                        ':num' => $payload['case_number'],
                        ':yr' => $payload['case_year'],
                        ':ct' => $payload['case_title'],
                        ':pvr' => $payload['petitioner_vs_respondent'],
                        ':nhd' => $payload['next_hearing_date'],
                        ':bj' => $payload['bench_judge'],
                        ':cs' => $payload['case_status'],
                        ':spu' => $payload['source_portal_url'],
                        ':notes' => $payload['clerk_notes'],
                        ':synced' => $payload['last_synced_at'],
                        ':uid' => $admin['user_id'],
                        ':id' => $id,
                    ]);
                } catch (PDOException $ex) {
                    if ($ex->getCode() === '23000') {
                        json_error('A tracked case with this court, case number, and year already exists.', 409);
                    }
                    throw $ex;
                }
                $f = $pdo->prepare('SELECT * FROM tracked_cases WHERE id = :id LIMIT 1');
                $f->execute([':id' => $id]);
                json_response(['success' => true, 'data' => format_tracked_case_row($f->fetch())]);
            }

            $saved = upsert_tracked_case_record($pdo, $payload);
            json_response(['success' => true, 'data' => $saved], 201);
        }

        if ($method === 'DELETE') {
            $admin = require_admin_role(['super_admin', 'admin'], true);
            $pwBucket = 'admin-verify-pw:' . $admin['user_id'] . ':' . extract_client_ip();
            $pwRate = check_rate_limit($pwBucket, 5, 900, false);
            if (!$pwRate['allowed']) {
                header('Retry-After: ' . (int)$pwRate['retryAfterSeconds']);
                json_error('Too many incorrect password attempts. Please wait before retrying.', 429, [
                    'retryAfterSeconds' => (int)$pwRate['retryAfterSeconds'],
                ]);
            }

            $body = read_json_body(8192);
            $id = trim((string)($body['id'] ?? $_GET['id'] ?? ''));
            $adminPassword = (string)($body['adminPassword'] ?? '');

            if (!is_valid_uuid($id)) json_error('Invalid tracked case identifier.', 400);
            if (!verify_admin_password_for_user($admin['user_id'], $adminPassword)) {
                check_rate_limit($pwBucket, 5, 900, true);
                json_error('Incorrect administrator password. Delete cancelled.', 403);
            }
            clear_rate_limit($pwBucket);

            $stmt = $pdo->prepare('SELECT * FROM tracked_cases WHERE id = :id LIMIT 1');
            $stmt->execute([':id' => $id]);
            $existing = $stmt->fetch();
            if (!$existing) json_error('Tracked case not found.', 404);

            $formatted = format_tracked_case_row($existing);
            $pdo->beginTransaction();
            try {
                $archive = $pdo->prepare(
                    "INSERT INTO deleted_records
                     (id, source_table, source_record_id, serial_number, case_number, title, court_name, location, record_data, deleted_by, deleted_by_email)
                     VALUES
                     (:id, 'tracked_cases', :source_id, NULL, :case_no, :title, :court_name, :location, :record_data, :deleted_by, :deleted_by_email)"
                );
                $archive->execute([
                    ':id' => generate_uuid_v4(),
                    ':source_id' => $formatted['id'],
                    ':case_no' => $formatted['case_number'] . ' / ' . $formatted['case_year'],
                    ':title' => $formatted['case_title'] ?: ($formatted['petitioner_vs_respondent'] ?: "Case {$formatted['case_number']}/{$formatted['case_year']}"),
                    ':court_name' => $formatted['court_name'],
                    ':location' => $formatted['bench_judge'],
                    ':record_data' => json_encode($formatted, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                    ':deleted_by' => $admin['user_id'],
                    ':deleted_by_email' => $admin['email'],
                ]);

                $del = $pdo->prepare('DELETE FROM tracked_cases WHERE id = :id');
                $del->execute([':id' => $id]);
                $pdo->commit();
            } catch (Throwable $txErr) {
                $pdo->rollBack();
                throw $txErr;
            }

            json_response(['success' => true]);
        }

        json_error('Method not allowed.', 405);
    }

    // ========================================================================
    // E. ADMIN: DELETED RECORDS ARCHIVE (?resource=deleted)
    // ========================================================================
    if ($resource === 'deleted') {
        $admin = require_admin();

        if ($method === 'GET') {
            $source = strtolower(trim((string)($_GET['source'] ?? 'all')));
            $page = max(1, (int)($_GET['page'] ?? 1));
            $pageSize = min(50, max(1, (int)($_GET['pageSize'] ?? 20)));
            $offset = ($page - 1) * $pageSize;

            $validSources = ['rla_cases', 'tracked_cases', 'inquiries', 'legal_videos'];
            $whereSql = '';
            $params = [];
            if (in_array($source, $validSources, true)) {
                $whereSql = 'WHERE source_table = :src';
                $params[':src'] = $source;
            }

            $cStmt = $pdo->prepare("SELECT COUNT(*) FROM deleted_records {$whereSql}");
            $cStmt->execute($params);
            $total = (int)$cStmt->fetchColumn();

            $lStmt = $pdo->prepare(
                "SELECT * FROM deleted_records {$whereSql} ORDER BY deleted_at DESC LIMIT :limit OFFSET :offset"
            );
            foreach ($params as $k => $v) {
                $lStmt->bindValue($k, $v, PDO::PARAM_STR);
            }
            $lStmt->bindValue(':limit', $pageSize, PDO::PARAM_INT);
            $lStmt->bindValue(':offset', $offset, PDO::PARAM_INT);
            $lStmt->execute();

            $items = array_map('format_deleted_record_row', $lStmt->fetchAll());

            json_response([
                'success' => true,
                'data' => [
                    'items' => $items,
                    'total' => $total,
                    'page' => $page,
                    'pageSize' => $pageSize,
                    'totalPages' => (int)ceil($total / $pageSize),
                ],
            ]);
        }

        if ($method === 'POST' && $action === 'restore') {
            $body = read_json_body(4096);
            $deletedId = trim((string)($body['id'] ?? ''));
            if (!is_valid_uuid($deletedId)) json_error('Invalid deleted record identifier.', 400);

            $stmt = $pdo->prepare('SELECT * FROM deleted_records WHERE id = :id LIMIT 1');
            $stmt->execute([':id' => $deletedId]);
            $archived = $stmt->fetch();
            if (!$archived) json_error('Deleted record not found.', 404);

            $d = json_decode((string)$archived['record_data'], true);
            if (!is_array($d)) $d = [];
            $asStr = fn(string $k): ?string => (isset($d[$k]) && is_string($d[$k]) && trim($d[$k]) !== '') ? trim($d[$k]) : null;
            $asBool = fn(string $k, bool $fb = true): bool => isset($d[$k]) ? (bool)$d[$k] : $fb;

            $pdo->beginTransaction();
            try {
                $srcTable = (string)$archived['source_table'];
                if ($srcTable === 'rla_cases') {
                    $courtName = $asStr('court_name');
                    $prevDates = normalize_previous_hearing_dates($d['previous_hearing_dates'] ?? [], $asStr('previous_hearing_date'));
                    $ins = $pdo->prepare(
                        'INSERT INTO rla_cases
                         (id, court_code, court_name, case_number, case_year, year, case_title,
                          petitioner_name, respondent_name, petitioner_bold, respondent_bold,
                          petitioner_vs_respondent, referred_by_name, referred_by_phone, location,
                          previous_hearing_date, previous_hearing_dates, current_hearing_date, next_hearing_date,
                          case_for, category, summary, outcome, pdf_url, pdf_storage_path, is_published,
                          bench_judge, case_status, source_type, source_portal_url, clerk_notes, created_by, updated_by)
                         VALUES
                         (:id, :cc, :cn, :num, :cy, :yr, :ct, :pn, :rn, :pb, :rb, :pvr, :refn, :refp, :loc,
                          :pd, :pds, :cd, :nd, :cf, :cat, :sum, :out, :purl, :ppath, :pub,
                          :bj, :cs, :st, :spu, :notes, :cb, :ub)'
                    );
                    $ins->execute([
                        ':id' => generate_uuid_v4(),
                        ':cc' => get_court_code_by_name($courtName) ?? $asStr('court_code'),
                        ':cn' => $courtName,
                        ':num' => $asStr('case_number'),
                        ':cy' => $asStr('case_year') ?? $asStr('year'),
                        ':yr' => $asStr('year') ?? $asStr('case_year'),
                        ':ct' => is_string($d['case_title'] ?? null) ? $d['case_title'] : '',
                        ':pn' => $asStr('petitioner_name'),
                        ':rn' => $asStr('respondent_name'),
                        ':pb' => $asBool('petitioner_bold', false) ? 1 : 0,
                        ':rb' => $asBool('respondent_bold', false) ? 1 : 0,
                        ':pvr' => $asStr('petitioner_vs_respondent'),
                        ':refn' => $asStr('referred_by_name'),
                        ':refp' => $asStr('referred_by_phone'),
                        ':loc' => $asStr('location'),
                        ':pd' => get_latest_previous_date($prevDates) ?? normalize_iso_date($asStr('previous_hearing_date')),
                        ':pds' => json_encode($prevDates, JSON_UNESCAPED_SLASHES),
                        ':cd' => normalize_iso_date($asStr('current_hearing_date')),
                        ':nd' => normalize_iso_date($asStr('next_hearing_date')),
                        ':cf' => in_array($asStr('case_for'), get_case_for_options(), true) ? $asStr('case_for') : null,
                        ':cat' => $asStr('category'),
                        ':sum' => $asStr('summary'),
                        ':out' => $asStr('outcome'),
                        ':purl' => $asStr('pdf_url'),
                        ':ppath' => $asStr('pdf_storage_path'),
                        ':pub' => $asBool('is_published', true) ? 1 : 0,
                        ':bj' => $asStr('bench_judge'),
                        ':cs' => $asStr('case_status'),
                        ':st' => $asStr('source_type') === 'court_portal' ? 'court_portal' : 'manual',
                        ':spu' => $asStr('source_portal_url'),
                        ':notes' => $asStr('clerk_notes'),
                        ':cb' => $admin['user_id'],
                        ':ub' => $admin['user_id'],
                    ]);
                } elseif ($srcTable === 'tracked_cases') {
                    upsert_tracked_case_record($pdo, [
                        'court_code' => $asStr('court_code') ?? 'LHC',
                        'court_name' => $asStr('court_name') ?? 'Lahore High Court',
                        'case_number' => $asStr('case_number') ?? '0',
                        'case_year' => $asStr('case_year') ?? gmdate('Y'),
                        'case_title' => $asStr('case_title'),
                        'petitioner_vs_respondent' => $asStr('petitioner_vs_respondent'),
                        'next_hearing_date' => $asStr('next_hearing_date'),
                        'bench_judge' => $asStr('bench_judge'),
                        'case_status' => $asStr('case_status'),
                        'source_type' => $asStr('source_type') === 'court_portal' ? 'court_portal' : 'manual',
                        'source_portal_url' => $asStr('source_portal_url'),
                        'clerk_notes' => $asStr('clerk_notes'),
                        'last_synced_at' => gmdate('Y-m-d H:i:s'),
                        'updated_by' => $admin['user_id'],
                    ]);
                } elseif ($srcTable === 'inquiries') {
                    $status = $asStr('status');
                    if (!in_array($status, ['pending', 'contacted', 'closed'], true)) $status = 'pending';
                    $ins = $pdo->prepare(
                        'INSERT INTO inquiries (id, full_name, phone, email, practice_area, message, status, internal_notes, reviewed_by)
                         VALUES (:id, :fn, :ph, :em, :pa, :msg, :st, :notes, :uid)'
                    );
                    $ins->execute([
                        ':id' => generate_uuid_v4(),
                        ':fn' => $asStr('full_name') ?? 'Client',
                        ':ph' => $asStr('phone') ?? '0000000',
                        ':em' => $asStr('email'),
                        ':pa' => $asStr('practice_area'),
                        ':msg' => $asStr('message') ?? 'Restored consultation inquiry record.',
                        ':st' => $status,
                        ':notes' => $asStr('internal_notes'),
                        ':uid' => $admin['user_id'],
                    ]);
                } elseif ($srcTable === 'legal_videos') {
                    $ins = $pdo->prepare(
                        'INSERT INTO legal_videos
                         (id, title, youtube_url, youtube_video_id, video_url, video_storage_path, category, description, is_published, created_by)
                         VALUES (:id, :title, :yt, :ytid, :vurl, :vpath, :cat, :descr, :pub, :uid)'
                    );
                    $ins->execute([
                        ':id' => generate_uuid_v4(),
                        ':title' => is_string($d['title'] ?? null) ? $d['title'] : '',
                        ':yt' => $asStr('youtube_url'),
                        ':ytid' => $asStr('youtube_video_id'),
                        ':vurl' => $asStr('video_url'),
                        ':vpath' => $asStr('video_storage_path'),
                        ':cat' => $asStr('category'),
                        ':descr' => $asStr('description'),
                        ':pub' => $asBool('is_published', true) ? 1 : 0,
                        ':uid' => $admin['user_id'],
                    ]);
                }

                $del = $pdo->prepare('DELETE FROM deleted_records WHERE id = :id');
                $del->execute([':id' => $deletedId]);
                $pdo->commit();
            } catch (Throwable $txErr) {
                $pdo->rollBack();
                throw $txErr;
            }

            json_response(['success' => true]);
        }

        if ($method === 'DELETE') {
            $admin = require_admin_role(['super_admin', 'admin'], true);
            $pwBucket = 'admin-verify-pw:' . $admin['user_id'] . ':' . extract_client_ip();
            $pwRate = check_rate_limit($pwBucket, 5, 900, false);
            if (!$pwRate['allowed']) {
                header('Retry-After: ' . (int)$pwRate['retryAfterSeconds']);
                json_error('Too many incorrect password attempts. Please wait before retrying.', 429, [
                    'retryAfterSeconds' => (int)$pwRate['retryAfterSeconds'],
                ]);
            }

            $body = read_json_body(8192);
            $deletedId = trim((string)($body['id'] ?? $_GET['id'] ?? ''));
            $adminPassword = (string)($body['adminPassword'] ?? '');

            if (!is_valid_uuid($deletedId)) json_error('Invalid deleted record identifier.', 400);
            if (!verify_admin_password_for_user($admin['user_id'], $adminPassword)) {
                check_rate_limit($pwBucket, 5, 900, true);
                json_error('Incorrect administrator password. Permanent delete cancelled.', 403);
            }
            clear_rate_limit($pwBucket);

            $stmt = $pdo->prepare('SELECT record_data FROM deleted_records WHERE id = :id LIMIT 1');
            $stmt->execute([':id' => $deletedId]);
            $existing = $stmt->fetch();

            $del = $pdo->prepare('DELETE FROM deleted_records WHERE id = :id');
            $del->execute([':id' => $deletedId]);

            if ($existing && !empty($existing['record_data'])) {
                $data = json_decode((string)$existing['record_data'], true);
                if (is_array($data)) {
                    if (!empty($data['pdf_storage_path']) && is_string($data['pdf_storage_path'])) {
                        delete_uploaded_file_safe($data['pdf_storage_path']);
                    }
                    if (!empty($data['video_storage_path']) && is_string($data['video_storage_path'])) {
                        delete_uploaded_file_safe($data['video_storage_path']);
                    }
                }
            }

            json_response(['success' => true]);
        }

        json_error('Method not allowed.', 405);
    }

    json_error('Unsupported cases endpoint.', 404);
} catch (Throwable $e) {
    error_log('[RLA API cases.php] ' . $e->getMessage());
    json_error('Unable to process cases request.', 500);
}
