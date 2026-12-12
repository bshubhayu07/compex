import type { Metadata } from "next";
import { CarCatalogClient } from "@/components/CarCatalogClient";
import { getCatalogFilterMetadata, listCatalogCars } from "@/lib/car-queries";
import { carQuerySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Compare SUV, MUV & Sedan Cars in India | CarCompare India",
  description:
    "Browse and compare Indian-market cars from Maruti Suzuki, Hyundai, Kia, Tata, Mahindra, Toyota, Honda, MG, Skoda, VW, Renault, Nissan, and BYD.",
};

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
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
