import { describe, expect, it } from "vitest";
import { FEATURE_DEFINITIONS } from "@/data/features";
import { buildComparisonMatrix, type VariantFeatureInput } from "@/lib/compare";

function makeVariant(
  slug: string,
  overrides: Partial<VariantFeatureInput["header"]>,
  values: Record<
    string,
    { displayValue: string; numericValue?: number | null; booleanValue?: boolean | null }
  >
): VariantFeatureInput {
  return {
    header: {
      id: slug,
      slug,
      name: "Variant",
      modelName: "Model",
      modelSlug: "model",
      brandName: "Brand",
      brandSlug: "brand",
      segment: "SUV",
      bodyStyle: "SUV",
      imageUrl: "/images/cars/tata-nexon.svg",
      exShowroomInr: 1_000_000,
      onRoadDelhiInr: 1_150_000,
      fuelType: "PETROL",
      transmission: "MT",
      sourceUrl: "https://example.com",
      lastVerifiedAt: "2026-12-12T00:00:00.000Z",
      ...overrides,
    },
    valuesByFeatureKey: Object.fromEntries(
      Object.entries(values).map(([k, v]) => [
        k,
        {
          displayValue: v.displayValue,
          numericValue: v.numericValue ?? null,
          booleanValue: v.booleanValue ?? null,
        },
      ])
    ),
  };
}

describe("buildComparisonMatrix", () => {
  it("highlights lowest price, highest power, and equipped booleans across 3 variants", () => {
    const v1 = makeVariant(
      "car-a",
      { exShowroomInr: 900_000 },
      {
        ex_showroom_inr: { displayValue: "₹9,00,000", numericValue: 900_000 },
        power_bhp: { displayValue: "100 bhp", numericValue: 100 },
        adas: { displayValue: "No", booleanValue: false },
        mileage_or_range: { displayValue: "20.50 km/l", numericValue: 20.5 },
      }
    );
    const v2 = makeVariant(
      "car-b",
      { exShowroomInr: 1_200_000 },
      {
        ex_showroom_inr: { displayValue: "₹12,00,000", numericValue: 1_200_000 },
        power_bhp: { displayValue: "150 bhp", numericValue: 150 },
        adas: { displayValue: "Yes (Level 2)", booleanValue: true },
        mileage_or_range: { displayValue: "18.10 km/l", numericValue: 18.1 },
      }
    );
    const v3 = makeVariant(
      "car-c",
      { exShowroomInr: 1_400_000 },
      {
        ex_showroom_inr: { displayValue: "₹14,00,000", numericValue: 1_400_000 },
        power_bhp: { displayValue: "150 bhp", numericValue: 150 },
        adas: { displayValue: "Yes (Level 2)", booleanValue: true },
        mileage_or_range: { displayValue: "Not available", numericValue: null },
      }
    );

    const matrix = buildComparisonMatrix(FEATURE_DEFINITIONS, [v1, v2, v3]);
    const pricingRows = matrix.groups.find((g) => g.group === "PRICING")?.rows ?? [];
    const priceRow = pricingRows.find((r) => r.feature.key === "ex_showroom_inr");
    expect(priceRow?.cells.find((c) => c.variantSlug === "car-a")?.isWinner).toBe(true);
    expect(priceRow?.cells.find((c) => c.variantSlug === "car-b")?.isWinner).toBe(false);

    const engineRows = matrix.groups.find((g) => g.group === "ENGINE")?.rows ?? [];
    const powerRow = engineRows.find((r) => r.feature.key === "power_bhp");
    expect(powerRow?.cells.find((c) => c.variantSlug === "car-a")?.isWinner).toBe(false);
    expect(powerRow?.cells.find((c) => c.variantSlug === "car-b")?.isWinner).toBe(true);
    expect(powerRow?.cells.find((c) => c.variantSlug === "car-c")?.isWinner).toBe(true);

    const safetyRows = matrix.groups.find((g) => g.group === "SAFETY")?.rows ?? [];
    const adasRow = safetyRows.find((r) => r.feature.key === "adas");
    expect(adasRow?.cells.find((c) => c.variantSlug === "car-b")?.isWinner).toBe(true);
    expect(adasRow?.cells.find((c) => c.variantSlug === "car-a")?.isWinner).toBe(false);
  });

  it("does not crown a false mileage winner when comparing EV km range against petrol km/l", () => {
    const petrol = makeVariant(
      "petrol-car",
      { fuelType: "PETROL" },
      {
        mileage_or_range: { displayValue: "22.00 km/l", numericValue: 22.0 },
      }
    );
    const ev = makeVariant(
      "ev-car",
      { fuelType: "EV" },
      {
        mileage_or_range: { displayValue: "489 km (ARAI)", numericValue: 489 },
      }
    );

    const matrix = buildComparisonMatrix(FEATURE_DEFINITIONS, [petrol, ev]);
    const effRows = matrix.groups.find((g) => g.group === "EFFICIENCY")?.rows ?? [];
    const mileageRow = effRows.find((r) => r.feature.key === "mileage_or_range");
    expect(mileageRow?.cells.every((c) => !c.isWinner)).toBe(true);
  });

  it("marks identical rows as having no differences", () => {
    const a = makeVariant("a", {}, { abs_ebd: { displayValue: "Yes", booleanValue: true } });
    const b = makeVariant("b", {}, { abs_ebd: { displayValue: "Yes", booleanValue: true } });
    const matrix = buildComparisonMatrix(FEATURE_DEFINITIONS, [a, b]);
    const safetyRows = matrix.groups.find((g) => g.group === "SAFETY")?.rows ?? [];
    const absRow = safetyRows.find((r) => r.feature.key === "abs_ebd");
    expect(absRow?.hasDifferences).toBe(false);
    expect(absRow?.cells.every((c) => !c.isWinner)).toBe(true);
  });
});
