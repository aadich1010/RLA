<?php
declare(strict_types=1);

/**
 * ============================================================================
 * REHMAT LAW ASSOCIATES — COUNSEL PORTAL BACKUP & RESTORE API (/api/backup.php)
 * ============================================================================
 * Admin JWT required:
 *   GET  /api/backup.php?format=json          -> Full JSON backup payload (also used by browser PDF generator)
 *   GET  /api/backup.php?format=excel         -> Native multi-sheet OOXML Excel (.xlsx) workbook
 *   POST /api/backup.php (multipart file+mode)-> Preview or safe merge-restore of .json or .xlsx backup
 * ============================================================================
 */

require_once __DIR__ . '/config.php';

$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
$format = strtolower(trim((string)($_GET['format'] ?? 'json')));

// Handle CORS preflight & auth
if ($method === 'OPTIONS') {
    apply_api_headers(false);
}

// Enforce RBAC: Backup Export & Database Restore restricted to super_admin and admin only
$admin = require_admin_role(['super_admin', 'admin'], true);

function collect_backup_payload(PDO $pdo, string $exportedBy): array
{
    $rlaRows = array_map(
        fn($r) => format_rla_case_row($r, true),
        $pdo->query('SELECT * FROM rla_cases ORDER BY serial_number ASC LIMIT 5000')->fetchAll()
    );

    $trackedRows = array_map(
        fn($r) => [
            'id' => (string)$r['id'],
            'court_code' => (string)$r['court_code'],
            'court_name' => (string)$r['court_name'],
            'case_number' => (string)$r['case_number'],
            'case_year' => (string)$r['case_year'],
            'case_title' => $r['case_title'],
            'petitioner_vs_respondent' => $r['petitioner_vs_respondent'],
            'next_hearing_date' => $r['next_hearing_date'],
            'bench_judge' => $r['bench_judge'],
            'case_status' => $r['case_status'],
            'source_type' => (string)$r['source_type'],
            'source_portal_url' => $r['source_portal_url'],
            'clerk_notes' => $r['clerk_notes'],
            'last_synced_at' => to_iso_timestamp($r['last_synced_at']),
            'updated_by' => $r['updated_by'],
            'created_at' => to_iso_timestamp($r['created_at']),
            'updated_at' => to_iso_timestamp($r['updated_at']),
        ],
        $pdo->query('SELECT * FROM tracked_cases ORDER BY updated_at DESC LIMIT 5000')->fetchAll()
    );

    $inquiriesRows = array_map(
        fn($r) => [
            'id' => (string)$r['id'],
            'full_name' => (string)$r['full_name'],
            'phone' => (string)$r['phone'],
            'email' => $r['email'],
            'practice_area' => $r['practice_area'],
            'message' => (string)$r['message'],
            'status' => (string)$r['status'],
            'internal_notes' => $r['internal_notes'],
            'reviewed_by' => $r['reviewed_by'],
            'created_at' => to_iso_timestamp($r['created_at']),
            'updated_at' => to_iso_timestamp($r['updated_at']),
        ],
        $pdo->query('SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 5000')->fetchAll()
    );

    $videosRows = array_map(
        fn($r) => [
            'id' => (string)$r['id'],
            'title' => (string)$r['title'],
            'youtube_url' => $r['youtube_url'],
            'youtube_video_id' => $r['youtube_video_id'],
            'video_url' => $r['video_url'],
            'video_storage_path' => $r['video_storage_path'],
            'category' => $r['category'],
            'description' => $r['description'],
            'is_published' => (bool)$r['is_published'],
            'created_by' => $r['created_by'],
            'created_at' => to_iso_timestamp($r['created_at']),
            'updated_at' => to_iso_timestamp($r['updated_at']),
        ],
        $pdo->query('SELECT * FROM legal_videos ORDER BY created_at DESC LIMIT 5000')->fetchAll()
    );

    $deletedRows = array_map(
        fn($r) => [
            'id' => (string)$r['id'],
            'source_table' => (string)$r['source_table'],
            'source_record_id' => (string)$r['source_record_id'],
            'serial_number' => $r['serial_number'] !== null ? (int)$r['serial_number'] : null,
            'case_number' => $r['case_number'],
            'title' => (string)$r['title'],
            'court_name' => $r['court_name'],
            'location' => $r['location'],
            'record_data' => is_string($r['record_data']) ? (json_decode($r['record_data'], true) ?: []) : [],
            'deleted_by' => $r['deleted_by'],
            'deleted_by_email' => $r['deleted_by_email'],
            'deleted_at' => to_iso_timestamp($r['deleted_at']),
        ],
        $pdo->query('SELECT * FROM deleted_records ORDER BY deleted_at DESC LIMIT 5000')->fetchAll()
    );

    $settingsRows = $pdo->query('SELECT * FROM site_settings LIMIT 10')->fetchAll();

    return [
        'schemaVersion' => 1,
        'application' => 'Rehmat Law Associates Admin CMS',
        'exportedAt' => gmdate('Y-m-d\TH:i:s\Z'),
        'exportedBy' => $exportedBy,
        'counts' => [
            'rlaCases' => count($rlaRows),
            'trackedCases' => count($trackedRows),
            'inquiries' => count($inquiriesRows),
            'legalVideos' => count($videosRows),
            'deletedRecords' => count($deletedRows),
            'siteSettings' => count($settingsRows),
        ],
        'data' => [
            'rla_cases' => $rlaRows,
            'tracked_cases' => $trackedRows,
            'inquiries' => $inquiriesRows,
            'legal_videos' => $videosRows,
            'deleted_records' => $deletedRows,
            'site_settings' => $settingsRows,
        ],
    ];
}

// ----------------------------------------------------------------------------
// NATIVE OOXML EXCEL (.xlsx) BUILDER & PARSER USING PHP ZipArchive + XML
// ----------------------------------------------------------------------------
function xml_escape(string $val): string
{
    $clean = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/u', '', $val) ?? '';
    return htmlspecialchars($clean, ENT_XML1 | ENT_QUOTES, 'UTF-8');
}

/**
 * Neutralizes spreadsheet formula injection (CSV/Excel DDE attacks) while keeping
 * legitimate numeric phone numbers like "+92 300 4580897" readable.
 */
