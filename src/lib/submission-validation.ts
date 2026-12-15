import { createHmac } from "node:crypto";
import { z } from "zod";
import { FEATURE_DEFINITIONS } from "@/data/features";
import {
  FUEL_TYPES,
  SEGMENTS,
  TRANSMISSIONS,
  type FuelType,
  type TransmissionType,
} from "@/lib/types";
import { isSafeExternalHttpsUrl } from "@/lib/url-security";

export const SUBMISSION_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

/**
 * Strips HTML angle brackets, control characters, and collapses repeated whitespace.
 */
export function sanitizePlainText(input: string): string {
  return input
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Converts a display name (e.g., "Maruti Suzuki Grand Vitara") into a clean URL-safe slug.
 */
export function toSlug(input: string): string {
  const cleaned = sanitizePlainText(input)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
  return cleaned || "car-entry";
}

/**
 * Computes a keyed non-reversible HMAC-SHA256 digest for client IP abuse tracking.
 */
export function hashClientIp(rawIp: string): string {
  const secret = process.env.IP_HASH_SECRET ?? process.env.ADMIN_SESSION_SECRET ?? "";
  if (process.env.NODE_ENV === "production" && secret.trim().length < 16) {
    throw new Error(
      "IP_HASH_SECRET (min 16 chars) is required in production to hash client IPs safely."
    );
  }
  const effectiveKey = secret.trim().length > 0 ? secret.trim() : "carcompare-local-dev-ip-salt";
  return createHmac("sha256", effectiveKey)
    .update(rawIp.trim() || "unknown")
    .digest("hex");
}

const NUMERIC_BOUNDS: Record<string, { min: number; max: number; label: string }> = {
  ex_showroom_inr: { min: 100_000, max: 100_000_000, label: "Ex-showroom price" },
  on_road_delhi_inr: { min: 100_000, max: 120_000_000, label: "Approx. on-road price" },
  displacement_cc: { min: 0, max: 8000, label: "Engine displacement (cc)" },
  power_bhp: { min: 10, max: 2000, label: "Power (bhp)" },
  torque_nm: { min: 10, max: 3000, label: "Torque (Nm)" },
  mileage_or_range: { min: 3, max: 1500, label: "Mileage / EV range" },
  fuel_tank_or_battery: { min: 5, max: 300, label: "Tank / battery capacity" },
  length_mm: { min: 2000, max: 6500, label: "Length (mm)" },
  width_mm: { min: 1200, max: 2500, label: "Width (mm)" },
  height_mm: { min: 1100, max: 2600, label: "Height (mm)" },
  wheelbase_mm: { min: 1500, max: 4500, label: "Wheelbase (mm)" },
  ground_clearance_mm: { min: 100, max: 350, label: "Ground clearance (mm)" },
  boot_space_l: { min: 20, max: 2500, label: "Boot space (L)" },
  seating_capacity: { min: 2, max: 12, label: "Seating capacity" },
  ncap_rating: { min: 0, max: 5, label: "NCAP rating" },
  airbags_count: { min: 0, max: 14, label: "Airbags count" },
  screen_size_in: { min: 2, max: 30, label: "Screen size (inches)" },
  warranty_years: { min: 1, max: 15, label: "Warranty (years)" },
  service_interval_km: { min: 1000, max: 50000, label: "Service interval (km)" },
};

const KNOWN_FEATURE_KEYS = new Set(FEATURE_DEFINITIONS.map((f) => f.key));
const BOOLEAN_FEATURE_KEYS = new Set(
  FEATURE_DEFINITIONS.filter((f) => f.dataType === "BOOLEAN").map((f) => f.key)
);
const NUMERIC_FEATURE_KEYS = new Set(
  FEATURE_DEFINITIONS.filter((f) => f.dataType === "NUMBER").map((f) => f.key)
);

const sanitizedShortText = (min: number, max: number, fieldLabel: string) =>
  z
    .string()
    .transform((val) => sanitizePlainText(val))
    .refine((val) => val.length >= min, `${fieldLabel} must be at least ${min} character(s).`)
    .refine((val) => val.length <= max, `${fieldLabel} must be at most ${max} characters.`);

export const featureOverridesSchema = z
  .record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()]))
  .optional()
  .default({})
  .transform((raw) => {
    const cleaned: Record<string, string | number | boolean> = {};
    for (const [key, val] of Object.entries(raw)) {
      if (!KNOWN_FEATURE_KEYS.has(key) || val === null || val === undefined || val === "") continue;
      if (typeof val === "string") {
        const sanitized = sanitizePlainText(val);
        if (!sanitized) continue;
        if (NUMERIC_FEATURE_KEYS.has(key)) {
          const parsedNum = Number(sanitized.replace(/,/g, ""));
          if (!Number.isFinite(parsedNum)) continue;
          cleaned[key] = parsedNum;
        } else if (BOOLEAN_FEATURE_KEYS.has(key)) {
          const lower = sanitized.toLowerCase();
          if (lower === "true" || lower === "yes" || lower === "1") cleaned[key] = true;
          else if (lower === "false" || lower === "no" || lower === "0") cleaned[key] = false;
        } else {
          cleaned[key] = sanitized.slice(0, 120);
        }
      } else if (typeof val === "number" && Number.isFinite(val)) {
        cleaned[key] = val;
      } else if (typeof val === "boolean") {
        cleaned[key] = val;
      }
    }
    return cleaned;
  });

