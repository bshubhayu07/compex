import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BRANDS_SEED, MODELS_SEED, buildVariantFeatureMap } from "@/data/cars-seed-data";
import { FEATURE_DEFINITIONS } from "@/data/features";
import { validateDataset } from "@/lib/data-validation";

describe("validateDataset", () => {
  it("passes on the production Indian car seed dataset", () => {
    const result = validateDataset({
      brands: BRANDS_SEED,
      models: MODELS_SEED,
      features: FEATURE_DEFINITIONS,
      buildFeatureMap: buildVariantFeatureMap,
      checkAssetExists: (imageUrl) => {
        const cleanRel = imageUrl.replace(/^\/+/, "");
        return fs.existsSync(path.resolve(process.cwd(), "public", cleanRel));
      },
    });

    expect(result.errors).toEqual([]);
    expect(result.summary.modelsBySegment.SUV).toBeGreaterThanOrEqual(8);
    expect(result.summary.modelsBySegment.MUV).toBeGreaterThanOrEqual(8);
    expect(result.summary.modelsBySegment.SEDAN).toBeGreaterThanOrEqual(8);
    expect(result.summary.featureCount).toBeGreaterThanOrEqual(20);
  });

  it("flags impossible values such as negative price, >50 km/l ICE mileage, and insecure source URL", () => {
    const badModels = structuredClone(MODELS_SEED);
    badModels[0].sourceUrl = "http://localhost:8080/internal";
    badModels[0].variants[0].exShowroomInr = -100;
    badModels[0].variants[0].mileageNumeric = 88;

    const result = validateDataset({
      brands: BRANDS_SEED,
      models: badModels,
      features: FEATURE_DEFINITIONS,
      buildFeatureMap: buildVariantFeatureMap,
    });

    expect(result.errors.some((e) => e.includes("sourceUrl"))).toBe(true);
    expect(result.errors.some((e) => e.includes("exShowroomInr"))).toBe(true);
    expect(result.errors.some((e) => e.includes("impossible mileage"))).toBe(true);
  });
});
