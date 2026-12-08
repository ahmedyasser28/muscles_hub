import { NextRequest } from "next/server";

export function verifyCsrf(request: NextRequest): { valid: boolean; reason?: string } {
  // Safe HTTP methods do not change state
  const safeMethods = ["GET", "HEAD", "OPTIONS"];
  if (safeMethods.includes(request.method.toUpperCase())) {
    return { valid: true };
  }

  // 1. Sec-Fetch-Site check (Modern browsers automatically provide this)
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite && ["cross-site"].includes(secFetchSite.toLowerCase())) {
    return { valid: false, reason: "Cross-site request blocked by Sec-Fetch-Site" };
  }

  // 2. Origin Header Verification
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  if (origin) {
    try {
      const originUrl = new URL(origin);
      if (host && originUrl.host !== host) {
        return { valid: false, reason: `Origin mismatch: ${originUrl.host} != ${host}` };
      }
      return { valid: true };
    } catch {
      return { valid: false, reason: "Malformed origin header" };
    }
  }

  // 3. Referer Header Verification fallback
  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const refererUrl = new URL(referer);
      if (host && refererUrl.host !== host) {
        return { valid: false, reason: `Referer mismatch: ${refererUrl.host} != ${host}` };
      }
      return { valid: true };
    } catch {
      return { valid: false, reason: "Malformed referer header" };
    }
  }

  // If both Origin and Referer are absent on a state-changing request:
  // For local development or non-browser API clients with application/json, allow if host matches
  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return { valid: true };
  }

  return { valid: false, reason: "Missing origin and referer headers on state-changing request" };
}
