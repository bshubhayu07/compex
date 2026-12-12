"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatVerifiedDate } from "@/lib/format";
import { SEGMENTS, SEGMENT_LABELS, type Segment } from "@/lib/types";

interface BrandInfo {
  name: string;
  slug: string;
  country: string;
  modelCount: number;
  segments: Segment[];
}

interface StatsInfo {
  modelCount: number;
  variantCount: number;
  brandCount: number;
  featureCount: number;
  lastVerifiedAt: string;
  segmentCounts: Record<Segment, number>;
}

interface BrandsAndStatsProps {
  brands: BrandInfo[];
  stats: StatsInfo;
}

export function BrandsAndStats({ brands, stats }: BrandsAndStatsProps) {
  const [selectedSegment, setSelectedSegment] = useState<Segment | "ALL">("ALL");

  const visibleBrands =
    selectedSegment === "ALL" ? brands : brands.filter((b) => b.segments.includes(selectedSegment));

  return (
    <>
      {/* Section 9: Brands and Segments Grid */}
      <section id="brands-segments" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-blue-700 dark:text-blue-400">
              Coverage
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              Brands and segments in the dataset
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Filter by body style to see supported manufacturers and jump straight to their lineup.
            </p>
          </div>

          <div role="group" aria-label="Filter brands by segment" className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedSegment("ALL")}
              aria-pressed={selectedSegment === "ALL"}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                selectedSegment === "ALL"
                  ? "bg-blue-700 text-white dark:bg-blue-600"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              All ({stats.modelCount})
            </button>
            {SEGMENTS.map((seg) => (
              <button
                key={seg}
                type="button"
                onClick={() => setSelectedSegment(seg)}
                aria-pressed={selectedSegment === seg}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  selectedSegment === seg
                    ? "bg-blue-700 text-white dark:bg-blue-600"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {SEGMENT_LABELS[seg]} ({stats.segmentCounts[seg]})
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {visibleBrands.map((brand) => {
            const href =
              selectedSegment === "ALL"
                ? `/browse?brand=${brand.slug}`
                : `/browse?brand=${brand.slug}&segment=${selectedSegment}`;
            return (
              <Link
                key={brand.slug}
                href={href}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-blue-400 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-600"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-400">
                      {brand.name}
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-700 dark:group-hover:text-blue-400"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {brand.modelCount} model{brand.modelCount > 1 ? "s" : ""}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap gap-1">
                  {brand.segments.map((seg) => (
                    <span
                      key={seg}
                      className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {seg}
                    </span>
                  ))}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Section 10: Real Dataset Stats Band */}
      <section aria-label="Dataset statistics" className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <div className="grid grid-cols-2 gap-4 rounded-3xl border border-slate-200 bg-slate-900 p-6 text-white shadow-sm sm:p-8 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-900/90">
          <div>
            <p className="text-3xl font-extrabold tracking-tight sm:text-4xl">{stats.modelCount}</p>
            <p className="mt-1 text-xs font-medium text-slate-300 sm:text-sm">
              Car models ({stats.variantCount} variants)
            </p>
          </div>
          <div>
            <p className="text-3xl font-extrabold tracking-tight sm:text-4xl">{stats.brandCount}</p>
            <p className="mt-1 text-xs font-medium text-slate-300 sm:text-sm">
              Indian-market brands
            </p>
          </div>
          <div>
            <p className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              {stats.featureCount}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-300 sm:text-sm">
              Verified specs per car
            </p>
          </div>
          <div>
            <p className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {formatVerifiedDate(stats.lastVerifiedAt)}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-300 sm:text-sm">Last verified date</p>
          </div>
        </div>
      </section>
    </>
  );
}
