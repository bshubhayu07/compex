import { PrismaClient } from "@prisma/client";
import { FEATURE_DEFINITIONS } from "../src/data/features";
import { BRANDS_SEED, MODELS_SEED, buildVariantFeatureMap } from "../src/data/cars-seed-data";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding CarCompare India database...");

  // 1. Upsert Features
  const featureIdByKey = new Map<string, string>();
  for (const feat of FEATURE_DEFINITIONS) {
    const saved = await prisma.feature.upsert({
      where: { key: feat.key },
      update: {
        label: feat.label,
        group: feat.group,
        unit: feat.unit,
        dataType: feat.dataType,
        betterDirection: feat.betterDirection,
        displayOrder: feat.displayOrder,
        description: feat.description,
      },
      create: {
        key: feat.key,
        label: feat.label,
        group: feat.group,
        unit: feat.unit,
        dataType: feat.dataType,
        betterDirection: feat.betterDirection,
        displayOrder: feat.displayOrder,
        description: feat.description,
      },
    });
    featureIdByKey.set(feat.key, saved.id);
  }

  // 2. Upsert Brands
  const brandIdBySlug = new Map<string, string>();
  for (const brand of BRANDS_SEED) {
    const saved = await prisma.brand.upsert({
      where: { slug: brand.slug },
      update: {
        name: brand.name,
        country: brand.country,
        websiteUrl: brand.websiteUrl,
      },
      create: {
        name: brand.name,
        slug: brand.slug,
        country: brand.country,
        websiteUrl: brand.websiteUrl,
      },
    });
    brandIdBySlug.set(brand.slug, saved.id);
  }

  // 3. Upsert Models, Variants, and FeatureValues
  let variantCount = 0;
  let featureValueCount = 0;

  for (const model of MODELS_SEED) {
    const brandId = brandIdBySlug.get(model.brandSlug);
    if (!brandId) {
      throw new Error(`Unknown brand slug: ${model.brandSlug}`);
    }

    const savedModel = await prisma.carModel.upsert({
      where: { slug: model.slug },
      update: {
        brandId,
        name: model.name,
        segment: model.segment,
        bodyStyle: model.bodyStyle,
        imageUrl: model.imageUrl,
        summary: model.summary,
        sourceUrl: model.sourceUrl,
        lastVerifiedAt: new Date(model.lastVerifiedAt),
      },
      create: {
        brandId,
        name: model.name,
        slug: model.slug,
        segment: model.segment,
        bodyStyle: model.bodyStyle,
        imageUrl: model.imageUrl,
        summary: model.summary,
        sourceUrl: model.sourceUrl,
        lastVerifiedAt: new Date(model.lastVerifiedAt),
      },
    });

    for (const variant of model.variants) {
      const savedVariant = await prisma.variant.upsert({
        where: { slug: variant.slug },
        update: {
          modelId: savedModel.id,
          name: variant.name,
          exShowroomInr: variant.exShowroomInr,
          onRoadDelhiInr: variant.onRoadDelhiInr,
          fuelType: variant.fuelType,
          transmission: variant.transmission,
          mileageNumeric: variant.mileageNumeric,
          safetyStars: variant.safetyStars,
          isFlagship: Boolean(variant.isFlagship),
          sourceUrl: variant.sourceUrl ?? model.sourceUrl,
          lastVerifiedAt: new Date(model.lastVerifiedAt),
        },
        create: {
          modelId: savedModel.id,
          name: variant.name,
          slug: variant.slug,
          exShowroomInr: variant.exShowroomInr,
          onRoadDelhiInr: variant.onRoadDelhiInr,
          fuelType: variant.fuelType,
          transmission: variant.transmission,
          mileageNumeric: variant.mileageNumeric,
          safetyStars: variant.safetyStars,
          isFlagship: Boolean(variant.isFlagship),
          sourceUrl: variant.sourceUrl ?? model.sourceUrl,
          lastVerifiedAt: new Date(model.lastVerifiedAt),
        },
      });
      variantCount++;

      const featureMap = buildVariantFeatureMap(model, variant);
      for (const [key, value] of Object.entries(featureMap)) {
        const featureId = featureIdByKey.get(key);
        if (!featureId) {
          throw new Error(`Missing feature definition for key: ${key}`);
        }
        await prisma.featureValue.upsert({
          where: {
            variantId_featureId: {
              variantId: savedVariant.id,
              featureId,
            },
          },
          update: {
            displayValue: value.displayValue,
            numericValue: value.numericValue ?? null,
            booleanValue: value.booleanValue ?? null,
          },
          create: {
            variantId: savedVariant.id,
            featureId,
            displayValue: value.displayValue,
            numericValue: value.numericValue ?? null,
            booleanValue: value.booleanValue ?? null,
          },
        });
        featureValueCount++;
      }
    }
  }

  console.log(
    `Seed complete: ${BRANDS_SEED.length} brands, ${MODELS_SEED.length} models, ${variantCount} variants, ${FEATURE_DEFINITIONS.length} features, ${featureValueCount} feature values.`
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
