import { BRANDS_SEED, MODELS_SEED, buildVariantFeatureMap } from "@/data/cars-seed-data";
import { FEATURE_DEFINITIONS } from "@/data/features";
import {
  buildComparisonMatrix,
  type ComparableFeatureMeta,
  type ComparisonMatrixResult,
  type VariantFeatureInput,
} from "@/lib/compare";
import type { CatalogFilterMetadata, CatalogItem, LandingPageUseCaseItem } from "@/lib/car-queries";
import type { FuelType, Segment } from "@/lib/types";
import type { CarQueryParams } from "@/lib/validation";

const FEATURE_META: ComparableFeatureMeta[] = [...FEATURE_DEFINITIONS]
  .sort((a, b) => a.displayOrder - b.displayOrder)
  .map((f) => ({
    key: f.key,
    label: f.label,
    group: f.group,
    unit: f.unit ?? null,
    dataType: f.dataType,
    betterDirection: f.betterDirection,
    displayOrder: f.displayOrder,
    description: f.description ?? null,
  }));

const BRAND_BY_SLUG = new Map(BRANDS_SEED.map((b) => [b.slug, b]));

function toIsoDate(dateStr: string): string {
  return `${dateStr}T00:00:00.000Z`;
}

export function getStaticCatalogFilterMetadata(): CatalogFilterMetadata {
  const brands = [...BRANDS_SEED]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((b) => ({ name: b.name, slug: b.slug }));

  const segmentCounts: Record<Segment, number> = { SUV: 0, MUV: 0, SEDAN: 0 };
  let minPrice = Number.POSITIVE_INFINITY;
  let maxPrice = 0;

  for (const m of MODELS_SEED) {
    segmentCounts[m.segment]++;
    for (const v of m.variants) {
      if (v.exShowroomInr < minPrice) minPrice = v.exShowroomInr;
      if (v.exShowroomInr > maxPrice) maxPrice = v.exShowroomInr;
    }
  }

  return {
    brands,
    segmentCounts,
    minPriceInr: Number.isFinite(minPrice) ? minPrice : 500_000,
    maxPriceInr: maxPrice > 0 ? maxPrice : 6_500_000,
    totalModels: MODELS_SEED.length,
  };
}

export function listStaticCatalogCars(params: CarQueryParams): CatalogItem[] {
  const mapped: CatalogItem[] = [];
  const q = params.q?.trim().toLowerCase() ?? "";

  for (const model of MODELS_SEED) {
    const brand = BRAND_BY_SLUG.get(model.brandSlug);
    if (!brand) continue;

    if (params.segment && model.segment !== params.segment) continue;
    if (params.brand && brand.slug !== params.brand) continue;

    const prices = model.variants.map((mv) => mv.exShowroomInr);
    const startingPrice = prices.length > 0 ? Math.min(...prices) : 0;

    for (const v of model.variants) {
      if (params.fuelType && v.fuelType !== params.fuelType) continue;
      if (params.minPrice !== undefined && v.exShowroomInr < params.minPrice) continue;
      if (params.maxPrice !== undefined && v.exShowroomInr > params.maxPrice) continue;

      if (q.length > 0) {
        const haystack = `${brand.name} ${model.name} ${model.bodyStyle} ${v.name}`.toLowerCase();
        if (!haystack.includes(q)) continue;
      }

      const featureMap = buildVariantFeatureMap(model, v);

      mapped.push({
        variantId: v.slug,
        variantSlug: v.slug,
        variantName: v.name,
        exShowroomInr: v.exShowroomInr,
        onRoadDelhiInr: v.onRoadDelhiInr,
        fuelType: v.fuelType,
        transmission: v.transmission,
        mileageNumeric: v.mileageNumeric,
        mileageDisplay: featureMap.mileage_or_range?.displayValue ?? "Not available",
        powerDisplay: featureMap.power_bhp?.displayValue ?? "Not available",
        safetyStars: v.safetyStars,
        isFlagship: v.isFlagship ?? false,
        sourceUrl: v.sourceUrl ?? model.sourceUrl,
        lastVerifiedAt: toIsoDate(model.lastVerifiedAt),
        model: {
          id: model.slug,
          slug: model.slug,
          name: model.name,
          segment: model.segment,
          bodyStyle: model.bodyStyle,
          imageUrl: model.imageUrl,
          summary: model.summary,
          variantCount: model.variants.length,
          startingPriceInr: startingPrice,
          brand: {
            id: brand.slug,
            name: brand.name,
            slug: brand.slug,
          },
        },
      });
    }
  }

  let items = mapped;
  if (params.view === "models") {
    const byModel = new Map<string, CatalogItem>();
    for (const item of mapped) {
      const existing = byModel.get(item.model.id);
      if (!existing) {
        byModel.set(item.model.id, item);
        continue;
      }
      const chooseCurrent =
        params.sort === "mileage_desc"
          ? (item.mileageNumeric ?? -1) > (existing.mileageNumeric ?? -1)
          : params.sort === "price_asc"
            ? item.exShowroomInr < existing.exShowroomInr
            : item.isFlagship && !existing.isFlagship;
      if (chooseCurrent) {
        byModel.set(item.model.id, item);
      }
    }
    items = Array.from(byModel.values());
  }

  items.sort((a, b) => {
    switch (params.sort) {
      case "price_desc":
        return b.exShowroomInr - a.exShowroomInr;
      case "mileage_desc": {
        const aIsEv = a.fuelType === "EV" ? 1 : 0;
        const bIsEv = b.fuelType === "EV" ? 1 : 0;
        if (aIsEv !== bIsEv) return aIsEv - bIsEv;
        return (b.mileageNumeric ?? -1) - (a.mileageNumeric ?? -1);
      }
      case "safety_desc":
        return (b.safetyStars ?? -1) - (a.safetyStars ?? -1) || a.exShowroomInr - b.exShowroomInr;
      case "name_asc":
        return `${a.model.brand.name} ${a.model.name}`.localeCompare(
          `${b.model.brand.name} ${b.model.name}`
        );
      case "price_asc":
      default:
        return a.exShowroomInr - b.exShowroomInr;
    }
  });

  return items;
}

