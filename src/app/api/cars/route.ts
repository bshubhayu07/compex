import { NextRequest, NextResponse } from "next/server";
import { applyApiRateLimit } from "@/lib/api-security";
import { getCatalogFilterMetadata, listCatalogCars } from "@/lib/car-queries";
import { carQuerySchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const { headers: rlHeaders, blockedResponse } = applyApiRateLimit(request.headers);
  if (blockedResponse) return blockedResponse;

  const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = carQuerySchema.safeParse(rawParams);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid query parameters",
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
    const [items, metadata] = await Promise.all([
      listCatalogCars(parsed.data),
      getCatalogFilterMetadata(),
    ]);

    return NextResponse.json(
      {
        count: items.length,
        items,
        metadata,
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
      { error: "Failed to fetch cars" },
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
