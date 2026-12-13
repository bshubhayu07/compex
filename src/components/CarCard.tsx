"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, Fuel, Gauge, Plus, ShieldCheck, Zap } from "lucide-react";
import { useCompareTray } from "@/components/CompareProvider";
import { withBasePath } from "@/lib/asset-path";
import type { CatalogItem } from "@/lib/car-queries";
import { formatInrLakhs } from "@/lib/format";
import { FUEL_TYPE_LABELS, SEGMENT_LABELS } from "@/lib/types";

interface CarCardProps {
  item: CatalogItem;
  showVariantBadge?: boolean;
  priority?: boolean;
}

export function CarCard({ item, showVariantBadge = false, priority = false }: CarCardProps) {
  const { isSelected, addOrToggleItem } = useCompareTray();
  const selected = isSelected(item.variantSlug);

  const handleToggle = () => {
    addOrToggleItem({
      slug: item.variantSlug,
      modelSlug: item.model.slug,
      modelName: item.model.name,
      brandName: item.model.brand.name,
      variantName: item.variantName,
      segment: item.model.segment,
      exShowroomInr: item.exShowroomInr,
      fuelType: item.fuelType,
      imageUrl: item.model.imageUrl,
    });
  };

  return (
    <article
      data-testid={`car-card-${item.model.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
    >
      <Link
        href={`/cars/${item.model.slug}`}
        className="relative block overflow-hidden bg-slate-950"
      >
        <Image
          src={withBasePath(item.model.imageUrl)}
          alt={`${item.model.brand.name} ${item.model.name} ${item.model.bodyStyle}`}
          width={640}
          height={400}
          priority={priority}
          className="aspect-[16/10] w-full object-cover transition duration-300 group-hover:scale-[1.02]"
        />
        <span className="sr-only">
          View {item.model.brand.name} {item.model.name} specifications
        </span>
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {SEGMENT_LABELS[item.model.segment]}
              </span>
              {item.safetyStars !== null && (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  {item.safetyStars}★ NCAP
                </span>
              )}
            </div>
            <h2 className="mt-1.5 text-lg font-bold leading-snug text-slate-900 dark:text-white">
              <Link
                href={`/cars/${item.model.slug}`}
                className="hover:text-blue-700 dark:hover:text-blue-400"
              >
                {item.model.brand.name} {item.model.name}
              </Link>
            </h2>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {showVariantBadge
                ? item.variantName
                : `${item.variantName} • ${item.model.variantCount} variant${item.model.variantCount > 1 ? "s" : ""}`}
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/70">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                {showVariantBadge ? "Ex-Showroom" : "Starts at"}
              </p>
              <p className="text-lg font-extrabold text-slate-900 dark:text-white">
                {formatInrLakhs(
                  showVariantBadge ? item.exShowroomInr : item.model.startingPriceInr
                )}
              </p>
            </div>
            <p className="text-right text-xs text-slate-600 dark:text-slate-400">
              Variant:{" "}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {formatInrLakhs(item.exShowroomInr)}
              </span>
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-3 gap-2 text-xs">
          <div className="rounded-lg border border-slate-100 p-2 dark:border-slate-800">
            <dt className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
              <Fuel className="h-3 w-3" aria-hidden="true" />
              Fuel
            </dt>
            <dd className="mt-0.5 truncate font-semibold text-slate-800 dark:text-slate-200">
              {FUEL_TYPE_LABELS[item.fuelType]}
            </dd>
          </div>
          <div className="rounded-lg border border-slate-100 p-2 dark:border-slate-800">
            <dt className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
              <Gauge className="h-3 w-3" aria-hidden="true" />
              {item.fuelType === "EV" ? "Range" : "Mileage"}
            </dt>
            <dd className="mt-0.5 truncate font-semibold text-slate-800 dark:text-slate-200">
              {item.mileageDisplay}
            </dd>
          </div>
          <div className="rounded-lg border border-slate-100 p-2 dark:border-slate-800">
            <dt className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
              <Zap className="h-3 w-3" aria-hidden="true" />
              Power
            </dt>
            <dd className="mt-0.5 truncate font-semibold text-slate-800 dark:text-slate-200">
              {item.powerDisplay}
            </dd>
          </div>
        </dl>

        <div className="mt-auto flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleToggle}
            aria-pressed={selected}
            data-testid={`compare-toggle-${item.variantSlug}`}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              selected
                ? "border border-emerald-600 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200"
                : "bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            }`}
          >
            {selected ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Added</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Compare</span>
              </>
            )}
          </button>

          <Link
            href={`/cars/${item.model.slug}`}
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Specs
          </Link>
        </div>
      </div>
    </article>
  );
}
