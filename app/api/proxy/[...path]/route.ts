import { NextRequest, NextResponse } from "next/server";
import https from "https";

const BACKEND_HOST = 'zerobacklogdbserver.tail2ad1a8.ts.net';
const BACKEND_PORT = 8443;

async function proxy(req: NextRequest) {
  const pathSegments = req.nextUrl.pathname.replace("/api/proxy/", "");
  const search = req.nextUrl.search;
  const backendPath = `/${pathSegments}${search}`;

  const method = req.method;
  const body = method !== "GET" && method !== "HEAD" ? Buffer.from(await req.arrayBuffer()) : undefined;

  const headers: Record<string, string> = {};
  req.headers.forEach((value, key) => {
    if (key === "host" || key === "connection" || key === "content-length") return;
    headers[key] = value;
  });

  const result = await new Promise<{ status: number; body: Buffer; contentType?: string; contentDisposition?: string }>((resolve, reject) => {
    const options = {
      hostname: BACKEND_HOST,
      port: BACKEND_PORT,
      path: backendPath,
      method,
      headers: {
        ...headers,
        ...(body ? { 'Content-Length': Buffer.byteLength(body).toString() } : {}),
      },
      rejectUnauthorized: false,
    };

    const request = https.request(options, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => {
        resolve({
          status: res.statusCode || 500,
          body: Buffer.concat(chunks),
          contentType: res.headers['content-type'],
          contentDisposition: res.headers['content-disposition'],
        });
      });
    });

    request.on('error', (e) => reject(e));
    if (body) request.write(body);
    request.end();
  });

  const contentType = result.contentType || 'application/octet-stream';

  if (contentType.includes('application/json')) {
    const json = JSON.parse(result.body.toString('utf-8'));
    return NextResponse.json(json, { status: result.status });
  }

  return new NextResponse(result.body as any, {
    status: result.status,
    headers: {
      'Content-Type': contentType,
      ...(result.contentDisposition ? { 'Content-Disposition': result.contentDisposition } : {}),
    },
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const DELETE = proxy;
export const PATCH = proxy;
