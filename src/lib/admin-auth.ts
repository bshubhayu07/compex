import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { verifyAdminBearerToken } from "@/lib/api-security";
import { getClientIdentifier } from "@/lib/rate-limit";

export const ADMIN_SESSION_COOKIE_NAME = "carcompare_admin_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 10;

interface LoginBucket {
  count: number;
  resetAt: number;
}

const loginAttemptBuckets = new Map<string, LoginBucket>();

export interface AdminSessionPayload {
  username: string;
  exp: number;
}

function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim() ?? "";
  if (secret.length < 24) {
    return "";
  }
  return secret;
}

/**
 * Checks whether single-admin auth environment variables are properly configured.
 */
export function isAdminAuthConfigured(): boolean {
  const username = process.env.ADMIN_USERNAME?.trim() ?? "";
  const passwordHash = process.env.ADMIN_PASSWORD_HASH?.trim() ?? "";
  const devPassword =
    process.env.NODE_ENV !== "production" ? (process.env.ADMIN_PASSWORD?.trim() ?? "") : "";
  return Boolean(username && getSessionSecret() && (passwordHash || devPassword));
}

function constantTimeEquals(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) {
    return false;
  }
  return timingSafeEqual(aBuf, bBuf);
}

/**
 * Verifies username + password against `ADMIN_PASSWORD_HASH` (scrypt$<salt>$<hex>)
 * or, in non-production test environments only, `ADMIN_PASSWORD`.
 */
export function verifyAdminCredentials(username: string, password: string): boolean {
  const expectedUser = process.env.ADMIN_USERNAME?.trim() ?? "";
  if (!expectedUser || !getSessionSecret()) {
    return false;
  }
  if (!constantTimeEquals(username.trim(), expectedUser)) {
    return false;
  }

  const storedHash = process.env.ADMIN_PASSWORD_HASH?.trim() ?? "";
  if (storedHash) {
    const parts = storedHash.split("$");
    if (parts.length !== 3 || parts[0] !== "scrypt") {
      return false;
    }
    const [, salt, hexDigest] = parts;
    try {
      const derived = scryptSync(password, salt, 64);
      const expectedBuf = Buffer.from(hexDigest, "hex");
      if (derived.length !== expectedBuf.length) return false;
      return timingSafeEqual(derived, expectedBuf);
    } catch {
      return false;
    }
  }

  if (process.env.NODE_ENV !== "production") {
    const fallbackDevPassword = process.env.ADMIN_PASSWORD?.trim() ?? "";
    if (fallbackDevPassword) {
      return constantTimeEquals(password, fallbackDevPassword);
    }
  }

  return false;
}

/**
 * Signs an HMAC-SHA256 stateless admin session token (`base64urlPayload.base64urlSig`).
 */
export function createAdminSessionToken(username: string, nowMs = Date.now()): string {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error("ADMIN_SESSION_SECRET (min 24 chars) is not configured.");
  }
  const payload: AdminSessionPayload = {
    username,
    exp: nowMs + SESSION_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", secret).update(encodedPayload).digest("base64url");
  return `${encodedPayload}.${sig}`;
}

/**
 * Verifies and decodes an admin session token, returning `null` if invalid or expired.
 */
export function verifyAdminSessionToken(
  token: string | undefined,
  nowMs = Date.now()
): AdminSessionPayload | null {
  if (!token) return null;
  const secret = getSessionSecret();
  if (!secret) return null;

  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;

  const encodedPayload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encodedPayload || !sig) return null;

  const expectedSig = createHmac("sha256", secret).update(encodedPayload).digest("base64url");
  if (!constantTimeEquals(sig, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as AdminSessionPayload;
    if (!parsed || typeof parsed.username !== "string" || typeof parsed.exp !== "number") {
      return null;
    }
    if (nowMs > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Verifies either an authenticated admin cookie session OR an explicit `ADMIN_API_TOKEN` bearer token.
 */
export function verifyAdminRequest(request: NextRequest): boolean {
  const cookieToken = request.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  if (verifyAdminSessionToken(cookieToken)) {
    return true;
  }
  return verifyAdminBearerToken(request.headers);
}

/**
 * Brute-force rate limiter specifically for admin login attempts.
 */
export function checkAdminLoginRateLimit(
  headers: Headers,
  nowMs = Date.now()
): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const clientId = `admin-login:${getClientIdentifier(headers)}`;
  const existing = loginAttemptBuckets.get(clientId);

  if (!existing || nowMs >= existing.resetAt) {
    loginAttemptBuckets.set(clientId, { count: 1, resetAt: nowMs + LOGIN_WINDOW_MS });
    return { allowed: true, retryAfterSeconds: Math.ceil(LOGIN_WINDOW_MS / 1000) };
  }

  if (existing.count >= MAX_LOGIN_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - nowMs) / 1000)),
    };
  }

  existing.count++;
  return {
    allowed: true,
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - nowMs) / 1000)),
  };
}

export function resetAdminLoginRateLimitForTests(): void {
  loginAttemptBuckets.clear();
}

export const ADMIN_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: Math.floor(SESSION_TTL_MS / 1000),
};