export function getStaticCarDetailBySlug(slug: string) {
  const model = MODELS_SEED.find((m) => m.slug === slug);
  if (!model) return null;
  const brand = BRAND_BY_SLUG.get(model.brandSlug);
  if (!brand) return null;

  const sortedVariants = [...model.variants].sort((a, b) => a.exShowroomInr - b.exShowroomInr);

  return {
    id: model.slug,
    slug: model.slug,
    name: model.name,
    segment: model.segment,
    bodyStyle: model.bodyStyle,
    imageUrl: model.imageUrl,
    summary: model.summary,
    sourceUrl: model.sourceUrl,
    lastVerifiedAt: toIsoDate(model.lastVerifiedAt),
    brand: {
      id: brand.slug,
      name: brand.name,
      slug: brand.slug,
      country: brand.country,
      websiteUrl: brand.websiteUrl,
    },
    features: FEATURE_META,
    variants: sortedVariants.map((v) => {
      const featureMap = buildVariantFeatureMap(model, v);
      return {
        id: v.slug,
        slug: v.slug,
        name: v.name,
        exShowroomInr: v.exShowroomInr,
        onRoadDelhiInr: v.onRoadDelhiInr,
        fuelType: v.fuelType,
        transmission: v.transmission,
        mileageNumeric: v.mileageNumeric,
        safetyStars: v.safetyStars,
        isFlagship: v.isFlagship ?? false,
        sourceUrl: v.sourceUrl ?? model.sourceUrl,
        lastVerifiedAt: toIsoDate(model.lastVerifiedAt),
        valuesByFeatureKey: Object.fromEntries(
          Object.entries(featureMap).map(([key, val]) => [
            key,
            {
              displayValue: val.displayValue,
              numericValue: val.numericValue ?? null,
              booleanValue: val.booleanValue ?? null,
            },
          ])
        ),
      };
    }),
  };
}

export function getStaticComparisonByVariantSlugs(slugs: string[]): {
  matrix: ComparisonMatrixResult;
  missingSlugs: string[];
} {
  const variantLookup = new Map<
    string,
    {
      model: (typeof MODELS_SEED)[number];
      variant: (typeof MODELS_SEED)[number]["variants"][number];
      brandName: string;
      brandSlug: string;
    }
  >();

  for (const model of MODELS_SEED) {
    const brand = BRAND_BY_SLUG.get(model.brandSlug);
    if (!brand) continue;
    for (const v of model.variants) {
      variantLookup.set(v.slug, {
        model,
        variant: v,
        brandName: brand.name,
        brandSlug: brand.slug,
      });
    }
  }

  const ordered = slugs
    .map((s) => variantLookup.get(s))
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
  const missingSlugs = slugs.filter((s) => !variantLookup.has(s));

  const inputs: VariantFeatureInput[] = ordered.map(({ model, variant, brandName, brandSlug }) => {
    const featureMap = buildVariantFeatureMap(model, variant);
    return {
      header: {
        id: variant.slug,
        slug: variant.slug,
        name: variant.name,
        modelName: model.name,
        modelSlug: model.slug,
        brandName,
        brandSlug,
        segment: model.segment,
        bodyStyle: model.bodyStyle,
        imageUrl: model.imageUrl,
        exShowroomInr: variant.exShowroomInr,
        onRoadDelhiInr: variant.onRoadDelhiInr,
        fuelType: variant.fuelType,
        transmission: variant.transmission,
        sourceUrl: variant.sourceUrl ?? model.sourceUrl,
        lastVerifiedAt: toIsoDate(model.lastVerifiedAt),
      },
      valuesByFeatureKey: Object.fromEntries(
        Object.entries(featureMap).map(([key, val]) => [
          key,
          {
            displayValue: val.displayValue,
            numericValue: val.numericValue ?? null,
            booleanValue: val.booleanValue ?? null,
          },
        ])
      ),
    };
  });

  return {
    matrix: buildComparisonMatrix(FEATURE_META, inputs),
    missingSlugs,
  };
}

