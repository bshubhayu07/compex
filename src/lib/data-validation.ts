import type { BrandSeed, FeatureValueInput, ModelSeedInput } from "@/data/cars-seed-data";
import type { ImageCreditEntry } from "@/data/image-credits";
import { SEGMENTS, type FeatureDefinition } from "@/lib/types";
import { isSafeExternalHttpsUrl, isSafeLocalCarImagePath } from "@/lib/url-security";

export const MAX_CAR_IMAGE_BYTES = 150 * 1024; // 150 KiB

const REQUIRED_BRANDS = [
  "Maruti Suzuki",
  "Hyundai",
  "Kia",
  "Tata",
  "Mahindra",
  "Toyota",
  "Honda",
  "MG",
  "Skoda",
  "Volkswagen",
  "Renault",
  "Nissan",
];

export interface DatasetValidationInput {
  brands: BrandSeed[];
  models: ModelSeedInput[];
  features: FeatureDefinition[];
  imageCredits?: ImageCreditEntry[];
  buildFeatureMap: (
    model: ModelSeedInput,
    variant: ModelSeedInput["variants"][number]
  ) => Record<string, FeatureValueInput>;
  checkAssetExists?: (imageUrl: string) => boolean;
  getAssetSizeBytes?: (imageUrl: string) => number | null;
}

export interface DatasetValidationResult {
  errors: string[];
  summary: {
    brandCount: number;
    modelCount: number;
    variantCount: number;
    featureCount: number;
    modelsBySegment: Record<string, number>;
    realPhotoCount: number;
    fallbackIllustrationCount: number;
  };
}

