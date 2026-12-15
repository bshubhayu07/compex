import { revalidatePath } from "next/cache";
import { FEATURE_DEFINITIONS } from "@/data/features";
import { prisma } from "@/lib/prisma";
import {
  buildApprovedFeatureValues,
  canTransitionSubmissionStatus,
  carSubmissionCoreSchema,
  toSlug,
  type AdminReviewAction,
  type CarSubmissionPayload,
  type SubmissionStatus,
} from "@/lib/submission-validation";

const COMMUNITY_VERIFIED_LABEL = "community-submitted, verified by admin";
const FALLBACK_COMMUNITY_IMAGE = "/images/cars/default-car.svg";

export interface ReviewOutcomeResult {
  submissionId: string;
  status: "APPROVED" | "REJECTED";
  createdVariantSlug: string | null;
  createdModelSlug: string | null;
  notificationStatus: "sent" | "logged" | "none";
}

async function notifySubmitterIfRequested(params: {
  submitterEmail: string | null;
  status: "APPROVED" | "REJECTED";
  brandName: string;
  modelName: string;
  variantName: string;
  reviewNotes: string | null;
}): Promise<"sent" | "logged" | "none"> {
  if (!params.submitterEmail) {
    return "none";
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() || "CarCompare India <noreply@carcompare.local>";
  const subject =
    params.status === "APPROVED"
      ? `Your CarCompare India submission was approved: ${params.brandName} ${params.modelName}`
      : `Update on your CarCompare India submission: ${params.brandName} ${params.modelName}`;

  const bodyText =
    params.status === "APPROVED"
      ? `Good news! ${params.brandName} ${params.modelName} ${params.variantName} has been verified and added to CarCompare India.`
      : `Thank you for submitting ${params.brandName} ${params.modelName} ${params.variantName}. Status: Not approved.${params.reviewNotes ? ` Notes: ${params.reviewNotes}` : ""}`;

  if (resendKey) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [params.submitterEmail],
          subject,
          text: bodyText,
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (response.ok) {
        return "sent";
      }
    } catch {
      // Fall through to structured operational log below without exposing sensitive email
    }
  }

  console.info(
    `[submission-notification] status=${params.status} car="${params.brandName} ${params.modelName} ${params.variantName}" (submitter email recorded; set RESEND_API_KEY for live delivery)`
  );
  return "logged";
}

/**
 * Ensures all canonical Feature rows exist in SQLite/Postgres so newly approved
 * submissions always link cleanly to FeatureDefinition rows.
 */
async function ensureFeatureDefinitionsInTx(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0]
) {
  const map = new Map<string, string>();
  const existing = await tx.feature.findMany({ select: { id: true, key: true } });
  for (const f of existing) {
    map.set(f.key, f.id);
  }
  for (const def of FEATURE_DEFINITIONS) {
    if (!map.has(def.key)) {
      const created = await tx.feature.create({
        data: {
          key: def.key,
          label: def.label,
          group: def.group,
          unit: def.unit,
          dataType: def.dataType,
          betterDirection: def.betterDirection,
          displayOrder: def.displayOrder,
          description: def.description,
        },
        select: { id: true, key: true },
      });
      map.set(created.key, created.id);
    }
  }
  return map;
}