export const carSubmissionCoreSchema = z
  .object({
    brandName: sanitizedShortText(2, 60, "Brand"),
    modelName: sanitizedShortText(1, 80, "Model name"),
    variantName: sanitizedShortText(1, 100, "Variant name"),
    segment: z.enum(SEGMENTS),
    bodyStyle: sanitizedShortText(2, 60, "Body style").optional(),
    fuelType: z.enum(FUEL_TYPES),
    transmission: z.enum(TRANSMISSIONS),
    exShowroomInr: z.coerce
      .number()
      .int("Ex-showroom price must be a whole number in INR.")
      .min(100_000, "Ex-showroom price must be at least ₹1,00,000.")
      .max(100_000_000, "Ex-showroom price exceeds realistic bounds."),
    onRoadDelhiInr: z.coerce
      .number()
      .int("Approx. on-road price must be a whole number in INR.")
      .min(100_000, "Approx. on-road price must be at least ₹1,00,000.")
      .max(120_000_000, "Approx. on-road price exceeds realistic bounds.")
      .optional(),
    sourceUrl: z
      .string()
      .trim()
      .max(500, "Source URL is too long.")
      .refine(
        (url) => isSafeExternalHttpsUrl(url),
        "Source URL must be a valid public https:// URL."
      ),
    submitterEmail: z
      .string()
      .trim()
      .email("Please enter a valid email address.")
      .max(160, "Email address is too long.")
      .optional()
      .or(z.literal("").transform(() => undefined)),
    features: featureOverridesSchema,
  })
  .superRefine((data, ctx) => {
    if (data.onRoadDelhiInr !== undefined && data.onRoadDelhiInr < data.exShowroomInr) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["onRoadDelhiInr"],
        message: "Approx. on-road price cannot be lower than ex-showroom price.",
      });
    }

    for (const [key, value] of Object.entries(data.features)) {
      if (typeof value === "number" && key in NUMERIC_BOUNDS) {
        const bounds = NUMERIC_BOUNDS[key];
        if (value < bounds.min || value > bounds.max) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["features", key],
            message: `${bounds.label} must be between ${bounds.min} and ${bounds.max}.`,
          });
        }
      }
    }

    const mileage = data.features.mileage_or_range;
    if (typeof mileage === "number" && data.fuelType !== "EV" && mileage > 50) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["features", "mileage_or_range"],
        message: "Claimed mileage for non-EV cars cannot exceed 50 km/l (or km/kg).",
      });
    }
  });

export const carSubmissionRequestSchema = carSubmissionCoreSchema.and(
  z.object({
    website: z.string().max(200).optional().default(""),
    captchaToken: z.string().trim().min(1, "Captcha verification token is required.").max(2048),
  })
);

