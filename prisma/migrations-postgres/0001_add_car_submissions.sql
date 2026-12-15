-- Additive migration for production PostgreSQL databases
ALTER TABLE "CarModel"
  ADD COLUMN IF NOT EXISTS "isCommunitySubmitted" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "verifiedByLabel" TEXT;

ALTER TABLE "Variant"
  ADD COLUMN IF NOT EXISTS "isCommunitySubmitted" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "verifiedByLabel" TEXT;

CREATE TABLE IF NOT EXISTS "CarSubmission" (
    "id" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "brandName" TEXT NOT NULL,
    "modelName" TEXT NOT NULL,
    "variantName" TEXT NOT NULL,
    "segment" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "submitterEmail" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "reviewNotes" TEXT,
    "ipHash" TEXT NOT NULL,
    "approvedVariantSlug" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),

    CONSTRAINT "CarSubmission_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CarSubmission_status_createdAt_idx"
  ON "CarSubmission"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "CarSubmission_brandName_modelName_variantName_idx"
  ON "CarSubmission"("brandName", "modelName", "variantName");
