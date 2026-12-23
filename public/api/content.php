<?php
declare(strict_types=1);

/**
 * ============================================================================
 * REHMAT LAW ASSOCIATES — CONTENT, VIDEOS, GALLERY & SETTINGS API (/api/content.php)
 * ============================================================================
 * Public GET:
 *   ?resource=bootstrap        -> Combined { settings, overrides, latestVideos }
 *   ?resource=settings         -> Site settings ('default')
 *   ?resource=videos           -> Published legal videos (?search=&category=&page=&pageSize=)
 *   ?resource=gallery          -> Published gallery photographs
 *   ?resource=societies        -> Published cooperative societies directory (?search=&city=)
 *   ?resource=overrides        -> Published live inline content overrides
 *
 * Admin (Counsel Portal JWT required):
 *   GET  ?resource=videos&scope=admin
 *   POST/PUT ?resource=videos  -> Create / update legal video
 *   DELETE   ?resource=videos  -> Password-verified archive & delete video
 *   PUT/POST ?resource=settings -> Update firm configuration & SEO defaults
 *   POST/PUT/DELETE ?resource=gallery -> Manage gallery items
 *   GET/POST/PUT/DELETE ?resource=societies -> Manage cooperative societies (+ ?action=bulk)
 *
 * DevOps Live Website Editor (Member JWT required):
 *   POST   ?resource=overrides -> Save / upsert content override
 *   DELETE ?resource=overrides -> Reset single block or full page (?action=reset-page)
 * ============================================================================
 */

require_once __DIR__ . '/config.php';

$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
$resource = strtolower(trim((string)($_GET['resource'] ?? 'bootstrap')));
$scope = strtolower(trim((string)($_GET['scope'] ?? 'public')));
$action = strtolower(trim((string)($_GET['action'] ?? '')));

apply_api_headers($method === 'GET' && $scope === 'public');

function format_video_row(array $row): array
{
    return [
        'id' => (string)$row['id'],
        'title' => (string)($row['title'] ?? ''),
        'youtube_url' => $row['youtube_url'] !== null ? (string)$row['youtube_url'] : null,
        'youtube_video_id' => $row['youtube_video_id'] !== null ? (string)$row['youtube_video_id'] : null,
        'video_url' => $row['video_url'] !== null ? (string)$row['video_url'] : null,
        'video_storage_path' => $row['video_storage_path'] !== null ? (string)$row['video_storage_path'] : null,
        'category' => $row['category'] !== null ? (string)$row['category'] : null,
        'description' => $row['description'] !== null ? (string)$row['description'] : null,
        'is_published' => (bool)$row['is_published'],
        'created_by' => $row['created_by'] !== null ? (string)$row['created_by'] : null,
        'created_at' => to_iso_timestamp($row['created_at'] ?? null),
        'updated_at' => to_iso_timestamp($row['updated_at'] ?? null),
    ];
}

function format_settings_row(?array $row): ?array
{
    if (!$row) return null;
    return [
        'id' => (string)$row['id'],
        'firm_name' => (string)$row['firm_name'],
        'tagline' => (string)$row['tagline'],
        'phone' => (string)$row['phone'],
        'whatsapp_number' => (string)$row['whatsapp_number'],
        'email' => (string)$row['email'],
        'office_address' => (string)$row['office_address'],
        'office_hours' => (string)$row['office_hours'],
        'google_maps_embed_url' => (string)$row['google_maps_embed_url'],
        'linkedin_url' => (string)($row['linkedin_url'] ?? ''),
        'facebook_url' => (string)($row['facebook_url'] ?? ''),
        'x_url' => (string)($row['x_url'] ?? ''),
        'youtube_channel_url' => (string)($row['youtube_channel_url'] ?? ''),
        'instagram_url' => (string)($row['instagram_url'] ?? ''),
        'tiktok_url' => (string)($row['tiktok_url'] ?? ''),
        'seo_default_title' => (string)$row['seo_default_title'],
        'seo_default_description' => (string)$row['seo_default_description'],
        'verification_notice' => (string)$row['verification_notice'],
        'updated_by' => $row['updated_by'] !== null ? (string)$row['updated_by'] : null,
        'created_at' => to_iso_timestamp($row['created_at'] ?? null),
        'updated_at' => to_iso_timestamp($row['updated_at'] ?? null),
    ];
}

function format_override_row(array $row): array
{
    return [
        'id' => (string)$row['id'],
        'page_path' => (string)$row['page_path'],
        'block_key' => (string)$row['block_key'],
        'tag_name' => (string)$row['tag_name'],
        'original_text' => (string)$row['original_text'],
        'edited_text' => (string)$row['edited_text'],
        'updated_by' => $row['updated_by'] !== null ? (string)$row['updated_by'] : null,
        'created_at' => to_iso_timestamp($row['created_at'] ?? null),
        'updated_at' => to_iso_timestamp($row['updated_at'] ?? null),
    ];
}

function format_gallery_row(array $row): array
{
    return [
        'id' => (string)$row['id'],
        'title' => (string)$row['title'],
        'subtitle' => (string)$row['subtitle'],
        'category' => (string)$row['category'],
        'src' => (string)$row['src'],
        'objectPosition' => (string)($row['object_position'] ?? '50% 25%'),
        'objectFit' => (string)($row['object_fit'] ?? 'cover'),
        'aspect' => (string)($row['aspect'] ?? 'landscape'),
        'sortOrder' => (int)($row['sort_order'] ?? 0),
        'isPublished' => (bool)($row['is_published'] ?? true),
    ];
}

function normalize_society_status(string $raw): string
{
    $clean = strtolower(trim($raw));
    if ($clean === 'liquidated') return 'Liquidated';
    if (str_contains($clean, 'under liquidation') || str_contains($clean, 'liquidation')) {
        return 'Under Liquidation';
    }
    if (str_contains($clean, 'non-functional') || str_contains($clean, 'dormant')) {
        return 'Non-Functional/Dormant';
    }
    return 'Functional';
}

function format_society_row(array $row): array
{
    return [
        'id' => (string)$row['id'],
        'serial_number' => (int)($row['serial_number'] ?? 0),
        'name' => (string)($row['name'] ?? ''),
        'registration_no' => (string)($row['registration_no'] ?? ''),
        'division' => (string)($row['division'] ?? ''),
        'district' => (string)($row['district'] ?? ($row['city'] ?? '')),
        'tehsil' => (string)($row['tehsil'] ?? ($row['sector_area'] ?? '')),
        'address' => (string)($row['address'] ?? ''),
        'society_status' => normalize_society_status((string)($row['society_status'] ?? 'Functional')),
        'notes' => $row['notes'] !== null ? (string)$row['notes'] : null,
        'is_published' => (bool)($row['is_published'] ?? true),
        'created_by' => $row['created_by'] !== null ? (string)$row['created_by'] : null,
        'updated_by' => $row['updated_by'] !== null ? (string)$row['updated_by'] : null,
        'created_at' => to_iso_timestamp($row['created_at'] ?? null),
        'updated_at' => to_iso_timestamp($row['updated_at'] ?? null),
    ];
}

