export interface JwtPayload {
  nameid?: string;
  sub?: string;
  email?: string;
  unique_name?: string;
  role?: string | string[];
  exp?: number;
  nbf?: number;
  iat?: number;
  isProfileComplete?: string;
  [key: string]: unknown;
}

/**
 * Safely decodes base64url string in pure JS without external native dependencies.
 */
function decodeBase64Url(base64Url: string): string {
  let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) {
    base64 += '=';
  }

  // Cross-environment base64 decoding (Hermes / React Native / Node / Web)
  if (typeof atob === 'function') {
    return atob(base64);
  }

  // Fallback for Node/test environments
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(base64, 'base64').toString('utf-8');
  }

  return '';
}

/**
 * Parses the payload of a JWT token safely.
 */
export function parseJwtPayload(token: string): JwtPayload | null {
  if (!token || typeof token !== 'string') return null;

  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;

    const payloadJson = decodeBase64Url(parts[1]);
    return JSON.parse(payloadJson) as JwtPayload;
  } catch {
    return null;
  }
}

/**
 * Checks if a JWT token has expired based on its 'exp' claim.
 * @param token The JWT string.
 * @param clockToleranceSeconds Tolerance buffer (default 0).
 */
export function isJwtExpired(token: string, clockToleranceSeconds: number = 0): boolean {
  const payload = parseJwtPayload(token);
  if (!payload || !payload.exp) {
    // If no exp claim is found, assume token cannot be validated locally
    return false;
  }

  const currentTimeSeconds = Math.floor(Date.now() / 1000);
  return payload.exp <= currentTimeSeconds + clockToleranceSeconds;
}
