import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  buildComparisonMatrix,
  type ComparableFeatureMeta,
  type ComparisonMatrixResult,
  type VariantFeatureInput,
} from "@/lib/compare";
import type { CarQueryParams } from "@/lib/validation";
import type {
  BetterDirection,
  FeatureDataType,
  FeatureGroup,
  FuelType,
  Segment,
  TransmissionType,
} from "@/lib/types";

export interface CatalogItem {
  variantId: string;
  variantSlug: string;
  variantName: string;
  exShowroomInr: number;
  onRoadDelhiInr: number;
  fuelType: FuelType;
  transmission: TransmissionType;
  mileageNumeric: number | null;
  mileageDisplay: string;
  powerDisplay: string;
  safetyStars: number | null;
  isFlagship: boolean;
  sourceUrl: string;
  lastVerifiedAt: string;
  model: {
    id: string;
    slug: string;
    name: string;
    segment: Segment;
    bodyStyle: string;
    imageUrl: string;
    summary: string;
    variantCount: number;
    startingPriceInr: number;
    brand: {
      id: string;
      name: string;
      slug: string;
    };
  };
}

export interface CatalogFilterMetadata {
  brands: Array<{ name: string; slug: string }>;
  segmentCounts: Record<Segment, number>;
  minPriceInr: number;
  maxPriceInr: number;
  totalModels: number;
}

export async function getCatalogFilterMetadata(): Promise<CatalogFilterMetadata> {
  const [brands, models, priceStats] = await Promise.all([
    prisma.brand.findMany({
      orderBy: { name: "asc" },
      select: { name: true, slug: true },
    }),
    prisma.carModel.findMany({
      select: { segment: true },
    }),
    prisma.variant.aggregate({
      _min: { exShowroomInr: true },
      _max: { exShowroomInr: true },
    }),
  ]);

  const segmentCounts: Record<Segment, number> = { SUV: 0, MUV: 0, SEDAN: 0 };
  for (const m of models) {
    if (m.segment === "SUV" || m.segment === "MUV" || m.segment === "SEDAN") {
      segmentCounts[m.segment]++;
    }
  }

  return {
    brands,
    segmentCounts,
    minPriceInr: priceStats._min.exShowroomInr ?? 500_000,
    maxPriceInr: priceStats._max.exShowroomInr ?? 6_500_000,
    totalModels: models.length,
  };
}

