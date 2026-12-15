import { NextResponse, type NextRequest } from "next/server";
import { applyApiRateLimit } from "@/lib/api-security";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import {
  carSubmissionCoreSchema,
  computeSubmissionWarnings,
  detectDuplicateCandidates,
  type CarSubmissionPayload,
} from "@/lib/submission-validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const rate = applyApiRateLimit(request.headers);
  if (rate.blockedResponse) {
    return rate.blockedResponse;
  }

  if (!verifyAdminRequest(request)) {
    return NextResponse.json(
      { error: "Authentication required for moderation access." },
      { status: 401, headers: rate.headers }
    );
  }

  const statusFilter = request.nextUrl.searchParams.get("status");
  const where =
    statusFilter === "PENDING" || statusFilter === "APPROVED" || statusFilter === "REJECTED"
      ? { status: statusFilter }
      : {};

  const [submissions, catalogVariants] = await Promise.all([
    prisma.carSubmission.findMany({
      where,
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 100,
    }),
    prisma.variant.findMany({
      select: {
        slug: true,
        name: true,
        model: {
          select: {
            name: true,
            brand: { select: { name: true } },
          },
        },
      },
    }),
  ]);

  const catalogList = catalogVariants.map((v) => ({
    brandName: v.model.brand.name,
    modelName: v.model.name,
    variantName: v.name,
    variantSlug: v.slug,
  }));

  const enriched = submissions.map((row) => {
    let payload: CarSubmissionPayload | null = null;
    try {
      payload = carSubmissionCoreSchema.parse({
        ...JSON.parse(row.payload),
        sourceUrl: row.sourceUrl,
      });
    } catch {
      payload = null;
    }

    const warnings = payload
      ? computeSubmissionWarnings(payload)
      : ["Stored payload failed schema check."];
    const duplicates = payload
      ? detectDuplicateCandidates(payload, catalogList)
      : { hasExactDuplicate: false, exactMatchSlug: null, similarMatches: [] };

    return {
      id: row.id,
      status: row.status,
      sourceUrl: row.sourceUrl,
      submitterEmail: row.submitterEmail,
      reviewNotes: row.reviewNotes,
      createdAt: row.createdAt.toISOString(),
      reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
      payload,
      warnings,
      duplicates,
    };
  });

  return NextResponse.json({ count: enriched.length, items: enriched }, { headers: rate.headers });
}
