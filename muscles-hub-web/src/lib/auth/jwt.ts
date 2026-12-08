// JWT Token Parsing and Verification Utility
// Parses JWT payload without external dependencies

export interface DecodedToken {
  userId: number;
  email: string;
  fullName: string;
  role: string;
  expiresAtUtc: string;
  isExpired: boolean;
  exp: number;
  isProfileComplete: boolean;
}

export function parseJwt(token: string): DecodedToken | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) {
      return null;
    }

    const payload = parts[1];
    // Base64Url decode
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = Buffer.from(base64, "base64").toString("utf8");
    const data = JSON.parse(jsonPayload);

    const nowSeconds = Math.floor(Date.now() / 1000);
    const exp = typeof data.exp === "number" ? data.exp : 0;
    const isExpired = exp > 0 && exp <= nowSeconds;

    // Extract claims standard in ASP.NET Core Identity JWT
    const userId = Number(
      data["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"] ||
        data.nameid ||
        data.sub ||
        0
    );

    const email =
      data["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress"] ||
      data.email ||
      "";

    const fullName =
      data["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"] ||
      data.unique_name ||
      data.name ||
      "";

    const role =
      data["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] ||
      data.role ||
      "";

    const expiresAtUtc = exp > 0 ? new Date(exp * 1000).toISOString() : "";

    const isProfileComplete =
      data.isProfileComplete === true ||
      data.isProfileComplete === "true" ||
      data["isProfileComplete"] === "true";

    return {
      userId,
      email,
      fullName,
      role,
      expiresAtUtc,
      isExpired,
      exp,
      isProfileComplete,
    };
  } catch {
    return null;
  }
}