function neutralize_spreadsheet_formula(string $val): string
{
    if ($val === '') {
        return $val;
    }
    if (preg_match('/^(?:[=@\t\r]|[+-](?:[a-zA-Z(]|.*[\+\-\*\/\^\(=]))/', $val)) {
        return "'" . $val;
    }
    return $val;
}

/**
 * Parses XML safely with XXE and DTD / Billion Laughs protection.
 */
function safe_load_xml_string(string $xml): ?SimpleXMLElement
{
    if (strlen($xml) > 10 * 1024 * 1024) {
        throw new InvalidArgumentException('Backup spreadsheet XML exceeds allowed memory size.');
    }
    if (preg_match('/<!(?:DOCTYPE|ENTITY)\b/i', $xml)) {
        throw new InvalidArgumentException('Backup file contains disallowed XML directives.');
    }
    $prevUseErrors = libxml_use_internal_errors(true);
    try {
        $el = simplexml_load_string($xml, SimpleXMLElement::class, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
        return $el instanceof SimpleXMLElement ? $el : null;
    } finally {
        libxml_clear_errors();
        libxml_use_internal_errors($prevUseErrors);
    }
}

function sanitize_backup_url(?string $raw, int $maxLength = 1000): ?string
{
    $clean = sanitize_nullable($raw, $maxLength);
    if ($clean === null) {
        return null;
    }
    return is_safe_url($clean) ? $clean : null;
}

function sanitize_backup_storage_path(?string $raw): ?string
{
    $clean = sanitize_nullable($raw, 500);
    if ($clean === null) {
        return null;
    }
    $norm = ltrim(str_replace('\\', '/', $clean), '/');
    if (str_contains($norm, '..')) {
        return null;
    }
    return preg_match('#^(pdfs|videos|images|judgments)/[a-z0-9][a-z0-9._-]*\.[a-z0-9]{2,5}$#i', $norm) ? $norm : null;
}

function col_letter(int $index): string
{
    $n = $index + 1;
    $out = '';
    while ($n > 0) {
        $rem = ($n - 1) % 26;
        $out = chr(65 + $rem) . $out;
        $n = intdiv($n - 1, 26);
    }
    return $out;
}

function col_letter_to_index(string $letters): int
{
    $col = 0;
    $len = strlen($letters);
    for ($i = 0; $i < $len; $i++) {
        $col = $col * 26 + (ord($letters[$i]) - 64);
    }
    return $col - 1;
}

function build_worksheet_xml(array $headers, array $rows): string
{
    $rowsXml = [];
    $hCells = [];
    foreach ($headers as $ci => $h) {
        $ref = col_letter($ci) . '1';
        $hCells[] = '<c r="' . $ref . '" t="inlineStr" s="1"><is><t xml:space="preserve">' . xml_escape((string)$h) . '</t></is></c>';
    }
    $rowsXml[] = '<row r="1" ht="24" customHeight="1">' . implode('', $hCells) . '</row>';

    foreach ($rows as $ri => $row) {
        $rn = $ri + 2;
        $cells = [];
        foreach ($headers as $ci => $_) {
            $ref = col_letter($ci) . $rn;
            $val = $row[$ci] ?? null;
            if ($val === null || $val === '') {
                $cells[] = '<c r="' . $ref . '" s="2"/>';
            } elseif (is_int($val) || is_float($val)) {
                $cells[] = '<c r="' . $ref . '" s="2"><v>' . $val . '</v></c>';
            } else {
                $str = is_bool($val) ? ($val ? 'true' : 'false') : neutralize_spreadsheet_formula((string)$val);
                $cells[] = '<c r="' . $ref . '" t="inlineStr" s="2"><is><t xml:space="preserve">' . xml_escape($str) . '</t></is></c>';
            }
        }
        $rowsXml[] = '<row r="' . $rn . '">' . implode('', $cells) . '</row>';
    }

    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        . '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        . '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
        . '<sheetData>' . implode('', $rowsXml) . '</sheetData>'
        . '</worksheet>';
}

function build_xlsx_file(array $backup): string
{
    if (!class_exists('ZipArchive')) {
        throw new RuntimeException('PHP ZipArchive extension is not enabled on this server.');
    }

    $d = $backup['data'];
    $sheets = [
        [
            'name' => 'RLA Cases',
            'headers' => [
                'id', 'serial_number', 'case_number', 'year', 'case_title', 'petitioner_name', 'respondent_name',
                'petitioner_bold', 'respondent_bold', 'referred_by_name', 'referred_by_phone', 'court_code',
                'court_name', 'location', 'case_for', 'previous_hearing_date', 'previous_hearing_dates',
                'current_hearing_date', 'next_hearing_date', 'category', 'summary', 'outcome',
                'bench_judge', 'case_status', 'pdf_url', 'pdf_storage_path', 'is_published', 'clerk_notes', 'created_at',
            ],
            'rows' => array_map(fn($r) => [
                $r['id'], $r['serial_number'], $r['case_number'], $r['year'] ?? $r['case_year'], $r['case_title'],
                $r['petitioner_name'], $r['respondent_name'], $r['petitioner_bold'], $r['respondent_bold'],
                $r['referred_by_name'], $r['referred_by_phone'], $r['court_code'], $r['court_name'], $r['location'],
                $r['case_for'], $r['previous_hearing_date'], implode(', ', $r['previous_hearing_dates'] ?? []),
                $r['current_hearing_date'], $r['next_hearing_date'], $r['category'], $r['summary'], $r['outcome'],
                $r['bench_judge'], $r['case_status'], $r['pdf_url'], $r['pdf_storage_path'], $r['is_published'],
                $r['clerk_notes'], $r['created_at'],
            ], $d['rla_cases']),
        ],
        [
            'name' => 'Tracked Cases',
            'headers' => [
                'id', 'court_code', 'court_name', 'case_number', 'case_year', 'case_title',
                'petitioner_vs_respondent', 'next_hearing_date', 'bench_judge', 'case_status',
                'source_type', 'source_portal_url', 'clerk_notes', 'last_synced_at',
            ],
            'rows' => array_map(fn($r) => [
                $r['id'], $r['court_code'], $r['court_name'], $r['case_number'], $r['case_year'], $r['case_title'],
                $r['petitioner_vs_respondent'], $r['next_hearing_date'], $r['bench_judge'], $r['case_status'],
                $r['source_type'], $r['source_portal_url'], $r['clerk_notes'], $r['last_synced_at'],
            ], $d['tracked_cases']),
        ],
        [
            'name' => 'Inquiries',
            'headers' => ['id', 'full_name', 'phone', 'email', 'practice_area', 'message', 'status', 'internal_notes', 'created_at'],
            'rows' => array_map(fn($r) => [
                $r['id'], $r['full_name'], $r['phone'], $r['email'], $r['practice_area'],
                $r['message'], $r['status'], $r['internal_notes'], $r['created_at'],
            ], $d['inquiries']),
        ],
        [
            'name' => 'Legal Videos',
            'headers' => ['id', 'title', 'youtube_url', 'youtube_video_id', 'video_url', 'video_storage_path', 'category', 'description', 'is_published', 'created_at'],
            'rows' => array_map(fn($r) => [
                $r['id'], $r['title'], $r['youtube_url'], $r['youtube_video_id'], $r['video_url'],
                $r['video_storage_path'], $r['category'], $r['description'], $r['is_published'], $r['created_at'],
            ], $d['legal_videos']),
        ],
        [
            'name' => 'Deleted Cases',
            'headers' => ['id', 'source_table', 'source_record_id', 'serial_number', 'case_number', 'title', 'court_name', 'location', 'deleted_by_email', 'deleted_at', 'record_data'],
            'rows' => array_map(fn($r) => [
                $r['id'], $r['source_table'], $r['source_record_id'], $r['serial_number'], $r['case_number'],
                $r['title'], $r['court_name'], $r['location'], $r['deleted_by_email'], $r['deleted_at'],
                json_encode($r['record_data'] ?? [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            ], $d['deleted_records']),
        ],
        [
            'name' => 'Site Settings',
            'headers' => [
                'id', 'firm_name', 'tagline', 'phone', 'whatsapp_number', 'email', 'office_address',
                'office_hours', 'google_maps_embed_url', 'linkedin_url', 'facebook_url', 'x_url',
                'youtube_channel_url', 'instagram_url', 'tiktok_url', 'seo_default_title',
                'seo_default_description', 'verification_notice',
            ],
            'rows' => array_map(fn($r) => [
                $r['id'], $r['firm_name'], $r['tagline'], $r['phone'], $r['whatsapp_number'], $r['email'],
                $r['office_address'], $r['office_hours'], $r['google_maps_embed_url'], $r['linkedin_url'],
                $r['facebook_url'], $r['x_url'], $r['youtube_channel_url'], $r['instagram_url'] ?? '',
                $r['tiktok_url'] ?? '', $r['seo_default_title'], $r['seo_default_description'],
                $r['verification_notice'],
            ], $d['site_settings']),
        ],
    ];

    $tmpFile = tempnam(sys_get_temp_dir(), 'rla_xlsx_');
    $zip = new ZipArchive();
    if ($zip->open($tmpFile, ZipArchive::OVERWRITE) !== true) {
        throw new RuntimeException('Unable to build Excel archive.');
    }

    $overrideParts = [];
    $wbSheets = [];
    $wbRels = [];
    foreach ($sheets as $i => $s) {
        $n = $i + 1;
        $overrideParts[] = '<Override PartName="/xl/worksheets/sheet' . $n . '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
        $wbSheets[] = '<sheet name="' . xml_escape($s['name']) . '" sheetId="' . $n . '" r:id="rId' . $n . '"/>';
        $wbRels[] = '<Relationship Id="rId' . $n . '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' . $n . '.xml"/>';
        $zip->addFromString("xl/worksheets/sheet{$n}.xml", build_worksheet_xml($s['headers'], $s['rows']));
    }
    $styleRelId = count($sheets) + 1;

    $zip->addFromString('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        . '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        . '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        . '<Default Extension="xml" ContentType="application/xml"/>'
        . '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        . '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
        . implode('', $overrideParts) . '</Types>');

    $zip->addFromString('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        . '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        . '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
        . '</Relationships>');

    $zip->addFromString('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        . '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        . '<sheets>' . implode('', $wbSheets) . '</sheets></workbook>');

    $zip->addFromString('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        . '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        . implode('', $wbRels)
        . '<Relationship Id="rId' . $styleRelId . '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
        . '</Relationships>');

    $zip->addFromString('xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        . '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        . '<fonts count="2"><font><sz val="10"/><color rgb="FF0A1128"/><name val="Calibri"/></font><font><b/><sz val="10"/><color rgb="FFFAF9F6"/><name val="Calibri"/></font></fonts>'
        . '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0A1128"/><bgColor indexed="64"/></patternFill></fill></fills>'
        . '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFCBD5E1"/></left><right style="thin"><color rgb="FFCBD5E1"/></right><top style="thin"><color rgb="FFCBD5E1"/></top><bottom style="thin"><color rgb="FFCBD5E1"/></bottom><diagonal/></border></borders>'
        . '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
        . '<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs>'
        . '</styleSheet>');

    $zip->close();
    $binary = (string)file_get_contents($tmpFile);
    @unlink($tmpFile);
    return $binary;
}

function parse_xlsx_file(string $tmpPath): array
{
    if (!class_exists('ZipArchive')) {
        throw new RuntimeException('PHP ZipArchive extension is required to restore Excel (.xlsx) files.');
    }
    $zip = new ZipArchive();
    if ($zip->open($tmpPath) !== true) {
        throw new InvalidArgumentException('Invalid or corrupted Excel (.xlsx) file.');
    }

    // Zip Bomb protection: bound entry count and total uncompressed size
    if ($zip->numFiles > 64) {
        $zip->close();
        throw new InvalidArgumentException('Excel archive contains too many internal entries.');
    }
    $totalUncompressed = 0;
    for ($i = 0; $i < $zip->numFiles; $i++) {
        $stat = $zip->statIndex($i);
        if (is_array($stat)) {
            $totalUncompressed += (int)($stat['size'] ?? 0);
            if ($totalUncompressed > 25 * 1024 * 1024) {
                $zip->close();
                throw new InvalidArgumentException('Excel backup exceeds the maximum allowed uncompressed size.');
            }
        }
    }

    $sharedStrings = [];
    $ssXml = $zip->getFromName('xl/sharedStrings.xml');
    if (is_string($ssXml) && $ssXml !== '') {
        $ss = safe_load_xml_string($ssXml);
        if ($ss) {
            foreach ($ss->si as $si) {
                $txt = '';
                if (isset($si->t)) {
                    $txt = (string)$si->t;
                } elseif (isset($si->r)) {
                    foreach ($si->r as $r) {
                        $txt .= (string)$r->t;
                    }
                }
                $sharedStrings[] = $txt;
            }
        }
    }

    $relsXml = $zip->getFromName('xl/_rels/workbook.xml.rels');
    $wbXml = $zip->getFromName('xl/workbook.xml');
    if (!is_string($relsXml) || !is_string($wbXml)) {
        $zip->close();
        throw new InvalidArgumentException('Invalid Excel workbook structure.');
    }

    $relMap = [];
    $rels = safe_load_xml_string($relsXml);
    if ($rels) {
        foreach ($rels->Relationship as $rel) {
            $id = (string)$rel['Id'];
            $target = ltrim((string)$rel['Target'], '/');
            if (str_contains($target, '..')) {
                continue;
            }
            if (!str_starts_with($target, 'xl/')) {
                $target = 'xl/' . ltrim($target, './');
            }
            $relMap[$id] = $target;
        }
    }

    $wb = safe_load_xml_string($wbXml);
    $sheets = [];
    if ($wb && isset($wb->sheets->sheet)) {
        foreach ($wb->sheets->sheet as $sh) {
            $name = (string)$sh['name'];
            $attrs = $sh->attributes('http://schemas.openxmlformats.org/officeDocument/2006/relationships');
            $rId = (string)($attrs['id'] ?? $sh['id'] ?? '');
            $sheetPath = $relMap[$rId] ?? '';
            $sheetXml = $sheetPath !== '' ? $zip->getFromName($sheetPath) : false;
            if (!is_string($sheetXml)) continue;

            $sx = safe_load_xml_string($sheetXml);
            if (!$sx || !isset($sx->sheetData->row)) continue;

            $matrix = [];
            foreach ($sx->sheetData->row as $rowEl) {
                $vals = [];
                $fallbackIdx = 0;
                foreach ($rowEl->c as $c) {
                    $ref = (string)$c['r'];
                    $ci = preg_match('/^([A-Z]+)/i', $ref, $m) ? col_letter_to_index(strtoupper($m[1])) : $fallbackIdx;
                    $fallbackIdx = $ci + 1;
                    $t = (string)$c['t'];
                    $v = '';
                    if ($t === 's') {
                        $idx = (int)$c->v;
                        $v = $sharedStrings[$idx] ?? '';
                    } elseif ($t === 'inlineStr') {
                        $v = (string)($c->is->t ?? '');
                    } elseif ($t === 'b') {
                        $v = trim((string)$c->v) === '1' ? 'true' : 'false';
                    } else {
                        $v = (string)$c->v;
                    }
                    $vals[$ci] = $v;
                }
                if (count($vals) > 0) {
                    $matrix[] = $vals;
                }
            }

            if (count($matrix) === 0) continue;
            $headers = $matrix[0];
            $records = [];
            for ($r = 1; $r < count($matrix); $r++) {
                $rec = [];
                $hasAny = false;
                foreach ($headers as $ci => $h) {
                    $hk = trim((string)$h);
                    if ($hk === '') continue;
                    $val = trim((string)($matrix[$r][$ci] ?? ''));
                    if ($val !== '') $hasAny = true;
                    $rec[$hk] = $val;
                }
                if ($hasAny) $records[] = $rec;
            }
            $sheets[strtolower(trim($name))] = $records;
        }
    }

    $zip->close();
    return $sheets;
}

function parse_uploaded_backup(array $file): array
{
    if ((int)($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        throw new InvalidArgumentException('Backup file upload failed.');
    }
    $size = (int)($file['size'] ?? 0);
    if ($size <= 0 || $size > 4 * 1024 * 1024) {
        throw new InvalidArgumentException('Backup file must be non-empty and under 4 MB.');
    }

    $name = (string)($file['name'] ?? '');
    $lower = strtolower(trim($name));
    $tmpPath = (string)($file['tmp_name'] ?? '');
    if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
        throw new InvalidArgumentException('Invalid uploaded backup file.');
    }

    $raw = [
        'rla_cases' => [],
        'tracked_cases' => [],
        'inquiries' => [],
        'legal_videos' => [],
        'deleted_records' => [],
        'site_settings' => [],
    ];
    $exportedAt = null;

    if (str_ends_with($lower, '.json')) {
        $decoded = json_decode((string)file_get_contents($tmpPath), true);
        if (!is_array($decoded)) {
            throw new InvalidArgumentException('Invalid JSON backup file.');
        }
        $src = is_array($decoded['data'] ?? null) ? $decoded['data'] : $decoded;
        $exportedAt = isset($decoded['exportedAt']) && is_string($decoded['exportedAt']) ? $decoded['exportedAt'] : null;
        foreach (array_keys($raw) as $tbl) {
            if (is_array($src[$tbl] ?? null)) {
                $raw[$tbl] = array_values(array_filter($src[$tbl], 'is_array'));
            }
        }
        $fmt = 'json';
    } elseif (str_ends_with($lower, '.xlsx')) {
        // Verify PK zip magic signature before handing to ZipArchive
        $fh = @fopen($tmpPath, 'rb');
        $sig = $fh ? (string)fread($fh, 4) : '';
        if ($fh) fclose($fh);
        if ($sig !== "PK\x03\x04") {
            throw new InvalidArgumentException('File failed Excel (.xlsx) binary signature verification.');
        }
        $sheets = parse_xlsx_file($tmpPath);
        $raw['rla_cases'] = $sheets['rla cases'] ?? ($sheets['rla_cases'] ?? []);
        $raw['tracked_cases'] = $sheets['tracked cases'] ?? ($sheets['tracked_cases'] ?? []);
        $raw['inquiries'] = $sheets['inquiries'] ?? [];
        $raw['legal_videos'] = $sheets['legal videos'] ?? ($sheets['legal_videos'] ?? []);
        $raw['deleted_records'] = $sheets['deleted cases'] ?? ($sheets['deleted_records'] ?? []);
        $raw['site_settings'] = $sheets['site settings'] ?? ($sheets['site_settings'] ?? []);
        $fmt = 'excel';
    } else {
        throw new InvalidArgumentException('Please upload a valid .json or .xlsx backup file exported from Counsel Portal.');
    }

    $counts = [
        'rlaCases' => count($raw['rla_cases']),
        'trackedCases' => count($raw['tracked_cases']),
        'inquiries' => count($raw['inquiries']),
        'legalVideos' => count($raw['legal_videos']),
        'deletedRecords' => count($raw['deleted_records']),
        'siteSettings' => count($raw['site_settings']),
    ];

    return [
        'fileName' => $name,
        'format' => $fmt,
        'exportedAt' => $exportedAt,
        'counts' => $counts,
        'totalRecords' => array_sum($counts),
        'raw' => $raw,
    ];
}

try {
    $pdo = get_db();

    if ($method === 'GET') {
        $expRate = check_rate_limit('backup-export:' . $admin['user_id'], 10, 900, true);
        if (!$expRate['allowed']) {
            apply_api_headers(false);
            header('Retry-After: ' . (int)$expRate['retryAfterSeconds']);
            json_error('Too many backup exports requested. Please wait a few minutes.', 429);
        }

        $backup = collect_backup_payload($pdo, $admin['email']);
        $stamp = gmdate('Y-m-d');
        log_security_event('backup_exported', 'admin', $admin['user_id'], $admin['email'], ['format' => $format]);

        if ($format === 'excel') {
            $xlsxBinary = build_xlsx_file($backup);
            if (function_exists('header_remove')) @header_remove('X-Powered-By');
            header('X-Content-Type-Options: nosniff');
            header('X-Frame-Options: DENY');
            if (is_https_request()) {
                header('Strict-Transport-Security: max-age=31536000; includeSubDomains; preload');
            }
            header('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            header('Content-Disposition: attachment; filename="rla-backup-' . $stamp . '.xlsx"');
            header('Cache-Control: no-store, no-cache, must-revalidate');
            header('Content-Length: ' . strlen($xlsxBinary));
            echo $xlsxBinary;
            exit;
        }

        if ($format === 'json') {
            apply_api_headers(false);
            if (!empty($_GET['download'])) {
                header('Content-Disposition: attachment; filename="rla-backup-' . $stamp . '.json"');
            }
            echo json_encode($backup, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            exit;
        }

        apply_api_headers(false);
        json_error('Unsupported backup format. Use json or excel.', 400);
    }

    if ($method === 'POST') {
        apply_api_headers(false);
        $restRate = check_rate_limit('backup-restore:' . $admin['user_id'], 10, 900, true);
        if (!$restRate['allowed']) {
            header('Retry-After: ' . (int)$restRate['retryAfterSeconds']);
            json_error('Too many backup upload attempts. Please wait a few minutes.', 429);
        }
        $file = $_FILES['file'] ?? null;
        $mode = strtolower(trim((string)($_POST['mode'] ?? 'preview')));
        if (!is_array($file)) {
            json_error('Please attach a .json or .xlsx backup file.', 400);
        }

        $parsed = parse_uploaded_backup($file);
        if ($mode !== 'restore') {
            json_response([
                'success' => true,
                'fileName' => $parsed['fileName'],
                'format' => $parsed['format'],
                'exportedAt' => $parsed['exportedAt'],
                'counts' => $parsed['counts'],
                'totalRecords' => $parsed['totalRecords'],
            ]);
        }

        $restored = [
            'rlaCases' => 0,
            'trackedCases' => 0,
            'inquiries' => 0,
            'legalVideos' => 0,
            'deletedRecords' => 0,
            'siteSettings' => 0,
        ];
        $warnings = [];
        $catalog = get_courts_catalog();

        $pdo->beginTransaction();
        try {
            // 1. RLA Cases
            $rlaStmt = $pdo->prepare(
                "INSERT INTO rla_cases
                 (id, court_code, court_name, case_number, case_year, year, case_title,
                  petitioner_name, respondent_name, petitioner_bold, respondent_bold,
                  petitioner_vs_respondent, referred_by_name, referred_by_phone, location,
                  previous_hearing_date, previous_hearing_dates, current_hearing_date, next_hearing_date,
                  case_for, category, summary, outcome, pdf_url, pdf_storage_path, is_published,
                  bench_judge, case_status, source_type, clerk_notes, created_by, updated_by)
                 VALUES
                 (:id, :cc, :cn, :num, :cy, :yr, :ct, :pn, :rn, :pb, :rb, :pvr, :refn, :refp, :loc,
                  :pd, :pds, :cd, :nd, :cf, :cat, :sum, :out, :purl, :ppath, :pub,
                  :bj, :cs, 'manual', :notes, :cb, :ub)
                 ON DUPLICATE KEY UPDATE
                  court_code = VALUES(court_code), court_name = VALUES(court_name), case_number = VALUES(case_number),
                  case_year = VALUES(case_year), year = VALUES(year), case_title = VALUES(case_title),
                  petitioner_name = VALUES(petitioner_name), respondent_name = VALUES(respondent_name),
                  petitioner_bold = VALUES(petitioner_bold), respondent_bold = VALUES(respondent_bold),
                  referred_by_name = VALUES(referred_by_name), referred_by_phone = VALUES(referred_by_phone),
                  location = VALUES(location), previous_hearing_date = VALUES(previous_hearing_date),
                  previous_hearing_dates = VALUES(previous_hearing_dates), current_hearing_date = VALUES(current_hearing_date),
                  next_hearing_date = VALUES(next_hearing_date), case_for = VALUES(case_for),
                  category = VALUES(category), summary = VALUES(summary), outcome = VALUES(outcome),
                  is_published = VALUES(is_published), updated_by = VALUES(updated_by)"
            );
            foreach ($parsed['raw']['rla_cases'] as $row) {
                $id = is_valid_uuid($row['id'] ?? null) ? trim((string)$row['id']) : generate_uuid_v4();
                $courtName = sanitize_nullable(isset($row['court_name']) ? (string)$row['court_name'] : null, 160);
                $cc = get_court_code_by_name($courtName);
                if ($cc === null && isset($row['court_code']) && isset($catalog[(string)$row['court_code']])) {
                    $cc = (string)$row['court_code'];
                }
                $prevDates = normalize_previous_hearing_dates($row['previous_hearing_dates'] ?? null, isset($row['previous_hearing_date']) ? (string)$row['previous_hearing_date'] : null);
                $caseFor = isset($row['case_for']) && in_array((string)$row['case_for'], get_case_for_options(), true) ? (string)$row['case_for'] : null;
                $yr = sanitize_nullable(isset($row['year']) ? (string)$row['year'] : (isset($row['case_year']) ? (string)$row['case_year'] : null), 10);

                $rlaStmt->execute([
                    ':id' => $id,
                    ':cc' => $cc,
                    ':cn' => $courtName,
                    ':num' => sanitize_nullable(isset($row['case_number']) ? (string)$row['case_number'] : null, 120),
                    ':cy' => $yr,
                    ':yr' => $yr,
                    ':ct' => sanitize_text((string)($row['case_title'] ?? ''), 300),
                    ':pn' => sanitize_nullable(isset($row['petitioner_name']) ? (string)$row['petitioner_name'] : null, 150),
                    ':rn' => sanitize_nullable(isset($row['respondent_name']) ? (string)$row['respondent_name'] : null, 150),
                    ':pb' => filter_var($row['petitioner_bold'] ?? false, FILTER_VALIDATE_BOOLEAN) ? 1 : 0,
                    ':rb' => filter_var($row['respondent_bold'] ?? false, FILTER_VALIDATE_BOOLEAN) ? 1 : 0,
                    ':pvr' => sanitize_nullable(isset($row['petitioner_vs_respondent']) ? (string)$row['petitioner_vs_respondent'] : (isset($row['case_title']) ? (string)$row['case_title'] : null), 320),
                    ':refn' => sanitize_nullable(isset($row['referred_by_name']) ? (string)$row['referred_by_name'] : null, 160),
                    ':refp' => sanitize_nullable(isset($row['referred_by_phone']) ? (string)$row['referred_by_phone'] : null, 40),
                    ':loc' => sanitize_nullable(isset($row['location']) ? (string)$row['location'] : null, 200),
                    ':pd' => get_latest_previous_date($prevDates),
                    ':pds' => json_encode($prevDates, JSON_UNESCAPED_SLASHES),
                    ':cd' => normalize_iso_date(isset($row['current_hearing_date']) ? (string)$row['current_hearing_date'] : null),
                    ':nd' => normalize_iso_date(isset($row['next_hearing_date']) ? (string)$row['next_hearing_date'] : null),
                    ':cf' => $caseFor,
                    ':cat' => sanitize_nullable(isset($row['category']) ? (string)$row['category'] : null, 120),
                    ':sum' => sanitize_nullable(isset($row['summary']) ? (string)$row['summary'] : null, 4000),
                    ':out' => sanitize_nullable(isset($row['outcome']) ? (string)$row['outcome'] : null, 500),
                    ':purl' => sanitize_backup_url(isset($row['pdf_url']) ? (string)$row['pdf_url'] : null, 1000),
                    ':ppath' => sanitize_backup_storage_path(isset($row['pdf_storage_path']) ? (string)$row['pdf_storage_path'] : null),
                    ':pub' => !isset($row['is_published']) || filter_var($row['is_published'], FILTER_VALIDATE_BOOLEAN) ? 1 : 0,
                    ':bj' => sanitize_nullable(isset($row['bench_judge']) ? (string)$row['bench_judge'] : null, 200),
                    ':cs' => sanitize_nullable(isset($row['case_status']) ? (string)$row['case_status'] : null, 200),
                    ':notes' => sanitize_nullable(isset($row['clerk_notes']) ? (string)$row['clerk_notes'] : null, 2000),
                    ':cb' => $admin['user_id'],
                    ':ub' => $admin['user_id'],
                ]);
                $restored['rlaCases']++;
            }

            // 2. Tracked Cases
            $tcStmt = $pdo->prepare(
                'INSERT INTO tracked_cases
                 (id, court_code, court_name, case_number, case_year, case_title, petitioner_vs_respondent,
                  next_hearing_date, bench_judge, case_status, source_type, source_portal_url, clerk_notes, last_synced_at, updated_by)
                 VALUES
                 (:id, :cc, :cn, :num, :yr, :ct, :pvr, :nhd, :bj, :cs, :st, :spu, :notes, :synced, :uid)
                 ON DUPLICATE KEY UPDATE
                  court_name = VALUES(court_name), case_title = VALUES(case_title),
                  petitioner_vs_respondent = VALUES(petitioner_vs_respondent), next_hearing_date = VALUES(next_hearing_date),
                  bench_judge = VALUES(bench_judge), case_status = VALUES(case_status),
                  source_portal_url = VALUES(source_portal_url), clerk_notes = VALUES(clerk_notes),
                  updated_by = VALUES(updated_by)'
            );
            foreach ($parsed['raw']['tracked_cases'] as $row) {
                $cc = isset($row['court_code']) && isset($catalog[(string)$row['court_code']]) ? (string)$row['court_code'] : 'LHC';
                $num = sanitize_text((string)($row['case_number'] ?? ''), 80);
                $yr = trim((string)($row['case_year'] ?? ''));
                if ($num === '' || !preg_match('/^\d{4}$/', $yr)) continue;
                $tcStmt->execute([
                    ':id' => is_valid_uuid($row['id'] ?? null) ? trim((string)$row['id']) : generate_uuid_v4(),
                    ':cc' => $cc,
                    ':cn' => sanitize_text((string)($row['court_name'] ?? $catalog[$cc]['name']), 160),
                    ':num' => $num,
                    ':yr' => $yr,
                    ':ct' => sanitize_nullable(isset($row['case_title']) ? (string)$row['case_title'] : null, 300),
                    ':pvr' => sanitize_nullable(isset($row['petitioner_vs_respondent']) ? (string)$row['petitioner_vs_respondent'] : null, 320),
                    ':nhd' => sanitize_nullable(isset($row['next_hearing_date']) ? (string)$row['next_hearing_date'] : null, 100),
                    ':bj' => sanitize_nullable(isset($row['bench_judge']) ? (string)$row['bench_judge'] : null, 200),
                    ':cs' => sanitize_nullable(isset($row['case_status']) ? (string)$row['case_status'] : null, 200),
                    ':st' => ($row['source_type'] ?? '') === 'court_portal' ? 'court_portal' : 'manual',
                    ':spu' => sanitize_backup_url(isset($row['source_portal_url']) ? (string)$row['source_portal_url'] : null, 500),
                    ':notes' => sanitize_nullable(isset($row['clerk_notes']) ? (string)$row['clerk_notes'] : null, 2000),
                    ':synced' => gmdate('Y-m-d H:i:s'),
                    ':uid' => $admin['user_id'],
                ]);
                $restored['trackedCases']++;
            }

            // 3. Inquiries
            $inqStmt = $pdo->prepare(
                'INSERT INTO inquiries (id, full_name, phone, email, practice_area, message, status, internal_notes, reviewed_by)
                 VALUES (:id, :fn, :ph, :em, :pa, :msg, :st, :notes, :uid)
                 ON DUPLICATE KEY UPDATE
                  full_name = VALUES(full_name), phone = VALUES(phone), email = VALUES(email),
                  practice_area = VALUES(practice_area), message = VALUES(message),
                  status = VALUES(status), internal_notes = VALUES(internal_notes)'
            );
            foreach ($parsed['raw']['inquiries'] as $row) {
                $fn = sanitize_text((string)($row['full_name'] ?? ''), 160);
                $ph = sanitize_text((string)($row['phone'] ?? ''), 40);
                $msg = sanitize_text((string)($row['message'] ?? ''), 5000);
                if ($fn === '' || $ph === '' || $msg === '') continue;
                $st = in_array((string)($row['status'] ?? ''), ['pending', 'contacted', 'closed'], true) ? (string)$row['status'] : 'pending';
                $inqStmt->execute([
                    ':id' => is_valid_uuid($row['id'] ?? null) ? trim((string)$row['id']) : generate_uuid_v4(),
                    ':fn' => $fn,
                    ':ph' => $ph,
                    ':em' => sanitize_nullable(isset($row['email']) ? (string)$row['email'] : null, 254),
                    ':pa' => sanitize_nullable(isset($row['practice_area']) ? (string)$row['practice_area'] : null, 120),
                    ':msg' => $msg,
                    ':st' => $st,
                    ':notes' => sanitize_nullable(isset($row['internal_notes']) ? (string)$row['internal_notes'] : null, 3000),
                    ':uid' => $admin['user_id'],
                ]);
                $restored['inquiries']++;
            }

            // 4. Legal Videos
            $vidStmt = $pdo->prepare(
                'INSERT INTO legal_videos (id, title, youtube_url, youtube_video_id, video_url, video_storage_path, category, description, is_published, created_by)
                 VALUES (:id, :title, :yt, :ytid, :vurl, :vpath, :cat, :descr, :pub, :uid)
                 ON DUPLICATE KEY UPDATE
                  title = VALUES(title), youtube_url = VALUES(youtube_url), youtube_video_id = VALUES(youtube_video_id),
                  video_url = VALUES(video_url), video_storage_path = VALUES(video_storage_path),
                  category = VALUES(category), description = VALUES(description), is_published = VALUES(is_published)'
            );
            foreach ($parsed['raw']['legal_videos'] as $row) {
                $ytUrl = sanitize_nullable(isset($row['youtube_url']) ? (string)$row['youtube_url'] : null, 500);
                $ytId = sanitize_nullable(isset($row['youtube_video_id']) ? (string)$row['youtube_video_id'] : null, 20) ?? extract_youtube_id($ytUrl);
                $vidStmt->execute([
                    ':id' => is_valid_uuid($row['id'] ?? null) ? trim((string)$row['id']) : generate_uuid_v4(),
                    ':title' => sanitize_text((string)($row['title'] ?? ''), 240),
                    ':yt' => $ytUrl,
                    ':ytid' => $ytId,
                    ':vurl' => sanitize_backup_url(isset($row['video_url']) ? (string)$row['video_url'] : null, 1000),
                    ':vpath' => sanitize_backup_storage_path(isset($row['video_storage_path']) ? (string)$row['video_storage_path'] : null),
                    ':cat' => sanitize_nullable(isset($row['category']) ? (string)$row['category'] : null, 120),
                    ':descr' => sanitize_nullable(isset($row['description']) ? (string)$row['description'] : null, 3000),
                    ':pub' => !isset($row['is_published']) || filter_var($row['is_published'], FILTER_VALIDATE_BOOLEAN) ? 1 : 0,
                    ':uid' => $admin['user_id'],
                ]);
                $restored['legalVideos']++;
            }

            // 5. Site Settings
            $existingSettingsCols = [];
            try {
                $colList = $pdo->query('SHOW COLUMNS FROM `site_settings`')->fetchAll(PDO::FETCH_COLUMN);
                $existingSettingsCols = array_flip(array_map('strtolower', array_map('strval', $colList)));
            } catch (Throwable) {
                $existingSettingsCols = [];
            }
            $hasExtendedSocial = isset($existingSettingsCols['instagram_url'], $existingSettingsCols['tiktok_url']);

            foreach ($parsed['raw']['site_settings'] as $row) {
                if ($hasExtendedSocial) {
                    $sStmt = $pdo->prepare(
                        "INSERT INTO site_settings
                         (id, firm_name, tagline, phone, whatsapp_number, email, office_address, office_hours,
                          google_maps_embed_url, linkedin_url, facebook_url, x_url, youtube_channel_url,
                          instagram_url, tiktok_url,
                          seo_default_title, seo_default_description, verification_notice, updated_by)
                         VALUES
                         ('default', :fn, :tag, :ph, :wa, :em, :addr, :hrs, :maps, :li, :fb, :x, :yt, :ig, :tt, :st, :sd, :vn, :uid)
                         ON DUPLICATE KEY UPDATE
                          firm_name = VALUES(firm_name), tagline = VALUES(tagline), phone = VALUES(phone),
                          whatsapp_number = VALUES(whatsapp_number), email = VALUES(email),
                          office_address = VALUES(office_address), office_hours = VALUES(office_hours),
                          google_maps_embed_url = VALUES(google_maps_embed_url), linkedin_url = VALUES(linkedin_url),
                          facebook_url = VALUES(facebook_url), x_url = VALUES(x_url),
                          youtube_channel_url = VALUES(youtube_channel_url),
                          instagram_url = VALUES(instagram_url), tiktok_url = VALUES(tiktok_url),
                          seo_default_title = VALUES(seo_default_title),
                          seo_default_description = VALUES(seo_default_description),
                          verification_notice = VALUES(verification_notice), updated_by = VALUES(updated_by)"
                    );
                    $sStmt->execute([
                        ':fn' => sanitize_text((string)($row['firm_name'] ?? 'Rehmat Law Associates'), 160),
                        ':tag' => sanitize_text((string)($row['tagline'] ?? ''), 300),
                        ':ph' => sanitize_text((string)($row['phone'] ?? ''), 40),
                        ':wa' => sanitize_text((string)($row['whatsapp_number'] ?? ''), 30),
                        ':em' => sanitize_text((string)($row['email'] ?? ''), 254),
                        ':addr' => sanitize_text((string)($row['office_address'] ?? ''), 400),
                        ':hrs' => sanitize_text((string)($row['office_hours'] ?? ''), 160),
                        ':maps' => is_safe_google_maps_embed_url(isset($row['google_maps_embed_url']) ? (string)$row['google_maps_embed_url'] : null)
                            ? substr(trim((string)$row['google_maps_embed_url']), 0, 1000) : '',
                        ':li' => is_safe_url(isset($row['linkedin_url']) ? (string)$row['linkedin_url'] : null) ? substr(trim((string)$row['linkedin_url']), 0, 500) : '',
                        ':fb' => is_safe_url(isset($row['facebook_url']) ? (string)$row['facebook_url'] : null) ? substr(trim((string)$row['facebook_url']), 0, 500) : '',
                        ':x' => is_safe_url(isset($row['x_url']) ? (string)$row['x_url'] : null) ? substr(trim((string)$row['x_url']), 0, 500) : '',
                        ':yt' => is_safe_url(isset($row['youtube_channel_url']) ? (string)$row['youtube_channel_url'] : null) ? substr(trim((string)$row['youtube_channel_url']), 0, 500) : '',
                        ':ig' => is_safe_url(isset($row['instagram_url']) ? (string)$row['instagram_url'] : null) ? substr(trim((string)$row['instagram_url']), 0, 500) : '',
                        ':tt' => is_safe_url(isset($row['tiktok_url']) ? (string)$row['tiktok_url'] : null) ? substr(trim((string)$row['tiktok_url']), 0, 500) : '',
                        ':st' => sanitize_text((string)($row['seo_default_title'] ?? ''), 200),
                        ':sd' => sanitize_text((string)($row['seo_default_description'] ?? ''), 400),
                        ':vn' => sanitize_text((string)($row['verification_notice'] ?? ''), 500),
                        ':uid' => $admin['user_id'],
                    ]);
                } else {
                    $sStmt = $pdo->prepare(
                        "INSERT INTO site_settings
                         (id, firm_name, tagline, phone, whatsapp_number, email, office_address, office_hours,
                          google_maps_embed_url, linkedin_url, facebook_url, x_url, youtube_channel_url,
                          seo_default_title, seo_default_description, verification_notice, updated_by)
                         VALUES
                         ('default', :fn, :tag, :ph, :wa, :em, :addr, :hrs, :maps, :li, :fb, :x, :yt, :st, :sd, :vn, :uid)
                         ON DUPLICATE KEY UPDATE
                          firm_name = VALUES(firm_name), tagline = VALUES(tagline), phone = VALUES(phone),
                          whatsapp_number = VALUES(whatsapp_number), email = VALUES(email),
                          office_address = VALUES(office_address), office_hours = VALUES(office_hours),
                          google_maps_embed_url = VALUES(google_maps_embed_url), linkedin_url = VALUES(linkedin_url),
                          facebook_url = VALUES(facebook_url), x_url = VALUES(x_url),
                          youtube_channel_url = VALUES(youtube_channel_url), seo_default_title = VALUES(seo_default_title),
                          seo_default_description = VALUES(seo_default_description),
                          verification_notice = VALUES(verification_notice), updated_by = VALUES(updated_by)"
                    );
                    $sStmt->execute([
                        ':fn' => sanitize_text((string)($row['firm_name'] ?? 'Rehmat Law Associates'), 160),
                        ':tag' => sanitize_text((string)($row['tagline'] ?? ''), 300),
                        ':ph' => sanitize_text((string)($row['phone'] ?? ''), 40),
                        ':wa' => sanitize_text((string)($row['whatsapp_number'] ?? ''), 30),
                        ':em' => sanitize_text((string)($row['email'] ?? ''), 254),
                        ':addr' => sanitize_text((string)($row['office_address'] ?? ''), 400),
                        ':hrs' => sanitize_text((string)($row['office_hours'] ?? ''), 160),
                        ':maps' => is_safe_google_maps_embed_url(isset($row['google_maps_embed_url']) ? (string)$row['google_maps_embed_url'] : null)
                            ? substr(trim((string)$row['google_maps_embed_url']), 0, 1000) : '',
                        ':li' => is_safe_url(isset($row['linkedin_url']) ? (string)$row['linkedin_url'] : null) ? substr(trim((string)$row['linkedin_url']), 0, 500) : '',
                        ':fb' => is_safe_url(isset($row['facebook_url']) ? (string)$row['facebook_url'] : null) ? substr(trim((string)$row['facebook_url']), 0, 500) : '',
                        ':x' => is_safe_url(isset($row['x_url']) ? (string)$row['x_url'] : null) ? substr(trim((string)$row['x_url']), 0, 500) : '',
                        ':yt' => is_safe_url(isset($row['youtube_channel_url']) ? (string)$row['youtube_channel_url'] : null) ? substr(trim((string)$row['youtube_channel_url']), 0, 500) : '',
                        ':st' => sanitize_text((string)($row['seo_default_title'] ?? ''), 200),
                        ':sd' => sanitize_text((string)($row['seo_default_description'] ?? ''), 400),
                        ':vn' => sanitize_text((string)($row['verification_notice'] ?? ''), 500),
                        ':uid' => $admin['user_id'],
                    ]);
                }
                $restored['siteSettings']++;
                break;
            }

            $pdo->commit();
        } catch (Throwable $txErr) {
            $pdo->rollBack();
            throw $txErr;
        }

        log_security_event('backup_restored', 'admin', $admin['user_id'], $admin['email'], [
            'format' => $parsed['format'],
            'totalRestored' => array_sum($restored),
        ]);

        json_response([
            'success' => true,
            'restored' => $restored,
            'totalRestored' => array_sum($restored),
            'warnings' => $warnings,
        ]);
    }

    apply_api_headers(false);
    json_error('Method not allowed.', 405);
} catch (InvalidArgumentException $e) {
    apply_api_headers(false);
    json_error($e->getMessage(), 400);
} catch (Throwable $e) {
    apply_api_headers(false);
    error_log('[RLA API backup.php] ' . $e->getMessage());
    json_error('Unable to process backup request.', 500);
}
