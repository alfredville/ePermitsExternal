import { NextRequest, NextResponse } from "next/server";
import https from "https";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json(
        { error: "Verification token is required." },
        { status: 400 }
      );
    }

    const path = `/auth/verify-email?token=${encodeURIComponent(token)}`;

    const response = await new Promise<{ ok: boolean; status: number; data: any }>((resolve, reject) => {
      const options = {
        hostname: 'zerobacklogdbserver.tail2ad1a8.ts.net',
        port: 8443,
        path,
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        rejectUnauthorized: false,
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
              data: parsed,
            });
          } catch {
            resolve({
              ok: res.statusCode !== undefined && res.statusCode >= 200 && res.statusCode < 300,
              status: res.statusCode || 500,
              data: body,
            });
          }
        });
      });

      request.on('error', (e) => reject(e));
      request.end();
    });

    if (!response.ok) {
      const errorMsg =
        response.data && typeof response.data === "object"
          ? response.data.message || response.data.error || "Verification failed."
          : "Verification failed.";
      return NextResponse.json({ error: errorMsg }, { status: response.status });
    }

    return NextResponse.json({ success: true, message: "Email verified successfully!" }, { status: 200 });
  } catch (err) {
    console.error("[verify-email] unexpected error:", err);
    return NextResponse.json(
      { error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
