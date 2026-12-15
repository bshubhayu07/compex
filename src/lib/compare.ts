import {
  FEATURE_GROUPS,
  FEATURE_GROUP_LABELS,
  type BetterDirection,
  type FeatureDataType,
  type FeatureGroup,
  type FuelType,
  type Segment,
  type TransmissionType,
} from "@/lib/types";

export interface ComparableFeatureMeta {
  key: string;
  label: string;
  group: FeatureGroup;
  unit: string | null;
  dataType: FeatureDataType;
  betterDirection: BetterDirection;
  displayOrder: number;
  description: string | null;
}

export interface ComparableCellValue {
  variantSlug: string;
  displayValue: string;
  numericValue: number | null;
  booleanValue: boolean | null;
  isWinner: boolean;
}

export interface ComparableVariantHeader {
  id: string;
  slug: string;
  name: string;
  modelName: string;
  modelSlug: string;
  brandName: string;
  brandSlug: string;
  segment: Segment;
  bodyStyle: string;
  imageUrl: string;
  exShowroomInr: number;
  onRoadDelhiInr: number;
  fuelType: FuelType;
  transmission: TransmissionType;
  sourceUrl: string;
  lastVerifiedAt: string;
  isCommunitySubmitted?: boolean;
  verifiedByLabel?: string | null;
}

export interface ComparableRow {
  feature: ComparableFeatureMeta;
  cells: ComparableCellValue[];
  hasDifferences: boolean;
  winnerReason: string | null;
}

export interface ComparisonGroupSection {
  group: FeatureGroup;
  label: string;
  rows: ComparableRow[];
}

export interface ComparisonMatrixResult {
  variants: ComparableVariantHeader[];
  groups: ComparisonGroupSection[];
  totalAttributes: number;
  differingAttributes: number;
}

export interface VariantFeatureInput {
  header: ComparableVariantHeader;
  valuesByFeatureKey: Record<
    string,
    {
      displayValue: string;
      numericValue: number | null;
      booleanValue: boolean | null;
    }
  >;
}

const UNIT_COMPARABLE_MIXED_KEYS = new Set(["mileage_or_range", "fuel_tank_or_battery"]);

function extractUnitBucket(displayValue: string): string {
  const lower = displayValue.toLowerCase();
  if (lower.includes("km/l")) return "km/l";
  if (lower.includes("km/kg")) return "km/kg";
  if (lower.includes("km")) return "km";
  if (lower.includes("kwh")) return "kWh";
  if (lower.includes("litre") || lower.endsWith(" l")) return "L";
  return "other";
}

function computeWinnersForRow(
  feature: ComparableFeatureMeta,
  rawCells: Array<{
    variantSlug: string;
    displayValue: string;
    numericValue: number | null;
    booleanValue: boolean | null;
  }>
): { winnerSlugs: Set<string>; winnerReason: string | null } {
  const winnerSlugs = new Set<string>();
  if (feature.betterDirection === "NONE") {
    return { winnerSlugs, winnerReason: null };
  }

  if (feature.betterDirection === "BOOLEAN_TRUE") {
    const trueCells = rawCells.filter((c) => c.booleanValue === true);
    const nonTrueCells = rawCells.filter((c) => c.booleanValue === false);
    if (trueCells.length > 0 && nonTrueCells.length > 0) {
      for (const cell of trueCells) winnerSlugs.add(cell.variantSlug);
      return { winnerSlugs, winnerReason: "Equipped" };
    }
    return { winnerSlugs, winnerReason: null };
  }

  const numericCells = rawCells.filter(
    (c): c is typeof c & { numericValue: number } =>
      typeof c.numericValue === "number" && Number.isFinite(c.numericValue)
  );
  if (numericCells.length < 2) {
    return { winnerSlugs, winnerReason: null };
  }

  if (UNIT_COMPARABLE_MIXED_KEYS.has(feature.key)) {
    const buckets = new Set(numericCells.map((c) => extractUnitBucket(c.displayValue)));
    if (buckets.size > 1) {
      // Do not crown a winner across incompatible units (e.g., EV range in km vs petrol km/l).
      return { winnerSlugs, winnerReason: null };
    }
  }

  const values = numericCells.map((c) => c.numericValue);
  const allEqual = values.every((v) => v === values[0]);
  if (allEqual) {
    return { winnerSlugs, winnerReason: null };
  }

  const target =
    feature.betterDirection === "LOWER_BETTER" ? Math.min(...values) : Math.max(...values);

  for (const cell of numericCells) {
    if (cell.numericValue === target) {
      winnerSlugs.add(cell.variantSlug);
    }
  }

  const reason = feature.betterDirection === "LOWER_BETTER" ? "Lowest" : "Best";
  return { winnerSlugs, winnerReason: reason };
}

export function buildComparisonMatrix(
  features: ComparableFeatureMeta[],
  variants: VariantFeatureInput[]
): ComparisonMatrixResult {
  const sortedFeatures = [...features].sort((a, b) => a.displayOrder - b.displayOrder);
  const groupBuckets = new Map<FeatureGroup, ComparableRow[]>();
  for (const g of FEATURE_GROUPS) {
    groupBuckets.set(g, []);
  }

  let differingAttributes = 0;

  for (const feature of sortedFeatures) {
    const rawCells = variants.map((v) => {
      const val = v.valuesByFeatureKey[feature.key];
      return {
        variantSlug: v.header.slug,
        displayValue: val?.displayValue ?? "Not available",
        numericValue: val?.numericValue ?? null,
        booleanValue: val?.booleanValue ?? null,
      };
    });

    const distinctValues = new Set(rawCells.map((c) => c.displayValue.trim().toLowerCase()));
    const hasDifferences = distinctValues.size > 1;
    if (hasDifferences) differingAttributes++;

    const { winnerSlugs, winnerReason } = computeWinnersForRow(feature, rawCells);

    const row: ComparableRow = {
      feature,
      hasDifferences,
      winnerReason,
      cells: rawCells.map((c) => ({
        ...c,
        isWinner: winnerSlugs.has(c.variantSlug),
      })),
    };

    const bucket = groupBuckets.get(feature.group);
    if (bucket) {
      bucket.push(row);
    }
  }

  const groups: ComparisonGroupSection[] = FEATURE_GROUPS.map((group) => ({
    group,
    label: FEATURE_GROUP_LABELS[group],
    rows: groupBuckets.get(group) ?? [],
  })).filter((g) => g.rows.length > 0);

  return {
    variants: variants.map((v) => v.header),
    groups,
    totalAttributes: sortedFeatures.length,
    differingAttributes,
  };
}
