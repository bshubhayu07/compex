import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { verifySameOrigin } from "@/lib/api-security";
import {
  ADMIN_COOKIE_OPTIONS,
  ADMIN_SESSION_COOKIE_NAME,
  checkAdminLoginRateLimit,
  createAdminSessionToken,
  isAdminAuthConfigured,
  verifyAdminCredentials,
} from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
});

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request.headers)) {
    return NextResponse.json({ error: "Cross-origin login denied." }, { status: 403 });
  }

  const limit = checkAdminLoginRateLimit(request.headers);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait before trying again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  if (!isAdminAuthConfigured()) {
    return NextResponse.json(
      {
        error:
          "Admin authentication is not configured. Set ADMIN_USERNAME, ADMIN_PASSWORD_HASH, and ADMIN_SESSION_SECRET.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Username and password are required." }, { status: 400 });
  }

  if (!verifyAdminCredentials(parsed.data.username, parsed.data.password)) {
    return NextResponse.json({ error: "Invalid admin credentials." }, { status: 401 });
  }

  const token = createAdminSessionToken(parsed.data.username.trim());
  const response = NextResponse.json({ ok: true, username: parsed.data.username.trim() });
  response.cookies.set(ADMIN_SESSION_COOKIE_NAME, token, ADMIN_COOKIE_OPTIONS);
  return response;
}
