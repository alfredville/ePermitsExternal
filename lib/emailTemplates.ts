export function statusUpdateHtml({
  fullName,
  referenceNo,
  applicationType,
  status,
  message,
  siteUrl = "http://localhost:3000",
}: {
  fullName: string;
  referenceNo: string;
  applicationType: string;
  status: string;
  message: string;
  siteUrl?: string;
}): string {
  const statusColors: Record<string, { bg: string; text: string }> = {
    "For Payment": { bg: "#FEF3C7", text: "#92400E" },
    "Ongoing Evaluation": { bg: "#DBEAFE", text: "#1E40AF" },
    "Ongoing Inspection": { bg: "#DBEAFE", text: "#1E40AF" },
    "Ongoing Approval": { bg: "#DBEAFE", text: "#1E40AF" },
    Released: { bg: "#D1FAE5", text: "#065F46" },
    Disapproved: { bg: "#FEE2E2", text: "#991B1B" },
  };
  const sc = statusColors[status] || { bg: "#F3F4F6", text: "#374151" };

  const statusIcon = status === "Released"
    ? `<svg style="width:64px;height:64px;display:block;margin:0 auto 16px;" viewBox="0 0 24 24" fill="none" stroke="#065F46" stroke-width="1.5"><circle cx="12" cy="12" r="10" stroke="currentColor" fill="#D1FAE5"/><path stroke-linecap="round" stroke-linejoin="round" d="m9 12 2 2 4-4"/></svg>`
    : `<svg style="width:64px;height:64px;display:block;margin:0 auto 16px;" viewBox="0 0 24 24" fill="none" stroke="#1A3A8F" stroke-width="1.5"><circle cx="12" cy="12" r="10" stroke="#1A3A8F" fill="#DBEAFE"/><path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6l4 2"/></svg>`;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Application Status Update</title>
</head>
<body style="margin:0;padding:0;background:#F8F9FB;font-family:'Segoe UI',Roboto,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F8F9FB;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.07);">
          <!-- Header -->
          <tr>
            <td style="background:#0F2461;padding:28px 40px;">
              <p style="margin:0;color:#93C5FD;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;">DHSUD</p>
              <p style="margin:4px 0 0;color:#fff;font-size:22px;font-weight:800;line-height:1.2;">eServices Portal</p>
              <p style="margin:2px 0 0;color:#93C5FD;font-size:13px;">ePermits</p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:40px 40px 32px;">
              ${statusIcon}
              <h1 style="margin:0 0 4px;font-size:22px;font-weight:800;color:#111827;text-align:center;">Application Status Update</h1>
              <p style="margin:0 0 24px;font-size:15px;color:#6B7280;text-align:center;line-height:1.6;">
                Hi <strong style="color:#111827;">${fullName}</strong>,
              </p>
              <p style="margin:0 0 8px;font-size:15px;color:#374151;line-height:1.6;">
                ${message}
              </p>
              <!-- Status Badge -->
              <table cellpadding="0" cellspacing="0" style="margin:24px auto;">
                <tr>
                  <td style="background:${sc.bg};border-radius:100px;padding:8px 24px;">
                    <p style="margin:0;font-size:14px;font-weight:700;color:${sc.text};text-align:center;">${status}</p>
                  </td>
                </tr>
              </table>
              <!-- Details -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#F8F9FB;border-radius:12px;padding:20px 24px;margin:24px 0 0;">
                <tr>
                  <td style="padding:4px 0;">
                    <p style="margin:0;font-size:12px;color:#9CA3AF;font-weight:600;">Reference Number</p>
                    <p style="margin:2px 0 0;font-size:15px;font-weight:700;color:#1A3A8F;">${referenceNo || "—"}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:12px 0 4px;">
                    <p style="margin:0;font-size:12px;color:#9CA3AF;font-weight:600;">Application Type</p>
                    <p style="margin:2px 0 0;font-size:15px;font-weight:600;color:#111827;">${applicationType || "—"}</p>
                  </td>
                </tr>
              </table>
              <p style="margin:28px 0 0;font-size:14px;color:#6B7280;line-height:1.6;text-align:center;">
                You can track the progress of your application anytime by logging into your DHSUD eServices account.
              </p>
              <table cellpadding="0" cellspacing="0" style="margin:24px auto 0;">
                <tr>
                  <td align="center" style="background:#1A3A8F;border-radius:10px;">
                    <a href="${siteUrl}/dashboard"
                       style="display:inline-block;padding:14px 36px;font-size:15px;font-weight:700;color:#fff;text-decoration:none;letter-spacing:0.3px;">
                      View My Application
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background:#F8F9FB;padding:20px 40px;border-top:1px solid #E5E7EB;">
              <p style="margin:0;font-size:12px;color:#9CA3AF;text-align:center;">
                Department of Human Settlements and Urban Development (DHSUD)<br/>
                This is an automated email — please do not reply.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}
