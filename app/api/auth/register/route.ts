import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-admin";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: NextRequest) {
  try {
    const { email, password, fullName } = await req.json();

    // Basic server-side validation
    if (!email || !password || !fullName) {
      return NextResponse.json(
        { error: "Email, password, and full name are required." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const adminClient = createAdminClient();

    // Create user with email_confirm: true — bypasses verification temporarily
    const { data: userData, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm the user
      user_metadata: { full_name: fullName },
    });

    if (createError) {
      return NextResponse.json({ error: createError.message }, { status: 400 });
    }

    /* 
    // === TEMPORARILY DISABLED: Resend Email Verification ===
    // (Uncomment this block to re-enable email verification)
    
    // Generate a Supabase email confirmation link
    // This redirects to our /auth/confirm callback after the user clicks it
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    const { data: linkData, error: linkError } = await adminClient.auth.admin.generateLink({
      type: "signup",
      email,
      password,
      options: {
        redirectTo: `${siteUrl}/auth/confirm`,
      },
    });

    if (linkError || !linkData?.properties?.action_link) {
      console.error("[register] generateLink error:", linkError);
      return NextResponse.json(
        { error: "Account created but failed to generate verification link." },
        { status: 500 }
      );
    }

    const confirmationLink = linkData.properties.action_link;

    // Send confirmation email via Resend (no Supabase rate limit applies)
    console.log("[register] Sending email to:", email);
    console.log("[register] From:", process.env.RESEND_FROM_EMAIL);
    console.log("[register] RESEND_API_KEY set:", !!process.env.RESEND_API_KEY);

    const { data: emailData, error: emailError } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || "DHSUD eServices <onboarding@resend.dev>",
      to: email,
      subject: "Verify your DHSUD eServices account",
      html: buildEmailHtml(fullName, confirmationLink),
    });

    if (emailError) {
      console.error("[register] Resend error (full):", JSON.stringify(emailError, null, 2));
      // Return 500 so the frontend knows to show an error — account was created but email failed
      return NextResponse.json(
        { error: `Email could not be sent: ${(emailError as { message?: string }).message ?? JSON.stringify(emailError)}. Please contact support or try again.` },
        { status: 500 }
      );
    }

    console.log("[register] Email sent successfully, id:", (emailData as { id?: string })?.id);
    */

    return NextResponse.json({ userId: userData.user?.id }, { status: 201 });
  } catch (err: unknown) {
    console.error("[register] unexpected error:", err);
    return NextResponse.json(
      { error: "An unexpected server error occurred. Please try again." },
      { status: 500 }
    );
  }
}

function buildEmailHtml(fullName: string, confirmationLink: string): string {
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
              <h1 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#111827;">Verify Your Email Address</h1>
              <p style="margin:0 0 24px;font-size:15px;color:#6B7280;line-height:1.6;">
                Hi <strong style="color:#111827;">${fullName}</strong>,<br/>
                Thank you for registering with the DHSUD eServices Portal. Please click the button below to verify your email address and activate your account.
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
