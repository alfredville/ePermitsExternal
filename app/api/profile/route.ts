import { NextRequest, NextResponse } from "next/server";
import https from "https";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get("session")?.value;
    if (!sessionCookie) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const session = JSON.parse(sessionCookie);
    const userId = session.id;
    if (!userId) {
      return NextResponse.json({ error: "Invalid session" }, { status: 401 });
    }

    const authHeader = req.headers.get("authorization") || "";

    const data = await new Promise<any>((resolve, reject) => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (authHeader) {
        headers['Authorization'] = authHeader;
      }

      const options = {
        hostname: 'zerobacklogdbserver.tail2ad1a8.ts.net',
        port: 8443,
        path: `/profile/${userId}`,
        method: 'GET',
        headers,
        rejectUnauthorized: false,
      };

      const request = https.request(options, (res) => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => {
          try {
            resolve(JSON.parse(body));
          } catch {
            resolve(body);
          }
        });
      });

      request.on('error', (e) => reject(e));
      request.end();
    });

    return NextResponse.json(data);
  } catch (err) {
    console.error("[profile] error:", err);
    return NextResponse.json({ error: "Failed to fetch profile" }, { status: 500 });
  }
}
