<?php
declare(strict_types=1);

/**
 * ============================================================================
 * REHMAT LAW ASSOCIATES — TRANSACTIONAL EMAIL DELIVERY (/api/mailer.php)
 * ============================================================================
 * Supports zero-dependency email delivery on Hostinger Shared Hosting:
 *   1. Resend HTTPS API (when RESEND_API_KEY is configured)
 *   2. Direct SMTP over SSL (465) or STARTTLS (587) via native PHP sockets
 *   3. Fallback to native PHP mail() when configured
 * ============================================================================
 */

// Block direct HTTP execution
if (basename((string)($_SERVER['SCRIPT_FILENAME'] ?? '')) === 'mailer.php') {
    http_response_code(403);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'error' => 'Direct access forbidden.']);
    exit;
}

function mailer_sanitize_header_value(string $value): string
{
    return trim((string)preg_replace('/[\r\n\x00-\x1F\x7F]+/', ' ', $value));
}

function mailer_smtp_read($socket): string
{
    $response = '';
    while (!feof($socket)) {
        $line = fgets($socket, 515);
        if ($line === false) {
            break;
        }
        $response .= $line;
        if (strlen($line) >= 4 && $line[3] === ' ') {
            break;
        }
    }
    return $response;
}

function mailer_smtp_command($socket, string $command, array $expectedCodes): bool
{
    if (fwrite($socket, $command . "\r\n") === false) {
        return false;
    }
    $resp = mailer_smtp_read($socket);
    $code = (int)substr(trim($resp), 0, 3);
    if (!in_array($code, $expectedCodes, true)) {
        error_log('[RLA Mailer SMTP] Unexpected response (' . $code . '): ' . trim($resp));
        return false;
    }
    return true;
}

function mailer_send_via_resend(
    string $toEmail,
    string $subject,
    string $htmlBody,
    string $textBody,
    ?string $replyTo = null
): array {
    $apiKey = defined('RESEND_API_KEY') ? trim((string)RESEND_API_KEY) : '';
    if ($apiKey === '' || !function_exists('curl_init')) {
        return ['sent' => false, 'provider' => 'resend', 'error' => 'Resend API key or cURL unavailable.'];
    }

    $fromEmail = mailer_sanitize_header_value(NOTIFICATION_FROM_EMAIL);
    $fromName = defined('NOTIFICATION_FROM_NAME') ? mailer_sanitize_header_value((string)NOTIFICATION_FROM_NAME) : 'Rehmat Law Associates';
    $fromHeader = $fromName !== '' ? "{$fromName} <{$fromEmail}>" : $fromEmail;

    $payload = [
        'from' => $fromHeader,
        'to' => [$toEmail],
        'subject' => $subject,
        'html' => $htmlBody,
        'text' => $textBody,
    ];
    if ($replyTo !== null && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) {
        $payload['reply_to'] = $replyTo;
    }

    $ch = curl_init('https://api.resend.com/emails');
    $opts = [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT => 12,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_HTTPHEADER => [
            'Authorization: Bearer ' . $apiKey,
            'Content-Type: application/json',
            'Accept: application/json',
        ],
    ];
    if (defined('CURLSSLOPT_NATIVE_CA') && empty(ini_get('curl.cainfo')) && empty(ini_get('openssl.cafile'))) {
        $opts[CURLOPT_SSL_OPTIONS] = CURLSSLOPT_NATIVE_CA;
    }
    curl_setopt_array($ch, $opts);
    $resp = curl_exec($ch);
    $errno = curl_errno($ch);
    $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($errno === 0 && $httpCode >= 200 && $httpCode < 300) {
        return ['sent' => true, 'provider' => 'resend', 'error' => null];
    }

    error_log('[RLA Mailer Resend] HTTP ' . $httpCode . ' errno=' . $errno . ' body=' . substr((string)$resp, 0, 240));
    return ['sent' => false, 'provider' => 'resend', 'error' => 'Resend delivery failed.'];
}

