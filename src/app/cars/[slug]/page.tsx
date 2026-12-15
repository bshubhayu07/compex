import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CarDetailClient } from "@/components/CarDetailClient";
import { MODELS_SEED } from "@/data/cars-seed-data";
import { getCarDetailBySlug } from "@/lib/car-queries";
import { formatInrLakhs } from "@/lib/format";
import { getStaticCarDetailBySlug } from "@/lib/static-catalog";
import { slugSchema } from "@/lib/validation";

export const revalidate = 43200; // 12-hour ISR revalidation

interface CarDetailPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return MODELS_SEED.map((model) => ({ slug: model.slug }));
}

export async function generateMetadata({ params }: CarDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) {
    return { title: "Car Not Found" };
  }
  const car =
    process.env.STATIC_EXPORT === "1"
      ? getStaticCarDetailBySlug(parsed.data)
      : await getCarDetailBySlug(parsed.data);
  if (!car) {
    return { title: "Car Not Found" };
  }
  const minPrice = Math.min(...car.variants.map((v) => v.exShowroomInr));
  return {
    title: `${car.brand.name} ${car.name} Price, Specs & Variants`,
    description: `${car.brand.name} ${car.name} (${car.bodyStyle}) starts at ${formatInrLakhs(minPrice)} ex-showroom. Compare variants, mileage, NCAP safety rating, and 31 full specs.`,
  };
}

export default async function CarDetailPage({ params }: CarDetailPageProps) {
  const { slug } = await params;
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) {
    notFound();
  }

  const car =
    process.env.STATIC_EXPORT === "1"
      ? getStaticCarDetailBySlug(parsed.data)
      : await getCarDetailBySlug(parsed.data);
  if (!car) {
    notFound();
  }

  return <CarDetailClient car={car} />;
}
