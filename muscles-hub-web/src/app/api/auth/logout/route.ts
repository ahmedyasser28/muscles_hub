import { NextRequest, NextResponse } from "next/server";
import { verifyCsrf } from "@/lib/auth/csrf";
import { getClearSessionCookieOptions } from "@/lib/auth/cookies";

export async function POST(request: NextRequest) {
  // 1. CSRF Protection
  const csrfCheck = verifyCsrf(request);
  if (!csrfCheck.valid) {
    return NextResponse.json(
      { message: csrfCheck.reason || "Forbidden: CSRF check failed" },
      { status: 403 }
    );
  }

  // 2. Build Response
  const response = NextResponse.json({
    success: true,
    message: "Logged out successfully",
  });

  // 3. Clear HttpOnly Cookie
  const clearOpts = getClearSessionCookieOptions();
  response.cookies.set(clearOpts.name, clearOpts.value, {
    httpOnly: clearOpts.httpOnly,
    secure: clearOpts.secure,
    sameSite: clearOpts.sameSite,
    path: clearOpts.path,
    maxAge: clearOpts.maxAge,
  });

  return response;
}
