import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/auth/cookies";

function getRoleAndExpirationFromToken(token: string): {
  role: string | null;
  isExpired: boolean;
  isProfileComplete: boolean;
} {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return { role: null, isExpired: true, isProfileComplete: false };

    const payload = parts[1];
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    // Edge runtime supports atob
    const jsonStr = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    const data = JSON.parse(jsonStr);

    const nowSeconds = Math.floor(Date.now() / 1000);
    const exp = typeof data.exp === "number" ? data.exp : 0;
    const isExpired = exp > 0 && exp <= nowSeconds;

    const rawRole =
      data["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] ||
      data.role ||
      null;

    // Role priority: Admin exemption takes priority; Coach takes priority over Trainee
    let role: string | null = null;
    if (Array.isArray(rawRole)) {
      if (rawRole.some((r: string) => r.toLowerCase() === "admin")) role = "Admin";
      else if (rawRole.some((r: string) => r.toLowerCase() === "coach")) role = "Coach";
      else role = rawRole[0] || null;
    } else if (typeof rawRole === "string") {
      role = rawRole;
    }

    const isProfileComplete =
      data.isProfileComplete === true ||
      data.isProfileComplete === "true" ||
      data["isProfileComplete"] === "true";

    return { role, isExpired, isProfileComplete };
  } catch {
    return { role: null, isExpired: true, isProfileComplete: false };
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;

  const { role, isExpired, isProfileComplete } = token
    ? getRoleAndExpirationFromToken(token)
    : { role: null, isExpired: true, isProfileComplete: false };

  const isAuthenticated = !!token && !isExpired;

  // Real-time synchronization check: if client cookie is set explicitly, respect it
  const profileCompleteCookie = request.cookies.get("mh_profile_complete")?.value;
  const isProfileCompleteEffective =
    profileCompleteCookie === "1"
      ? true
      : profileCompleteCookie === "0"
      ? false
      : isProfileComplete;

  // 1. Guest-only routes: /login, /register
  const isAuthRoute = pathname.startsWith("/login") || pathname.startsWith("/register");
  if (isAuthRoute && isAuthenticated && role) {
    const userRole = role.toLowerCase();

    // Admin Exemption: Admin accounts do not have a profile entity and are never redirected
    if (userRole === "admin") {
      return NextResponse.redirect(new URL("/admin", request.url));
    }

    if (userRole === "coach") {
      if (!isProfileCompleteEffective) {
        return NextResponse.redirect(new URL("/coach/profile", request.url));
      }
      return NextResponse.redirect(new URL("/coach", request.url));
    }

    // Trainee
    if (!isProfileCompleteEffective) {
      return NextResponse.redirect(new URL("/trainee/profile", request.url));
    }
    return NextResponse.redirect(new URL("/trainee", request.url));
  }

  // 2. Protected Role Routes
  const isAdminRoute = pathname.startsWith("/admin");
  const isCoachRoute = pathname.startsWith("/coach");
  const isTraineeRoute = pathname.startsWith("/trainee");

  if (isAdminRoute || isCoachRoute || isTraineeRoute) {
    if (!isAuthenticated) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("returnUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const userRole = (role || "").toLowerCase();

    // 2A. Admin Route: Admin is exempt from profile completion!
    if (isAdminRoute) {
      if (userRole !== "admin") {
        return NextResponse.redirect(new URL("/unauthorized", request.url));
      }
      return NextResponse.next();
    }

    // 2B. Coach Route:
    if (isCoachRoute) {
      if (userRole !== "coach" && userRole !== "admin") {
        return NextResponse.redirect(new URL("/unauthorized", request.url));
      }

      // If user is Coach and CoachProfile is incomplete:
      // Block all coach routes except /coach/profile!
      if (userRole === "coach" && !isProfileCompleteEffective) {
        if (!pathname.startsWith("/coach/profile")) {
          return NextResponse.redirect(new URL("/coach/profile", request.url));
        }
      }
    }

    // 2C. Trainee Route:
    if (isTraineeRoute) {
      if (userRole !== "trainee") {
        return NextResponse.redirect(new URL("/unauthorized", request.url));
      }

      // If user is Trainee and TraineeProfile is incomplete:
      // Block all trainee routes except /trainee/profile!
      if (!isProfileCompleteEffective) {
        if (!pathname.startsWith("/trainee/profile")) {
          return NextResponse.redirect(new URL("/trainee/profile", request.url));
        }
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/coach/:path*",
    "/trainee/:path*",
    "/login",
    "/register",
  ],
};
