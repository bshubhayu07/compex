import type { Metadata } from "next";
import { ComparisonClient, type VariantPickerOption } from "@/components/ComparisonClient";
import { getComparisonByVariantSlugs } from "@/lib/car-queries";
import { prisma } from "@/lib/prisma";
import { parseVariantSlugsSafe } from "@/lib/validation";

export const dynamic = "force-dynamic";

interface ComparePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ searchParams }: ComparePageProps): Promise<Metadata> {
  const raw = await searchParams;
  const slugs = parseVariantSlugsSafe(raw.variants);
  if (slugs.length >= 2) {
    const { matrix } = await getComparisonByVariantSlugs(slugs);
    if (matrix.variants.length >= 2) {
      const names = matrix.variants.map((v) => `${v.brandName} ${v.modelName}`).join(" vs ");
      return {
        title: `Compare ${names}`,
        description: `Side-by-side comparison of ${names} across pricing, engine, mileage, safety, dimensions, and ownership specs in India.`,
      };
    }
  }
  return {
    title: "Compare Cars Side by Side",
    description:
      "Compare 2 to 4 Indian cars across SUV, MUV, and Sedan segments with best-value highlighting.",
  };
}

export default async function ComparePage({ searchParams }: ComparePageProps) {
  const raw = await searchParams;
  const slugs = parseVariantSlugsSafe(raw.variants);

  const [comparison, allVariantsRaw] = await Promise.all([
    slugs.length >= 2
      ? getComparisonByVariantSlugs(slugs)
      : Promise.resolve({ matrix: null, missingSlugs: slugs }),
    prisma.variant.findMany({
      orderBy: [{ model: { brand: { name: "asc" } } }, { exShowroomInr: "asc" }],
      select: {
        slug: true,
        name: true,
        exShowroomInr: true,
        model: {
          select: {
            name: true,
            segment: true,
            brand: { select: { name: true } },
          },
        },
      },
    }),
  ]);

  const allVariants: VariantPickerOption[] = allVariantsRaw.map((v) => ({
    slug: v.slug,
    label: `${v.model.brand.name} ${v.model.name} — ${v.name}`,
    segment: v.model.segment,
    priceInr: v.exShowroomInr,
  }));

  return (
    <ComparisonClient
      matrix={comparison.matrix}
      missingSlugs={comparison.missingSlugs}
      allVariants={allVariants}
    />
  );
}
