import { NextRequest, NextResponse } from "next/server";
import https from "https";

export async function POST(req: NextRequest) {
  try {
    const { token, password } = await req.json();

    if (!token || !password) {
      return NextResponse.json({ error: "Token and password are required." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
    }
    if (!/[A-Z]/.test(password)) {
      return NextResponse.json({ error: "Password must contain at least one uppercase letter." }, { status: 400 });
    }
    if (!/[a-z]/.test(password)) {
      return NextResponse.json({ error: "Password must contain at least one lowercase letter." }, { status: 400 });
    }
    if (!/[0-9]/.test(password)) {
      return NextResponse.json({ error: "Password must contain at least one number." }, { status: 400 });
    }

    const requestData = JSON.stringify({ token, password });

    const response = await new Promise<{ ok: boolean; status: number; data: any }>((resolve, reject) => {
      const options = {
        hostname: 'zerobacklogdbserver.tail2ad1a8.ts.net',
        port: 8443,
        path: '/auth/reset-password',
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
      let errorMsg = "Failed to reset password.";
      const errorData = response.data;
      if (errorData && typeof errorData === 'object') {
        errorMsg = errorData.message || errorData.error || errorMsg;
      }
      return NextResponse.json({ error: errorMsg }, { status: response.status });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err: any) {
    console.error("[reset-password] unexpected error:", err);
    return NextResponse.json(
      { error: "An unexpected server error occurred. Please try again." },
      { status: 500 }
    );
  }
}
