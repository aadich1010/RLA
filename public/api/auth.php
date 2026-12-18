<?php
declare(strict_types=1);

/**
 * ============================================================================
 * REHMAT LAW ASSOCIATES — AUTHENTICATION & SESSION API (/api/auth.php)
 * ============================================================================
 * Handles:
 *  - Counsel Portal Admin login, logout, session check, password verify/change
 *  - DevOps / Member Live Website Editor login, session check, logout
 *  - Lightweight healthcheck
 * ============================================================================
 */

require_once __DIR__ . '/config.php';

apply_api_headers(false);

$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
$action = strtolower(trim((string)($_GET['action'] ?? '')));

if ($action === '') {
    if ($method === 'GET') {
        $action = 'me';
    } elseif ($method === 'POST') {
        $action = 'login';
    }
}

function sanitize_admin_redirect(?string $raw): string
{
    if ($raw === null || trim($raw) === '') return '/admin';
    $trimmed = trim($raw);
    if (!str_starts_with($trimmed, '/admin') || str_starts_with($trimmed, '//')) {
        return '/admin';
    }
    return $trimmed;
}

function sanitize_member_redirect(?string $raw): string
{
    if ($raw === null || trim($raw) === '') return '/';
    $trimmed = trim($raw);
    if (!str_starts_with($trimmed, '/') || str_starts_with($trimmed, '//') || str_starts_with($trimmed, '/admin')) {
        return '/';
    }
    return $trimmed;
}

