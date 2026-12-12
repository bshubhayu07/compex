import { NextRequest, NextResponse } from "next/server";
import { applyApiRateLimit } from "@/lib/api-security";
import { getCarDetailBySlug } from "@/lib/car-queries";
import { slugSchema } from "@/lib/validation";

export async function GET(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { headers: rlHeaders, blockedResponse } = applyApiRateLimit(request.headers);
  if (blockedResponse) return blockedResponse;

  const { slug } = await context.params;
  const parsedSlug = slugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    return NextResponse.json(
      { error: "Invalid car slug" },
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
    const car = await getCarDetailBySlug(parsedSlug.data);
    if (!car) {
      return NextResponse.json(
        { error: "Car model not found" },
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
      { car },
      {
        status: 200,
        headers: {
          ...rlHeaders,
          "Cache-Control": "public, max-age=60, s-maxage=300",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to load car details" },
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
