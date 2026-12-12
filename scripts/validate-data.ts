import fs from "node:fs";
import path from "node:path";
import { BRANDS_SEED, MODELS_SEED, buildVariantFeatureMap } from "../src/data/cars-seed-data";
import { FEATURE_DEFINITIONS } from "../src/data/features";
import { IMAGE_CREDITS } from "../src/data/image-credits";
import { validateDataset } from "../src/lib/data-validation";

function main() {
  const result = validateDataset({
    brands: BRANDS_SEED,
    models: MODELS_SEED,
    features: FEATURE_DEFINITIONS,
    imageCredits: IMAGE_CREDITS,
    buildFeatureMap: buildVariantFeatureMap,
    checkAssetExists: (imageUrl: string) => {
      const cleanRel = imageUrl.replace(/^\/+/, "");
      const fullPath = path.resolve(process.cwd(), "public", cleanRel);
      return fs.existsSync(fullPath);
    },
    getAssetSizeBytes: (imageUrl: string) => {
      const cleanRel = imageUrl.replace(/^\/+/, "");
      const fullPath = path.resolve(process.cwd(), "public", cleanRel);
      if (!fs.existsSync(fullPath)) return null;
      return fs.statSync(fullPath).size;
    },
  });

  console.log("Dataset summary:", JSON.stringify(result.summary, null, 2));

  if (result.errors.length > 0) {
    console.error("Dataset validation FAILED with errors:");
    for (const err of result.errors) {
      console.error(` - ${err}`);
    }
    process.exit(1);
  }

  console.log("Dataset validation PASSED with 0 errors.");
}

main();