export function validateDataset(input: DatasetValidationInput): DatasetValidationResult {
  const errors: string[] = [];

  if (input.features.length < 20) {
    errors.push(`Expected at least 20 feature definitions, found ${input.features.length}`);
  }

  const featureKeys = new Set<string>();
  for (const feat of input.features) {
    if (featureKeys.has(feat.key)) {
      errors.push(`Duplicate feature key: ${feat.key}`);
    }
    featureKeys.add(feat.key);
  }

  const brandSlugs = new Set<string>();
  const brandNames = new Set<string>();
  for (const brand of input.brands) {
    if (brandSlugs.has(brand.slug)) errors.push(`Duplicate brand slug: ${brand.slug}`);
    if (brandNames.has(brand.name)) errors.push(`Duplicate brand name: ${brand.name}`);
    brandSlugs.add(brand.slug);
    brandNames.add(brand.name);
    if (!isSafeExternalHttpsUrl(brand.websiteUrl)) {
      errors.push(`Invalid brand websiteUrl for ${brand.name}: ${brand.websiteUrl}`);
    }
  }

  for (const reqBrand of REQUIRED_BRANDS) {
    if (!brandNames.has(reqBrand)) {
      errors.push(`Missing required brand: ${reqBrand}`);
    }
  }

  const creditBySlug = new Map<string, ImageCreditEntry>();
  if (input.imageCredits) {
    for (const credit of input.imageCredits) {
      if (creditBySlug.has(credit.modelSlug)) {
        errors.push(`Duplicate image credit entry for ${credit.modelSlug}`);
      }
      creditBySlug.set(credit.modelSlug, credit);
    }
  }

  const modelsBySegment: Record<string, number> = { SUV: 0, MUV: 0, SEDAN: 0 };
  const modelSlugs = new Set<string>();
  const variantSlugs = new Set<string>();
  let variantCount = 0;
  let realPhotoCount = 0;
  let fallbackIllustrationCount = 0;

  for (const model of input.models) {
    if (!brandSlugs.has(model.brandSlug)) {
      errors.push(`Model ${model.name} references unknown brandSlug: ${model.brandSlug}`);
    }
    if (modelSlugs.has(model.slug)) {
      errors.push(`Duplicate model slug: ${model.slug}`);
    }
    modelSlugs.add(model.slug);

    if (!SEGMENTS.includes(model.segment)) {
      errors.push(`Model ${model.name} has invalid segment: ${model.segment}`);
    } else {
      modelsBySegment[model.segment] = (modelsBySegment[model.segment] ?? 0) + 1;
    }

    if (!isSafeExternalHttpsUrl(model.sourceUrl)) {
      errors.push(`Model ${model.name} has unsafe/invalid sourceUrl: ${model.sourceUrl}`);
    }

    if (Number.isNaN(Date.parse(model.lastVerifiedAt))) {
      errors.push(`Model ${model.name} has invalid lastVerifiedAt date: ${model.lastVerifiedAt}`);
    }

    if (!isSafeLocalCarImagePath(model.imageUrl)) {
      errors.push(`Model ${model.name} has invalid local imageUrl: ${model.imageUrl}`);
    } else {
      if (input.checkAssetExists && !input.checkAssetExists(model.imageUrl)) {
        errors.push(`Missing image asset on disk for ${model.name}: ${model.imageUrl}`);
      }
      if (input.getAssetSizeBytes) {
        const sizeBytes = input.getAssetSizeBytes(model.imageUrl);
        if (sizeBytes === null) {
          errors.push(`Missing image file size for ${model.name}: ${model.imageUrl}`);
        } else if (sizeBytes > MAX_CAR_IMAGE_BYTES) {
          errors.push(
            `Image file oversized for ${model.name}: ${sizeBytes} bytes (max ${MAX_CAR_IMAGE_BYTES} bytes)`
          );
        }
      }
    }

    if (input.imageCredits) {
      const credit = creditBySlug.get(model.slug);
      if (!credit) {
        errors.push(`Missing image credit entry for model ${model.slug}`);
      } else {
        if (credit.imageUrl !== model.imageUrl) {
          errors.push(
            `Image credit URL mismatch for ${model.slug}: ${credit.imageUrl} !== ${model.imageUrl}`
          );
        }
        if (credit.isFallback) {
          fallbackIllustrationCount++;
        } else {
          realPhotoCount++;
          if (!credit.imageUrl.endsWith(".webp")) {
            errors.push(`Non-fallback photo for ${model.slug} must be WebP: ${credit.imageUrl}`);
          }
          if (!credit.sourceUrl || !isSafeExternalHttpsUrl(credit.sourceUrl)) {
            errors.push(
              `Image credit for ${model.slug} has invalid sourceUrl: ${credit.sourceUrl}`
            );
          }
          if (!credit.author.trim()) {
            errors.push(`Image credit for ${model.slug} is missing author`);
          }
          if (!credit.license.trim()) {
            errors.push(`Image credit for ${model.slug} is missing license`);
          }
        }
      }
    }

    if (model.lengthMm < 2500 || model.lengthMm > 6000) {
      errors.push(`Model ${model.name} has unrealistic lengthMm: ${model.lengthMm}`);
    }
    if (model.widthMm < 1400 || model.widthMm > 2300) {
      errors.push(`Model ${model.name} has unrealistic widthMm: ${model.widthMm}`);
    }
    if (model.heightMm < 1200 || model.heightMm > 2300) {
      errors.push(`Model ${model.name} has unrealistic heightMm: ${model.heightMm}`);
    }
    if (model.wheelbaseMm < 2000 || model.wheelbaseMm > 3600) {
      errors.push(`Model ${model.name} has unrealistic wheelbaseMm: ${model.wheelbaseMm}`);
    }
    if (model.ncapStars !== null && (model.ncapStars < 0 || model.ncapStars > 5)) {
      errors.push(`Model ${model.name} has invalid ncapStars: ${model.ncapStars}`);
    }
    if (model.variants.length === 0) {
      errors.push(`Model ${model.name} has 0 variants`);
    }

    for (const variant of model.variants) {
      variantCount++;
      if (variantSlugs.has(variant.slug)) {
        errors.push(`Duplicate variant slug: ${variant.slug}`);
      }
      variantSlugs.add(variant.slug);

      if (variant.exShowroomInr <= 0 || variant.exShowroomInr > 50_000_000) {
        errors.push(`Variant ${variant.slug} has invalid exShowroomInr: ${variant.exShowroomInr}`);
      }
      if (variant.onRoadDelhiInr < variant.exShowroomInr) {
        errors.push(
          `Variant ${variant.slug} has onRoadDelhiInr (${variant.onRoadDelhiInr}) < exShowroomInr (${variant.exShowroomInr})`
        );
      }

      if (variant.sourceUrl && !isSafeExternalHttpsUrl(variant.sourceUrl)) {
        errors.push(`Variant ${variant.slug} has invalid sourceUrl: ${variant.sourceUrl}`);
      }

      if (variant.powerBhp <= 0 || variant.powerBhp > 1500) {
        errors.push(`Variant ${variant.slug} has impossible powerBhp: ${variant.powerBhp}`);
      }
      if (variant.torqueNm <= 0 || variant.torqueNm > 2000) {
        errors.push(`Variant ${variant.slug} has impossible torqueNm: ${variant.torqueNm}`);
      }

      if (variant.mileageNumeric !== null) {
        if (variant.fuelType === "EV") {
          if (variant.mileageNumeric < 100 || variant.mileageNumeric > 1200) {
            errors.push(
              `EV variant ${variant.slug} has unrealistic range: ${variant.mileageNumeric} km`
            );
          }
        } else {
          if (variant.mileageNumeric <= 0 || variant.mileageNumeric > 50) {
            errors.push(
              `ICE/Hybrid/CNG variant ${variant.slug} has impossible mileage: ${variant.mileageNumeric}`
            );
          }
        }
      }

      if (variant.fuelType === "EV" && variant.displacementCc !== null) {
        errors.push(`EV variant ${variant.slug} should not have ICE displacementCc`);
      }
      if (
        variant.fuelType !== "EV" &&
        (variant.displacementCc === null ||
          variant.displacementCc < 600 ||
          variant.displacementCc > 6500)
      ) {
        errors.push(
          `Variant ${variant.slug} has invalid displacementCc: ${variant.displacementCc}`
        );
      }

      const featureMap = input.buildFeatureMap(model, variant);
      const populatedCount = Object.keys(featureMap).length;
      if (populatedCount < 20) {
        errors.push(`Variant ${variant.slug} has only ${populatedCount} features (minimum 20)`);
      }
      for (const feat of input.features) {
        const val = featureMap[feat.key];
        if (!val || !val.displayValue || val.displayValue.trim().length === 0) {
          errors.push(`Variant ${variant.slug} is missing displayValue for feature ${feat.key}`);
        }
      }
    }
  }

  for (const seg of SEGMENTS) {
    if ((modelsBySegment[seg] ?? 0) < 8) {
      errors.push(
        `Segment ${seg} has only ${modelsBySegment[seg] ?? 0} models (minimum 8 required)`
      );
    }
  }

  return {
    errors,
    summary: {
      brandCount: input.brands.length,
      modelCount: input.models.length,
      variantCount,
      featureCount: input.features.length,
      modelsBySegment,
      realPhotoCount,
      fallbackIllustrationCount,
    },
  };
}
