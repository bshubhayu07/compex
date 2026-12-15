import { describe, expect, it } from "vitest";
import {
  formatRefreshMarkdownReport,
  generateRefreshDiff,
  getVerificationAgeDays,
  isNeedsReview,
  isOutdatedEntry,
  OUTDATED_BADGE_DAYS,
  STALE_REVIEW_DAYS,
} from "@/lib/data-freshness";

describe("data freshness, staleness & diff report helpers", () => {
  const fixedNow = new Date("2026-12-14T00:00:00.000Z");

  it("evaluates 60-day review threshold and 90-day outdated badge threshold accurately", () => {
    expect(STALE_REVIEW_DAYS).toBe(60);
    expect(OUTDATED_BADGE_DAYS).toBe(90);

    const daysAgo = (days: number) =>
      new Date(fixedNow.getTime() - days * 24 * 60 * 60 * 1000).toISOString();

    expect(getVerificationAgeDays(daysAgo(15), fixedNow)).toBe(15);
    expect(isNeedsReview(daysAgo(60), fixedNow)).toBe(false);
    expect(isNeedsReview(daysAgo(61), fixedNow)).toBe(true);
    expect(isOutdatedEntry(daysAgo(90), fixedNow)).toBe(false);
    expect(isOutdatedEntry(daysAgo(91), fixedNow)).toBe(true);
  });

  it("generates accurate price/mileage diffs and formats a markdown review report", () => {
    const snapshots = [
      {
        variantSlug: "hyundai-creta-sxo-turbo-dct",
        brandName: "Hyundai",
        modelName: "Creta",
        variantName: "SX(O) Turbo DCT",
        exShowroomInr: 2015000,
        mileageNumeric: 18.4,
        sourceUrl: "https://www.hyundai.com/in/en/find-a-car/creta",
        lastVerifiedAt: "2026-08-01T00:00:00.000Z", // > 130 days ago
      },
      {
        variantSlug: "tata-nexon-creative-plus-petrol-mt",
        brandName: "Tata",
        modelName: "Nexon",
        variantName: "Creative+ Petrol MT",
        exShowroomInr: 1000000,
        mileageNumeric: 17.44,
        sourceUrl: "https://cars.tatamotors.com/nexon/ice.html",
        lastVerifiedAt: "2026-12-10T00:00:00.000Z",
      },
    ];

    const report = generateRefreshDiff(
      snapshots,
      [
        {
          variantSlug: "hyundai-creta-sxo-turbo-dct",
          observedExShowroomInr: 2045000,
          observedMileageNumeric: 18.4,
        },
        {
          variantSlug: "tata-nexon-creative-plus-petrol-mt",
          observedExShowroomInr: -5000, // impossible negative value must be ignored cleanly
        },
      ],
      [
        {
          variantSlug: "example-skipped",
          brandName: "Example",
          modelName: "Skipped Car",
          sourceUrl: "https://example.com",
          reason: "Disallowed by robots.txt",
        },
      ],
      [],
      fixedNow
    );

    expect(report.staleOver60Days).toHaveLength(1);
    expect(report.outdatedOver90Days).toHaveLength(1);
    expect(report.diffs).toHaveLength(1);
    expect(report.diffs[0]?.observedValue).toBe(2045000);

    const md = formatRefreshMarkdownReport(report);
    expect(md).toContain("Proposed Value Diffs");
    expect(md).toContain("hyundai-creta-sxo-turbo-dct");
    expect(md).toContain("Disallowed by robots.txt");
  });
});