function mailer_send_via_smtp(
    string $toEmail,
    string $subject,
    string $htmlBody,
    string $textBody,
    ?string $replyTo = null
): array {
    $host = defined('SMTP_HOST') ? trim((string)SMTP_HOST) : '';
    $port = defined('SMTP_PORT') ? (int)SMTP_PORT : 587;
    $user = defined('SMTP_USER') ? trim((string)SMTP_USER) : '';
    $pass = defined('SMTP_PASS') ? (string)SMTP_PASS : '';
    $encryption = defined('SMTP_ENCRYPTION') ? strtolower(trim((string)SMTP_ENCRYPTION)) : 'tls';

    if ($host === '' || $port <= 0) {
        return ['sent' => false, 'provider' => 'smtp', 'error' => 'SMTP host is not configured.'];
    }

    $transport = $encryption === 'ssl' ? 'ssl://' . $host : 'tcp://' . $host;
    $ctx = stream_context_create([
        'ssl' => [
            'verify_peer' => true,
            'verify_peer_name' => true,
            'allow_self_signed' => false,
        ],
    ]);

    $socket = @stream_socket_client("{$transport}:{$port}", $errNo, $errStr, 10, STREAM_CLIENT_CONNECT, $ctx);
    if (!$socket) {
        error_log("[RLA Mailer SMTP] Connect failed ({$errNo}): {$errStr}");
        return ['sent' => false, 'provider' => 'smtp', 'error' => 'Unable to connect to SMTP server.'];
    }

    stream_set_timeout($socket, 12);

    try {
        $greeting = mailer_smtp_read($socket);
        if ((int)substr(trim($greeting), 0, 3) !== 220) {
            return ['sent' => false, 'provider' => 'smtp', 'error' => 'Invalid SMTP greeting.'];
        }

        $ehloHost = preg_replace('/[^a-zA-Z0-9.-]/', '', (string)($_SERVER['SERVER_NAME'] ?? 'rehmatlawassociates.com')) ?: 'localhost';
        if (!mailer_smtp_command($socket, "EHLO {$ehloHost}", [250])) {
            return ['sent' => false, 'provider' => 'smtp', 'error' => 'SMTP EHLO rejected.'];
        }

        if ($encryption === 'tls') {
            if (!mailer_smtp_command($socket, 'STARTTLS', [220])) {
                return ['sent' => false, 'provider' => 'smtp', 'error' => 'SMTP STARTTLS failed.'];
            }
            $cryptoOk = @stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT);
            if ($cryptoOk !== true) {
                return ['sent' => false, 'provider' => 'smtp', 'error' => 'SMTP TLS handshake failed.'];
            }
            if (!mailer_smtp_command($socket, "EHLO {$ehloHost}", [250])) {
                return ['sent' => false, 'provider' => 'smtp', 'error' => 'SMTP post-TLS EHLO rejected.'];
            }
        }

        if ($user !== '' && $pass !== '') {
            if (
                !mailer_smtp_command($socket, 'AUTH LOGIN', [334]) ||
                !mailer_smtp_command($socket, base64_encode($user), [334]) ||
                !mailer_smtp_command($socket, base64_encode($pass), [235])
            ) {
                return ['sent' => false, 'provider' => 'smtp', 'error' => 'SMTP authentication failed.'];
            }
        }

        $fromEmail = mailer_sanitize_header_value(NOTIFICATION_FROM_EMAIL);
        $fromName = defined('NOTIFICATION_FROM_NAME') ? mailer_sanitize_header_value((string)NOTIFICATION_FROM_NAME) : 'Rehmat Law Associates';
        $safeSubject = '=?UTF-8?B?' . base64_encode(mailer_sanitize_header_value($subject)) . '?=';
        $boundary = 'rla_' . bin2hex(random_bytes(12));

        if (!mailer_smtp_command($socket, "MAIL FROM:<{$fromEmail}>", [250])) {
            return ['sent' => false, 'provider' => 'smtp', 'error' => 'SMTP MAIL FROM rejected.'];
        }
        if (!mailer_smtp_command($socket, "RCPT TO:<{$toEmail}>", [250, 251])) {
            return ['sent' => false, 'provider' => 'smtp', 'error' => 'SMTP RCPT TO rejected.'];
        }
        if (!mailer_smtp_command($socket, 'DATA', [354])) {
            return ['sent' => false, 'provider' => 'smtp', 'error' => 'SMTP DATA rejected.'];
        }

        $headers = [
            'Date: ' . gmdate('r'),
            'From: ' . ($fromName !== '' ? "{$fromName} <{$fromEmail}>" : $fromEmail),
            'To: ' . $toEmail,
            'Subject: ' . $safeSubject,
            'MIME-Version: 1.0',
            'Content-Type: multipart/alternative; boundary="' . $boundary . '"',
        ];
        if ($replyTo !== null && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) {
            $headers[] = 'Reply-To: ' . mailer_sanitize_header_value($replyTo);
        }

        $mimeBody = implode("\r\n", $headers) . "\r\n\r\n"
            . "--{$boundary}\r\n"
            . "Content-Type: text/plain; charset=UTF-8\r\n"
            . "Content-Transfer-Encoding: base64\r\n\r\n"
            . chunk_split(base64_encode($textBody)) . "\r\n"
            . "--{$boundary}\r\n"
            . "Content-Type: text/html; charset=UTF-8\r\n"
            . "Content-Transfer-Encoding: base64\r\n\r\n"
            . chunk_split(base64_encode($htmlBody)) . "\r\n"
            . "--{$boundary}--\r\n.";

        if (!mailer_smtp_command($socket, $mimeBody, [250])) {
            return ['sent' => false, 'provider' => 'smtp', 'error' => 'SMTP message body rejected.'];
        }

        mailer_smtp_command($socket, 'QUIT', [221]);
        return ['sent' => true, 'provider' => 'smtp', 'error' => null];
    } finally {
        @fclose($socket);
    }
}

