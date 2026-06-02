import { NextRequest, NextResponse } from "next/server";
import https from "https";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const requestData = JSON.stringify({ email, password });

    const response = await new Promise<{ ok: boolean; status: number; data: any }>((resolve, reject) => {
      const options = {
        hostname: 'zerobacklogdbserver.tail2ad1a8.ts.net',
        port: 8443,
        path: '/auth/login',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(requestData)
        },
        rejectUnauthorized: false // Ignore self-signed cert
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
      let errorMsg = "Login failed on the server.";
      const errorData = response.data;
      if (errorData && typeof errorData === 'object') {
        errorMsg = errorData.message || errorData.error || errorMsg;
      }
      return NextResponse.json({ error: errorMsg }, { status: response.status });
    }

    const userData = response.data;
    const userId = userData.id || userData.userId || userData.user?.id || userData.user?.userId;
    const userEmail = userData.email || userData.user?.email || email;

    // Create response
    const res = NextResponse.json({ success: true, user: userData }, { status: 200 });

    // For the meantime (until JWT is fully supported), set a mock session cookie
    // so that middleware (if any) or frontend can identify the user is logged in
    res.cookies.set("session", JSON.stringify({ email: userEmail, id: userId }), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 1 week
    });

    return res;
  } catch (err: any) {
    console.error("[login] unexpected error:", err);
    return NextResponse.json(
      { error: err?.message || String(err) || "An unexpected server error occurred. Please try again." },
      { status: 500 }
    );
  }
}