export type CarSubmissionPayload = z.infer<typeof carSubmissionCoreSchema>;
export type CarSubmissionRequest = z.infer<typeof carSubmissionRequestSchema>;

export const adminReviewActionSchema = z.object({
  action: z.enum(["APPROVE", "REJECT"]),
  reviewNotes: z
    .string()
    .max(500, "Review notes cannot exceed 500 characters.")
    .optional()
    .transform((v) => (v ? sanitizePlainText(v) : undefined)),
  editedPayload: carSubmissionCoreSchema.optional(),
});

export type AdminReviewAction = z.infer<typeof adminReviewActionSchema>;

/**
 * Verifies valid submission state transitions (`PENDING` -> `APPROVED` | `REJECTED`).
 */
export function canTransitionSubmissionStatus(
  from: SubmissionStatus,
  to: SubmissionStatus
): boolean {
  return from === "PENDING" && (to === "APPROVED" || to === "REJECTED");
}

export interface CatalogCandidateForDuplicateCheck {
  brandName: string;
  modelName: string;
  variantName: string;
  variantSlug: string;
}

export interface DuplicateCheckResult {
  hasExactDuplicate: boolean;
  exactMatchSlug: string | null;
  similarMatches: Array<{
    variantSlug: string;
    label: string;
    reason: string;
  }>;
}

