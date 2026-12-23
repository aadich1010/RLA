<?php
declare(strict_types=1);

/**
 * ============================================================================
 * REHMAT LAW ASSOCIATES — AUTHENTICATION & ACCOUNT SECURITY API (/api/auth.php)
 * ============================================================================
 * Handles:
 *  - CSRF token bootstrap (?action=csrf)
 *  - Counsel Portal Admin login, logout (server-side JTI revocation), session check,
 *    password verification, strong password change
 *  - End-to-end Forgot Password & 20-minute single-use Reset Password flow
 *    for both Counsel Portal (admin) and DevOps Live Editor (member)
 *  - DevOps / Member Live Website Editor login, session check, logout, password change
 *  - Lightweight healthcheck (?action=health)
 * ============================================================================
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/mailer.php';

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

// Dummy bcrypt hash used to equalize response timing when an account does not exist
const DUMMY_PASSWORD_HASH = '$2y$12$u0K3v0eP8qX5wJ1rZ9nM0eR4tY6uI8oP2aS4dF6gH8jK0lM2nB4vC';
const MAX_LOGIN_FAILED_ATTEMPTS = 5;
const LOGIN_LOCKOUT_WINDOW_SECONDS = 900; // 15 minutes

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

function send_rate_limited_response(string $message, int $retryAfterSeconds, ?string $lockedUntil = null): never
{
    $safeRetry = max(1, $retryAfterSeconds);
    header('Retry-After: ' . $safeRetry);
    json_error($message, 429, [
        'code' => 'RATE_LIMITED',
        'retryAfterSeconds' => $safeRetry,
        'lockedUntil' => $lockedUntil ?? gmdate('Y-m-d\TH:i:s\Z', time() + $safeRetry),
        'remainingAttempts' => 0,
    ]);
}

function is_worker_client_login(): bool
{
    $mode = strtolower(trim((string)($_SERVER['HTTP_X_CLIENT_MODE'] ?? '')));
    return $mode === 'worker';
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
    // CSRF TOKEN BOOTSTRAP (Double-Submit Cookie)
    // ------------------------------------------------------------------------
    if ($action === 'csrf' && $method === 'GET') {
        $csrfToken = ensure_csrf_cookie(false);
        json_response([
            'success' => true,
            'csrfToken' => $csrfToken,
        ]);
    }

    // ------------------------------------------------------------------------
    // GET CURRENT ADMIN SESSION
    // ------------------------------------------------------------------------
    if ($action === 'me' && $method === 'GET') {
        ensure_csrf_cookie(false);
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
        $isWorkerMode = is_worker_client_login();
        verify_csrf_and_origin(!$isWorkerMode);

        $body = read_json_body(16384);
        $clientIp = extract_client_ip();

        // Burst cap per IP (25 requests / 15 min) + strict 10 failed attempts / 15 min per IP
        $ipReq = check_rate_limit('admin-login:ip-req:' . $clientIp, 25, LOGIN_LOCKOUT_WINDOW_SECONDS, true);
        if (!$ipReq['allowed']) {
            $mins = (int)ceil($ipReq['retryAfterSeconds'] / 60);
            send_rate_limited_response(
                "Too many sign-in requests from your network. Please wait {$mins} minute(s) before trying again.",
                (int)$ipReq['retryAfterSeconds'],
                $ipReq['lockedUntil']
            );
        }

        $ipFailBucket = 'admin-login:ip-fail:' . $clientIp;
        $ipFailStatus = check_rate_limit($ipFailBucket, 10, LOGIN_LOCKOUT_WINDOW_SECONDS, false);
        if (!$ipFailStatus['allowed']) {
            $mins = (int)ceil($ipFailStatus['retryAfterSeconds'] / 60);
            send_rate_limited_response(
                "Too many failed login attempts from your IP address. Temporarily locked for {$mins} minute(s).",
                (int)$ipFailStatus['retryAfterSeconds'],
                $ipFailStatus['lockedUntil']
            );
        }

        $rawIdentifier = sanitize_text((string)($body['email'] ?? $body['username'] ?? ''), 254);
        $password = (string)($body['password'] ?? '');
        $redirectTo = isset($body['redirectTo']) ? (string)$body['redirectTo'] : null;

        if (strlen($rawIdentifier) < 3 || strlen($password) < 6 || strlen($password) > 128) {
            json_error('Please enter a valid administrator username/email and password.', 400);
        }

        $resolvedEmail = resolve_login_email($rawIdentifier);
        $acctBucket = 'admin-login:acct:' . hash('sha256', $resolvedEmail);
        $acctStatus = check_rate_limit($acctBucket, MAX_LOGIN_FAILED_ATTEMPTS, LOGIN_LOCKOUT_WINDOW_SECONDS, false);
        if (!$acctStatus['allowed']) {
            $mins = (int)ceil($acctStatus['retryAfterSeconds'] / 60);
            send_rate_limited_response(
                "This account is temporarily locked after repeated failed sign-in attempts. Try again in {$mins} minute(s).",
                (int)$acctStatus['retryAfterSeconds'],
                $acctStatus['lockedUntil']
            );
        }

        $pdo = get_db();
        ensure_security_tables($pdo);
        $stmt = $pdo->prepare(
            'SELECT id, user_id, email, password_hash, full_name, role, is_active
             FROM admin_users
             WHERE LOWER(email) = :email
             LIMIT 1'
        );
        $stmt->execute([':email' => $resolvedEmail]);
        $row = $stmt->fetch();

        $hashToVerify = ($row && !empty($row['password_hash'])) ? (string)$row['password_hash'] : DUMMY_PASSWORD_HASH;
        $passwordValid = password_verify($password, $hashToVerify);

        if (!$row || !(bool)$row['is_active'] || !$passwordValid) {
            $acctAfter = check_rate_limit($acctBucket, MAX_LOGIN_FAILED_ATTEMPTS, LOGIN_LOCKOUT_WINDOW_SECONDS, true);
            check_rate_limit($ipFailBucket, 10, LOGIN_LOCKOUT_WINDOW_SECONDS, true);
            log_security_event('admin_login_failed', 'admin', $row ? (string)$row['user_id'] : null, $resolvedEmail, [
                'hits' => $acctAfter['hits'],
                'remaining' => $acctAfter['remaining'],
            ]);

            if ($acctAfter['hits'] >= MAX_LOGIN_FAILED_ATTEMPTS) {
                $mins = (int)ceil(max(1, (int)$acctAfter['retryAfterSeconds']) / 60);
                log_security_event('admin_login_locked', 'admin', $row ? (string)$row['user_id'] : null, $resolvedEmail);
                send_rate_limited_response(
                    "Account temporarily locked after " . MAX_LOGIN_FAILED_ATTEMPTS . " failed sign-in attempts. Try again in {$mins} minute(s).",
                    (int)($acctAfter['retryAfterSeconds'] ?: LOGIN_LOCKOUT_WINDOW_SECONDS),
                    $acctAfter['lockedUntil']
                );
            }

            $rem = (int)$acctAfter['remaining'];
            $suffix = $rem <= 2 ? " ({$rem} attempt" . ($rem === 1 ? '' : 's') . ' remaining before 15-minute lockout.)' : '';
            json_error('Invalid administrator username/email or password.' . $suffix, 401, [
                'remainingAttempts' => $rem,
            ]);
        }

        clear_rate_limit($acctBucket);
        clear_rate_limit($ipFailBucket);

        $token = jwt_encode([
            'sub' => (string)$row['user_id'],
            'email' => (string)$row['email'],
            'role' => (string)$row['role'],
            'scope' => 'admin',
        ]);

        set_auth_cookie(ADMIN_COOKIE_NAME, $token, JWT_TTL_SECONDS);
        $csrfToken = ensure_csrf_cookie(true);

        $weakPasswordWarning = !is_password_policy_compliant($password);
        log_security_event('admin_login_success', 'admin', (string)$row['user_id'], (string)$row['email'], [
            'role' => (string)$row['role'],
            'workerMode' => $isWorkerMode,
        ]);

        $responseData = [
            'redirectUrl' => sanitize_admin_redirect($redirectTo),
            'csrfToken' => $csrfToken,
            'weakPasswordWarning' => $weakPasswordWarning,
            'user' => [
                'id' => (string)$row['id'],
                'user_id' => (string)$row['user_id'],
                'email' => (string)$row['email'],
                'full_name' => (string)$row['full_name'],
                'role' => (string)$row['role'],
            ],
        ];

        // Return raw JWT in JSON ONLY for the headless Chambers Sync Worker CLI;
        // browser sessions authenticate strictly via HttpOnly; Secure; SameSite=Strict cookies.
        if ($isWorkerMode) {
            $responseData['token'] = $token;
        }

        json_response([
            'success' => true,
            'data' => $responseData,
        ]);
    }

    // ------------------------------------------------------------------------
    // COUNSEL PORTAL ADMIN LOGOUT (With Server-Side JWT Revocation)
    // ------------------------------------------------------------------------
    if ($action === 'logout' && $method === 'POST') {
        verify_csrf_and_origin(true);
        $rawToken = extract_bearer_token() ?? ($_COOKIE[ADMIN_COOKIE_NAME] ?? null);
        $admin = get_authenticated_admin();
        if ($rawToken) {
            revoke_jwt_token($rawToken, 'admin', $admin['user_id'] ?? null);
        }
        if ($admin) {
            log_security_event('admin_logout', 'admin', $admin['user_id'], $admin['email']);
        }
        clear_auth_cookie(ADMIN_COOKIE_NAME);
        ensure_csrf_cookie(true);
        json_response(['success' => true]);
    }

    // ------------------------------------------------------------------------
    // VERIFY CURRENT ADMIN PASSWORD (Step 2 of 3-Step Protected Delete)
    // ------------------------------------------------------------------------
    if ($action === 'verify-password' && $method === 'POST') {
        $admin = require_admin(true);
        $clientIp = extract_client_ip();
        $pwBucket = 'admin-verify-pw:' . $admin['user_id'] . ':' . $clientIp;
        $pwRate = check_rate_limit($pwBucket, 5, 900, false);
        if (!$pwRate['allowed']) {
            $mins = (int)ceil($pwRate['retryAfterSeconds'] / 60);
            send_rate_limited_response(
                "Too many incorrect password confirmations. Please wait {$mins} minute(s).",
                (int)$pwRate['retryAfterSeconds'],
                $pwRate['lockedUntil']
            );
        }

        $body = read_json_body(8192);
        $password = (string)($body['password'] ?? '');

        if ($password === '') {
            json_error('Please enter your administrator password.', 400);
        }

        if (!verify_admin_password_for_user($admin['user_id'], $password)) {
            $after = check_rate_limit($pwBucket, 5, 900, true);
            log_security_event('admin_password_verify_failed', 'admin', $admin['user_id'], $admin['email']);
            if ($after['hits'] >= 5) {
                send_rate_limited_response(
                    'Too many incorrect password confirmations. Please wait 15 minutes before retrying.',
                    (int)($after['retryAfterSeconds'] ?: 900),
                    $after['lockedUntil']
                );
            }
            json_error('Incorrect administrator password. Access denied.', 403);
        }

        clear_rate_limit($pwBucket);
        json_response(['success' => true]);
    }

    // ------------------------------------------------------------------------
    // CHANGE CURRENT ADMIN PASSWORD (Strong Policy + Session Invalidation)
    // ------------------------------------------------------------------------
    if ($action === 'change-password' && $method === 'POST') {
        $admin = require_admin(true);
        $clientIp = extract_client_ip();
        $chgBucket = 'admin-change-pw:' . $admin['user_id'] . ':' . $clientIp;
        $chgRate = check_rate_limit($chgBucket, 5, 900, false);
        if (!$chgRate['allowed']) {
            $mins = (int)ceil($chgRate['retryAfterSeconds'] / 60);
            send_rate_limited_response(
                "Too many password change attempts. Please wait {$mins} minute(s).",
                (int)$chgRate['retryAfterSeconds'],
                $chgRate['lockedUntil']
            );
        }

        $body = read_json_body(8192);
        $currentPassword = (string)($body['currentPassword'] ?? '');
        $newPassword = (string)($body['newPassword'] ?? '');

        if (!verify_admin_password_for_user($admin['user_id'], $currentPassword)) {
            check_rate_limit($chgBucket, 5, 900, true);
            log_security_event('admin_password_change_failed', 'admin', $admin['user_id'], $admin['email']);
            json_error('Current password is incorrect.', 403);
        }

        $policy = validate_strong_password($newPassword);
        if (!$policy['valid']) {
            json_error($policy['errors'][0], 400, ['passwordErrors' => $policy['errors']]);
        }

        if ($currentPassword === $newPassword) {
            json_error('New password must be different from your current password.', 400);
        }

        $newHash = hash_password_strong($newPassword);
        $pdo = get_db();
        ensure_security_tables($pdo);
        $stmt = $pdo->prepare('UPDATE admin_users SET password_hash = :h WHERE user_id = :uid');
        $stmt->execute([':h' => $newHash, ':uid' => $admin['user_id']]);

        // Invalidate all previously issued sessions/tokens for this user, then issue a fresh token for this browser
        invalidate_all_user_tokens($pdo, 'admin', $admin['user_id'], time() - 1);
        clear_rate_limit($chgBucket);

        $freshToken = jwt_encode([
            'sub' => $admin['user_id'],
            'email' => $admin['email'],
            'role' => $admin['role'],
            'scope' => 'admin',
        ]);
        set_auth_cookie(ADMIN_COOKIE_NAME, $freshToken, JWT_TTL_SECONDS);
        $csrfToken = ensure_csrf_cookie(true);

        log_security_event('admin_password_changed', 'admin', $admin['user_id'], $admin['email']);

        json_response([
            'success' => true,
            'csrfToken' => $csrfToken,
            'message' => 'Administrator password updated successfully. All other active sessions have been signed out.',
        ]);
    }

    // ------------------------------------------------------------------------
    // FORGOT PASSWORD (Request 20-Minute Single-Use Reset Link via Email)
    // ------------------------------------------------------------------------
    if ($action === 'forgot-password' && $method === 'POST') {
        verify_csrf_and_origin(true);
        $body = read_json_body(8192);
        $clientIp = extract_client_ip();

        $ipRate = check_rate_limit('forgot-pw:ip:' . $clientIp, 3, 900, true);
        if (!$ipRate['allowed']) {
            $mins = (int)ceil($ipRate['retryAfterSeconds'] / 60);
            send_rate_limited_response(
                "Too many password reset requests. Please wait {$mins} minute(s) before trying again.",
                (int)$ipRate['retryAfterSeconds'],
                $ipRate['lockedUntil']
            );
        }

        $rawIdentifier = sanitize_text((string)($body['email'] ?? ''), 254);
        $scope = strtolower(trim((string)($body['scope'] ?? 'admin')));
        if (!in_array($scope, ['admin', 'member'], true)) {
            $scope = 'admin';
        }

        if (strlen($rawIdentifier) < 3) {
            json_error('Please enter your account username or email address.', 400);
        }

        $resolvedEmail = resolve_login_email($rawIdentifier);
        if (!filter_var($resolvedEmail, FILTER_VALIDATE_EMAIL)) {
            json_error('Please enter a valid account email address or username.', 400);
        }

        $emailRate = check_rate_limit('forgot-pw:acct:' . $scope . ':' . hash('sha256', $resolvedEmail), 3, 900, true);
        if (!$emailRate['allowed']) {
            $mins = (int)ceil($emailRate['retryAfterSeconds'] / 60);
            send_rate_limited_response(
                "A password reset was recently requested for this account. Please wait {$mins} minute(s) before requesting another link.",
                (int)$emailRate['retryAfterSeconds'],
                $emailRate['lockedUntil']
            );
        }

        // Generic response prevents account enumeration regardless of whether email exists
        $genericMessage = 'If an active account matches that email address, a secure password reset link (valid for 20 minutes) has been dispatched.';

        $pdo = get_db();
        ensure_security_tables($pdo);

        $table = $scope === 'member' ? 'member_users' : 'admin_users';
        $stmt = $pdo->prepare(
            "SELECT user_id, email, full_name, is_active FROM {$table} WHERE LOWER(email) = :email LIMIT 1"
        );
        $stmt->execute([':email' => $resolvedEmail]);
        $account = $stmt->fetch();

        if ($account && (bool)$account['is_active']) {
            $userId = (string)$account['user_id'];
            $targetEmail = (string)$account['email'];
            $fullName = (string)($account['full_name'] ?? 'Authorized User');

            // Invalidate any prior unused reset tokens for this account
            $invStmt = $pdo->prepare(
                'UPDATE password_reset_tokens SET used_at = UTC_TIMESTAMP() WHERE scope = :sc AND user_id = :uid AND used_at IS NULL'
            );
            $invStmt->execute([':sc' => $scope, ':uid' => $userId]);

            $rawToken = bin2hex(random_bytes(32)); // 256-bit cryptographically secure token
            $tokenHash = hash('sha256', $rawToken);
            $expiresAt = gmdate('Y-m-d H:i:s', time() + PASSWORD_RESET_TTL_SECONDS);

            $ins = $pdo->prepare(
                'INSERT INTO password_reset_tokens (id, scope, user_id, email, token_hash, requested_ip, expires_at)
                 VALUES (:id, :sc, :uid, :em, :hash, :ip, :exp)'
            );
            $ins->execute([
                ':id' => generate_uuid_v4(),
                ':sc' => $scope,
                ':uid' => $userId,
                ':em' => $targetEmail,
                ':hash' => $tokenHash,
                ':ip' => substr($clientIp, 0, 64),
                ':exp' => $expiresAt,
            ]);

            $siteUrl = resolve_public_site_url();
            $resetUrl = $siteUrl . '/reset-password?token=' . rawurlencode($rawToken) . '&portal=' . rawurlencode($scope);
            $portalLabel = $scope === 'member' ? 'DevOps Live Website Editor' : 'Counsel Portal Admin CMS';
            $expiryMins = (int)round(PASSWORD_RESET_TTL_SECONDS / 60);

            $mailContent = build_password_reset_email($fullName, $resetUrl, $portalLabel, $expiryMins);
            $delivery = send_transactional_email(
                $targetEmail,
                $mailContent['subject'],
                $mailContent['html'],
                $mailContent['text']
            );

            log_security_event('password_reset_requested', $scope, $userId, $targetEmail, [
                'emailSent' => $delivery['sent'],
                'provider' => $delivery['provider'],
            ]);
        } else {
            log_security_event('password_reset_unknown_account', $scope, null, $resolvedEmail);
        }

        json_response([
            'success' => true,
            'message' => $genericMessage,
        ]);
    }

    // ------------------------------------------------------------------------
    // VERIFY PASSWORD RESET TOKEN (Pre-flight check on /reset-password page)
    // ------------------------------------------------------------------------
    if ($action === 'verify-reset-token' && $method === 'GET') {
        ensure_csrf_cookie(false);
        $clientIp = extract_client_ip();
        $rate = check_rate_limit('verify-reset:' . $clientIp, 10, 900, true);
        if (!$rate['allowed']) {
            send_rate_limited_response(
                'Too many token verification requests. Please try again later.',
                (int)$rate['retryAfterSeconds'],
                $rate['lockedUntil']
            );
        }

        $rawToken = trim((string)($_GET['token'] ?? ''));
        if (!preg_match('/^[a-f0-9]{64}$/', $rawToken)) {
            json_response(['valid' => false, 'error' => 'This password reset link is invalid or malformed.']);
        }

        $pdo = get_db();
        ensure_security_tables($pdo);
        $stmt = $pdo->prepare(
            'SELECT scope, email, expires_at, used_at
             FROM password_reset_tokens
             WHERE token_hash = :hash
             LIMIT 1'
        );
        $stmt->execute([':hash' => hash('sha256', $rawToken)]);
        $row = $stmt->fetch();

        if (!$row || $row['used_at'] !== null) {
            json_response(['valid' => false, 'error' => 'This password reset link has already been used or is invalid.']);
        }

        $expTs = strtotime((string)$row['expires_at'] . ' UTC');
        if ($expTs === false || $expTs <= time()) {
            json_response(['valid' => false, 'error' => 'This password reset link has expired. Please request a new reset link.']);
        }

        json_response([
            'valid' => true,
            'scope' => (string)$row['scope'],
            'maskedEmail' => mask_email_address((string)$row['email']),
            'expiresAt' => to_iso_timestamp((string)$row['expires_at']),
        ]);
    }

    // ------------------------------------------------------------------------
    // COMPLETE PASSWORD RESET (Consumes Single-Use Token + Revokes Sessions)
    // ------------------------------------------------------------------------
    if ($action === 'reset-password' && $method === 'POST') {
        verify_csrf_and_origin(true);
        $clientIp = extract_client_ip();
        $rate = check_rate_limit('reset-pw:ip:' . $clientIp, 5, 900, true);
        if (!$rate['allowed']) {
            $mins = (int)ceil($rate['retryAfterSeconds'] / 60);
            send_rate_limited_response(
                "Too many password reset attempts. Please wait {$mins} minute(s) before trying again.",
                (int)$rate['retryAfterSeconds'],
                $rate['lockedUntil']
            );
        }

        $body = read_json_body(8192);
        $rawToken = trim((string)($body['token'] ?? ''));
        $newPassword = (string)($body['newPassword'] ?? '');
        $confirmPassword = (string)($body['confirmPassword'] ?? '');

        if (!preg_match('/^[a-f0-9]{64}$/', $rawToken)) {
            json_error('This password reset link is invalid or malformed.', 400);
        }
        if ($confirmPassword !== '' && $newPassword !== $confirmPassword) {
            json_error('New password and confirmation do not match.', 400);
        }

        $policy = validate_strong_password($newPassword);
        if (!$policy['valid']) {
            json_error($policy['errors'][0], 400, ['passwordErrors' => $policy['errors']]);
        }

        $pdo = get_db();
        ensure_security_tables($pdo);
        $tokenHash = hash('sha256', $rawToken);

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'SELECT id, scope, user_id, email, expires_at, used_at
                 FROM password_reset_tokens
                 WHERE token_hash = :hash
                 LIMIT 1
                 FOR UPDATE'
            );
            $stmt->execute([':hash' => $tokenHash]);
            $tokenRow = $stmt->fetch();

            if (!$tokenRow || $tokenRow['used_at'] !== null) {
                $pdo->rollBack();
                json_error('This password reset link has already been used or is no longer valid.', 400);
            }

            $expTs = strtotime((string)$tokenRow['expires_at'] . ' UTC');
            if ($expTs === false || $expTs <= time()) {
                $pdo->rollBack();
                json_error('This password reset link has expired. Please request a fresh link.', 400);
            }

            $scope = (string)$tokenRow['scope'];
            $userId = (string)$tokenRow['user_id'];
            $email = (string)$tokenRow['email'];
            $table = $scope === 'member' ? 'member_users' : 'admin_users';

            $newHash = hash_password_strong($newPassword);
            $updUser = $pdo->prepare("UPDATE {$table} SET password_hash = :h WHERE user_id = :uid AND is_active = 1");
            $updUser->execute([':h' => $newHash, ':uid' => $userId]);
            if ($updUser->rowCount() === 0) {
                $pdo->rollBack();
                json_error('Unable to reset password because this account is inactive or unavailable.', 400);
            }

            // Mark this token and any other outstanding tokens for this user as used
            $consume = $pdo->prepare(
                'UPDATE password_reset_tokens SET used_at = UTC_TIMESTAMP() WHERE scope = :sc AND user_id = :uid AND used_at IS NULL'
            );
            $consume->execute([':sc' => $scope, ':uid' => $userId]);

            // Revoke all previously issued sessions across all devices
            invalidate_all_user_tokens($pdo, $scope, $userId, time());

            $pdo->commit();
        } catch (Throwable $txErr) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $txErr;
        }

        // Clear any lockout buckets for this account & clear auth cookies so user signs in fresh
        $emailHash = hash('sha256', strtolower($email));
        clear_rate_limit(($scope === 'member' ? 'member-login:acct:' : 'admin-login:acct:') . $emailHash);
        clear_auth_cookie(ADMIN_COOKIE_NAME);
        clear_auth_cookie(MEMBER_COOKIE_NAME);
        ensure_csrf_cookie(true);

        log_security_event('password_reset_completed', $scope, $userId, $email);

        json_response([
            'success' => true,
            'scope' => $scope,
            'redirectUrl' => $scope === 'member' ? '/member/login' : '/admin/login',
            'message' => 'Your password has been reset successfully. Please sign in with your new password.',
        ]);
    }

    // ------------------------------------------------------------------------
    // DEVOPS / MEMBER LIVE WEBSITE EDITOR LOGIN
    // ------------------------------------------------------------------------
    if ($action === 'member-login' && $method === 'POST') {
        verify_csrf_and_origin(true);
        $body = read_json_body(16384);
        $clientIp = extract_client_ip();

        $ipReq = check_rate_limit('member-login:ip-req:' . $clientIp, 25, LOGIN_LOCKOUT_WINDOW_SECONDS, true);
        if (!$ipReq['allowed']) {
            $mins = (int)ceil($ipReq['retryAfterSeconds'] / 60);
            send_rate_limited_response(
                "Too many sign-in attempts from your network. Please wait {$mins} minute(s) before trying again.",
                (int)$ipReq['retryAfterSeconds'],
                $ipReq['lockedUntil']
            );
        }

        $ipFailBucket = 'member-login:ip-fail:' . $clientIp;
        $ipFailStatus = check_rate_limit($ipFailBucket, 10, LOGIN_LOCKOUT_WINDOW_SECONDS, false);
        if (!$ipFailStatus['allowed']) {
            $mins = (int)ceil($ipFailStatus['retryAfterSeconds'] / 60);
            send_rate_limited_response(
                "Too many failed login attempts from your IP address. Temporarily locked for {$mins} minute(s).",
                (int)$ipFailStatus['retryAfterSeconds'],
                $ipFailStatus['lockedUntil']
            );
        }

        $rawIdentifier = sanitize_text((string)($body['email'] ?? $body['username'] ?? ''), 254);
        $password = (string)($body['password'] ?? '');
        $redirectTo = isset($body['redirectTo']) ? (string)$body['redirectTo'] : null;

        if (strlen($rawIdentifier) < 3 || strlen($password) < 6 || strlen($password) > 128) {
            json_error('Please enter a valid username/email and password.', 400);
        }

        $resolvedEmail = resolve_login_email($rawIdentifier);
        $acctBucket = 'member-login:acct:' . hash('sha256', $resolvedEmail);
        $acctStatus = check_rate_limit($acctBucket, MAX_LOGIN_FAILED_ATTEMPTS, LOGIN_LOCKOUT_WINDOW_SECONDS, false);
        if (!$acctStatus['allowed']) {
            $mins = (int)ceil($acctStatus['retryAfterSeconds'] / 60);
            send_rate_limited_response(
                "This account is temporarily locked due to repeated failed sign-in attempts. Try again in {$mins} minute(s).",
                (int)$acctStatus['retryAfterSeconds'],
                $acctStatus['lockedUntil']
            );
        }

        $pdo = get_db();
        ensure_security_tables($pdo);
        $stmt = $pdo->prepare(
            'SELECT id, user_id, email, password_hash, full_name, is_active
             FROM member_users
             WHERE LOWER(email) = :email
             LIMIT 1'
        );
        $stmt->execute([':email' => $resolvedEmail]);
        $row = $stmt->fetch();

        $hashToVerify = ($row && !empty($row['password_hash'])) ? (string)$row['password_hash'] : DUMMY_PASSWORD_HASH;
        $passwordValid = password_verify($password, $hashToVerify);

        if (!$row || !(bool)$row['is_active'] || !$passwordValid) {
            $acctAfter = check_rate_limit($acctBucket, MAX_LOGIN_FAILED_ATTEMPTS, LOGIN_LOCKOUT_WINDOW_SECONDS, true);
            check_rate_limit($ipFailBucket, 10, LOGIN_LOCKOUT_WINDOW_SECONDS, true);
            log_security_event('member_login_failed', 'member', $row ? (string)$row['user_id'] : null, $resolvedEmail, [
                'hits' => $acctAfter['hits'],
                'remaining' => $acctAfter['remaining'],
            ]);

            if ($acctAfter['hits'] >= MAX_LOGIN_FAILED_ATTEMPTS) {
                $mins = (int)ceil(max(1, (int)$acctAfter['retryAfterSeconds']) / 60);
                log_security_event('member_login_locked', 'member', $row ? (string)$row['user_id'] : null, $resolvedEmail);
                send_rate_limited_response(
                    "Account temporarily locked after " . MAX_LOGIN_FAILED_ATTEMPTS . " failed sign-in attempts. Try again in {$mins} minute(s).",
                    (int)($acctAfter['retryAfterSeconds'] ?: LOGIN_LOCKOUT_WINDOW_SECONDS),
                    $acctAfter['lockedUntil']
                );
            }

            $rem = (int)$acctAfter['remaining'];
            $suffix = $rem <= 2 ? " ({$rem} attempt" . ($rem === 1 ? '' : 's') . ' remaining before 15-minute lockout.)' : '';
            json_error('Invalid DevOps username/email or password.' . $suffix, 401, [
                'remainingAttempts' => $rem,
            ]);
        }

        clear_rate_limit($acctBucket);
        clear_rate_limit($ipFailBucket);

        $token = jwt_encode([
            'sub' => (string)$row['user_id'],
            'email' => (string)$row['email'],
            'scope' => 'member',
        ]);

        set_auth_cookie(MEMBER_COOKIE_NAME, $token, JWT_TTL_SECONDS);
        $csrfToken = ensure_csrf_cookie(true);

        log_security_event('member_login_success', 'member', (string)$row['user_id'], (string)$row['email']);

        json_response([
            'success' => true,
            'data' => [
                'redirectUrl' => sanitize_member_redirect($redirectTo),
                'csrfToken' => $csrfToken,
                'weakPasswordWarning' => !is_password_policy_compliant($password),
                'editor' => [
                    'email' => (string)$row['email'],
                    'fullName' => (string)$row['full_name'],
                    'role' => 'member',
                ],
            ],
        ]);
    }

    // ------------------------------------------------------------------------
    // CHANGE MEMBER PASSWORD
    // ------------------------------------------------------------------------
    if ($action === 'member-change-password' && $method === 'POST') {
        $member = require_member_editor(true);
        $clientIp = extract_client_ip();
        $chgBucket = 'member-change-pw:' . $member['user_id'] . ':' . $clientIp;
        $chgRate = check_rate_limit($chgBucket, 5, 900, false);
        if (!$chgRate['allowed']) {
            $mins = (int)ceil($chgRate['retryAfterSeconds'] / 60);
            send_rate_limited_response(
                "Too many password change attempts. Please wait {$mins} minute(s).",
                (int)$chgRate['retryAfterSeconds'],
                $chgRate['lockedUntil']
            );
        }

        $body = read_json_body(8192);
        $currentPassword = (string)($body['currentPassword'] ?? '');
        $newPassword = (string)($body['newPassword'] ?? '');

        if (!verify_member_password_for_user($member['user_id'], $currentPassword)) {
            check_rate_limit($chgBucket, 5, 900, true);
            json_error('Current password is incorrect.', 403);
        }

        $policy = validate_strong_password($newPassword);
        if (!$policy['valid']) {
            json_error($policy['errors'][0], 400, ['passwordErrors' => $policy['errors']]);
        }

        if ($currentPassword === $newPassword) {
            json_error('New password must be different from your current password.', 400);
        }

        $pdo = get_db();
        ensure_security_tables($pdo);
        $stmt = $pdo->prepare('UPDATE member_users SET password_hash = :h WHERE user_id = :uid');
        $stmt->execute([':h' => hash_password_strong($newPassword), ':uid' => $member['user_id']]);

        invalidate_all_user_tokens($pdo, 'member', $member['user_id'], time() - 1);
        clear_rate_limit($chgBucket);

        $freshToken = jwt_encode([
            'sub' => $member['user_id'],
            'email' => $member['email'],
            'scope' => 'member',
        ]);
        set_auth_cookie(MEMBER_COOKIE_NAME, $freshToken, JWT_TTL_SECONDS);
        $csrfToken = ensure_csrf_cookie(true);

        log_security_event('member_password_changed', 'member', $member['user_id'], $member['email']);

        json_response([
            'success' => true,
            'csrfToken' => $csrfToken,
            'message' => 'DevOps editor password updated successfully.',
        ]);
    }

    // ------------------------------------------------------------------------
    // ACTIVATE EXISTING MEMBER EDITOR SESSION
    // ------------------------------------------------------------------------
    if ($action === 'member-activate' && $method === 'POST') {
        $member = require_member_editor(true);
        $body = read_json_body(4096);
        $redirectTo = isset($body['redirectTo']) ? (string)$body['redirectTo'] : null;

        json_response([
            'success' => true,
            'data' => [
                'redirectUrl' => sanitize_member_redirect($redirectTo),
                'editor' => [
                    'email' => $member['email'],
                    'fullName' => $member['full_name'],
                    'role' => 'member',
                ],
            ],
        ]);
    }

    // ------------------------------------------------------------------------
    // GET MEMBER LIVE EDITOR SESSION + OVERRIDES
    // ------------------------------------------------------------------------
    if ($action === 'member-session' && $method === 'GET') {
        ensure_csrf_cookie(false);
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
    // MEMBER LIVE EDITOR LOGOUT (With Server-Side JWT Revocation)
    // ------------------------------------------------------------------------
    if ($action === 'member-logout' && $method === 'POST') {
        verify_csrf_and_origin(true);
        $rawToken = extract_bearer_token() ?? ($_COOKIE[MEMBER_COOKIE_NAME] ?? null);
        $member = get_authenticated_member();
        if ($rawToken) {
            revoke_jwt_token($rawToken, 'member', $member['user_id'] ?? null);
        }
        if ($member) {
            log_security_event('member_logout', 'member', $member['user_id'], $member['email']);
        }
        clear_auth_cookie(MEMBER_COOKIE_NAME);
        ensure_csrf_cookie(true);
        json_response(['success' => true]);
    }

    json_error('Unsupported authentication endpoint or method.', 404);
} catch (Throwable $e) {
    error_log('[RLA API auth.php] ' . $e->getMessage());
    json_error('Authentication service encountered an unexpected error.', 500);
}