export async function listCatalogCars(params: CarQueryParams): Promise<CatalogItem[]> {
  const where: Prisma.VariantWhereInput = {};

  if (params.fuelType) {
    where.fuelType = params.fuelType;
  }
  if (params.minPrice !== undefined || params.maxPrice !== undefined) {
    where.exShowroomInr = {
      ...(params.minPrice !== undefined ? { gte: params.minPrice } : {}),
      ...(params.maxPrice !== undefined ? { lte: params.maxPrice } : {}),
    };
  }

  const modelWhere: Prisma.CarModelWhereInput = {};
  if (params.segment) {
    modelWhere.segment = params.segment;
  }
  if (params.brand) {
    modelWhere.brand = { slug: params.brand };
  }
  if (Object.keys(modelWhere).length > 0) {
    where.model = modelWhere;
  }

  if (params.q && params.q.length > 0) {
    const q = params.q;
    where.OR = [
      { name: { contains: q } },
      { model: { name: { contains: q } } },
      { model: { bodyStyle: { contains: q } } },
      { model: { brand: { name: { contains: q } } } },
    ];
  }

  const variants = await prisma.variant.findMany({
    where,
    include: {
      model: {
        include: {
          brand: true,
          variants: {
            select: { exShowroomInr: true },
          },
        },
      },
      featureValues: {
        where: {
          feature: {
            key: { in: ["mileage_or_range", "power_bhp"] },
          },
        },
        include: {
          feature: { select: { key: true } },
        },
      },
    },
  });

  const mapped: CatalogItem[] = variants.map((v) => {
    const mileageVal = v.featureValues.find((fv) => fv.feature.key === "mileage_or_range");
    const powerVal = v.featureValues.find((fv) => fv.feature.key === "power_bhp");
    const prices = v.model.variants.map((mv) => mv.exShowroomInr);
    const startingPrice = prices.length > 0 ? Math.min(...prices) : v.exShowroomInr;

    return {
      variantId: v.id,
      variantSlug: v.slug,
      variantName: v.name,
      exShowroomInr: v.exShowroomInr,
      onRoadDelhiInr: v.onRoadDelhiInr,
      fuelType: v.fuelType as FuelType,
      transmission: v.transmission as TransmissionType,
      mileageNumeric: v.mileageNumeric,
      mileageDisplay: mileageVal?.displayValue ?? "Not available",
      powerDisplay: powerVal?.displayValue ?? "Not available",
      safetyStars: v.safetyStars,
      isFlagship: v.isFlagship,
      sourceUrl: v.sourceUrl,
      lastVerifiedAt: v.lastVerifiedAt.toISOString(),
      model: {
        id: v.model.id,
        slug: v.model.slug,
        name: v.model.name,
        segment: v.model.segment as Segment,
        bodyStyle: v.model.bodyStyle,
        imageUrl: v.model.imageUrl,
        summary: v.model.summary,
        variantCount: v.model.variants.length,
        startingPriceInr: startingPrice,
        brand: {
          id: v.model.brand.id,
          name: v.model.brand.name,
          slug: v.model.brand.slug,
        },
      },
    };
  });

  // In "models" view, pick one representative variant per model (matching current filters; prefer flagship or lowest price matching sort).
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
        // Put ICE/Hybrid/CNG km/l ahead of EV km range when comparing fuel economy, or sort numerically if both EV/non-EV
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

export async function getCarDetailBySlug(slug: string) {
  const model = await prisma.carModel.findUnique({
    where: { slug },
    include: {
      brand: true,
      variants: {
        orderBy: { exShowroomInr: "asc" },
        include: {
          featureValues: {
            include: {
              feature: true,
            },
            orderBy: {
              feature: {
                displayOrder: "asc",
              },
            },
          },
        },
      },
    },
  });

  if (!model) return null;

  const features = await prisma.feature.findMany({
    orderBy: { displayOrder: "asc" },
  });

  return {
    id: model.id,
    slug: model.slug,
    name: model.name,
    segment: model.segment as Segment,
    bodyStyle: model.bodyStyle,
    imageUrl: model.imageUrl,
    summary: model.summary,
    sourceUrl: model.sourceUrl,
    lastVerifiedAt: model.lastVerifiedAt.toISOString(),
    isCommunitySubmitted: model.isCommunitySubmitted,
    verifiedByLabel: model.verifiedByLabel,
    brand: {
      id: model.brand.id,
      name: model.brand.name,
      slug: model.brand.slug,
      country: model.brand.country,
      websiteUrl: model.brand.websiteUrl,
    },
    features: features.map((f) => ({
      key: f.key,
      label: f.label,
      group: f.group as FeatureGroup,
      unit: f.unit,
      dataType: f.dataType as FeatureDataType,
      betterDirection: f.betterDirection as BetterDirection,
      displayOrder: f.displayOrder,
      description: f.description,
    })),
    variants: model.variants.map((v) => ({
      id: v.id,
      slug: v.slug,
      name: v.name,
      exShowroomInr: v.exShowroomInr,
      onRoadDelhiInr: v.onRoadDelhiInr,
      fuelType: v.fuelType as FuelType,
      transmission: v.transmission as TransmissionType,
      mileageNumeric: v.mileageNumeric,
      safetyStars: v.safetyStars,
      isFlagship: v.isFlagship,
      sourceUrl: v.sourceUrl,
      lastVerifiedAt: v.lastVerifiedAt.toISOString(),
      isCommunitySubmitted: v.isCommunitySubmitted,
      verifiedByLabel: v.verifiedByLabel,
      valuesByFeatureKey: Object.fromEntries(
        v.featureValues.map((fv) => [
          fv.feature.key,
          {
            displayValue: fv.displayValue,
            numericValue: fv.numericValue,
            booleanValue: fv.booleanValue,
          },
        ])
      ),
    })),
  };
}

export async function getComparisonByVariantSlugs(
  slugs: string[]
): Promise<{ matrix: ComparisonMatrixResult; missingSlugs: string[] }> {
  const [features, variants] = await Promise.all([
    prisma.feature.findMany({ orderBy: { displayOrder: "asc" } }),
    prisma.variant.findMany({
      where: { slug: { in: slugs } },
      include: {
        model: {
          include: {
            brand: true,
          },
        },
        featureValues: {
          include: {
            feature: { select: { key: true } },
          },
        },
      },
    }),
  ]);

  const bySlug = new Map(variants.map((v) => [v.slug, v]));
  const orderedVariants = slugs
    .map((s) => bySlug.get(s))
    .filter((v): v is NonNullable<typeof v> => Boolean(v));
  const missingSlugs = slugs.filter((s) => !bySlug.has(s));

  const featureMeta: ComparableFeatureMeta[] = features.map((f) => ({
    key: f.key,
    label: f.label,
    group: f.group as FeatureGroup,
    unit: f.unit,
    dataType: f.dataType as FeatureDataType,
    betterDirection: f.betterDirection as BetterDirection,
    displayOrder: f.displayOrder,
    description: f.description,
  }));

  const inputs: VariantFeatureInput[] = orderedVariants.map((v) => ({
    header: {
      id: v.id,
      slug: v.slug,
      name: v.name,
      modelName: v.model.name,
      modelSlug: v.model.slug,
      brandName: v.model.brand.name,
      brandSlug: v.model.brand.slug,
      segment: v.model.segment as Segment,
      bodyStyle: v.model.bodyStyle,
      imageUrl: v.model.imageUrl,
      exShowroomInr: v.exShowroomInr,
      onRoadDelhiInr: v.onRoadDelhiInr,
      fuelType: v.fuelType as FuelType,
      transmission: v.transmission as TransmissionType,
      sourceUrl: v.sourceUrl,
      lastVerifiedAt: v.lastVerifiedAt.toISOString(),
      isCommunitySubmitted: v.isCommunitySubmitted,
      verifiedByLabel: v.verifiedByLabel,
    },
    valuesByFeatureKey: Object.fromEntries(
      v.featureValues.map((fv) => [
        fv.feature.key,
        {
          displayValue: fv.displayValue,
          numericValue: fv.numericValue,
          booleanValue: fv.booleanValue,
        },
      ])
    ),
  }));

  return {
    matrix: buildComparisonMatrix(featureMeta, inputs),
    missingSlugs,
  };
}

export interface LandingPageUseCaseItem {
  slug: string;
  brandName: string;
  modelName: string;
  variantName: string;
  segment: Segment;
  exShowroomInr: number;
  fuelType: FuelType;
  mileageDisplay: string;
  safetyStars: number | null;
  imageUrl: string;
}

export async function getLandingPageData() {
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

  const allUseCaseSlugs = Array.from(new Set(Object.values(useCaseSlugGroups).flat()));

  const [
    brandsRaw,
    modelsRaw,
    variantCount,
    featureCount,
    latestVariant,
    heroComparison,
    allVariantsRaw,
    useCaseVariantsRaw,
  ] = await Promise.all([
    prisma.brand.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { models: true } },
        models: { select: { segment: true } },
      },
    }),
    prisma.carModel.findMany({ select: { segment: true } }),
    prisma.variant.count(),
    prisma.feature.count(),
    prisma.variant.aggregate({ _max: { lastVerifiedAt: true } }),
    getComparisonByVariantSlugs(heroSlugs),
    prisma.variant.findMany({
      orderBy: [{ model: { brand: { name: "asc" } } }, { exShowroomInr: "asc" }],
      select: {
        slug: true,
        name: true,
        exShowroomInr: true,
        fuelType: true,
        model: {
          select: {
            name: true,
            segment: true,
            brand: { select: { name: true } },
          },
        },
      },
    }),
    prisma.variant.findMany({
      where: { slug: { in: allUseCaseSlugs } },
      include: {
        model: { include: { brand: true } },
        featureValues: {
          where: { feature: { key: "mileage_or_range" } },
          include: { feature: { select: { key: true } } },
        },
      },
    }),
  ]);

  const segmentCounts: Record<Segment, number> = { SUV: 0, MUV: 0, SEDAN: 0 };
  for (const m of modelsRaw) {
    if (m.segment === "SUV" || m.segment === "MUV" || m.segment === "SEDAN") {
      segmentCounts[m.segment]++;
    }
  }

  const useCaseBySlug = new Map<string, LandingPageUseCaseItem>();
  for (const v of useCaseVariantsRaw) {
    useCaseBySlug.set(v.slug, {
      slug: v.slug,
      brandName: v.model.brand.name,
      modelName: v.model.name,
      variantName: v.name,
      segment: v.model.segment as Segment,
      exShowroomInr: v.exShowroomInr,
      fuelType: v.fuelType as FuelType,
      mileageDisplay: v.featureValues[0]?.displayValue ?? "Not available",
      safetyStars: v.safetyStars,
      imageUrl: v.model.imageUrl,
    });
  }

  const pickUseCase = (slugs: string[]) =>
    slugs.map((s) => useCaseBySlug.get(s)).filter((x): x is LandingPageUseCaseItem => Boolean(x));

  return {
    stats: {
      modelCount: modelsRaw.length,
      variantCount,
      brandCount: brandsRaw.length,
      featureCount,
      lastVerifiedAt: (latestVariant._max.lastVerifiedAt ?? new Date("2026-12-12")).toISOString(),
      segmentCounts,
    },
    brands: brandsRaw.map((b) => ({
      name: b.name,
      slug: b.slug,
      country: b.country,
      modelCount: b._count.models,
      segments: Array.from(new Set(b.models.map((m) => m.segment as Segment))),
    })),
    heroMatrix: heroComparison.matrix,
    allVariants: allVariantsRaw.map((v) => ({
      slug: v.slug,
      label: `${v.model.brand.name} ${v.model.name} — ${v.name}`,
      segment: v.model.segment as Segment,
      priceInr: v.exShowroomInr,
    })),
    useCases: {
      firstTime: pickUseCase(useCaseSlugGroups.firstTime),
      familySuv: pickUseCase(useCaseSlugGroups.familySuv),
      hybridSavings: pickUseCase(useCaseSlugGroups.hybridSavings),
      underTenLakh: pickUseCase(useCaseSlugGroups.underTenLakh),
    },
  };
}

export async function getLatestDataUpdatedAt(): Promise<string> {
  try {
    const latestVariant = await prisma.variant.aggregate({
      _max: { lastVerifiedAt: true },
    });
    return (latestVariant._max.lastVerifiedAt ?? new Date("2026-12-12")).toISOString();
  } catch {
    return new Date("2026-12-12").toISOString();
  }
}