function ensure_gallery_items_table(PDO $pdo): void
{
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS `gallery_items` (
          `id` VARCHAR(100) NOT NULL,
          `title` VARCHAR(240) NOT NULL,
          `subtitle` VARCHAR(400) NOT NULL DEFAULT '',
          `category` ENUM('Tribute', 'Chambers', 'Leadership', 'Counsel') NOT NULL DEFAULT 'Chambers',
          `src` VARCHAR(1000) NOT NULL,
          `object_position` VARCHAR(40) NOT NULL DEFAULT '50% 25%',
          `object_fit` ENUM('cover', 'contain') NOT NULL DEFAULT 'cover',
          `aspect` ENUM('landscape', 'portrait') NOT NULL DEFAULT 'landscape',
          `sort_order` INT UNSIGNED NOT NULL DEFAULT 0,
          `is_published` TINYINT(1) NOT NULL DEFAULT 1,
          `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (`id`),
          KEY `idx_gallery_items_order` (`is_published`, `sort_order`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
}

function extract_uploaded_image_storage_path(?string $src): ?string
{
    if ($src === null) return null;
    $trimmed = trim($src);
    $prefix = rtrim(UPLOAD_PUBLIC_PREFIX, '/') . '/images/';
    if (!str_starts_with($trimmed, $prefix)) {
        return null;
    }
    $relative = 'images/' . ltrim(substr($trimmed, strlen($prefix)), '/');
    if (str_contains($relative, '..') || str_contains($relative, '\\')) {
        return null;
    }
    return $relative;
}

function ensure_cooperative_societies_table(PDO $pdo): void
{
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS `cooperative_societies` (
          `id` CHAR(36) NOT NULL,
          `serial_number` INT UNSIGNED NOT NULL DEFAULT 0,
          `name` VARCHAR(350) NOT NULL,
          `registration_no` VARCHAR(120) NOT NULL DEFAULT '',
          `division` VARCHAR(120) NOT NULL DEFAULT '',
          `district` VARCHAR(120) NOT NULL DEFAULT '',
          `tehsil` VARCHAR(140) NOT NULL DEFAULT '',
          `address` VARCHAR(650) NOT NULL DEFAULT '',
          `society_status` VARCHAR(60) NOT NULL DEFAULT 'Functional',
          `notes` TEXT NULL,
          `is_published` TINYINT(1) NOT NULL DEFAULT 1,
          `created_by` CHAR(36) NULL DEFAULT NULL,
          `updated_by` CHAR(36) NULL DEFAULT NULL,
          `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (`id`),
          KEY `idx_coop_societies_published_order` (`is_published`, `serial_number`, `name`(100)),
          KEY `idx_coop_societies_division_district` (`division`, `district`, `tehsil`),
          KEY `idx_coop_societies_status` (`society_status`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    // Upgrade older installations seamlessly if columns were missing
    $cols = $pdo->query('SHOW COLUMNS FROM `cooperative_societies`')->fetchAll(PDO::FETCH_COLUMN);
    $existing = array_flip(array_map('strtolower', array_map('strval', $cols)));
    if (!isset($existing['division'])) {
        $pdo->exec("ALTER TABLE `cooperative_societies` ADD COLUMN `division` VARCHAR(120) NOT NULL DEFAULT '' AFTER `registration_no`");
    }
    if (!isset($existing['district'])) {
        $pdo->exec("ALTER TABLE `cooperative_societies` ADD COLUMN `district` VARCHAR(120) NOT NULL DEFAULT '' AFTER `division`");
    }
    if (!isset($existing['tehsil'])) {
        $pdo->exec("ALTER TABLE `cooperative_societies` ADD COLUMN `tehsil` VARCHAR(140) NOT NULL DEFAULT '' AFTER `district`");
    }
    if (!isset($existing['society_status'])) {
        $pdo->exec("ALTER TABLE `cooperative_societies` ADD COLUMN `society_status` VARCHAR(60) NOT NULL DEFAULT 'Functional' AFTER `address`");
    }
}

function normalize_social_url(?string $raw): string
{
    if ($raw === null) return '';
    $trimmed = trim($raw);
    if ($trimmed === '') return '';
    if (str_starts_with($trimmed, '//') || preg_match('/\s/', $trimmed)) {
        return '';
    }
    $candidate = preg_match('/^[a-zA-Z][a-zA-Z0-9+.-]*:/', $trimmed)
        ? $trimmed
        : ('https://' . $trimmed);
    $scheme = strtolower((string)parse_url($candidate, PHP_URL_SCHEME));
    $host = (string)parse_url($candidate, PHP_URL_HOST);
    if (!in_array($scheme, ['http', 'https'], true) || $host === '' || !str_contains($host, '.')) {
        return '';
    }
    return substr($candidate, 0, 500);
}

function ensure_site_settings_social_columns(PDO $pdo): array
{
    $available = ['instagram_url' => false, 'tiktok_url' => false];
    try {
        $cols = $pdo->query('SHOW COLUMNS FROM `site_settings`')->fetchAll(PDO::FETCH_COLUMN);
        $existing = array_flip(array_map('strtolower', array_map('strval', $cols)));

        if (!isset($existing['instagram_url'])) {
            $pdo->exec("ALTER TABLE `site_settings` ADD COLUMN `instagram_url` VARCHAR(500) NOT NULL DEFAULT '' AFTER `youtube_channel_url`");
            $existing['instagram_url'] = true;
        }
        if (!isset($existing['tiktok_url'])) {
            $afterCol = isset($existing['instagram_url']) ? 'instagram_url' : 'youtube_channel_url';
            $pdo->exec("ALTER TABLE `site_settings` ADD COLUMN `tiktok_url` VARCHAR(500) NOT NULL DEFAULT '' AFTER `{$afterCol}`");
            $existing['tiktok_url'] = true;
        }

        $available['instagram_url'] = isset($existing['instagram_url']);
        $available['tiktok_url'] = isset($existing['tiktok_url']);
    } catch (Throwable $e) {
        error_log('[RLA API] Unable to auto-migrate site_settings social columns: ' . $e->getMessage());
    }
    return $available;
}

const DEFAULT_SEO_TITLE_V2 = 'Rehmat Law Associates | Corporate & Civil Lawyers Lahore';
const DEFAULT_SEO_DESC_V2 = 'Trusted advocates & corporate legal consultants in Lahore. High Court writs, civil, property, family & tax law. Book a confidential consultation today.';
const DEFAULT_VERIFICATION_NOTICE_V2 = 'Advocates & Corporate Legal Consultants — Lahore High Court, Supreme Court of Pakistan & District Courts, Lahore.';
const DEFAULT_OFFICE_ADDRESS_V2 = 'Lahore, Punjab, Pakistan';

function sync_site_settings_defaults(PDO $pdo, ?array $row): ?array
{
    if (!$row) {
        return null;
    }

    ensure_site_settings_social_columns($pdo);

    $updates = [];
    $params = [];

    $legacyTitles = [
        '',
        'Rehmat Law Associates | Advocates & Corporate Legal Consultants in Lahore',
    ];
    $currentTitle = trim((string)($row['seo_default_title'] ?? ''));
    if (in_array($currentTitle, $legacyTitles, true)) {
        $updates[] = 'seo_default_title = :seo_title';
        $params[':seo_title'] = DEFAULT_SEO_TITLE_V2;
        $row['seo_default_title'] = DEFAULT_SEO_TITLE_V2;
    }

    $legacyDescs = [
        '',
        'Rehmat Law Associates delivers strategic legal representation, corporate advisory, constitutional litigation, and tax counsel in Lahore, Pakistan.',
        'Rehmat Law Associates provides strategic legal representation, corporate and commercial advisory, constitutional litigation, civil and property disputes, and tax counsel in Lahore, Pakistan.',
    ];
    $currentDesc = trim((string)($row['seo_default_description'] ?? ''));
    if (in_array($currentDesc, $legacyDescs, true)) {
        $updates[] = 'seo_default_description = :seo_desc';
        $params[':seo_desc'] = DEFAULT_SEO_DESC_V2;
        $row['seo_default_description'] = DEFAULT_SEO_DESC_V2;
    }

    $currentNotice = trim((string)($row['verification_notice'] ?? ''));
    $isLegacyNotice =
        $currentNotice === '' ||
        stripos($currentNotice, 'confirmed via Admin Settings') !== false ||
        $currentNotice === 'Office coordinates, court enrollment particulars, and published details are maintained through verified administrative configuration.';
    if ($isLegacyNotice) {
        $updates[] = 'verification_notice = :notice';
        $params[':notice'] = DEFAULT_VERIFICATION_NOTICE_V2;
        $row['verification_notice'] = DEFAULT_VERIFICATION_NOTICE_V2;
    }

    $currentAddress = trim((string)($row['office_address'] ?? ''));
    if (
        $currentAddress === '' ||
        stripos($currentAddress, 'Pending Verification') !== false ||
        stripos($currentAddress, 'configurable via Admin Settings') !== false
    ) {
        $updates[] = 'office_address = :office_address';
        $params[':office_address'] = DEFAULT_OFFICE_ADDRESS_V2;
        $row['office_address'] = DEFAULT_OFFICE_ADDRESS_V2;
    }

    if (count($updates) > 0) {
        try {
            $sql = 'UPDATE site_settings SET ' . implode(', ', $updates) . " WHERE id = 'default'";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
        } catch (Throwable $e) {
            error_log('[RLA API] Unable to auto-sync site_settings SEO defaults: ' . $e->getMessage());
        }
    }

    return $row;
}

function is_safe_video_storage_path(?string $path): bool
{
    if ($path === null || trim($path) === '') return false;
    $trimmed = trim($path);
    if (strlen($trimmed) > 500 || str_contains($trimmed, '..') || str_contains($trimmed, '\\') || str_starts_with($trimmed, '/')) {
        return false;
    }
    return (bool)preg_match('#^videos/[a-z0-9][a-z0-9._-]*\.(mp4|webm|mov|ogg|m4v)$#i', $trimmed);
}

try {
    $pdo = get_db();

    // ========================================================================
    // 1. BOOTSTRAP (Settings + Live Overrides + Latest 3 Videos)
    // ========================================================================
    if ($resource === 'bootstrap' && $method === 'GET') {
        ensure_csrf_cookie(false);
        $settingsStmt = $pdo->query("SELECT * FROM site_settings WHERE id = 'default' LIMIT 1");
        $rawSettings = sync_site_settings_defaults($pdo, $settingsStmt->fetch() ?: null);
        $settings = format_settings_row($rawSettings);

        $overridesStmt = $pdo->query('SELECT * FROM site_content_overrides ORDER BY updated_at DESC LIMIT 2000');
        $overrides = array_map('format_override_row', $overridesStmt->fetchAll());

        $videosStmt = $pdo->query('SELECT * FROM legal_videos WHERE is_published = 1 ORDER BY created_at DESC LIMIT 3');
        $latestVideos = array_map('format_video_row', $videosStmt->fetchAll());

        json_response([
            'success' => true,
            'data' => [
                'settings' => $settings,
                'overrides' => $overrides,
                'latestVideos' => $latestVideos,
            ],
        ]);
    }

    // ========================================================================
    // 2. SITE SETTINGS
    // ========================================================================
    if ($resource === 'settings') {
        if ($method === 'GET') {
            if ($scope === 'admin') {
                require_admin();
            }
            $stmt = $pdo->query("SELECT * FROM site_settings WHERE id = 'default' LIMIT 1");
            $row = sync_site_settings_defaults($pdo, $stmt->fetch() ?: null);
            json_response(['success' => true, 'data' => format_settings_row($row)]);
        }

        if ($method === 'PUT' || $method === 'POST' || $method === 'PATCH') {
            $admin = require_admin_role(['super_admin', 'admin'], true);
            $body = read_json_body(32768);

            $firmName = sanitize_text((string)($body['firmName'] ?? ''), 140);
            $tagline = sanitize_text((string)($body['tagline'] ?? ''), 260);
            $phone = sanitize_text((string)($body['phone'] ?? ''), 40);
            $whatsapp = '';
            $email = sanitize_text((string)($body['email'] ?? ''), 254);
            $officeAddress = sanitize_text((string)($body['officeAddress'] ?? ''), 400);
            $officeHours = sanitize_text((string)($body['officeHours'] ?? ''), 160);
            $mapsUrl = trim((string)($body['googleMapsEmbedUrl'] ?? ''));
            $rawLinkedinUrl = trim((string)($body['linkedinUrl'] ?? ''));
            $rawFacebookUrl = trim((string)($body['facebookUrl'] ?? ''));
            $rawXUrl = trim((string)($body['xUrl'] ?? ''));
            $rawYoutubeUrl = trim((string)($body['youtubeChannelUrl'] ?? ''));
            $rawInstagramUrl = trim((string)($body['instagramUrl'] ?? ''));
            $rawTiktokUrl = trim((string)($body['tiktokUrl'] ?? ''));
            $seoTitle = sanitize_text((string)($body['seoDefaultTitle'] ?? ''), 160);
            $seoDesc = sanitize_text((string)($body['seoDefaultDescription'] ?? ''), 320);
            $verificationNotice = sanitize_text((string)($body['verificationNotice'] ?? ''), 400);

            if (mb_strlen($firmName) < 2) json_error('Firm name is required.', 400);
            if (mb_strlen($tagline) < 5) json_error('Brand tagline is required.', 400);
            if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) json_error('Please enter a valid email address.', 400);
            if (mb_strlen($officeAddress) < 5) json_error('Office address is required.', 400);
            if (mb_strlen($officeHours) < 3) json_error('Office hours are required.', 400);
            if (mb_strlen($seoTitle) < 5) json_error('Default SEO title is required.', 400);
            if (mb_strlen($seoDesc) < 20) json_error('Default SEO description must be at least 20 characters.', 400);

            if ($mapsUrl !== '' && !is_safe_google_maps_embed_url($mapsUrl)) {
                json_error('Please provide a valid https://www.google.com/maps/embed URL.', 400);
            }

            $linkedinUrl = $rawLinkedinUrl !== '' ? normalize_social_url($rawLinkedinUrl) : '';
            $facebookUrl = $rawFacebookUrl !== '' ? normalize_social_url($rawFacebookUrl) : '';
            $xUrl = $rawXUrl !== '' ? normalize_social_url($rawXUrl) : '';
            $youtubeUrl = $rawYoutubeUrl !== '' ? normalize_social_url($rawYoutubeUrl) : '';
            $instagramUrl = $rawInstagramUrl !== '' ? normalize_social_url($rawInstagramUrl) : '';
            $tiktokUrl = $rawTiktokUrl !== '' ? normalize_social_url($rawTiktokUrl) : '';

            $socialChecks = [
                'LinkedIn' => [$rawLinkedinUrl, $linkedinUrl],
                'Facebook' => [$rawFacebookUrl, $facebookUrl],
                'X (Twitter)' => [$rawXUrl, $xUrl],
                'YouTube' => [$rawYoutubeUrl, $youtubeUrl],
                'Instagram' => [$rawInstagramUrl, $instagramUrl],
                'TikTok' => [$rawTiktokUrl, $tiktokUrl],
            ];
            foreach ($socialChecks as $platformLabel => [$rawVal, $normalizedVal]) {
                if ($rawVal !== '' && $normalizedVal === '') {
                    json_error("Please provide a valid {$platformLabel} profile URL (e.g., https://...).", 400);
                }
            }

            $socialCols = ensure_site_settings_social_columns($pdo);
            $hasExtendedSocial = $socialCols['instagram_url'] && $socialCols['tiktok_url'];

            if ($hasExtendedSocial) {
                $stmt = $pdo->prepare(
                    "INSERT INTO site_settings
                     (id, firm_name, tagline, phone, whatsapp_number, email, office_address, office_hours,
                      google_maps_embed_url, linkedin_url, facebook_url, x_url, youtube_channel_url,
                      instagram_url, tiktok_url,
                      seo_default_title, seo_default_description, verification_notice, updated_by)
                     VALUES
                     ('default', :firm_name, :tagline, :phone, :whatsapp, :email, :office_address, :office_hours,
                      :maps_url, :linkedin_url, :facebook_url, :x_url, :youtube_url,
                      :instagram_url, :tiktok_url,
                      :seo_title, :seo_desc, :notice, :uid)
                     ON DUPLICATE KEY UPDATE
                      firm_name = VALUES(firm_name),
                      tagline = VALUES(tagline),
                      phone = VALUES(phone),
                      whatsapp_number = VALUES(whatsapp_number),
                      email = VALUES(email),
                      office_address = VALUES(office_address),
                      office_hours = VALUES(office_hours),
                      google_maps_embed_url = VALUES(google_maps_embed_url),
                      linkedin_url = VALUES(linkedin_url),
                      facebook_url = VALUES(facebook_url),
                      x_url = VALUES(x_url),
                      youtube_channel_url = VALUES(youtube_channel_url),
                      instagram_url = VALUES(instagram_url),
                      tiktok_url = VALUES(tiktok_url),
                      seo_default_title = VALUES(seo_default_title),
                      seo_default_description = VALUES(seo_default_description),
                      verification_notice = VALUES(verification_notice),
                      updated_by = VALUES(updated_by)"
                );
                $stmt->execute([
                    ':firm_name' => $firmName,
                    ':tagline' => $tagline,
                    ':phone' => $phone,
                    ':whatsapp' => $whatsapp,
                    ':email' => $email,
                    ':office_address' => $officeAddress,
                    ':office_hours' => $officeHours,
                    ':maps_url' => substr($mapsUrl, 0, 1000),
                    ':linkedin_url' => $linkedinUrl,
                    ':facebook_url' => $facebookUrl,
                    ':x_url' => $xUrl,
                    ':youtube_url' => $youtubeUrl,
                    ':instagram_url' => $instagramUrl,
                    ':tiktok_url' => $tiktokUrl,
                    ':seo_title' => $seoTitle,
                    ':seo_desc' => $seoDesc,
                    ':notice' => $verificationNotice,
                    ':uid' => $admin['user_id'],
                ]);
            } else {
                $stmt = $pdo->prepare(
                    "INSERT INTO site_settings
                     (id, firm_name, tagline, phone, whatsapp_number, email, office_address, office_hours,
                      google_maps_embed_url, linkedin_url, facebook_url, x_url, youtube_channel_url,
                      seo_default_title, seo_default_description, verification_notice, updated_by)
                     VALUES
                     ('default', :firm_name, :tagline, :phone, :whatsapp, :email, :office_address, :office_hours,
                      :maps_url, :linkedin_url, :facebook_url, :x_url, :youtube_url,
                      :seo_title, :seo_desc, :notice, :uid)
                     ON DUPLICATE KEY UPDATE
                      firm_name = VALUES(firm_name),
                      tagline = VALUES(tagline),
                      phone = VALUES(phone),
                      whatsapp_number = VALUES(whatsapp_number),
                      email = VALUES(email),
                      office_address = VALUES(office_address),
                      office_hours = VALUES(office_hours),
                      google_maps_embed_url = VALUES(google_maps_embed_url),
                      linkedin_url = VALUES(linkedin_url),
                      facebook_url = VALUES(facebook_url),
                      x_url = VALUES(x_url),
                      youtube_channel_url = VALUES(youtube_channel_url),
                      seo_default_title = VALUES(seo_default_title),
                      seo_default_description = VALUES(seo_default_description),
                      verification_notice = VALUES(verification_notice),
                      updated_by = VALUES(updated_by)"
                );
                $stmt->execute([
                    ':firm_name' => $firmName,
                    ':tagline' => $tagline,
                    ':phone' => $phone,
                    ':whatsapp' => $whatsapp,
                    ':email' => $email,
                    ':office_address' => $officeAddress,
                    ':office_hours' => $officeHours,
                    ':maps_url' => substr($mapsUrl, 0, 1000),
                    ':linkedin_url' => $linkedinUrl,
                    ':facebook_url' => $facebookUrl,
                    ':x_url' => $xUrl,
                    ':youtube_url' => $youtubeUrl,
                    ':seo_title' => $seoTitle,
                    ':seo_desc' => $seoDesc,
                    ':notice' => $verificationNotice,
                    ':uid' => $admin['user_id'],
                ]);
            }

            log_security_event('site_settings_updated', 'admin', $admin['user_id'], $admin['email']);
            json_response(['success' => true]);
        }

        json_error('Method not allowed.', 405);
    }

    // ========================================================================
    // 3. LEGAL INSIGHTS & VIDEOS
    // ========================================================================
    if ($resource === 'videos') {
        if ($method === 'GET') {
            $isAdmin = $scope === 'admin';
            if ($isAdmin) {
                require_admin();
            }

            $search = sanitize_text((string)($_GET['search'] ?? ''), 120);
            $category = sanitize_text((string)($_GET['category'] ?? ''), 120);
            $page = max(1, (int)($_GET['page'] ?? 1));
            $pageSize = min(50, max(1, (int)($_GET['pageSize'] ?? ($isAdmin ? 10 : 9))));
            $offset = ($page - 1) * $pageSize;

            $where = [];
            $params = [];

            if (!$isAdmin) {
                $where[] = 'is_published = 1';
            }
            if ($category !== '') {
                $where[] = 'category = :cat';
                $params[':cat'] = $category;
            }
            if ($search !== '') {
                $like = '%' . escape_like_pattern($search) . '%';
                $where[] = '(title LIKE :s1 OR description LIKE :s2 OR category LIKE :s3 OR youtube_video_id LIKE :s4)';
                $params[':s1'] = $like;
                $params[':s2'] = $like;
                $params[':s3'] = $like;
                $params[':s4'] = $like;
            }

            $whereSql = count($where) > 0 ? 'WHERE ' . implode(' AND ', $where) : '';

            $countStmt = $pdo->prepare("SELECT COUNT(*) FROM legal_videos {$whereSql}");
            $countStmt->execute($params);
            $total = (int)$countStmt->fetchColumn();

            $listStmt = $pdo->prepare(
                "SELECT * FROM legal_videos {$whereSql} ORDER BY created_at DESC LIMIT :limit OFFSET :offset"
            );
            foreach ($params as $k => $v) {
                $listStmt->bindValue($k, $v, PDO::PARAM_STR);
            }
            $listStmt->bindValue(':limit', $pageSize, PDO::PARAM_INT);
            $listStmt->bindValue(':offset', $offset, PDO::PARAM_INT);
            $listStmt->execute();

            $items = array_map('format_video_row', $listStmt->fetchAll());

            $catSql = $isAdmin
                ? 'SELECT DISTINCT category FROM legal_videos WHERE category IS NOT NULL AND category <> "" ORDER BY category ASC'
                : 'SELECT DISTINCT category FROM legal_videos WHERE is_published = 1 AND category IS NOT NULL AND category <> "" ORDER BY category ASC';
            $categories = $pdo->query($catSql)->fetchAll(PDO::FETCH_COLUMN) ?: [];

            json_response([
                'success' => true,
                'data' => [
                    'items' => $items,
                    'total' => $total,
                    'page' => $page,
                    'pageSize' => $pageSize,
                    'totalPages' => (int)ceil($total / $pageSize),
                ],
                'categories' => array_values(array_map('strval', $categories)),
            ]);
        }

        if ($method === 'POST' || $method === 'PUT') {
            $admin = require_admin();
            $body = read_json_body(32768);

            $id = isset($body['id']) && is_string($body['id']) && trim($body['id']) !== '' ? trim($body['id']) : null;
            if ($id !== null && !is_valid_uuid($id)) {
                json_error('Invalid video identifier.', 400);
            }

            $title = sanitize_text((string)($body['title'] ?? ''), 240);
            $youtubeUrl = sanitize_nullable(isset($body['youtubeUrl']) ? (string)$body['youtubeUrl'] : null, 500);
            $videoUrl = sanitize_nullable(isset($body['videoUrl']) ? (string)$body['videoUrl'] : null, 1000);
            $videoStoragePath = sanitize_nullable(isset($body['videoStoragePath']) ? (string)$body['videoStoragePath'] : null, 500);
            $removeUploadedVideo = !empty($body['removeUploadedVideo']);
            $category = sanitize_nullable(isset($body['category']) ? (string)$body['category'] : null, 120);
            $description = sanitize_nullable(isset($body['description']) ? (string)$body['description'] : null, 3000);
            $isPublished = !isset($body['isPublished']) || (bool)$body['isPublished'];

            $youtubeVideoId = null;
            if ($youtubeUrl !== null) {
                $youtubeVideoId = extract_youtube_id($youtubeUrl);
                if ($youtubeVideoId === null) {
                    json_error('Could not extract a valid 11-character YouTube video ID from the URL.', 400);
                }
            }

            $existing = null;
            if ($id !== null) {
                $exStmt = $pdo->prepare('SELECT * FROM legal_videos WHERE id = :id LIMIT 1');
                $exStmt->execute([':id' => $id]);
                $existing = $exStmt->fetch() ?: null;
                if (!$existing) {
                    json_error('Legal video record not found.', 404);
                }
            }

            $finalVideoUrl = $existing ? $existing['video_url'] : null;
            $finalVideoStoragePath = $existing ? $existing['video_storage_path'] : null;
            $oldPathToDelete = null;

            if ($videoStoragePath !== null) {
                if (!is_safe_video_storage_path($videoStoragePath)) {
                    json_error('Invalid uploaded video storage path.', 400);
                }
                if ($existing && !empty($existing['video_storage_path']) && $existing['video_storage_path'] !== $videoStoragePath) {
                    $oldPathToDelete = (string)$existing['video_storage_path'];
                }
                $finalVideoStoragePath = $videoStoragePath;
                $finalVideoUrl = ($videoUrl !== null && is_safe_url($videoUrl))
                    ? $videoUrl
                    : rtrim(UPLOAD_PUBLIC_PREFIX, '/') . '/' . ltrim($videoStoragePath, '/');
            } elseif ($removeUploadedVideo) {
                if ($existing && !empty($existing['video_storage_path'])) {
                    $oldPathToDelete = (string)$existing['video_storage_path'];
                }
                $finalVideoUrl = null;
                $finalVideoStoragePath = null;
            }

            if ($title === '' && $youtubeVideoId === null && $finalVideoUrl === null && $description === null) {
                json_error('Please attach a YouTube URL, upload a video file, or enter video details before saving.', 400);
            }

            if ($id !== null) {
                $stmt = $pdo->prepare(
                    'UPDATE legal_videos
                     SET title = :title, youtube_url = :yt_url, youtube_video_id = :yt_id,
                         video_url = :v_url, video_storage_path = :v_path,
                         category = :cat, description = :descr, is_published = :pub
                     WHERE id = :id'
                );
                $stmt->execute([
                    ':title' => $title,
                    ':yt_url' => $youtubeUrl,
                    ':yt_id' => $youtubeVideoId,
                    ':v_url' => $finalVideoUrl,
                    ':v_path' => $finalVideoStoragePath,
                    ':cat' => $category,
                    ':descr' => $description,
                    ':pub' => $isPublished ? 1 : 0,
                    ':id' => $id,
                ]);
                $savedId = $id;
            } else {
                $savedId = generate_uuid_v4();
                $stmt = $pdo->prepare(
                    'INSERT INTO legal_videos
                     (id, title, youtube_url, youtube_video_id, video_url, video_storage_path, category, description, is_published, created_by)
                     VALUES
                     (:id, :title, :yt_url, :yt_id, :v_url, :v_path, :cat, :descr, :pub, :uid)'
                );
                $stmt->execute([
                    ':id' => $savedId,
                    ':title' => $title,
                    ':yt_url' => $youtubeUrl,
                    ':yt_id' => $youtubeVideoId,
                    ':v_url' => $finalVideoUrl,
                    ':v_path' => $finalVideoStoragePath,
                    ':cat' => $category,
                    ':descr' => $description,
                    ':pub' => $isPublished ? 1 : 0,
                    ':uid' => $admin['user_id'],
                ]);
            }

            if ($oldPathToDelete !== null && $oldPathToDelete !== $finalVideoStoragePath) {
                delete_uploaded_file_safe($oldPathToDelete);
            }

            $fetch = $pdo->prepare('SELECT * FROM legal_videos WHERE id = :id LIMIT 1');
            $fetch->execute([':id' => $savedId]);
            $savedRow = $fetch->fetch();

            json_response([
                'success' => true,
                'data' => $savedRow ? format_video_row($savedRow) : null,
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

            if (!is_valid_uuid($id)) {
                json_error('Invalid video identifier.', 400);
            }
            if (!verify_admin_password_for_user($admin['user_id'], $adminPassword)) {
                check_rate_limit($pwBucket, 5, 900, true);
                json_error('Incorrect administrator password. Delete cancelled.', 403);
            }
            clear_rate_limit($pwBucket);

            $stmt = $pdo->prepare('SELECT * FROM legal_videos WHERE id = :id LIMIT 1');
            $stmt->execute([':id' => $id]);
            $existing = $stmt->fetch();
            if (!$existing) {
                json_error('Legal video not found.', 404);
            }

            $formatted = format_video_row($existing);
            $pdo->beginTransaction();
            try {
                $archive = $pdo->prepare(
                    "INSERT INTO deleted_records
                     (id, source_table, source_record_id, serial_number, case_number, title, court_name, location, record_data, deleted_by, deleted_by_email)
                     VALUES
                     (:id, 'legal_videos', :source_id, NULL, :case_no, :title, :court_name, :location, :record_data, :deleted_by, :deleted_by_email)"
                );
                $archive->execute([
                    ':id' => generate_uuid_v4(),
                    ':source_id' => (string)$existing['id'],
                    ':case_no' => $existing['youtube_video_id'] ?: (!empty($existing['video_storage_path']) ? 'Uploaded Video' : 'Legal Video'),
                    ':title' => trim((string)$existing['title']) !== '' ? (string)$existing['title'] : 'Legal Insight Video',
                    ':court_name' => $existing['category'] ?: 'Legal Video',
                    ':location' => $existing['youtube_url'] ?: ($existing['video_url'] ?: null),
                    ':record_data' => json_encode($formatted, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                    ':deleted_by' => $admin['user_id'],
                    ':deleted_by_email' => $admin['email'],
                ]);

                $del = $pdo->prepare('DELETE FROM legal_videos WHERE id = :id');
                $del->execute([':id' => $id]);
                $pdo->commit();
            } catch (Throwable $txErr) {
                $pdo->rollBack();
                throw $txErr;
            }

            log_security_event('site_settings_updated', 'admin', $admin['user_id'], $admin['email']);
            json_response(['success' => true]);
        }

        json_error('Method not allowed.', 405);
    }

    // ========================================================================
    // 4. GALLERY ITEMS
    // ========================================================================
    if ($resource === 'gallery') {
        ensure_gallery_items_table($pdo);

        if ($method === 'GET') {
            $isAdmin = $scope === 'admin';
            if ($isAdmin) require_admin();

            $sql = $isAdmin
                ? 'SELECT * FROM gallery_items ORDER BY sort_order ASC, created_at DESC'
                : 'SELECT * FROM gallery_items WHERE is_published = 1 ORDER BY sort_order ASC, created_at DESC';
            $rows = $pdo->query($sql)->fetchAll();
            json_response([
                'success' => true,
                'data' => array_map('format_gallery_row', $rows),
            ]);
        }

        if ($method === 'POST' || $method === 'PUT') {
            require_admin();
            $body = read_json_body(16384);

            $rawId = sanitize_text((string)($body['id'] ?? ''), 100);
            $isNew = $rawId === '';
            $id = $isNew ? ('photo-' . bin2hex(random_bytes(6))) : $rawId;
            $title = sanitize_text((string)($body['title'] ?? ''), 240);
            $subtitle = sanitize_text((string)($body['subtitle'] ?? ''), 400);
            $category = sanitize_text((string)($body['category'] ?? 'Chambers'), 30);
            $src = trim((string)($body['src'] ?? ''));
            $objPosRaw = sanitize_text((string)($body['objectPosition'] ?? '50% 25%'), 40);
            $objPos = is_safe_object_position($objPosRaw) ? $objPosRaw : '50% 25%';
            $objFit = in_array((string)($body['objectFit'] ?? 'cover'), ['cover', 'contain'], true) ? (string)$body['objectFit'] : 'cover';
            $aspect = in_array((string)($body['aspect'] ?? 'landscape'), ['landscape', 'portrait'], true) ? (string)$body['aspect'] : 'landscape';
            $isPublished = !isset($body['isPublished']) || (bool)$body['isPublished'];

            if ($title === '' || !is_safe_url($src)) {
                json_error('Gallery item title and valid image are required.', 400);
            }
            if (!in_array($category, ['Tribute', 'Chambers', 'Leadership', 'Counsel'], true)) {
                $category = 'Chambers';
            }

            $existing = null;
            if (!$isNew) {
                $exStmt = $pdo->prepare('SELECT * FROM gallery_items WHERE id = :id LIMIT 1');
                $exStmt->execute([':id' => $id]);
                $existing = $exStmt->fetch() ?: null;
            }

            if (isset($body['sortOrder']) && (int)$body['sortOrder'] > 0) {
                $sortOrder = (int)$body['sortOrder'];
            } elseif ($existing) {
                $sortOrder = (int)($existing['sort_order'] ?? 0);
            } else {
                $maxOrder = (int)$pdo->query('SELECT COALESCE(MAX(sort_order), 0) FROM gallery_items')->fetchColumn();
                $sortOrder = $maxOrder + 1;
            }

            $stmt = $pdo->prepare(
                'INSERT INTO gallery_items (id, title, subtitle, category, src, object_position, object_fit, aspect, sort_order, is_published)
                 VALUES (:id, :title, :subtitle, :cat, :src, :pos, :fit, :aspect, :ord, :pub)
                 ON DUPLICATE KEY UPDATE
                  title = VALUES(title), subtitle = VALUES(subtitle), category = VALUES(category),
                  src = VALUES(src), object_position = VALUES(object_position), object_fit = VALUES(object_fit),
                  aspect = VALUES(aspect), sort_order = VALUES(sort_order), is_published = VALUES(is_published)'
            );
            $stmt->execute([
                ':id' => $id,
                ':title' => $title,
                ':subtitle' => $subtitle,
                ':cat' => $category,
                ':src' => $src,
                ':pos' => $objPos,
                ':fit' => $objFit,
                ':aspect' => $aspect,
                ':ord' => $sortOrder,
                ':pub' => $isPublished ? 1 : 0,
            ]);

            if ($existing && isset($existing['src']) && (string)$existing['src'] !== $src) {
                $oldUpload = extract_uploaded_image_storage_path((string)$existing['src']);
                if ($oldUpload !== null) {
                    delete_uploaded_file_safe($oldUpload);
                }
            }

            $fetch = $pdo->prepare('SELECT * FROM gallery_items WHERE id = :id LIMIT 1');
            $fetch->execute([':id' => $id]);
            json_response(['success' => true, 'data' => format_gallery_row($fetch->fetch() ?: [])], $existing ? 200 : 201);
        }

        if ($method === 'DELETE') {
            $admin = require_admin_role(['super_admin', 'admin'], true);
            $body = read_json_body(4096);
            $id = sanitize_text((string)($body['id'] ?? $_GET['id'] ?? ''), 100);
            if ($id === '') json_error('Missing gallery item id.', 400);

            $exStmt = $pdo->prepare('SELECT src FROM gallery_items WHERE id = :id LIMIT 1');
            $exStmt->execute([':id' => $id]);
            $existing = $exStmt->fetch() ?: null;

            $stmt = $pdo->prepare('DELETE FROM gallery_items WHERE id = :id');
            $stmt->execute([':id' => $id]);

            if ($existing && !empty($existing['src'])) {
                $uploadPath = extract_uploaded_image_storage_path((string)$existing['src']);
                if ($uploadPath !== null) {
                    delete_uploaded_file_safe($uploadPath);
                }
            }

            log_security_event('site_settings_updated', 'admin', $admin['user_id'], $admin['email']);
            json_response(['success' => true]);
        }

        json_error('Method not allowed.', 405);
    }

    // ========================================================================
    // 5. COOPERATIVE SOCIETIES DIRECTORY
    // ========================================================================
    if ($resource === 'societies') {
        ensure_cooperative_societies_table($pdo);

        if ($method === 'GET') {
            $isAdmin = $scope === 'admin';
            if ($isAdmin) require_admin();

            $search = sanitize_text((string)($_GET['search'] ?? ''), 140);
            $division = sanitize_text((string)($_GET['division'] ?? ''), 120);
            $district = sanitize_text((string)($_GET['district'] ?? ''), 120);
            $tehsil = sanitize_text((string)($_GET['tehsil'] ?? ''), 140);
            $societyStatus = sanitize_text((string)($_GET['status'] ?? ''), 60);

            $where = [];
            $params = [];

            if (!$isAdmin) {
                $where[] = 'is_published = 1';
            }

            if ($search !== '') {
                $where[] = '(name LIKE :q1 OR address LIKE :q2 OR registration_no LIKE :q3 OR division LIKE :q4 OR district LIKE :q5 OR tehsil LIKE :q6 OR society_status LIKE :q7)';
                $like = '%' . escape_like_pattern($search) . '%';
                $params[':q1'] = $like;
                $params[':q2'] = $like;
                $params[':q3'] = $like;
                $params[':q4'] = $like;
                $params[':q5'] = $like;
                $params[':q6'] = $like;
                $params[':q7'] = $like;
            }

            if ($division !== '' && strtolower($division) !== 'all') {
                $where[] = 'division = :division';
                $params[':division'] = $division;
            }
            if ($district !== '' && strtolower($district) !== 'all') {
                $where[] = 'district = :district';
                $params[':district'] = $district;
            }
            if ($tehsil !== '' && strtolower($tehsil) !== 'all') {
                $where[] = 'tehsil = :tehsil';
                $params[':tehsil'] = $tehsil;
            }
            if ($societyStatus !== '' && strtolower($societyStatus) !== 'all') {
                $where[] = 'society_status = :society_status';
                $params[':society_status'] = $societyStatus;
            }

            $whereSql = $where ? ('WHERE ' . implode(' AND ', $where)) : '';
            $stmt = $pdo->prepare(
                "SELECT * FROM cooperative_societies
                 {$whereSql}
                 ORDER BY CASE WHEN serial_number = 0 THEN 999999 ELSE serial_number END ASC, name ASC, created_at ASC"
            );
            $stmt->execute($params);
            $rows = $stmt->fetchAll();

            $pubClause = $isAdmin ? '' : 'is_published = 1 AND ';
            $divisions = array_values(array_filter(array_map('strval', $pdo->query("SELECT DISTINCT division FROM cooperative_societies WHERE {$pubClause}division <> '' ORDER BY division ASC")->fetchAll(PDO::FETCH_COLUMN))));
            $districts = array_values(array_filter(array_map('strval', $pdo->query("SELECT DISTINCT district FROM cooperative_societies WHERE {$pubClause}district <> '' ORDER BY district ASC")->fetchAll(PDO::FETCH_COLUMN))));

            json_response([
                'success' => true,
                'data' => array_map('format_society_row', $rows),
                'divisions' => $divisions,
                'districts' => $districts,
            ]);
        }

        if ($method === 'POST' || $method === 'PUT') {
            $admin = require_admin();

            if ($action === 'bulk') {
                $body = read_json_body(524288);
                $items = $body['items'] ?? null;
                if (!is_array($items) || count($items) === 0) {
                    json_error('Please provide at least one cooperative society entry to import.', 400);
                }
                if (count($items) > 1000) {
                    json_error('Maximum 1,000 societies can be imported per batch.', 400);
                }

                $maxSerial = (int)$pdo->query('SELECT COALESCE(MAX(serial_number), 0) FROM cooperative_societies')->fetchColumn();
                $nextSerial = $maxSerial;
                $inserted = 0;

                $insertStmt = $pdo->prepare(
                    'INSERT INTO cooperative_societies
                     (id, serial_number, name, registration_no, division, district, tehsil, address, society_status, notes, is_published, created_by, updated_by)
                     VALUES
                     (:id, :serial_no, :name, :reg_no, :division, :district, :tehsil, :address, :soc_status, :notes, :pub, :created_by, :updated_by)
                     ON DUPLICATE KEY UPDATE
                      serial_number = VALUES(serial_number),
                      name = VALUES(name),
                      registration_no = VALUES(registration_no),
                      division = VALUES(division),
                      district = VALUES(district),
                      tehsil = VALUES(tehsil),
                      address = VALUES(address),
                      society_status = VALUES(society_status),
                      notes = VALUES(notes),
                      is_published = VALUES(is_published),
                      updated_by = VALUES(updated_by)'
                );

                $pdo->beginTransaction();
                try {
                    foreach ($items as $entry) {
                        if (!is_array($entry)) continue;
                        $name = sanitize_text((string)($entry['name'] ?? ''), 350);
                        if ($name === '') continue;

                        $serialRaw = isset($entry['serialNumber']) ? (int)$entry['serialNumber'] : 0;
                        if ($serialRaw > 0) {
                            $serialNo = $serialRaw;
                            if ($serialNo > $nextSerial) $nextSerial = $serialNo;
                        } else {
                            $nextSerial++;
                            $serialNo = $nextSerial;
                        }

                        $rawId = sanitize_text((string)($entry['id'] ?? ''), 64);
                        $rowId = ($rawId !== '' && is_valid_uuid($rawId)) ? $rawId : generate_uuid_v4();
                        $regNo = sanitize_text((string)($entry['registrationNo'] ?? ''), 120);
                        $division = sanitize_text((string)($entry['division'] ?? ''), 120);
                        $district = sanitize_text((string)($entry['district'] ?? ''), 120);
                        $tehsil = sanitize_text((string)($entry['tehsil'] ?? ''), 140);
                        $address = sanitize_text((string)($entry['address'] ?? ''), 650);
                        $socStatus = normalize_society_status((string)($entry['societyStatus'] ?? 'Functional'));
                        $notes = sanitize_multiline((string)($entry['notes'] ?? ''), 2000);
                        $isPublished = !isset($entry['isPublished']) || (bool)$entry['isPublished'];

                        $insertStmt->execute([
                            ':id' => $rowId,
                            ':serial_no' => $serialNo,
                            ':name' => $name,
                            ':reg_no' => $regNo,
                            ':division' => $division,
                            ':district' => $district,
                            ':tehsil' => $tehsil,
                            ':address' => $address,
                            ':soc_status' => $socStatus,
                            ':notes' => $notes !== '' ? $notes : null,
                            ':pub' => $isPublished ? 1 : 0,
                            ':created_by' => $admin['user_id'],
                            ':updated_by' => $admin['user_id'],
                        ]);
                        $inserted++;
                    }
                    $pdo->commit();
                } catch (Throwable $txErr) {
                    $pdo->rollBack();
                    throw $txErr;
                }

                if ($inserted === 0) {
                    json_error('No valid society entries found in import payload.', 400);
                }

                json_response(['success' => true, 'data' => ['inserted' => $inserted]]);
            }

            $body = read_json_body(32768);
            $id = sanitize_text((string)($body['id'] ?? ''), 64);
            $name = sanitize_text((string)($body['name'] ?? ''), 350);
            $registrationNo = sanitize_text((string)($body['registrationNo'] ?? ''), 120);
            $division = sanitize_text((string)($body['division'] ?? ''), 120);
            $district = sanitize_text((string)($body['district'] ?? ''), 120);
            $tehsil = sanitize_text((string)($body['tehsil'] ?? ''), 140);
            $address = sanitize_text((string)($body['address'] ?? ''), 650);
            $socStatus = normalize_society_status((string)($body['societyStatus'] ?? 'Functional'));
            $notes = sanitize_multiline((string)($body['notes'] ?? ''), 2000);
            $serialNumber = max(0, (int)($body['serialNumber'] ?? 0));
            $isPublished = !isset($body['isPublished']) || (bool)$body['isPublished'];

            if (mb_strlen($name, 'UTF-8') < 2) {
                json_error('Society name is required (at least 2 characters).', 400);
            }

            if ($id !== '' && is_valid_uuid($id)) {
                $stmt = $pdo->prepare(
                    'UPDATE cooperative_societies
                     SET serial_number = :serial_no,
                         name = :name,
                         registration_no = :reg_no,
                         division = :division,
                         district = :district,
                         tehsil = :tehsil,
                         address = :address,
                         society_status = :soc_status,
                         notes = :notes,
                         is_published = :pub,
                         updated_by = :uid
                     WHERE id = :id'
                );
                $stmt->execute([
                    ':serial_no' => $serialNumber,
                    ':name' => $name,
                    ':reg_no' => $registrationNo,
                    ':division' => $division,
                    ':district' => $district,
                    ':tehsil' => $tehsil,
                    ':address' => $address,
                    ':soc_status' => $socStatus,
                    ':notes' => $notes !== '' ? $notes : null,
                    ':pub' => $isPublished ? 1 : 0,
                    ':uid' => $admin['user_id'],
                    ':id' => $id,
                ]);
                $savedId = $id;
            } else {
                if ($serialNumber === 0) {
                    $maxSerial = (int)$pdo->query('SELECT COALESCE(MAX(serial_number), 0) FROM cooperative_societies')->fetchColumn();
                    $serialNumber = $maxSerial + 1;
                }
                $savedId = generate_uuid_v4();
                $stmt = $pdo->prepare(
                    'INSERT INTO cooperative_societies
                     (id, serial_number, name, registration_no, division, district, tehsil, address, society_status, notes, is_published, created_by, updated_by)
                     VALUES
                     (:id, :serial_no, :name, :reg_no, :division, :district, :tehsil, :address, :soc_status, :notes, :pub, :created_by, :updated_by)'
                );
                $stmt->execute([
                    ':id' => $savedId,
                    ':serial_no' => $serialNumber,
                    ':name' => $name,
                    ':reg_no' => $registrationNo,
                    ':division' => $division,
                    ':district' => $district,
                    ':tehsil' => $tehsil,
                    ':address' => $address,
                    ':soc_status' => $socStatus,
                    ':notes' => $notes !== '' ? $notes : null,
                    ':pub' => $isPublished ? 1 : 0,
                    ':created_by' => $admin['user_id'],
                    ':updated_by' => $admin['user_id'],
                ]);
            }

            $fetch = $pdo->prepare('SELECT * FROM cooperative_societies WHERE id = :id LIMIT 1');
            $fetch->execute([':id' => $savedId]);
            $savedRow = $fetch->fetch();
            if (!$savedRow) {
                json_error('Cooperative society record not found after save.', 404);
            }

            json_response([
                'success' => true,
                'data' => format_society_row($savedRow),
            ]);
        }

        if ($method === 'DELETE') {
            $admin = require_admin_role(['super_admin', 'admin'], true);
            $body = read_json_body(4096);
            $id = sanitize_text((string)($body['id'] ?? $_GET['id'] ?? ''), 64);
            if ($id === '' || !is_valid_uuid($id)) {
                json_error('Invalid cooperative society identifier.', 400);
            }
            $stmt = $pdo->prepare('DELETE FROM cooperative_societies WHERE id = :id');
            $stmt->execute([':id' => $id]);
            log_security_event('site_settings_updated', 'admin', $admin['user_id'], $admin['email']);
            json_response(['success' => true]);
        }

        json_error('Method not allowed.', 405);
    }

    // ========================================================================
    // 6. DEVOPS / LIVE WEBSITE CONTENT OVERRIDES
    // ========================================================================
    if ($resource === 'overrides') {
        if ($method === 'GET') {
            $stmt = $pdo->query('SELECT * FROM site_content_overrides ORDER BY updated_at DESC LIMIT 2000');
            json_response([
                'success' => true,
                'data' => array_map('format_override_row', $stmt->fetchAll()),
            ]);
        }

        if ($method === 'POST' || $method === 'PUT') {
            $member = require_member_editor();
            $body = read_json_body(65536);

            $pagePath = trim((string)($body['pagePath'] ?? ''));
            $blockKey = trim((string)($body['blockKey'] ?? ''));
            $tagName = sanitize_text((string)($body['tagName'] ?? 'text'), 40) ?: 'text';
            $originalText = sanitize_multiline(isset($body['originalText']) ? (string)$body['originalText'] : '', 10000);
            $editedText = sanitize_multiline(isset($body['editedText']) ? (string)$body['editedText'] : '', 10000);

            $validPath = $pagePath === '__global__' || (str_starts_with($pagePath, '/') && !str_starts_with($pagePath, '//'));
            if (!$validPath || strlen($pagePath) > 191 || $blockKey === '' || strlen($blockKey) > 255) {
                json_error('Invalid content edit payload.', 400);
            }
            if (mb_strlen($originalText, 'UTF-8') > 10000 || mb_strlen($editedText, 'UTF-8') > 10000) {
                json_error('Edited text cannot exceed 10,000 characters.', 400);
            }

            $normOrig = trim((string)preg_replace('/\s+/', ' ', $originalText));
            $normEdit = trim((string)preg_replace('/\s+/', ' ', $editedText));

            if ($normEdit === $normOrig) {
                $del = $pdo->prepare('DELETE FROM site_content_overrides WHERE page_path = :p AND block_key = :k');
                $del->execute([':p' => $pagePath, ':k' => $blockKey]);
                json_response(['success' => true, 'data' => ['override' => null, 'deleted' => true]]);
            }

            $newId = generate_uuid_v4();
            $stmt = $pdo->prepare(
                'INSERT INTO site_content_overrides (id, page_path, block_key, tag_name, original_text, edited_text, updated_by)
                 VALUES (:id, :p, :k, :tag, :orig, :edit, :uid)
                 ON DUPLICATE KEY UPDATE
                  tag_name = VALUES(tag_name),
                  original_text = VALUES(original_text),
                  edited_text = VALUES(edited_text),
                  updated_by = VALUES(updated_by)'
            );
            $stmt->execute([
                ':id' => $newId,
                ':p' => $pagePath,
                ':k' => $blockKey,
                ':tag' => $tagName,
                ':orig' => $originalText,
                ':edit' => $editedText,
                ':uid' => $member['user_id'],
            ]);

            $fetch = $pdo->prepare('SELECT * FROM site_content_overrides WHERE page_path = :p AND block_key = :k LIMIT 1');
            $fetch->execute([':p' => $pagePath, ':k' => $blockKey]);
            $saved = $fetch->fetch();

            json_response([
                'success' => true,
                'data' => [
                    'override' => $saved ? format_override_row($saved) : null,
                    'deleted' => false,
                ],
            ]);
        }

        if ($method === 'DELETE') {
            require_member_editor();
            $body = read_json_body(8192);
            $pagePath = trim((string)($body['pagePath'] ?? $_GET['pagePath'] ?? ''));

            $validPath = $pagePath === '__global__' || (str_starts_with($pagePath, '/') && !str_starts_with($pagePath, '//'));
            if (!$validPath) {
                json_error('Invalid page path.', 400);
            }

            if ($action === 'reset-page') {
                $stmt = $pdo->prepare('DELETE FROM site_content_overrides WHERE page_path = :p');
                $stmt->execute([':p' => $pagePath]);
                json_response(['success' => true]);
            }

            $blockKey = trim((string)($body['blockKey'] ?? $_GET['blockKey'] ?? ''));
            if ($blockKey === '') {
                json_error('Invalid reset target.', 400);
            }

            $stmt = $pdo->prepare('DELETE FROM site_content_overrides WHERE page_path = :p AND block_key = :k');
            $stmt->execute([':p' => $pagePath, ':k' => $blockKey]);
            log_security_event('site_settings_updated', 'admin', $admin['user_id'], $admin['email']);
            json_response(['success' => true]);
        }

        json_error('Method not allowed.', 405);
    }

    json_error('Unsupported content resource.', 404);
} catch (Throwable $e) {
    error_log('[RLA API content.php] ' . $e->getMessage());
    json_error('Unable to process content request.', 500);
}
