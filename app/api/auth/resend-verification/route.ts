import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-admin";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ error: "Email is required." }, { status: 400 });
    }

    const adminClient = createAdminClient();
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

    // Generate a fresh verification link using 'magiclink' type (no password required)
    // The magiclink type verifies the email when clicked, same effect as a signup link
    const { data: linkData, error: linkError } = await adminClient.auth.admin.generateLink({
      type: "magiclink",
      email,
      options: {
        redirectTo: `${siteUrl}/auth/confirm`,
      },
    });

    if (linkError || !linkData?.properties?.action_link) {
      console.error("[resend-verification] generateLink error:", linkError);
      return NextResponse.json(
        { error: "Could not generate a new verification link. Please try again." },
        { status: 500 }
      );
    }

    const confirmationLink = linkData.properties.action_link;

    const { error: emailError } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || "DHSUD eServices <noreply@resend.dev>",
      to: email,
      subject: "Resend: Verify your DHSUD eServices account",
      html: buildEmailHtml(email, confirmationLink),
    });

    if (emailError) {
      console.error("[resend-verification] Resend error:", emailError);
      return NextResponse.json(
        { error: "Failed to send email. Please try again shortly." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err) {
    console.error("[resend-verification] unexpected error:", err);
    return NextResponse.json(
      { error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}

function buildEmailHtml(email: string, confirmationLink: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Verify your email</title>
</head>
<body style="margin:0;padding:0;background:#F8F9FB;font-family:'Segoe UI',Roboto,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F8F9FB;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.07);">
          <tr>
            <td style="background:#0F2461;padding:28px 40px;">
              <p style="margin:0;color:#93C5FD;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;">DHSUD</p>
              <p style="margin:4px 0 0;color:#fff;font-size:22px;font-weight:800;line-height:1.2;">eServices Portal</p>
              <p style="margin:2px 0 0;color:#93C5FD;font-size:13px;">ePermits</p>
            </td>
          </tr>
          <tr>
            <td style="padding:40px 40px 32px;">
              <h1 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#111827;">Verify Your Email Address</h1>
              <p style="margin:0 0 24px;font-size:15px;color:#6B7280;line-height:1.6;">
                You requested a new verification link for <strong style="color:#111827;">${email}</strong>.<br/>
                Click the button below to verify your email and activate your account.
              </p>
              <table cellpadding="0" cellspacing="0" style="margin:0 auto 28px;">
                <tr>
                  <td align="center" style="background:#1A3A8F;border-radius:10px;">
                    <a href="${confirmationLink}"
                       style="display:inline-block;padding:14px 36px;font-size:15px;font-weight:700;color:#fff;text-decoration:none;letter-spacing:0.3px;">
                      Verify Email Address
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 8px;font-size:13px;color:#9CA3AF;line-height:1.6;">
                If the button above doesn&apos;t work, copy and paste this link into your browser:
              </p>
              <p style="margin:0 0 28px;font-size:12px;color:#2563EB;word-break:break-all;">
                <a href="${confirmationLink}" style="color:#2563EB;">${confirmationLink}</a>
              </p>
              <p style="margin:0;font-size:13px;color:#9CA3AF;line-height:1.6;">
                This link expires in <strong>24 hours</strong>. If you did not create an account, you can safely ignore this email.
              </p>
            </td>
          </tr>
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
