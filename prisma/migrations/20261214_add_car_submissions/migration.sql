-- Additive migration: community submissions and attribution metadata (SQLite)
ALTER TABLE "CarModel" ADD COLUMN "isCommunitySubmitted" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "CarModel" ADD COLUMN "verifiedByLabel" TEXT;

ALTER TABLE "Variant" ADD COLUMN "isCommunitySubmitted" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Variant" ADD COLUMN "verifiedByLabel" TEXT;

CREATE TABLE IF NOT EXISTS "CarSubmission" (
    "id" TEXT NOT NULL PRIMARY KEY,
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
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" DATETIME
);

CREATE INDEX IF NOT EXISTS "CarSubmission_status_createdAt_idx" ON "CarSubmission"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "CarSubmission_brandName_modelName_variantName_idx" ON "CarSubmission"("brandName", "modelName", "variantName");
