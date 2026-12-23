<?php
declare(strict_types=1);

/**
 * ============================================================================
 * REHMAT LAW ASSOCIATES — CONSULTATIONS & INQUIRIES API (/api/consultations.php)
 * ============================================================================
 * Public:
 *   POST /api/consultations.php                -> Submit consultation / contact inquiry
 *
 * Admin (Counsel Portal JWT required):
 *   GET  /api/consultations.php                -> Paginated inquiries (?status=&search=&page=&pageSize=)
 *   POST /api/consultations.php?action=create  -> Log walk-in/phone inquiry directly
 *   PUT/PATCH /api/consultations.php           -> Update inquiry status & internal notes
 *   DELETE /api/consultations.php              -> Password-verified archive to deleted_records + delete
 * ============================================================================
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/mailer.php';

apply_api_headers(false);

$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
$action = strtolower(trim((string)($_GET['action'] ?? '')));

function format_inquiry_row(array $row): array
{
    return [
        'id' => (string)$row['id'],
        'full_name' => (string)$row['full_name'],
        'phone' => (string)$row['phone'],
        'email' => $row['email'] !== null ? (string)$row['email'] : null,
        'practice_area' => $row['practice_area'] !== null ? (string)$row['practice_area'] : null,
        'message' => (string)$row['message'],
        'status' => (string)$row['status'],
        'internal_notes' => $row['internal_notes'] !== null ? (string)$row['internal_notes'] : null,
        'reviewed_by' => $row['reviewed_by'] !== null ? (string)$row['reviewed_by'] : null,
        'created_at' => to_iso_timestamp($row['created_at'] ?? null),
        'updated_at' => to_iso_timestamp($row['updated_at'] ?? null),
    ];
}

function send_optional_consultation_alert(array $data): void
{
    if (NOTIFICATION_ADMIN_EMAIL === '' || !filter_var(NOTIFICATION_ADMIN_EMAIL, FILTER_VALIDATE_EMAIL)) {
        return;
    }
    $safeName = trim((string)preg_replace('/[\r\n]+/', ' ', (string)($data['full_name'] ?? 'Client')));
    $subject = '[Rehmat Law Associates] New Consultation Inquiry — ' . $safeName;
    $body = implode("\n", [
        'A new consultation inquiry has been received via the Rehmat Law Associates website.',
        '',
        'Client Name   : ' . $safeName,
        'Phone         : ' . $data['phone'],
        'Email         : ' . ($data['email'] ?? 'Not provided'),
        'Practice Area : ' . ($data['practice_area'] ?? 'General Inquiry'),
        'Submitted At  : ' . gmdate('Y-m-d H:i:s') . ' UTC',
        '',
        'Message:',
        $data['message'],
    ]);
    $safeReplyEmail = trim((string)preg_replace('/[\r\n]+/', '', (string)($data['email'] ?? '')));
    $replyTo = ($safeReplyEmail !== '' && filter_var($safeReplyEmail, FILTER_VALIDATE_EMAIL)) ? $safeReplyEmail : null;
    $htmlBody = '<pre style="font-family:Segoe UI,Arial,sans-serif;white-space:pre-wrap;color:#0A1128;">'
        . htmlspecialchars($body, ENT_QUOTES | ENT_HTML5, 'UTF-8')
        . '</pre>';
    send_transactional_email(NOTIFICATION_ADMIN_EMAIL, $subject, $htmlBody, $body, $replyTo);
}

try {
    // ------------------------------------------------------------------------
    // ADMIN: LIST PAGINATED INQUIRIES
    // ------------------------------------------------------------------------
    if ($method === 'GET') {
        require_admin();
        $pdo = get_db();

        $status = strtolower(trim((string)($_GET['status'] ?? 'all')));
        $search = sanitize_text((string)($_GET['search'] ?? ''), 120);
        $page = max(1, (int)($_GET['page'] ?? 1));
        $pageSize = min(50, max(1, (int)($_GET['pageSize'] ?? 10)));
        $offset = ($page - 1) * $pageSize;

        $where = [];
        $params = [];

        if (in_array($status, ['pending', 'contacted', 'closed'], true)) {
            $where[] = 'status = :status';
            $params[':status'] = $status;
        }

        if ($search !== '') {
            $like = '%' . escape_like_pattern($search) . '%';
            $where[] = '(full_name LIKE :s1 OR phone LIKE :s2 OR email LIKE :s3 OR practice_area LIKE :s4 OR message LIKE :s5)';
            $params[':s1'] = $like;
            $params[':s2'] = $like;
            $params[':s3'] = $like;
            $params[':s4'] = $like;
            $params[':s5'] = $like;
        }

        $whereSql = count($where) > 0 ? 'WHERE ' . implode(' AND ', $where) : '';

        $countStmt = $pdo->prepare("SELECT COUNT(*) FROM inquiries {$whereSql}");
        $countStmt->execute($params);
        $total = (int)$countStmt->fetchColumn();

        $listStmt = $pdo->prepare(
            "SELECT * FROM inquiries {$whereSql} ORDER BY created_at DESC LIMIT :limit OFFSET :offset"
        );
        foreach ($params as $k => $v) {
            $listStmt->bindValue($k, $v, PDO::PARAM_STR);
        }
        $listStmt->bindValue(':limit', $pageSize, PDO::PARAM_INT);
        $listStmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $listStmt->execute();

        $items = array_map('format_inquiry_row', $listStmt->fetchAll());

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

    // ------------------------------------------------------------------------
    // POST: ADMIN WALK-IN CREATION OR PUBLIC CONSULTATION SUBMISSION
    // ------------------------------------------------------------------------
    if ($method === 'POST') {
        $body = read_json_body(32768);

        // Admin direct creation (?action=create or ?action=admin-create)
        if ($action === 'create' || $action === 'admin-create') {
            $admin = require_admin();
            $fullName = sanitize_text((string)($body['fullName'] ?? ''), 160);
            $phone = sanitize_text((string)($body['phone'] ?? ''), 40);
            $email = sanitize_nullable(isset($body['email']) ? (string)$body['email'] : null, 254);
            $practiceArea = sanitize_nullable(isset($body['practiceArea']) ? (string)$body['practiceArea'] : null, 120);
            $message = sanitize_text((string)($body['message'] ?? ''), 5000);
            $status = strtolower(trim((string)($body['status'] ?? 'pending')));
            $internalNotes = sanitize_nullable(isset($body['internalNotes']) ? (string)$body['internalNotes'] : null, 3000);

            if (mb_strlen($fullName) < 2) {
                json_error("Please enter the client's full name (at least 2 characters).", 400);
            }
            if (!preg_match('/^[+\d\s()-]{7,40}$/', $phone)) {
                json_error('Please enter a valid contact phone number.', 400);
            }
            if ($email !== null && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                json_error('Please enter a valid email address.', 400);
            }
            if (mb_strlen($message) < 10) {
                json_error('Please describe the legal matter (at least 10 characters).', 400);
            }
            if (!in_array($status, ['pending', 'contacted', 'closed'], true)) {
                $status = 'pending';
            }

            $id = generate_uuid_v4();
            $reviewedBy = $status === 'pending' ? null : $admin['user_id'];
            $pdo = get_db();
            $stmt = $pdo->prepare(
                'INSERT INTO inquiries (id, full_name, phone, email, practice_area, message, status, internal_notes, reviewed_by)
                 VALUES (:id, :full_name, :phone, :email, :practice_area, :message, :status, :internal_notes, :reviewed_by)'
            );
            $stmt->execute([
                ':id' => $id,
                ':full_name' => $fullName,
                ':phone' => $phone,
                ':email' => $email,
                ':practice_area' => $practiceArea,
                ':message' => $message,
                ':status' => $status,
                ':internal_notes' => $internalNotes,
                ':reviewed_by' => $reviewedBy,
            ]);

            $fetch = $pdo->prepare('SELECT * FROM inquiries WHERE id = :id LIMIT 1');
            $fetch->execute([':id' => $id]);
            $created = $fetch->fetch();

            json_response([
                'success' => true,
                'data' => $created ? format_inquiry_row($created) : null,
            ], 201);
        }

        // Public Consultation Intake (Origin/CSRF verified + Rate limited)
        verify_csrf_and_origin(true);
        $clientIp = extract_client_ip();
        $rate = check_rate_limit('inquiry:' . $clientIp, 5, 900, true);
        if (!$rate['allowed']) {
            $mins = (int)ceil($rate['retryAfterSeconds'] / 60);
            header('Retry-After: ' . (int)$rate['retryAfterSeconds']);
            json_error(
                "Too many consultation requests submitted recently. Please try again in {$mins} minute(s).",
                429,
                ['retryAfterSeconds' => (int)$rate['retryAfterSeconds'], 'lockedUntil' => $rate['lockedUntil']]
            );
        }

        // Honeypot anti-spam trap: silently succeed without storing spam
        $honeypot = trim((string)($body['website'] ?? ''));
        if ($honeypot !== '') {
            json_response([
                'success' => true,
                'message' => 'Your consultation inquiry has been received.',
            ], 201);
        }

        $fullName = sanitize_text((string)($body['fullName'] ?? ''), 160);
        $phone = sanitize_text((string)($body['phone'] ?? ''), 40);
        $email = sanitize_nullable(isset($body['email']) ? (string)$body['email'] : null, 254);
        $practiceArea = sanitize_nullable(isset($body['practiceArea']) ? (string)$body['practiceArea'] : null, 120);
        $message = sanitize_text((string)($body['message'] ?? ''), 5000);

        $fieldErrors = [];
        if (mb_strlen($fullName) < 2) {
            $fieldErrors['fullName'] = ['Please enter your full name (at least 2 characters).'];
        }
        if (!preg_match('/^[+\d\s()-]{7,40}$/', $phone)) {
            $fieldErrors['phone'] = ['Please enter a valid contact phone number.'];
        }
        if ($email !== null && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $fieldErrors['email'] = ['Please enter a valid email address.'];
        }
        if (mb_strlen($message) < 10) {
            $fieldErrors['message'] = ['Please briefly describe your legal matter (at least 10 characters).'];
        }

        if (count($fieldErrors) > 0) {
            json_error('Please review the highlighted fields and try again.', 400, ['fieldErrors' => $fieldErrors]);
        }

        $id = generate_uuid_v4();
        $pdo = get_db();
        $stmt = $pdo->prepare(
            "INSERT INTO inquiries (id, full_name, phone, email, practice_area, message, status)
             VALUES (:id, :full_name, :phone, :email, :practice_area, :message, 'pending')"
        );
        $stmt->execute([
            ':id' => $id,
            ':full_name' => $fullName,
            ':phone' => $phone,
            ':email' => $email,
            ':practice_area' => $practiceArea,
            ':message' => $message,
        ]);

        send_optional_consultation_alert([
            'full_name' => $fullName,
            'phone' => $phone,
            'email' => $email,
            'practice_area' => $practiceArea,
            'message' => $message,
        ]);

        json_response([
            'success' => true,
            'message' => 'Thank you. Your confidential consultation inquiry has been received by Rehmat Law Associates.',
        ], 201, ['X-RateLimit-Remaining' => (string)$rate['remaining']]);
    }

    // ------------------------------------------------------------------------
    // ADMIN: UPDATE INQUIRY STATUS & INTERNAL NOTES
    // ------------------------------------------------------------------------
    if ($method === 'PUT' || $method === 'PATCH') {
        $admin = require_admin();
        $body = read_json_body(16384);

        $id = trim((string)($body['id'] ?? ''));
        $status = strtolower(trim((string)($body['status'] ?? '')));
        $internalNotes = sanitize_nullable(isset($body['internalNotes']) ? (string)$body['internalNotes'] : null, 3000);

        if (!is_valid_uuid($id) || !in_array($status, ['pending', 'contacted', 'closed'], true)) {
            json_error('Invalid inquiry update parameters.', 400);
        }

        $pdo = get_db();
        $stmt = $pdo->prepare(
            'UPDATE inquiries
             SET status = :status, internal_notes = :notes, reviewed_by = :uid
             WHERE id = :id'
        );
        $stmt->execute([
            ':status' => $status,
            ':notes' => $internalNotes,
            ':uid' => $admin['user_id'],
            ':id' => $id,
        ]);

        json_response(['success' => true]);
    }

    // ------------------------------------------------------------------------
    // ADMIN: PASSWORD-VERIFIED ARCHIVE & DELETE INQUIRY (RBAC: admin/super_admin)
    // ------------------------------------------------------------------------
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
            json_error('Invalid inquiry identifier.', 400);
        }
        if (!verify_admin_password_for_user($admin['user_id'], $adminPassword)) {
            check_rate_limit($pwBucket, 5, 900, true);
            json_error('Incorrect administrator password. Delete cancelled.', 403);
        }
        clear_rate_limit($pwBucket);

        $pdo = get_db();
        $stmt = $pdo->prepare('SELECT * FROM inquiries WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        $existing = $stmt->fetch();

        if (!$existing) {
            json_error('Inquiry not found.', 404);
        }

        $pdo->beginTransaction();
        try {
            $archiveStmt = $pdo->prepare(
                "INSERT INTO deleted_records
                 (id, source_table, source_record_id, serial_number, case_number, title, court_name, location, record_data, deleted_by, deleted_by_email)
                 VALUES
                 (:id, 'inquiries', :source_id, NULL, :case_no, :title, :court_name, :location, :record_data, :deleted_by, :deleted_by_email)"
            );
            $archiveStmt->execute([
                ':id' => generate_uuid_v4(),
                ':source_id' => (string)$existing['id'],
                ':case_no' => (string)$existing['phone'],
                ':title' => (string)$existing['full_name'],
                ':court_name' => (string)($existing['practice_area'] ?: 'General Inquiry'),
                ':location' => $existing['email'],
                ':record_data' => json_encode(format_inquiry_row($existing), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                ':deleted_by' => $admin['user_id'],
                ':deleted_by_email' => $admin['email'],
            ]);

            $delStmt = $pdo->prepare('DELETE FROM inquiries WHERE id = :id');
            $delStmt->execute([':id' => $id]);
            $pdo->commit();
        } catch (Throwable $txErr) {
            $pdo->rollBack();
            throw $txErr;
        }

        json_response(['success' => true]);
    }

    json_error('Method not allowed.', 405);
} catch (Throwable $e) {
    error_log('[RLA API consultations.php] ' . $e->getMessage());
    json_error('Unable to process consultation request.', 500);
}
