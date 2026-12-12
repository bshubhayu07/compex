import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BRANDS_SEED, MODELS_SEED, buildVariantFeatureMap } from "@/data/cars-seed-data";
import { FEATURE_DEFINITIONS } from "@/data/features";
import { IMAGE_CREDITS } from "@/data/image-credits";
import { MAX_CAR_IMAGE_BYTES, validateDataset } from "@/lib/data-validation";

describe("validateDataset", () => {
  it("passes on the production Indian car seed dataset and image credits", () => {
    const result = validateDataset({
      brands: BRANDS_SEED,
      models: MODELS_SEED,
      features: FEATURE_DEFINITIONS,
      imageCredits: IMAGE_CREDITS,
      buildFeatureMap: buildVariantFeatureMap,
      checkAssetExists: (imageUrl) => {
        const cleanRel = imageUrl.replace(/^\/+/, "");
        return fs.existsSync(path.resolve(process.cwd(), "public", cleanRel));
      },
      getAssetSizeBytes: (imageUrl) => {
        const cleanRel = imageUrl.replace(/^\/+/, "");
        const fullPath = path.resolve(process.cwd(), "public", cleanRel);
        return fs.existsSync(fullPath) ? fs.statSync(fullPath).size : null;
      },
    });

    expect(result.errors).toEqual([]);
    expect(result.summary.modelsBySegment.SUV).toBeGreaterThanOrEqual(8);
    expect(result.summary.modelsBySegment.MUV).toBeGreaterThanOrEqual(8);
    expect(result.summary.modelsBySegment.SEDAN).toBeGreaterThanOrEqual(8);
    expect(result.summary.featureCount).toBeGreaterThanOrEqual(20);
    expect(result.summary.realPhotoCount).toBeGreaterThanOrEqual(30);
  });

  it("flags impossible values, oversized images, and missing image credits", () => {
    const badModels = structuredClone(MODELS_SEED);
    badModels[0].sourceUrl = "http://localhost:8080/internal";
    badModels[0].variants[0].exShowroomInr = -100;
    badModels[0].variants[0].mileageNumeric = 88;

    const result = validateDataset({
      brands: BRANDS_SEED,
      models: badModels,
      features: FEATURE_DEFINITIONS,
      imageCredits: IMAGE_CREDITS.slice(1), // drop first model credit
      buildFeatureMap: buildVariantFeatureMap,
      getAssetSizeBytes: () => MAX_CAR_IMAGE_BYTES + 1024,
    });

    expect(result.errors.some((e) => e.includes("sourceUrl"))).toBe(true);
    expect(result.errors.some((e) => e.includes("exShowroomInr"))).toBe(true);
    expect(result.errors.some((e) => e.includes("impossible mileage"))).toBe(true);
    expect(result.errors.some((e) => e.includes("oversized"))).toBe(true);
    expect(result.errors.some((e) => e.includes("Missing image credit"))).toBe(true);
  });
});
