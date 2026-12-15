import { NextResponse, type NextRequest } from "next/server";
import { applyApiRateLimit, verifySameOrigin } from "@/lib/api-security";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { reviewCarSubmission } from "@/lib/submission-service";
import { adminReviewActionSchema } from "@/lib/submission-validation";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const rate = applyApiRateLimit(request.headers);
  if (rate.blockedResponse) {
    return rate.blockedResponse;
  }

  if (!verifyAdminRequest(request)) {
    return NextResponse.json(
      { error: "Authentication required for moderation actions." },
      { status: 401, headers: rate.headers }
    );
  }

  if (!verifySameOrigin(request.headers)) {
    return NextResponse.json(
      { error: "Cross-origin moderation actions are denied." },
      { status: 403, headers: rate.headers }
    );
  }

  const { id } = await context.params;
  if (!id || id.length > 64) {
    return NextResponse.json(
      { error: "Invalid submission ID." },
      { status: 400, headers: rate.headers }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400, headers: rate.headers }
    );
  }

  const parsed = adminReviewActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid moderation review request.",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400, headers: rate.headers }
    );
  }

  try {
    const result = await reviewCarSubmission(id, parsed.data);
    return NextResponse.json({ ok: true, result }, { headers: rate.headers });
  } catch (err) {
    const code = err instanceof Error ? err.message : "UNKNOWN";
    if (code === "SUBMISSION_NOT_FOUND") {
      return NextResponse.json(
        { error: "Submission not found." },
        { status: 404, headers: rate.headers }
      );
    }
    if (code === "INVALID_STATUS_TRANSITION") {
      return NextResponse.json(
        { error: "Only PENDING submissions can be approved or rejected." },
        { status: 409, headers: rate.headers }
      );
    }
    return NextResponse.json(
      { error: "Failed to process moderation review." },
      { status: 500, headers: rate.headers }
    );
  }
}
