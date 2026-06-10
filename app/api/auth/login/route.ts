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

    const raw = response.data;
    const id = raw.id || raw.userId || (typeof raw.user === 'object' ? raw.user.id || raw.user.userId : undefined);
    const emailField = raw.email || (typeof raw.user === 'object' ? raw.user.email : undefined) || email;
    const fullName =
      raw.full_name || raw.fullName || raw.name ||
      (typeof raw.user === 'object' ? raw.user.full_name || raw.user.fullName || raw.user.name : undefined);
    const accessToken = raw.access_token || raw.token || (typeof raw.user === 'object' ? raw.user.access_token || raw.user.token : undefined);

    const res = NextResponse.json(
      { success: true, id, email: emailField, full_name: fullName, access_token: accessToken },
      { status: 200 }
    );

    // For the meantime (until JWT is fully supported), set a mock session cookie
    // so that middleware (if any) or frontend can identify the user is logged in
    res.cookies.set("session", JSON.stringify({ email: emailField, id, full_name: fullName }), {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60, // 1 hour
    });

    return res;
  } catch (err: any) {
    console.error("[login] unexpected error:", err);
    return NextResponse.json(
      { error: "An unexpected server error occurred. Please try again." },
      { status: 500 }
    );
  }
}
