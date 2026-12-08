import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, getClearSessionCookieOptions } from "@/lib/auth/cookies";
import { parseJwt } from "@/lib/auth/jwt";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;

  if (!token) {
    return NextResponse.json(
      { authenticated: false, user: null, message: "No active session" },
      { status: 401 }
    );
  }

  const decoded = parseJwt(token);
  if (!decoded) {
    const res = NextResponse.json(
      { authenticated: false, user: null, message: "Malformed session token" },
      { status: 401 }
    );
    const clearOpts = getClearSessionCookieOptions();
    res.cookies.set(clearOpts.name, clearOpts.value, clearOpts);
    return res;
  }

  if (decoded.isExpired) {
    const res = NextResponse.json(
      { authenticated: false, user: null, reason: "expired", message: "Session expired" },
      { status: 401 }
    );
    const clearOpts = getClearSessionCookieOptions();
    res.cookies.set(clearOpts.name, clearOpts.value, clearOpts);
    return res;
  }

  let isProfileComplete = decoded.isProfileComplete;
  let activeRole = decoded.role;
  let freshToken: string | null = null;

  // Query live status from backend to ensure real-time role & profile synchronization
  const backendUrl = process.env.BACKEND_API_URL || "http://localhost:5137";
  try {
    const statusRes = await fetch(`${backendUrl}/api/auth/profile-status`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
    });
    if (statusRes.ok) {
      const statusData = await statusRes.json();
      if (typeof statusData.isProfileComplete === "boolean") {
        isProfileComplete = statusData.isProfileComplete;
      }
      if (statusData.role) {
        activeRole = statusData.role;
      }
      if (statusData.token && typeof statusData.token === "string") {
        freshToken = statusData.token;
      }
    }
  } catch {
    // fallback to decoded claims
  }

  const res = NextResponse.json({
    authenticated: true,
    user: {
      id: decoded.userId,
      email: decoded.email,
      fullName: decoded.fullName,
      role: activeRole,
      isProfileComplete,
      expiresAtUtc: decoded.expiresAtUtc,
    },
  });

  // Keep HttpOnly session JWT updated with fresh claims from profile status
  if (freshToken) {
    const isProd = process.env.NODE_ENV === "production";
    res.cookies.set(AUTH_COOKIE_NAME, freshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  }

  res.cookies.set("mh_profile_complete", isProfileComplete ? "1" : "0", {
    httpOnly: false,
    secure: false,
    sameSite: "lax",
    path: "/",
    maxAge: 3600,
  });

  return res;
}