export function getStaticAllVariantOptions() {
  const options: Array<{
    slug: string;
    label: string;
    segment: Segment;
    priceInr: number;
  }> = [];

  for (const model of MODELS_SEED) {
    const brand = BRAND_BY_SLUG.get(model.brandSlug);
    if (!brand) continue;
    for (const v of model.variants) {
      options.push({
        slug: v.slug,
        label: `${brand.name} ${model.name} — ${v.name}`,
        segment: model.segment,
        priceInr: v.exShowroomInr,
      });
    }
  }

  options.sort((a, b) => a.label.localeCompare(b.label) || a.priceInr - b.priceInr);
  return options;
}

export function getStaticLandingPageData() {
  const heroSlugs = [
    "tata-nexon-creative-plus-petrol-mt",
    "hyundai-creta-sxo-turbo-dct",
    "maruti-grand-vitara-alpha-plus-hybrid",
  ];

  const useCaseSlugGroups = {
    firstTime: ["maruti-dzire-vxi-mt", "honda-amaze-vx-mt", "tata-nexon-creative-plus-petrol-mt"],
    familySuv: [
      "hyundai-creta-sxo-turbo-dct",
      "kia-seltos-gtx-plus-turbo-dct",
      "mahindra-xuv700-ax7l-diesel-at-awd",
      "honda-elevate-zx-cvt",
    ],
    hybridSavings: [
      "maruti-grand-vitara-alpha-plus-hybrid",
      "toyota-innova-hycross-zxo-hybrid",
      "honda-city-ehev-zx-hybrid",
      "toyota-camry-elegance-hybrid",
    ],
    underTenLakh: [
      "tata-tigor-xz-plus-petrol-mt",
      "renault-triber-rxz-amt",
      "nissan-magnite-n-connecta-mt",
      "maruti-brezza-vxi-petrol-mt",
    ],
  };

  const segmentCounts: Record<Segment, number> = { SUV: 0, MUV: 0, SEDAN: 0 };
  let variantCount = 0;
  let latestDate = "2026-12-12";

  const modelsByBrand = new Map<string, (typeof MODELS_SEED)[number][]>();
  const useCaseBySlug = new Map<string, LandingPageUseCaseItem>();
  const targetUseCaseSlugs = new Set(Object.values(useCaseSlugGroups).flat());

  for (const model of MODELS_SEED) {
    segmentCounts[model.segment]++;
    variantCount += model.variants.length;
    if (model.lastVerifiedAt > latestDate) {
      latestDate = model.lastVerifiedAt;
    }

    const list = modelsByBrand.get(model.brandSlug) ?? [];
    list.push(model);
    modelsByBrand.set(model.brandSlug, list);

    const brand = BRAND_BY_SLUG.get(model.brandSlug);
    if (!brand) continue;

    for (const v of model.variants) {
      if (targetUseCaseSlugs.has(v.slug)) {
        const featureMap = buildVariantFeatureMap(model, v);
        useCaseBySlug.set(v.slug, {
          slug: v.slug,
          brandName: brand.name,
          modelName: model.name,
          variantName: v.name,
          segment: model.segment,
          exShowroomInr: v.exShowroomInr,
          fuelType: v.fuelType as FuelType,
          mileageDisplay: featureMap.mileage_or_range?.displayValue ?? "Not available",
          safetyStars: v.safetyStars,
          imageUrl: model.imageUrl,
        });
      }
    }
  }

  const pickUseCase = (slugs: string[]) =>
    slugs.map((s) => useCaseBySlug.get(s)).filter((x): x is LandingPageUseCaseItem => Boolean(x));

  const brands = [...BRANDS_SEED]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((b) => {
      const bModels = modelsByBrand.get(b.slug) ?? [];
      return {
        name: b.name,
        slug: b.slug,
        country: b.country,
        modelCount: bModels.length,
        segments: Array.from(new Set(bModels.map((m) => m.segment))),
      };
    });

  return {
    stats: {
      modelCount: MODELS_SEED.length,
      variantCount,
      brandCount: BRANDS_SEED.length,
      featureCount: FEATURE_DEFINITIONS.length,
      lastVerifiedAt: toIsoDate(latestDate),
      segmentCounts,
    },
    brands,
    heroMatrix: getStaticComparisonByVariantSlugs(heroSlugs).matrix,
    allVariants: getStaticAllVariantOptions(),
    useCases: {
      firstTime: pickUseCase(useCaseSlugGroups.firstTime),
      familySuv: pickUseCase(useCaseSlugGroups.familySuv),
      hybridSavings: pickUseCase(useCaseSlugGroups.hybridSavings),
      underTenLakh: pickUseCase(useCaseSlugGroups.underTenLakh),
    },
  };
}
