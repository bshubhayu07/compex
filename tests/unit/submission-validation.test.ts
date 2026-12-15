import { describe, expect, it } from "vitest";
import { FEATURE_DEFINITIONS } from "@/data/features";
import {
  buildApprovedFeatureValues,
  canTransitionSubmissionStatus,
  carSubmissionRequestSchema,
  computeSubmissionWarnings,
  detectDuplicateCandidates,
  hashClientIp,
  sanitizePlainText,
  toSlug,
} from "@/lib/submission-validation";

const VALID_SUBMISSION = {
  brandName: "VinFast",
  modelName: "VF 7",
  variantName: "Eco AWD",
  segment: "SUV" as const,
  fuelType: "EV" as const,
  transmission: "EV_SINGLE" as const,
  exShowroomInr: 4500000,
  onRoadDelhiInr: 4800000,
  sourceUrl: "https://vinfastauto.in/en/vehicles/vf-7",
  submitterEmail: "tester@example.com",
  features: {
    power_bhp: 349,
    torque_nm: 500,
    mileage_or_range: 450,
    fuel_tank_or_battery: 75.3,
    airbags_count: 7,
    abs_ebd: true,
    esc: true,
    adas: true,
  },
  website: "",
  captchaToken: "test-token-1234",
};

describe("submission validation & security helpers", () => {
  it("sanitizes angle brackets/control chars and builds URL-safe slugs", () => {
    expect(sanitizePlainText("  Tata <script>alert(1)</script> Curvv \n\t EV  ")).toBe(
      "Tata scriptalert(1)/script Curvv EV"
    );
    expect(toSlug("Maruti Suzuki & Mahindra XUV 3XO")).toBe("maruti-suzuki-and-mahindra-xuv-3xo");
  });

  it("hashes client IPs non-reversibly with HMAC-SHA256", () => {
    const hashA = hashClientIp("203.0.113.45");
    const hashB = hashClientIp("203.0.113.45");
    const hashC = hashClientIp("198.51.100.2");
    expect(hashA).toMatch(/^[a-f0-9]{64}$/);
    expect(hashA).toBe(hashB);
    expect(hashA).not.toBe(hashC);
  });

  it("accepts a valid EV submission and rejects unrealistic ICE mileage or http:// URLs", () => {
    const valid = carSubmissionRequestSchema.safeParse(VALID_SUBMISSION);
    expect(valid.success).toBe(true);

    const unrealisticIce = carSubmissionRequestSchema.safeParse({
      ...VALID_SUBMISSION,
      fuelType: "PETROL",
      transmission: "MT",
      features: { mileage_or_range: 85 },
    });
    expect(unrealisticIce.success).toBe(false);

    const insecureUrl = carSubmissionRequestSchema.safeParse({
      ...VALID_SUBMISSION,
      sourceUrl: "http://127.0.0.1/internal",
    });
    expect(insecureUrl.success).toBe(false);

    const invertedOnRoad = carSubmissionRequestSchema.safeParse({
      ...VALID_SUBMISSION,
      exShowroomInr: 2000000,
      onRoadDelhiInr: 1800000,
    });
    expect(invertedOnRoad.success).toBe(false);
  });

  it("detects exact duplicates and flags similar brand+model entries", () => {
    const existing = [
      {
        brandName: "Hyundai",
        modelName: "Creta",
        variantName: "SX(O) 1.5 Turbo DCT",
        variantSlug: "hyundai-creta-sxo-turbo-dct",
      },
    ];

    const exact = detectDuplicateCandidates(
      { brandName: "Hyundai ", modelName: "creta", variantName: "SX(O) 1.5 Turbo DCT" },
      existing
    );
    expect(exact.hasExactDuplicate).toBe(true);
    expect(exact.exactMatchSlug).toBe("hyundai-creta-sxo-turbo-dct");

    const similar = detectDuplicateCandidates(
      { brandName: "Hyundai", modelName: "Creta N Line", variantName: "N8 MT" },
      existing
    );
    expect(similar.hasExactDuplicate).toBe(false);
    expect(similar.similarMatches.length).toBe(1);
  });

  it("enforces PENDING-only status transitions", () => {
    expect(canTransitionSubmissionStatus("PENDING", "APPROVED")).toBe(true);
    expect(canTransitionSubmissionStatus("PENDING", "REJECTED")).toBe(true);
    expect(canTransitionSubmissionStatus("APPROVED", "REJECTED")).toBe(false);
    expect(canTransitionSubmissionStatus("REJECTED", "APPROVED")).toBe(false);
  });

  it("builds all 31 canonical feature values and computes editorial warnings", () => {
    const built = buildApprovedFeatureValues(VALID_SUBMISSION);
    expect(built.values).toHaveLength(FEATURE_DEFINITIONS.length);
    expect(built.mileageNumeric).toBe(450);

    const minimalWarnings = computeSubmissionWarnings({
      ...VALID_SUBMISSION,
      onRoadDelhiInr: undefined,
      exShowroomInr: 350000,
      features: {},
    });
    expect(minimalWarnings.length).toBeGreaterThanOrEqual(3);
  });
});
