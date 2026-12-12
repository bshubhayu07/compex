import { z } from "zod";
import { FUEL_TYPES, SEGMENTS } from "@/lib/types";

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(SLUG_REGEX, "Invalid slug format");

export const SORT_OPTIONS = [
  "price_asc",
  "price_desc",
  "mileage_desc",
  "safety_desc",
  "name_asc",
] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

export const carQuerySchema = z
  .object({
    segment: z.enum(SEGMENTS).optional(),
    brand: slugSchema.optional(),
    fuelType: z.enum(FUEL_TYPES).optional(),
    minPrice: z.coerce.number().int().min(0).max(50_000_000).optional(),
    maxPrice: z.coerce.number().int().min(0).max(50_000_000).optional(),
    q: z
      .string()
      .trim()
      .max(80)
      .transform((val) => val.replace(/[<>]/g, ""))
      .optional(),
    sort: z.enum(SORT_OPTIONS).default("price_asc"),
    view: z.enum(["models", "variants"]).default("models"),
  })
  .refine(
    (data) =>
      data.minPrice === undefined || data.maxPrice === undefined || data.minPrice <= data.maxPrice,
    {
      message: "minPrice cannot be greater than maxPrice",
      path: ["minPrice"],
    }
  );

export type CarQueryParams = z.infer<typeof carQuerySchema>;

export const compareQuerySchema = z.object({
  variants: z
    .string()
    .trim()
    .min(1, "At least 2 variants are required")
    .max(450)
    .transform((raw) =>
      Array.from(
        new Set(
          raw
            .split(",")
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean)
        )
      )
    )
    .pipe(
      z
        .array(slugSchema)
        .min(2, "Select at least 2 cars to compare")
        .max(4, "You can compare at most 4 cars side by side")
    ),
});

export function parseVariantSlugsSafe(rawParam: string | string[] | undefined): string[] {
  if (!rawParam) return [];
  const joined = Array.isArray(rawParam) ? rawParam.join(",") : rawParam;
  const parts = joined
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => SLUG_REGEX.test(s));
  return Array.from(new Set(parts)).slice(0, 4);
}
