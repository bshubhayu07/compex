import { NextResponse, type NextRequest } from "next/server";
import { verifySameOrigin } from "@/lib/api-security";
import { ADMIN_SESSION_COOKIE_NAME } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request.headers)) {
    return NextResponse.json({ error: "Cross-origin logout denied." }, { status: 403 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