export async function reviewCarSubmission(
  submissionId: string,
  actionInput: AdminReviewAction
): Promise<ReviewOutcomeResult> {
  const existing = await prisma.carSubmission.findUnique({
    where: { id: submissionId },
  });

  if (!existing) {
    throw new Error("SUBMISSION_NOT_FOUND");
  }

  const targetStatus: "APPROVED" | "REJECTED" =
    actionInput.action === "APPROVE" ? "APPROVED" : "REJECTED";
  if (!canTransitionSubmissionStatus(existing.status as SubmissionStatus, targetStatus)) {
    throw new Error("INVALID_STATUS_TRANSITION");
  }

  const parsedStored = carSubmissionCoreSchema.parse({
    ...JSON.parse(existing.payload),
    sourceUrl: existing.sourceUrl,
  });
  const finalPayload: CarSubmissionPayload = actionInput.editedPayload ?? parsedStored;

  const now = new Date();

  if (targetStatus === "REJECTED") {
    await prisma.carSubmission.update({
      where: { id: submissionId },
      data: {
        status: "REJECTED",
        reviewNotes: actionInput.reviewNotes ?? "Rejected during moderation review.",
        reviewedAt: now,
      },
    });

    const notificationStatus = await notifySubmitterIfRequested({
      submitterEmail: existing.submitterEmail,
      status: "REJECTED",
      brandName: finalPayload.brandName,
      modelName: finalPayload.modelName,
      variantName: finalPayload.variantName,
      reviewNotes: actionInput.reviewNotes ?? null,
    });

    return {
      submissionId,
      status: "REJECTED",
      createdVariantSlug: null,
      createdModelSlug: null,
      notificationStatus,
    };
  }

  const result = await prisma.$transaction(async (tx) => {
    const featureIdByKey = await ensureFeatureDefinitionsInTx(tx);

    const brandSlug = toSlug(finalPayload.brandName);
    const sourceOrigin = (() => {
      try {
        return new URL(finalPayload.sourceUrl).origin;
      } catch {
        return finalPayload.sourceUrl;
      }
    })();
    const brand = await tx.brand.upsert({
      where: { slug: brandSlug },
      update: {},
      create: {
        name: finalPayload.brandName,
        slug: brandSlug,
        country: "India / Global",
        websiteUrl: sourceOrigin,
      },
    });

    const modelSlug = toSlug(`${finalPayload.brandName} ${finalPayload.modelName}`);
    const existingModel = await tx.carModel.findUnique({
      where: { slug: modelSlug },
      select: { id: true, imageUrl: true },
    });

    const model = existingModel
      ? await tx.carModel.update({
          where: { slug: modelSlug },
          data: {
            lastVerifiedAt: now,
            sourceUrl: finalPayload.sourceUrl,
          },
        })
      : await tx.carModel.create({
          data: {
            brandId: brand.id,
            name: finalPayload.modelName,
            slug: modelSlug,
            segment: finalPayload.segment,
            bodyStyle: finalPayload.bodyStyle ?? finalPayload.segment,
            imageUrl: FALLBACK_COMMUNITY_IMAGE,
            summary: `${finalPayload.brandName} ${finalPayload.modelName} (${COMMUNITY_VERIFIED_LABEL}).`,
            sourceUrl: finalPayload.sourceUrl,
            lastVerifiedAt: now,
            isCommunitySubmitted: true,
            verifiedByLabel: COMMUNITY_VERIFIED_LABEL,
          },
        });

    let variantSlug = toSlug(`${modelSlug}-${finalPayload.variantName}`);
    const existingVariantWithSlug = await tx.variant.findUnique({
      where: { slug: variantSlug },
      select: { id: true },
    });
    if (existingVariantWithSlug) {
      variantSlug = `${variantSlug}-${submissionId.slice(-5)}`;
    }

    const built = buildApprovedFeatureValues(finalPayload);
    const existingVariantsCount = await tx.variant.count({ where: { modelId: model.id } });

    const variant = await tx.variant.create({
      data: {
        modelId: model.id,
        name: finalPayload.variantName,
        slug: variantSlug,
        exShowroomInr: finalPayload.exShowroomInr,
        onRoadDelhiInr: built.onRoadDelhiInr,
        fuelType: finalPayload.fuelType,
        transmission: finalPayload.transmission,
        mileageNumeric: built.mileageNumeric,
        safetyStars: built.safetyStars,
        isFlagship: existingVariantsCount === 0,
        sourceUrl: finalPayload.sourceUrl,
        lastVerifiedAt: now,
        isCommunitySubmitted: true,
        verifiedByLabel: COMMUNITY_VERIFIED_LABEL,
      },
    });

    await tx.featureValue.createMany({
      data: built.values.map((v) => ({
        variantId: variant.id,
        featureId: featureIdByKey.get(v.key)!,
        displayValue: v.displayValue,
        numericValue: v.numericValue,
        booleanValue: v.booleanValue,
      })),
    });

    await tx.carSubmission.update({
      where: { id: submissionId },
      data: {
        payload: JSON.stringify(finalPayload),
        brandName: finalPayload.brandName,
        modelName: finalPayload.modelName,
        variantName: finalPayload.variantName,
        segment: finalPayload.segment,
        sourceUrl: finalPayload.sourceUrl,
        approvedVariantSlug: variant.slug,
        status: "APPROVED",
        reviewNotes: actionInput.reviewNotes ?? `Approved (${COMMUNITY_VERIFIED_LABEL}).`,
        reviewedAt: now,
      },
    });

    return { modelSlug: model.slug, variantSlug: variant.slug };
  });

  try {
    revalidatePath("/");
    revalidatePath("/browse");
    revalidatePath("/compare");
    revalidatePath(`/cars/${result.modelSlug}`);
  } catch {
    // revalidatePath is a no-op outside Next request context (e.g., direct unit/integration calls)
  }

  const notificationStatus = await notifySubmitterIfRequested({
    submitterEmail: existing.submitterEmail,
    status: "APPROVED",
    brandName: finalPayload.brandName,
    modelName: finalPayload.modelName,
    variantName: finalPayload.variantName,
    reviewNotes: actionInput.reviewNotes ?? null,
  });

  return {
    submissionId,
    status: "APPROVED",
    createdVariantSlug: result.variantSlug,
    createdModelSlug: result.modelSlug,
    notificationStatus,
  };
}
