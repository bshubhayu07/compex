import { NextRequest, NextResponse } from "next/server";
import { applyApiRateLimit } from "@/lib/api-security";
import { getComparisonByVariantSlugs } from "@/lib/car-queries";
import { compareQuerySchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const { headers: rlHeaders, blockedResponse } = applyApiRateLimit(request.headers);
  if (blockedResponse) return blockedResponse;

  const rawVariants = request.nextUrl.searchParams.get("variants") ?? "";
  const parsed = compareQuerySchema.safeParse({ variants: rawVariants });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid comparison query",
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      {
        status: 400,
        headers: {
          ...rlHeaders,
          "Cache-Control": "no-store",
        },
      }
    );
  }

  try {
    const { matrix, missingSlugs } = await getComparisonByVariantSlugs(parsed.data.variants);
    if (matrix.variants.length < 2) {
      return NextResponse.json(
        {
          error: "At least 2 valid car variants are required for comparison",
          missingSlugs,
        },
        {
          status: 404,
          headers: {
            ...rlHeaders,
            "Cache-Control": "no-store",
          },
        }
      );
    }

    return NextResponse.json(
      {
        matrix,
        missingSlugs,
      },
      {
        status: 200,
        headers: {
          ...rlHeaders,
          "Cache-Control": "public, max-age=0, must-revalidate",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to build comparison matrix" },
      {
        status: 500,
        headers: {
          ...rlHeaders,
          "Cache-Control": "no-store",
        },
      }
    );
  }
}
