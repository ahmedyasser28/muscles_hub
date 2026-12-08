import { NextRequest, NextResponse } from "next/server";
import { verifyCsrf } from "@/lib/auth/csrf";
import { getSessionCookieOptions } from "@/lib/auth/cookies";
import { parseJwt } from "@/lib/auth/jwt";

export async function POST(request: NextRequest) {
  // 1. CSRF Protection
  const csrfCheck = verifyCsrf(request);
  if (!csrfCheck.valid) {
    return NextResponse.json(
      { message: csrfCheck.reason || "Forbidden: CSRF check failed" },
      { status: 403 }
    );
  }

  // 2. Body Validation
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request payload" }, { status: 400 });
  }

  const { email, password } = body;
  if (!email || !password) {
    return NextResponse.json(
      { message: "Email and password are required" },
      { status: 400 }
    );
  }

  // 3. Forward to .NET 10 Web API
  const backendUrl = process.env.BACKEND_API_URL || "https://localhost:7185";
  try {
    const backendRes = await fetch(`${backendUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ email: email.trim(), password }),
    });

    const responseData = await backendRes.json().catch(() => null);

    if (!backendRes.ok) {
      const errorMessage =
        responseData?.message ||
        responseData?.title ||
        `Authentication failed with status ${backendRes.status}`;
      return NextResponse.json({ message: errorMessage }, { status: backendRes.status });
    }

    // 4. Extract token and expiration
    const token = responseData.token;
    if (!token) {
      return NextResponse.json(
        { message: "Authentication failed: token missing from backend response" },
        { status: 502 }
      );
    }

    // Calculate max-age from JWT expiration or backend expiresAtUtc
    let maxAgeSeconds = 3600; // default 1 hour
    const decoded = parseJwt(token);
    if (decoded && decoded.exp > 0) {
      const nowSeconds = Math.floor(Date.now() / 1000);
      maxAgeSeconds = Math.max(60, decoded.exp - nowSeconds);
    } else if (responseData.expiresAtUtc) {
      const expiresMs = new Date(responseData.expiresAtUtc).getTime();
      const diffSeconds = Math.floor((expiresMs - Date.now()) / 1000);
      if (diffSeconds > 60) maxAgeSeconds = diffSeconds;
    }

    // 5. Build response without exposing token to client-side JS
    const isProfileComplete = responseData.isProfileComplete ?? decoded?.isProfileComplete ?? false;

    const userPayload = {
      id: responseData.userId || decoded?.userId,
      email: responseData.email || decoded?.email,
      fullName: responseData.fullName || decoded?.fullName,
      role: responseData.role || decoded?.role,
      expiresAtUtc: responseData.expiresAtUtc || decoded?.expiresAtUtc,
      isProfileComplete,
    };

    const response = NextResponse.json({
      success: true,
      user: userPayload,
    });

    // 6. Set HttpOnly Cookie & profile complete flag
    const cookieOpts = getSessionCookieOptions(token, maxAgeSeconds);
    response.cookies.set(cookieOpts.name, cookieOpts.value, {
      httpOnly: cookieOpts.httpOnly,
      secure: cookieOpts.secure,
      sameSite: cookieOpts.sameSite,
      path: cookieOpts.path,
      maxAge: cookieOpts.maxAge,
    });

    response.cookies.set("mh_profile_complete", isProfileComplete ? "1" : "0", {
      httpOnly: false,
      secure: cookieOpts.secure,
      sameSite: cookieOpts.sameSite,
      path: "/",
      maxAge: cookieOpts.maxAge,
    });

    return response;
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Backend communication error";
    return NextResponse.json(
      { message: `Failed to communicate with authentication service: ${msg}` },
      { status: 503 }
    );
  }
}
