export const SEGMENTS = ["SUV", "MUV", "SEDAN"] as const;
export type Segment = (typeof SEGMENTS)[number];

export const SEGMENT_LABELS: Record<Segment, string> = {
  SUV: "SUV",
  MUV: "MUV / MPV",
  SEDAN: "Sedan",
};

export const FUEL_TYPES = ["PETROL", "DIESEL", "CNG", "HYBRID", "EV"] as const;
export type FuelType = (typeof FUEL_TYPES)[number];

export const FUEL_TYPE_LABELS: Record<FuelType, string> = {
  PETROL: "Petrol",
  DIESEL: "Diesel",
  CNG: "CNG",
  HYBRID: "Hybrid",
  EV: "Electric (EV)",
};

export const TRANSMISSIONS = ["MT", "AT", "CVT", "DCT", "AMT", "EV_SINGLE"] as const;
export type TransmissionType = (typeof TRANSMISSIONS)[number];

export const TRANSMISSION_LABELS: Record<TransmissionType, string> = {
  MT: "Manual (MT)",
  AT: "Automatic (AT)",
  CVT: "CVT / e-CVT",
  DCT: "Dual-Clutch (DCT/DCA)",
  AMT: "AMT",
  EV_SINGLE: "Single-Speed EV",
};

export const FEATURE_GROUPS = [
  "PRICING",
  "ENGINE",
  "EFFICIENCY",
  "DIMENSIONS",
  "SAFETY",
  "COMFORT",
  "OWNERSHIP",
] as const;
export type FeatureGroup = (typeof FEATURE_GROUPS)[number];

export const FEATURE_GROUP_LABELS: Record<FeatureGroup, string> = {
  PRICING: "Pricing",
  ENGINE: "Engine & Performance",
  EFFICIENCY: "Efficiency & Fuel",
  DIMENSIONS: "Dimensions & Capacity",
  SAFETY: "Safety & Driver Assistance",
  COMFORT: "Comfort & Tech",
  OWNERSHIP: "Ownership & Warranty",
};

export type FeatureDataType = "NUMBER" | "BOOLEAN" | "TEXT";
export type BetterDirection = "HIGHER_BETTER" | "LOWER_BETTER" | "BOOLEAN_TRUE" | "NONE";

export interface FeatureDefinition {
  key: string;
  label: string;
  group: FeatureGroup;
  unit: string | null;
  dataType: FeatureDataType;
  betterDirection: BetterDirection;
  displayOrder: number;
  description: string;
}

export interface VariantSummary {
  id: string;
  slug: string;
  name: string;
  exShowroomInr: number;
  onRoadDelhiInr: number;
  fuelType: FuelType;
  transmission: TransmissionType;
  mileageNumeric: number | null;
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
    brand: {
      id: string;
      name: string;
      slug: string;
    };
  };
}
