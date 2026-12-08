import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/auth/cookies";
import { verifyCsrf } from "@/lib/auth/csrf";

async function handleProxy(request: NextRequest, paramsPromise: Promise<{ path: string[] }>) {
  const { path } = await paramsPromise;
  const subPath = path.join("/");

  // 1. CSRF Protection on state-changing methods
  if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
    const csrfCheck = verifyCsrf(request);
    if (!csrfCheck.valid) {
      return NextResponse.json(
        { message: csrfCheck.reason || "Forbidden: CSRF check failed" },
        { status: 403 }
      );
    }
  }

  // 2. Prepare target URL
  const backendBase = process.env.BACKEND_API_URL || "https://localhost:7185";
  const searchParams = request.nextUrl.search;
  const targetUrl = `${backendBase}/api/${subPath}${searchParams}`;

  // 3. Prepare headers
  const forwardHeaders = new Headers();
  request.headers.forEach((value, key) => {
    // Exclude host and cookie to avoid header conflicts
    if (!["host", "cookie", "content-length"].includes(key.toLowerCase())) {
      forwardHeaders.set(key, value);
    }
  });

  // 4. Inject Authorization Bearer token from HttpOnly cookie
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json(
      { message: "Unauthorized: Missing authentication session token" },
      { status: 401 }
    );
  }
  forwardHeaders.set("Authorization", `Bearer ${token}`);

  // 5. Read body for non-GET/HEAD methods
  let body: ArrayBuffer | undefined;
  if (!["GET", "HEAD"].includes(request.method)) {
    try {
      body = await request.arrayBuffer();
    } catch {
      // Body empty or unreadable
    }
  }

  // 6. Forward to .NET 10 Web API
  try {
    const backendRes = await fetch(targetUrl, {
      method: request.method,
      headers: forwardHeaders,
      body,
      cache: "no-store",
    });

    const resHeaders = new Headers();
    backendRes.headers.forEach((val, key) => {
      // Exclude transfer-encoding or content-encoding that might conflict
      if (!["transfer-encoding", "content-encoding"].includes(key.toLowerCase())) {
        resHeaders.set(key, val);
      }
    });

    const isNoBodyStatus = [204, 205, 304].includes(backendRes.status);
    if (isNoBodyStatus) {
      resHeaders.delete("content-type");
      resHeaders.delete("content-length");
      return new NextResponse(null, {
        status: backendRes.status,
        statusText: backendRes.statusText,
        headers: resHeaders,
      });
    }

    const responseBody = await backendRes.arrayBuffer();

    return new NextResponse(responseBody, {
      status: backendRes.status,
      statusText: backendRes.statusText,
      headers: resHeaders,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Proxy connection failure";
    return NextResponse.json(
      { message: `Failed to reach backend API at ${targetUrl}: ${msg}` },
      { status: 503 }
    );
  }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return handleProxy(req, params);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return handleProxy(req, params);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return handleProxy(req, params);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return handleProxy(req, params);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return handleProxy(req, params);
}
