import { z } from "zod";

const DEFAULT_STALE_REVIEW_DAYS = 60;
const DEFAULT_OUTDATED_BADGE_DAYS = 90;

export const STALE_REVIEW_DAYS = DEFAULT_STALE_REVIEW_DAYS;
export const OUTDATED_BADGE_DAYS = DEFAULT_OUTDATED_BADGE_DAYS;

export function getVerificationAgeDays(lastVerifiedAt: Date | string, now = new Date()): number {
  const verifiedMs =
    typeof lastVerifiedAt === "string" ? Date.parse(lastVerifiedAt) : lastVerifiedAt.getTime();
  if (Number.isNaN(verifiedMs)) return Number.POSITIVE_INFINITY;
  const diffMs = Math.max(0, now.getTime() - verifiedMs);
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export function isNeedsReview(lastVerifiedAt: Date | string, now = new Date()): boolean {
  return getVerificationAgeDays(lastVerifiedAt, now) > STALE_REVIEW_DAYS;
}

export function isOutdatedEntry(lastVerifiedAt: Date | string, now = new Date()): boolean {
  return getVerificationAgeDays(lastVerifiedAt, now) > OUTDATED_BADGE_DAYS;
}

export interface VariantFreshnessSnapshot {
  variantSlug: string;
  brandName: string;
  modelName: string;
  variantName: string;
  exShowroomInr: number;
  mileageNumeric: number | null;
  sourceUrl: string;
  lastVerifiedAt: string;
}

export interface FetchedVariantObservation {
  variantSlug: string;
  observedExShowroomInr?: number | null;
  observedMileageNumeric?: number | null;
  httpStatus?: number;
  note?: string;
}

export interface RefreshSkippedEntry {
  variantSlug: string;
  brandName: string;
  modelName: string;
  sourceUrl: string;
  reason: string;
}

export interface RefreshFieldDiff {
  variantSlug: string;
  label: string;
  field: "exShowroomInr" | "mileageNumeric";
  previousValue: number | null;
  observedValue: number;
}

export interface RefreshReport {
  generatedAt: string;
  totalChecked: number;
  staleOver60Days: Array<VariantFreshnessSnapshot & { ageDays: number }>;
  outdatedOver90Days: Array<VariantFreshnessSnapshot & { ageDays: number }>;
  diffs: RefreshFieldDiff[];
  skipped: RefreshSkippedEntry[];
  validationErrors: string[];
}

export const observedPriceBoundsSchema = z.object({
  observedExShowroomInr: z.number().int().min(100_000).max(50_000_000).optional(),
  observedMileageNumeric: z.number().positive().max(1200).optional(),
});

export function generateRefreshDiff(
  variants: VariantFreshnessSnapshot[],
  observations: FetchedVariantObservation[],
  skipped: RefreshSkippedEntry[],
  validationErrors: string[] = [],
  now = new Date()
): RefreshReport {
  const obsBySlug = new Map(observations.map((o) => [o.variantSlug, o]));
  const staleOver60Days: Array<VariantFreshnessSnapshot & { ageDays: number }> = [];
  const outdatedOver90Days: Array<VariantFreshnessSnapshot & { ageDays: number }> = [];
  const diffs: RefreshFieldDiff[] = [];

  for (const v of variants) {
    const ageDays = getVerificationAgeDays(v.lastVerifiedAt, now);
    if (ageDays > STALE_REVIEW_DAYS) {
      staleOver60Days.push({ ...v, ageDays });
    }
    if (ageDays > OUTDATED_BADGE_DAYS) {
      outdatedOver90Days.push({ ...v, ageDays });
    }

    const obs = obsBySlug.get(v.variantSlug);
    if (!obs) continue;

    if (
      typeof obs.observedExShowroomInr === "number" &&
      obs.observedExShowroomInr !== v.exShowroomInr &&
      observedPriceBoundsSchema.safeParse({ observedExShowroomInr: obs.observedExShowroomInr })
        .success
    ) {
      diffs.push({
        variantSlug: v.variantSlug,
        label: `${v.brandName} ${v.modelName} — ${v.variantName}`,
        field: "exShowroomInr",
        previousValue: v.exShowroomInr,
        observedValue: obs.observedExShowroomInr,
      });
    }

    if (
      typeof obs.observedMileageNumeric === "number" &&
      obs.observedMileageNumeric !== v.mileageNumeric &&
      observedPriceBoundsSchema.safeParse({ observedMileageNumeric: obs.observedMileageNumeric })
        .success
    ) {
      diffs.push({
        variantSlug: v.variantSlug,
        label: `${v.brandName} ${v.modelName} — ${v.variantName}`,
        field: "mileageNumeric",
        previousValue: v.mileageNumeric,
        observedValue: obs.observedMileageNumeric,
      });
    }
  }

  return {
    generatedAt: now.toISOString(),
    totalChecked: variants.length,
    staleOver60Days,
    outdatedOver90Days,
    diffs,
    skipped,
    validationErrors,
  };
}

export function formatRefreshMarkdownReport(report: RefreshReport): string {
  const lines: string[] = [
    "# CarCompare India — Scheduled Data Freshness Report",
    "",
    `- **Generated:** ${report.generatedAt}`,
    `- **Variants audited:** ${report.totalChecked}`,
    `- **Flagged > 60 days since verification:** ${report.staleOver60Days.length}`,
    `- **Outdated > 90 days since verification:** ${report.outdatedOver90Days.length}`,
    `- **Detected numeric diffs:** ${report.diffs.length}`,
    `- **Skipped / manual-review OEM sources:** ${report.skipped.length}`,
    `- **Dataset validation errors:** ${report.validationErrors.length}`,
    "",
  ];

  if (report.diffs.length > 0) {
    lines.push("## Proposed Value Diffs (Review Before Updating Seed Data)");
    lines.push("| Variant | Field | Current | Observed |");
    lines.push("| :--- | :--- | :--- | :--- |");
    for (const d of report.diffs) {
      lines.push(
        `| ${d.label} (\`${d.variantSlug}\`) | \`${d.field}\` | ${d.previousValue ?? "N/A"} | ${d.observedValue} |`
      );
    }
    lines.push("");
  }

  if (report.staleOver60Days.length > 0) {
    lines.push("## Variants Flagged for Re-Verification (> 60 Days Old)");
    for (const item of report.staleOver60Days.slice(0, 50)) {
      lines.push(
        `- **${item.brandName} ${item.modelName} — ${item.variantName}** (\`${item.variantSlug}\`): last verified ${item.lastVerifiedAt.slice(0, 10)} (${item.ageDays} days ago) — ${item.sourceUrl}`
      );
    }
    if (report.staleOver60Days.length > 50) {
      lines.push(`- ...and ${report.staleOver60Days.length - 50} more variants.`);
    }
    lines.push("");
  }

  if (report.skipped.length > 0) {
    lines.push("## Skipped / Unfetchable Sources (Polite Crawl Policy)");
    for (const skip of report.skipped.slice(0, 30)) {
      lines.push(`- **${skip.brandName} ${skip.modelName}** (${skip.sourceUrl}): ${skip.reason}`);
    }
    if (report.skipped.length > 30) {
      lines.push(`- ...and ${report.skipped.length - 30} more skipped entries.`);
    }
    lines.push("");
  }

  if (report.validationErrors.length > 0) {
    lines.push("## Dataset Validation Failures");
    for (const err of report.validationErrors) {
      lines.push(`- ${err}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}
