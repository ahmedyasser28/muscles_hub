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
  let body: { email?: string; password?: string; fullName?: string; role?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request payload" }, { status: 400 });
  }

  const { email, password, fullName, role } = body;

  // 3. Strict Role Security: Public registration must create Trainee accounts only
  if (role && role.trim().toLowerCase() !== "trainee") {
    return NextResponse.json(
      {
        message:
          "Unauthorized role selection: Public registration creates Trainee accounts only. Coach and Admin roles cannot be self-assigned.",
      },
      { status: 400 }
    );
  }

  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { message: "A valid email address is required" },
      { status: 400 }
    );
  }

  if (!password || password.length < 6) {
    return NextResponse.json(
      { message: "Password must be at least 6 characters long" },
      { status: 400 }
    );
  }

  if (!fullName || fullName.trim().length === 0) {
    return NextResponse.json(
      { message: "Full name is required" },
      { status: 400 }
    );
  }

  // 4. Forward strictly the expected RegisterTraineeDto to .NET 10 Web API
  const backendUrl = process.env.BACKEND_API_URL || "https://localhost:7185";
  try {
    const backendRes = await fetch(`${backendUrl}/api/auth/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        email: email.trim(),
        password,
        fullName: fullName.trim(),
      }),
    });

    const responseData = await backendRes.json().catch(() => null);

    if (!backendRes.ok) {
      const errorMessage =
        responseData?.message ||
        responseData?.title ||
        `Registration failed with status ${backendRes.status}`;
      return NextResponse.json({ message: errorMessage }, { status: backendRes.status });
    }

    // 5. Extract token and expiration
    const token = responseData.token;
    if (!token) {
      return NextResponse.json(
        { message: "Registration succeeded but token was missing from backend response" },
        { status: 502 }
      );
    }

    let maxAgeSeconds = 3600;
    const decoded = parseJwt(token);
    if (decoded && decoded.exp > 0) {
      const nowSeconds = Math.floor(Date.now() / 1000);
      maxAgeSeconds = Math.max(60, decoded.exp - nowSeconds);
    }

    const userPayload = {
      id: responseData.userId || decoded?.userId,
      email: responseData.email || decoded?.email,
      fullName: responseData.fullName || decoded?.fullName,
      role: "Trainee",
      isProfileComplete: false,
      expiresAtUtc: responseData.expiresAtUtc || decoded?.expiresAtUtc,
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

    response.cookies.set("mh_profile_complete", "0", {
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
      { message: `Failed to communicate with registration service: ${msg}` },
      { status: 503 }
    );
  }
}
