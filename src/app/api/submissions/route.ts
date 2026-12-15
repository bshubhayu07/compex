import { NextResponse, type NextRequest } from "next/server";
import { applyApiRateLimit, verifySameOrigin } from "@/lib/api-security";
import { verifyTurnstileToken } from "@/lib/captcha";
import { prisma } from "@/lib/prisma";
import { getClientIdentifier } from "@/lib/rate-limit";
import {
  carSubmissionRequestSchema,
  detectDuplicateCandidates,
  hashClientIp,
} from "@/lib/submission-validation";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const rate = applyApiRateLimit(request.headers);
  if (rate.blockedResponse) {
    return rate.blockedResponse;
  }

  if (!verifySameOrigin(request.headers)) {
    return NextResponse.json(
      { error: "Cross-origin form submissions are not permitted." },
      { status: 403, headers: rate.headers }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400, headers: rate.headers }
    );
  }

  const parsed = carSubmissionRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please fix the highlighted validation errors.",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400, headers: rate.headers }
    );
  }

  // Honeypot trap: real users leave this field empty
  if (parsed.data.website.trim().length > 0) {
    return NextResponse.json(
      { error: "Submission rejected by anti-spam checks." },
      { status: 400, headers: rate.headers }
    );
  }

  const clientIp = getClientIdentifier(request.headers);
  const captchaResult = await verifyTurnstileToken(parsed.data.captchaToken, clientIp);
  if (!captchaResult.configured) {
    return NextResponse.json(
      {
        error:
          "Spam protection (Cloudflare Turnstile) is not configured yet on this server. Ask the site owner to set TURNSTILE_SECRET_KEY.",
      },
      { status: 503, headers: rate.headers }
    );
  }
  if (!captchaResult.ok) {
    return NextResponse.json(
      {
        error:
          captchaResult.error ??
          "Captcha verification failed. Please complete the challenge again.",
      },
      { status: 400, headers: rate.headers }
    );
  }

  // Strip captcha/honeypot before storing submission payload
  const { website: _honeypot, captchaToken: _token, ...corePayload } = parsed.data;
  void _honeypot;
  void _token;

  const existingVariants = await prisma.variant.findMany({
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
  });

  const duplicateCheck = detectDuplicateCandidates(
    corePayload,
    existingVariants.map((v) => ({
      brandName: v.model.brand.name,
      modelName: v.model.name,
      variantName: v.name,
      variantSlug: v.slug,
    }))
  );

  if (duplicateCheck.hasExactDuplicate) {
    return NextResponse.json(
      {
        error: "This exact brand, model, and variant is already in our catalog.",
        existingVariantSlug: duplicateCheck.exactMatchSlug,
      },
      { status: 409, headers: rate.headers }
    );
  }

  // Also guard against identical pending queue duplicates
  const pendingRows = await prisma.carSubmission.findMany({
    where: { status: "PENDING" },
    select: { id: true, payload: true },
  });
  const pendingDuplicate = detectDuplicateCandidates(
    corePayload,
    pendingRows.flatMap((row) => {
      try {
        const p = JSON.parse(row.payload) as {
          brandName?: string;
          modelName?: string;
          variantName?: string;
        };
        if (p.brandName && p.modelName && p.variantName) {
          return [
            {
              brandName: p.brandName,
              modelName: p.modelName,
              variantName: p.variantName,
              variantSlug: `pending-${row.id}`,
            },
          ];
        }
        return [];
      } catch {
        return [];
      }
    })
  );

  if (pendingDuplicate.hasExactDuplicate) {
    return NextResponse.json(
      {
        error: "An identical car submission is already waiting in our moderation queue.",
      },
      { status: 409, headers: rate.headers }
    );
  }

  let ipHash: string;
  try {
    ipHash = hashClientIp(clientIp);
  } catch {
    return NextResponse.json(
      { error: "Server IP hashing configuration error." },
      { status: 500, headers: rate.headers }
    );
  }

  const created = await prisma.carSubmission.create({
    data: {
      payload: JSON.stringify(corePayload),
      brandName: corePayload.brandName,
      modelName: corePayload.modelName,
      variantName: corePayload.variantName,
      segment: corePayload.segment,
      sourceUrl: corePayload.sourceUrl,
      submitterEmail: corePayload.submitterEmail ?? null,
      status: "PENDING",
      ipHash,
    },
    select: {
      id: true,
      status: true,
      createdAt: true,
    },
  });

  return NextResponse.json(
    {
      message: "Thanks! We'll review it and add it once verified.",
      submission: created,
    },
    { status: 201, headers: rate.headers }
  );
}
