import { NextRequest, NextResponse } from "next/server";
import https from "https";

export async function POST(req: NextRequest) {
  try {
    const { email, redirectUrl } = await req.json();

    if (!email) {
      return NextResponse.json({ error: "Email is required." }, { status: 400 });
    }

    const requestData = JSON.stringify({ email, redirect_url: redirectUrl });

    const response = await new Promise<{ ok: boolean; status: number; data: any }>((resolve, reject) => {
      const options = {
        hostname: 'zerobacklogdbserver.tail2ad1a8.ts.net',
        port: 8443,
        path: '/auth/forgot-password',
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
      let errorMsg = "Failed to send reset link.";
      const errorData = response.data;
      if (errorData && typeof errorData === 'object') {
        errorMsg = errorData.message || errorData.error || errorMsg;
      }
      return NextResponse.json({ error: errorMsg }, { status: response.status });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err: any) {
    console.error("[forgot-password] unexpected error:", err);
    return NextResponse.json(
      { error: "An unexpected server error occurred. Please try again." },
      { status: 500 }
    );
  }
}
