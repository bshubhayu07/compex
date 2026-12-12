import type { Metadata } from "next";
import { CarCatalogClient } from "@/components/CarCatalogClient";
import { getCatalogFilterMetadata, listCatalogCars } from "@/lib/car-queries";
import { carQuerySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Browse Indian Cars — SUV, MUV & Sedan Catalog",
  description:
    "Browse and filter Indian-market cars by segment, brand, fuel type, budget slider, mileage, and NCAP safety rating.",
};

interface BrowsePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function BrowsePage({ searchParams }: BrowsePageProps) {
  const rawParams = await searchParams;
  const normalized: Record<string, string> = {};
  for (const [key, value] of Object.entries(rawParams)) {
    if (typeof value === "string") {
      normalized[key] = value;
    } else if (Array.isArray(value) && typeof value[0] === "string") {
      normalized[key] = value[0];
    }
  }

  const parsed = carQuerySchema.safeParse(normalized);
  const filters = parsed.success
    ? parsed.data
    : { sort: "price_asc" as const, view: "models" as const };

  const [items, metadataInfo] = await Promise.all([
    listCatalogCars(filters),
    getCatalogFilterMetadata(),
  ]);

  return <CarCatalogClient initialItems={items} metadata={metadataInfo} initialFilters={filters} />;
}
