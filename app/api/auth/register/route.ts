import { NextRequest, NextResponse } from "next/server";
import https from "https";
import { createAdminClient } from "@/lib/supabase-admin";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: NextRequest) {
  try {
    const { email, password, fullName } = await req.json();

    // Basic server-side validation
    if (!email || !password || !fullName) {
      return NextResponse.json(
        { error: "Email, password, and full name are required.", field: "email" },
        { status: 400 }
      );
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters.", field: "password" },
        { status: 400 }
      );
    }
    if (!/[A-Z]/.test(password)) {
      return NextResponse.json(
        { error: "Password must contain at least one uppercase letter.", field: "password" },
        { status: 400 }
      );
    }
    if (!/[a-z]/.test(password)) {
      return NextResponse.json(
        { error: "Password must contain at least one lowercase letter.", field: "password" },
        { status: 400 }
      );
    }
    if (!/[0-9]/.test(password)) {
      return NextResponse.json(
        { error: "Password must contain at least one number.", field: "password" },
        { status: 400 }
      );
    }

    const requestData = JSON.stringify({
      full_name: fullName,
      email,
      password,
    });

    const response = await new Promise<{ ok: boolean; status: number; data: any }>((resolve, reject) => {
      const options = {
        hostname: 'zerobacklogdbserver.tail2ad1a8.ts.net',
        port: 8443,
        path: '/auth/register',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(requestData)
        },
        rejectUnauthorized: false
      };

      const request = https.request(options, (res) => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => {
          try {
            const parsed = JSON.parse(body);
            resolve({
              ok: res.statusCode !== undefined && res.statusCode >= 200 && res.statusCode < 300,
              status: res.statusCode || 500,
              data: parsed
            });
          } catch (e) {
            resolve({
              ok: res.statusCode !== undefined && res.statusCode >= 200 && res.statusCode < 300,
              status: res.statusCode || 500,
              data: body
            });
          }
        });
      });

      request.on('error', (e) => reject(e));
      request.write(requestData);
      request.end();
    });

    if (!response.ok) {
      let errorMsg = "Registration failed on the server.";
      const errorData = response.data;
      if (errorData && typeof errorData === 'object') {
        errorMsg = errorData.message || errorData.error || errorMsg;
      }
      return NextResponse.json({ error: errorMsg, field: errorData?.field }, { status: response.status });
    }

    const raw = response.data;
    const id = raw.id || raw.userId || (typeof raw.user === 'object' ? raw.user.id || raw.user.userId : undefined);
    const emailField = raw.email || (typeof raw.user === 'object' ? raw.user.email : undefined) || email;
    const returnedFullName =
      raw.full_name || raw.fullName || raw.name ||
      (typeof raw.user === 'object' ? raw.user.full_name || raw.user.fullName || raw.user.name : undefined) || fullName;

    return NextResponse.json({ success: true, id, email: emailField, full_name: returnedFullName }, { status: 201 });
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