/**
 * Dispatches a transactional email using Resend -> SMTP -> PHP mail() fallback.
 *
 * @return array{sent: bool, provider: string, error: ?string}
 */
function send_transactional_email(
    string $toEmail,
    string $subject,
    string $htmlBody,
    string $textBody,
    ?string $replyTo = null
): array {
    $cleanTo = mailer_sanitize_header_value($toEmail);
    if (!filter_var($cleanTo, FILTER_VALIDATE_EMAIL)) {
        return ['sent' => false, 'provider' => 'none', 'error' => 'Invalid recipient email.'];
    }

    $driver = defined('MAIL_DRIVER') ? strtolower(trim((string)MAIL_DRIVER)) : 'auto';

    if ($driver === 'resend' || ($driver === 'auto' && defined('RESEND_API_KEY') && trim((string)RESEND_API_KEY) !== '')) {
        $res = mailer_send_via_resend($cleanTo, $subject, $htmlBody, $textBody, $replyTo);
        if ($res['sent'] || $driver === 'resend') {
            return $res;
        }
    }

    if ($driver === 'smtp' || ($driver === 'auto' && defined('SMTP_HOST') && trim((string)SMTP_HOST) !== '')) {
        $res = mailer_send_via_smtp($cleanTo, $subject, $htmlBody, $textBody, $replyTo);
        if ($res['sent'] || $driver === 'smtp') {
            return $res;
        }
    }

    // Fallback to native PHP mail() (works on Hostinger shared hosting when mail is enabled)
    $fromEmail = mailer_sanitize_header_value(NOTIFICATION_FROM_EMAIL);
    $fromName = defined('NOTIFICATION_FROM_NAME') ? mailer_sanitize_header_value((string)NOTIFICATION_FROM_NAME) : 'Rehmat Law Associates';
    $boundary = 'rla_' . bin2hex(random_bytes(10));
    $headers = [
        'From: ' . ($fromName !== '' ? "{$fromName} <{$fromEmail}>" : $fromEmail),
        'MIME-Version: 1.0',
        'Content-Type: multipart/alternative; boundary="' . $boundary . '"',
    ];
    if ($replyTo !== null && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) {
        $headers[] = 'Reply-To: ' . mailer_sanitize_header_value($replyTo);
    }

    $mimePayload = "--{$boundary}\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: base64\r\n\r\n"
        . chunk_split(base64_encode($textBody)) . "\r\n"
        . "--{$boundary}\r\n"
        . "Content-Type: text/html; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: base64\r\n\r\n"
        . chunk_split(base64_encode($htmlBody)) . "\r\n"
        . "--{$boundary}--";

    $encodedSubject = '=?UTF-8?B?' . base64_encode(mailer_sanitize_header_value($subject)) . '?=';
    $ok = @mail($cleanTo, $encodedSubject, $mimePayload, implode("\r\n", $headers));
    if (!$ok) {
        error_log('[RLA Mailer] PHP mail() returned false for recipient ' . $cleanTo . '. Configure RESEND_API_KEY or SMTP_* in config.local.php.');
    }

    return [
        'sent' => (bool)$ok,
        'provider' => 'php_mail',
        'error' => $ok ? null : 'Server mail transport unavailable.',
    ];
}