try {
    // ------------------------------------------------------------------------
    // HEALTHCHECK
    // ------------------------------------------------------------------------
    if ($action === 'health' && $method === 'GET') {
        json_response([
            'status' => 'ok',
            'service' => 'rehmat-law-associates',
            'timestamp' => gmdate('Y-m-d\TH:i:s\Z'),
        ]);
    }

    // ------------------------------------------------------------------------
    // GET CURRENT ADMIN SESSION
    // ------------------------------------------------------------------------
    if ($action === 'me' && $method === 'GET') {
        $admin = get_authenticated_admin();
        if (!$admin) {
            json_response([
                'authenticated' => false,
                'user' => null,
                'pendingInquiriesCount' => 0,
            ]);
        }

        $pdo = get_db();
        $pendingCount = (int)$pdo->query("SELECT COUNT(*) FROM inquiries WHERE status = 'pending'")->fetchColumn();

        json_response([
            'authenticated' => true,
            'user' => $admin,
            'pendingInquiriesCount' => $pendingCount,
        ]);
    }

    // ------------------------------------------------------------------------
    // COUNSEL PORTAL ADMIN LOGIN
    // ------------------------------------------------------------------------
    if ($action === 'login' && $method === 'POST') {
        $body = read_json_body(16384);
        $clientIp = extract_client_ip();

        $ipRate = check_rate_limit('admin-login:ip:' . $clientIp, 12, 900, true);
        if (!$ipRate['allowed']) {
            $mins = (int)ceil($ipRate['retryAfterSeconds'] / 60);
            json_error("Too many login attempts. Please wait {$mins} minute(s) before trying again.", 429);
        }

        $rawIdentifier = sanitize_text((string)($body['email'] ?? $body['username'] ?? ''), 254);
        $password = (string)($body['password'] ?? '');
        $redirectTo = isset($body['redirectTo']) ? (string)$body['redirectTo'] : null;

        if (strlen($rawIdentifier) < 3 || strlen($password) < 6) {
            json_error('Please enter a valid administrator username/email and password.', 400);
        }

        $resolvedEmail = resolve_login_email($rawIdentifier);
        $acctBucket = 'admin-login:acct:' . $resolvedEmail;
        $acctStatus = check_rate_limit($acctBucket, 6, 900, false);
        if (!$acctStatus['allowed']) {
            $mins = (int)ceil($acctStatus['retryAfterSeconds'] / 60);
            json_error("This account is temporarily locked due to repeated failed sign-in attempts. Try again in {$mins} minute(s).", 429);
        }

        $pdo = get_db();
        $stmt = $pdo->prepare(
            'SELECT id, user_id, email, password_hash, full_name, role, is_active
             FROM admin_users
             WHERE LOWER(email) = :email
             LIMIT 1'
        );
        $stmt->execute([':email' => $resolvedEmail]);
        $row = $stmt->fetch();

        if (!$row || !(bool)$row['is_active'] || !password_verify($password, (string)$row['password_hash'])) {
            check_rate_limit($acctBucket, 6, 900, true);
            json_error('Invalid administrator username/email or password.', 401);
        }

        clear_rate_limit($acctBucket);

        $token = jwt_encode([
            'sub' => (string)$row['user_id'],
            'email' => (string)$row['email'],
            'role' => (string)$row['role'],
            'scope' => 'admin',
        ]);

        set_auth_cookie(ADMIN_COOKIE_NAME, $token, JWT_TTL_SECONDS);

        json_response([
            'success' => true,
            'data' => [
                'token' => $token,
                'redirectUrl' => sanitize_admin_redirect($redirectTo),
                'user' => [
                    'id' => (string)$row['id'],
                    'user_id' => (string)$row['user_id'],
                    'email' => (string)$row['email'],
                    'full_name' => (string)$row['full_name'],
                    'role' => (string)$row['role'],
                ],
            ],
        ]);
    }

    // ------------------------------------------------------------------------
    // COUNSEL PORTAL ADMIN LOGOUT
    // ------------------------------------------------------------------------
    if ($action === 'logout' && $method === 'POST') {
        clear_auth_cookie(ADMIN_COOKIE_NAME);
        json_response(['success' => true]);
    }

    // ------------------------------------------------------------------------
    // VERIFY CURRENT ADMIN PASSWORD (Step 2 of 3-Step Protected Delete)
    // ------------------------------------------------------------------------
    if ($action === 'verify-password' && $method === 'POST') {
        $admin = require_admin();
        $body = read_json_body(8192);
        $password = (string)($body['password'] ?? '');

        if ($password === '') {
            json_error('Please enter your administrator password.', 400);
        }

        if (!verify_admin_password_for_user($admin['user_id'], $password)) {
            json_error('Incorrect administrator password. Access denied.', 403);
        }

        json_response(['success' => true]);
    }

    // ------------------------------------------------------------------------
    // CHANGE CURRENT ADMIN PASSWORD
    // ------------------------------------------------------------------------
    if ($action === 'change-password' && $method === 'POST') {
        $admin = require_admin();
        $body = read_json_body(8192);
        $currentPassword = (string)($body['currentPassword'] ?? '');
        $newPassword = (string)($body['newPassword'] ?? '');

        if (!verify_admin_password_for_user($admin['user_id'], $currentPassword)) {
            json_error('Current password is incorrect.', 403);
        }
        if (strlen($newPassword) < 8) {
            json_error('New password must be at least 8 characters long.', 400);
        }

        $newHash = password_hash($newPassword, PASSWORD_BCRYPT, ['cost' => 12]);
        $pdo = get_db();
        $stmt = $pdo->prepare('UPDATE admin_users SET password_hash = :h WHERE user_id = :uid');
        $stmt->execute([':h' => $newHash, ':uid' => $admin['user_id']]);

        json_response(['success' => true, 'message' => 'Administrator password updated successfully.']);
    }

    // ------------------------------------------------------------------------
    // DEVOPS / MEMBER LIVE WEBSITE EDITOR LOGIN
    // ------------------------------------------------------------------------
    if ($action === 'member-login' && $method === 'POST') {
        $body = read_json_body(16384);
        $clientIp = extract_client_ip();

        $ipRate = check_rate_limit('member-login:ip:' . $clientIp, 12, 900, true);
        if (!$ipRate['allowed']) {
            $mins = (int)ceil($ipRate['retryAfterSeconds'] / 60);
            json_error("Too many login attempts. Please wait {$mins} minute(s) before trying again.", 429);
        }

        $rawIdentifier = sanitize_text((string)($body['email'] ?? $body['username'] ?? ''), 254);
        $password = (string)($body['password'] ?? '');
        $redirectTo = isset($body['redirectTo']) ? (string)$body['redirectTo'] : null;

        if (strlen($rawIdentifier) < 3 || strlen($password) < 6) {
            json_error('Please enter a valid username/email and password.', 400);
        }

        $resolvedEmail = resolve_login_email($rawIdentifier);
        $acctBucket = 'member-login:acct:' . $resolvedEmail;
        $acctStatus = check_rate_limit($acctBucket, 6, 900, false);
        if (!$acctStatus['allowed']) {
            $mins = (int)ceil($acctStatus['retryAfterSeconds'] / 60);
            json_error("This account is temporarily locked due to repeated failed sign-in attempts. Try again in {$mins} minute(s).", 429);
        }

        $pdo = get_db();
        $stmt = $pdo->prepare(
            'SELECT id, user_id, email, password_hash, full_name, is_active
             FROM member_users
             WHERE LOWER(email) = :email
             LIMIT 1'
        );
        $stmt->execute([':email' => $resolvedEmail]);
        $row = $stmt->fetch();

        if (!$row || !(bool)$row['is_active'] || !password_verify($password, (string)$row['password_hash'])) {
            check_rate_limit($acctBucket, 6, 900, true);
            json_error('Invalid DevOps username/email or password.', 401);
        }

        clear_rate_limit($acctBucket);

        $token = jwt_encode([
            'sub' => (string)$row['user_id'],
            'email' => (string)$row['email'],
            'scope' => 'member',
        ]);

        set_auth_cookie(MEMBER_COOKIE_NAME, $token, JWT_TTL_SECONDS);

        json_response([
            'success' => true,
            'data' => [
                'token' => $token,
                'redirectUrl' => sanitize_member_redirect($redirectTo),
                'editor' => [
                    'email' => (string)$row['email'],
                    'fullName' => (string)$row['full_name'],
                    'role' => 'member',
                ],
            ],
        ]);
    }

    // ------------------------------------------------------------------------
    // ACTIVATE EXISTING MEMBER EDITOR SESSION
    // ------------------------------------------------------------------------
    if ($action === 'member-activate' && $method === 'POST') {
        $member = get_authenticated_member();
        if (!$member) {
            json_error('Your session has expired. Please sign in again.', 401);
        }
        $body = read_json_body(4096);
        $redirectTo = isset($body['redirectTo']) ? (string)$body['redirectTo'] : null;

        json_response([
            'success' => true,
            'data' => [
                'redirectUrl' => sanitize_member_redirect($redirectTo),
            ],
        ]);
    }

    // ------------------------------------------------------------------------
    // GET MEMBER LIVE EDITOR SESSION + OVERRIDES
    // ------------------------------------------------------------------------
    if ($action === 'member-session' && $method === 'GET') {
        $member = get_authenticated_member();
        if (!$member) {
            json_response([
                'active' => false,
                'editor' => null,
                'overrides' => null,
            ]);
        }

        $pdo = get_db();
        $stmt = $pdo->query(
            'SELECT id, page_path, block_key, tag_name, original_text, edited_text, updated_by, created_at, updated_at
             FROM site_content_overrides
             ORDER BY updated_at DESC
             LIMIT 2000'
        );
        $overrides = [];
        foreach ($stmt->fetchAll() as $r) {
            $overrides[] = [
                'id' => (string)$r['id'],
                'page_path' => (string)$r['page_path'],
                'block_key' => (string)$r['block_key'],
                'tag_name' => (string)$r['tag_name'],
                'original_text' => (string)$r['original_text'],
                'edited_text' => (string)$r['edited_text'],
                'updated_by' => $r['updated_by'] !== null ? (string)$r['updated_by'] : null,
                'created_at' => to_iso_timestamp($r['created_at']),
                'updated_at' => to_iso_timestamp($r['updated_at']),
            ];
        }

        json_response([
            'active' => true,
            'editor' => [
                'email' => $member['email'],
                'fullName' => $member['full_name'],
                'role' => 'member',
            ],
            'overrides' => $overrides,
        ]);
    }

    // ------------------------------------------------------------------------
    // MEMBER LIVE EDITOR LOGOUT
    // ------------------------------------------------------------------------
    if ($action === 'member-logout' && $method === 'POST') {
        clear_auth_cookie(MEMBER_COOKIE_NAME);
        json_response(['success' => true]);
    }

    json_error('Unsupported authentication endpoint or method.', 404);
} catch (Throwable $e) {
    error_log('[RLA API auth.php] ' . $e->getMessage());
    json_error('Authentication service encountered an unexpected error.', 500);
}
