import { Suspense } from "react";
import type { Metadata } from "next";
import { ComparisonClient, type VariantPickerOption } from "@/components/ComparisonClient";
import { prisma } from "@/lib/prisma";
import { getStaticAllVariantOptions } from "@/lib/static-catalog";

export const revalidate = 43200; // 12-hour ISR revalidation

export const metadata: Metadata = {
  title: "Compare Cars Side by Side",
  description:
    "Compare 2 to 4 Indian cars across SUV, MUV, and Sedan segments with best-value highlighting.",
};

export default async function ComparePage() {
  let allVariants: VariantPickerOption[];

  if (process.env.STATIC_EXPORT === "1") {
    allVariants = getStaticAllVariantOptions();
  } else {
    const allVariantsRaw = await prisma.variant.findMany({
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
    });

    allVariants = allVariantsRaw.map((v) => ({
      slug: v.slug,
      label: `${v.model.brand.name} ${v.model.name} — ${v.name}`,
      segment: v.model.segment,
      priceInr: v.exShowroomInr,
    }));
  }

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-slate-500">
          Loading comparison...
        </div>
      }
    >
      <ComparisonClient matrix={null} missingSlugs={[]} allVariants={allVariants} />
    </Suspense>
  );
}
