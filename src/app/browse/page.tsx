import { Suspense } from "react";
import type { Metadata } from "next";
import { CarCatalogClient } from "@/components/CarCatalogClient";
import { getCatalogFilterMetadata, listCatalogCars } from "@/lib/car-queries";
import { getStaticCatalogFilterMetadata, listStaticCatalogCars } from "@/lib/static-catalog";

export const revalidate = 43200; // 12-hour ISR revalidation

export const metadata: Metadata = {
  title: "Browse Indian Cars — SUV, MUV & Sedan Catalog",
  description:
    "Browse and filter Indian-market cars by segment, brand, fuel type, budget slider, mileage, and NCAP safety rating.",
};

export default async function BrowsePage() {
  const defaultFilters = { sort: "price_asc" as const, view: "models" as const };
  const isStatic = process.env.STATIC_EXPORT === "1";

  const [items, metadataInfo] = isStatic
    ? [listStaticCatalogCars(defaultFilters), getStaticCatalogFilterMetadata()]
    : await Promise.all([listCatalogCars(defaultFilters), getCatalogFilterMetadata()]);

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-500">
          Loading catalog...
        </div>
      }
    >
      <CarCatalogClient
        initialItems={items}
        metadata={metadataInfo}
        initialFilters={defaultFilters}
      />
    </Suspense>
  );
}
