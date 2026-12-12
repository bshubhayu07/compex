import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { checkRateLimit, getClientIdentifier, rateLimitHeaders } from "@/lib/rate-limit";

export function applyApiRateLimit(headers: Headers): {
  headers: Record<string, string>;
  blockedResponse: NextResponse | null;
} {
  const clientId = getClientIdentifier(headers);
  const result = checkRateLimit(clientId);
  const rlHeaders = rateLimitHeaders(result);

  if (!result.allowed) {
    return {
      headers: rlHeaders,
      blockedResponse: NextResponse.json(
        {
          error: "Too many requests. Please wait a moment and try again.",
        },
        {
          status: 429,
          headers: {
            ...rlHeaders,
            "Cache-Control": "no-store",
          },
        }
      ),
    };
  }

  return { headers: rlHeaders, blockedResponse: null };
}

export function verifyAdminBearerToken(headers: Headers): boolean {
  const expected = process.env.ADMIN_API_KEY;
  if (!expected || expected.length < 16) return false;
  const auth = headers.get("authorization");
  if (!auth || !auth.startsWith("Bearer ")) return false;
  const provided = auth.slice("Bearer ".length).trim();
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifySameOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  const host = headers.get("host");
  if (!origin || !host) return false;
  try {
    const parsed = new URL(origin);
    return parsed.host === host;
  } catch {
    return false;
  }
}
