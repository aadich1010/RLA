import "server-only";

export interface ConsultationEmailPayload {
  fullName: string;
  phone: string;
  email: string | null;
  practiceArea: string | null;
  message: string;
  submittedAt: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * React Email-compatible template builder.
 * Renders a clean, executive transactional email HTML body suitable for
 * Resend, Postmark, or React Email render pipelines without introducing heavy
 * runtime dependencies when email credentials are not configured.
 */
export function renderConsultationNotificationHtml(
  payload: ConsultationEmailPayload
): string {
  return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:32px;background:#FAF9F6;font-family:Georgia,serif;color:#0A1128;">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;">
      <tr>
        <td style="background:#0A1128;padding:24px 32px;border-bottom:2px solid #C5A059;">
          <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#C5A059;font-family:sans-serif;">
            Confidential Client Inquiry
          </p>
          <h1 style="margin:8px 0 0;font-size:22px;color:#FAF9F6;font-weight:600;">
            Rehmat Law Associates
          </h1>
        </td>
      </tr>
      <tr>
        <td style="padding:28px 32px;font-family:sans-serif;font-size:14px;line-height:1.6;">
          <p style="margin:0 0 16px;">A new confidential consultation request has been received:</p>
          <table width="100%" cellpadding="6" cellspacing="0" style="border-collapse:collapse;margin-bottom:20px;">
            <tr><td style="color:#64748B;width:140px;">Client Name</td><td style="font-weight:600;">${escapeHtml(payload.fullName)}</td></tr>
            <tr><td style="color:#64748B;">Phone</td><td>${escapeHtml(payload.phone)}</td></tr>
            <tr><td style="color:#64748B;">Email</td><td>${escapeHtml(payload.email || "Not provided")}</td></tr>
            <tr><td style="color:#64748B;">Practice Area</td><td>${escapeHtml(payload.practiceArea || "General Legal Inquiry")}</td></tr>
            <tr><td style="color:#64748B;">Received</td><td>${escapeHtml(payload.submittedAt)}</td></tr>
          </table>
          <div style="background:#FAF9F6;border-left:3px solid #C5A059;padding:16px;">
            <p style="margin:0 0 6px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748B;">Matter Summary</p>
            <p style="margin:0;white-space:pre-wrap;">${escapeHtml(payload.message)}</p>
          </div>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/**
 * Dispatches an optional email notification when RESEND_API_KEY,
 * NOTIFICATION_FROM_EMAIL, and NOTIFICATION_ADMIN_EMAIL are supplied.
 */
export async function sendConsultationNotification(
  payload: ConsultationEmailPayload
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.NOTIFICATION_FROM_EMAIL?.trim();
  const toEmail = process.env.NOTIFICATION_ADMIN_EMAIL?.trim();

  if (!apiKey || !fromEmail || !toEmail) {
    return;
  }

  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: `New Consultation Inquiry — ${payload.fullName}`,
        html: renderConsultationNotificationHtml(payload),
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    console.warn("[Notification] Optional consultation email dispatch failed.");
  }
}
