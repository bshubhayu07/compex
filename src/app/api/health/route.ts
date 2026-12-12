import { NextRequest, NextResponse } from "next/server";
import { applyApiRateLimit } from "@/lib/api-security";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { headers: rlHeaders, blockedResponse } = applyApiRateLimit(request.headers);
  if (blockedResponse) return blockedResponse;

  try {
    const modelCount = await prisma.carModel.count();
    return NextResponse.json(
      {
        status: "ok",
        models: modelCount,
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          ...rlHeaders,
          "Cache-Control": "no-store",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { status: "error", error: "Database unavailable" },
      {
        status: 503,
        headers: {
          ...rlHeaders,
          "Cache-Control": "no-store",
        },
      }
    );
  }
}