function build_password_reset_email(
    string $recipientName,
    string $resetUrl,
    string $portalLabel,
    int $expiryMinutes = 20
): array {
    $safeName = htmlspecialchars($recipientName !== '' ? $recipientName : 'Authorized User', ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $safeUrl = htmlspecialchars($resetUrl, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $safePortal = htmlspecialchars($portalLabel, ENT_QUOTES | ENT_HTML5, 'UTF-8');

    $subject = "[Rehmat Law Associates] Password Reset Request — {$portalLabel}";

    $textBody = implode("\n", [
        'Rehmat Law Associates — Account Security',
        '========================================',
        '',
        "Dear {$recipientName},",
        '',
        "We received a request to reset the password for your {$portalLabel} account.",
        '',
        'Use the secure link below to set a new strong password:',
        $resetUrl,
        '',
        "This link expires in {$expiryMinutes} minutes and can only be used once.",
        '',
        'If you did not request a password reset, you can safely ignore this email — your existing password will remain unchanged.',
        '',
        '— Rehmat Law Associates Security Team',
    ]);

    $htmlBody = <<<HTML
<!doctype html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:24px;background:#F4F2EC;font-family:'Segoe UI',Arial,sans-serif;color:#0A1128;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E2DCCD;border-top:4px solid #C5A059;">
    <tr>
      <td style="background:#0A1128;padding:24px 28px;color:#FAF9F6;">
        <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#C5A059;font-weight:700;">Account Security</p>
        <h1 style="margin:6px 0 0;font-family:Georgia,serif;font-size:22px;font-weight:600;color:#FAF9F6;">Rehmat Law Associates</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;">
        <p style="margin:0 0 14px;font-size:14px;line-height:1.6;">Dear <strong>{$safeName}</strong>,</p>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#334155;">
          We received a request to reset the password for your <strong>{$safePortal}</strong> account.
          Click the button below to choose a new strong password.
        </p>
        <p style="margin:24px 0;">
          <a href="{$safeUrl}" style="display:inline-block;background:#0A1128;color:#FAF9F6;text-decoration:none;font-size:12px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;padding:14px 24px;border:1px solid #C5A059;">
            Reset Password
          </a>
        </p>
        <p style="margin:0 0 14px;font-size:12.5px;line-height:1.6;color:#475569;">
          This secure reset link will expire in <strong>{$expiryMinutes} minutes</strong> and can only be used once.
          Once reset, all active sessions across other devices will be signed out automatically.
        </p>
        <p style="margin:18px 0 0;padding-top:16px;border-top:1px solid #E2E8F0;font-size:11.5px;line-height:1.6;color:#64748B;">
          If the button above does not work, paste this link into your browser:<br />
          <span style="word-break:break-all;color:#0A1128;">{$safeUrl}</span>
        </p>
        <p style="margin:14px 0 0;font-size:11.5px;color:#64748B;">
          If you did not request this password reset, no action is needed and your account remains protected.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;

    return [
        'subject' => $subject,
        'html' => $htmlBody,
        'text' => $textBody,
    ];
}