function normalizeForCompare(text: string): string {
  return sanitizePlainText(text)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Checks a submission against existing catalog variants (and optionally pending entries)
 * for exact brand+model+variant duplicates or near-matches.
 */
export function detectDuplicateCandidates(
  input: Pick<CarSubmissionPayload, "brandName" | "modelName" | "variantName">,
  existingCatalog: CatalogCandidateForDuplicateCheck[]
): DuplicateCheckResult {
  const normBrand = normalizeForCompare(input.brandName);
  const normModel = normalizeForCompare(input.modelName);
  const normVariant = normalizeForCompare(input.variantName);

  let exactMatchSlug: string | null = null;
  const similarMatches: DuplicateCheckResult["similarMatches"] = [];

  for (const item of existingCatalog) {
    const cBrand = normalizeForCompare(item.brandName);
    const cModel = normalizeForCompare(item.modelName);
    const cVariant = normalizeForCompare(item.variantName);

    if (cBrand === normBrand && cModel === normModel && cVariant === normVariant) {
      exactMatchSlug = item.variantSlug;
      continue;
    }

    if (
      cBrand === normBrand &&
      (cModel === normModel || cModel.includes(normModel) || normModel.includes(cModel))
    ) {
      similarMatches.push({
        variantSlug: item.variantSlug,
        label: `${item.brandName} ${item.modelName} ${item.variantName}`,
        reason: "Same brand and similar model already exists",
      });
    }
  }

  return {
    hasExactDuplicate: exactMatchSlug !== null,
    exactMatchSlug,
    similarMatches: similarMatches.slice(0, 5),
  };
}

/**
 * Generates non-blocking editorial/sanity warnings for the admin review queue.
 */
export function computeSubmissionWarnings(payload: CarSubmissionPayload): string[] {
  const warnings: string[] = [];

  if (!payload.onRoadDelhiInr) {
    warnings.push(
      "Approx. on-road price not provided — approval will estimate ~15% above ex-showroom."
    );
  }

  const specCount = Object.keys(payload.features ?? {}).length;
  if (specCount < 6) {
    warnings.push(
      `Only ${specCount} optional specs submitted — remaining rows will default to "Not available".`
    );
  }

  if (
    payload.fuelType === "EV" &&
    typeof payload.features?.mileage_or_range === "number" &&
    payload.features.mileage_or_range < 100
  ) {
    warnings.push("EV range looks low (< 100 km); verify against official MIDC/ARAI brochure.");
  }

  if (payload.exShowroomInr < 400_000) {
    warnings.push(
      "Ex-showroom price is under ₹4 lakh; double-check digits against OEM price list."
    );
  }

  try {
    const parsed = new URL(payload.sourceUrl);
    if (!parsed.hostname.includes(".")) {
      warnings.push("Source URL hostname looks unusual.");
    }
  } catch {
    warnings.push("Source URL failed URL parsing.");
  }

  return warnings;
}

import { formatInrFull } from "@/lib/format";

/**
 * Builds the canonical 31-key feature map stored in Variant/FeatureValue when approved.
 */
export function buildApprovedFeatureValues(payload: CarSubmissionPayload): {
  onRoadDelhiInr: number;
  mileageNumeric: number | null;
  safetyStars: number | null;
  values: Array<{
    key: string;
    displayValue: string;
    numericValue: number | null;
    booleanValue: boolean | null;
  }>;
} {
  const onRoadDelhiInr = payload.onRoadDelhiInr ?? Math.round(payload.exShowroomInr * 1.15);
  const f = payload.features ?? {};

  const fuelDisplayMap: Record<FuelType, string> = {
    PETROL: "Petrol",
    DIESEL: "Diesel",
    CNG: "CNG",
    HYBRID: "Hybrid",
    EV: "Electric (EV)",
  };

  const transmissionDisplayMap: Record<TransmissionType, string> = {
    MT: "Manual (MT)",
    AT: "Automatic (AT)",
    CVT: "CVT / e-CVT",
    DCT: "Dual-Clutch (DCT)",
    AMT: "AMT",
    EV_SINGLE: "Single-Speed EV",
  };

  const mileageNumeric = typeof f.mileage_or_range === "number" ? f.mileage_or_range : null;
  const safetyStars = typeof f.ncap_rating === "number" ? f.ncap_rating : null;

  const values = FEATURE_DEFINITIONS.map((def) => {
    if (def.key === "ex_showroom_inr") {
      return {
        key: def.key,
        displayValue: formatInrFull(payload.exShowroomInr),
        numericValue: payload.exShowroomInr,
        booleanValue: null,
      };
    }
    if (def.key === "on_road_delhi_inr") {
      return {
        key: def.key,
        displayValue: formatInrFull(onRoadDelhiInr),
        numericValue: onRoadDelhiInr,
        booleanValue: null,
      };
    }
    if (def.key === "fuel_type") {
      return {
        key: def.key,
        displayValue: fuelDisplayMap[payload.fuelType],
        numericValue: null,
        booleanValue: null,
      };
    }
    if (def.key === "transmission") {
      return {
        key: def.key,
        displayValue: transmissionDisplayMap[payload.transmission],
        numericValue: null,
        booleanValue: null,
      };
    }

    const raw = f[def.key];
    if (def.dataType === "NUMBER") {
      if (typeof raw === "number" && Number.isFinite(raw)) {
        const unitLabel =
          def.key === "mileage_or_range"
            ? payload.fuelType === "EV"
              ? "km range"
              : payload.fuelType === "CNG"
                ? "km/kg"
                : "km/l"
            : def.key === "fuel_tank_or_battery"
              ? payload.fuelType === "EV"
                ? "kWh"
                : "L"
              : (def.unit ?? "");
        return {
          key: def.key,
          displayValue: unitLabel ? `${raw} ${unitLabel}` : String(raw),
          numericValue: raw,
          booleanValue: null,
        };
      }
      return {
        key: def.key,
        displayValue: "Not available",
        numericValue: null,
        booleanValue: null,
      };
    }
    if (def.dataType === "BOOLEAN") {
      if (typeof raw === "boolean") {
        return {
          key: def.key,
          displayValue: raw ? "Yes" : "No",
          numericValue: null,
          booleanValue: raw,
        };
      }
      return {
        key: def.key,
        displayValue: "Not available",
        numericValue: null,
        booleanValue: null,
      };
    }
    return {
      key: def.key,
      displayValue:
        typeof raw === "string" && raw.trim().length > 0 ? sanitizePlainText(raw) : "Not available",
      numericValue: null,
      booleanValue: null,
    };
  });

  return { onRoadDelhiInr, mileageNumeric, safetyStars, values };
}
