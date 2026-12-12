import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CarDetailClient } from "@/components/CarDetailClient";
import { getCarDetailBySlug } from "@/lib/car-queries";
import { formatInrLakhs } from "@/lib/format";
import { slugSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

interface CarDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: CarDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) {
    return { title: "Car Not Found" };
  }
  const car = await getCarDetailBySlug(parsed.data);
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

  const car = await getCarDetailBySlug(parsed.data);
  if (!car) {
    notFound();
  }

  return <CarDetailClient car={car} />;
}
