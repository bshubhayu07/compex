"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { withBasePath } from "@/lib/asset-path";
import type { LandingPageUseCaseItem } from "@/lib/car-queries";
import { formatInrLakhs } from "@/lib/format";
import { FUEL_TYPE_LABELS, SEGMENT_LABELS } from "@/lib/types";

interface UseCaseTabsProps {
  useCases: {
    firstTime: LandingPageUseCaseItem[];
    familySuv: LandingPageUseCaseItem[];
    hybridSavings: LandingPageUseCaseItem[];
    underTenLakh: LandingPageUseCaseItem[];
  };
}

type UseCaseKey = keyof UseCaseTabsProps["useCases"];

const TAB_CONFIG: Array<{
  key: UseCaseKey;
  label: string;
  headline: string;
  description: string;
}> = [
  {
    key: "firstTime",
    label: "First-time buyer",
    headline: "Easy-to-drive, safe, and dependable starters",
    description:
      "Compare popular compact sedans and sub-4m SUVs with strong safety credentials, low running costs, and straightforward city ergonomics.",
  },
  {
    key: "familySuv",
    label: "Family SUV",
    headline: "Space, ADAS safety, and highway confidence",
    description:
      "Evaluate India's top mid-size and 3-row family SUVs across cabin width, boot capacity, Level 2 ADAS, and turbo-petrol or diesel automatics.",
  },
  {
    key: "hybridSavings",
    label: "Hybrid and fuel savings",
    headline: "Maximum km/l with self-charging strong hybrids",
    description:
      "See how strong-hybrid SUVs, MPVs, and sedans stretch every litre of fuel across city and highway commutes.",
  },
  {
    key: "underTenLakh",
    label: "Budget under ₹10 lakh",
    headline: "High value under ₹10 lakh ex-showroom",
    description:
      "Compare sub-₹10L ex-showroom sedans, compact SUVs, and even a modular 7-seater MPV side by side.",
  },
];

export function UseCaseTabs({ useCases }: UseCaseTabsProps) {
  const [activeKey, setActiveKey] = useState<UseCaseKey>("firstTime");

  const activeConfig = TAB_CONFIG.find((t) => t.key === activeKey) ?? TAB_CONFIG[0];
  const items = useCases[activeKey];
  const compareHref = `/compare?variants=${encodeURIComponent(items.map((i) => i.slug).join(","))}`;

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setActiveKey(TAB_CONFIG[(idx + 1) % TAB_CONFIG.length].key);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setActiveKey(TAB_CONFIG[(idx - 1 + TAB_CONFIG.length) % TAB_CONFIG.length].key);
    }
  };

  return (
    <section className="border-y border-slate-200/80 bg-slate-50/70 py-16 dark:border-slate-800/80 dark:bg-slate-900/40 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-blue-700 dark:text-blue-400">
            Curated matchups
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Start from a real buyer scenario
          </h2>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Buyer use cases"
          className="mt-8 flex flex-wrap justify-center gap-2"
        >
          {TAB_CONFIG.map((tab, idx) => {
            const active = tab.key === activeKey;
            return (
              <button
                key={tab.key}
                id={`tab-${tab.key}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`panel-${tab.key}`}
                onClick={() => setActiveKey(tab.key)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  active
                    ? "bg-blue-700 text-white shadow-sm dark:bg-blue-600"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Active Panel */}
        <div
          id={`panel-${activeConfig.key}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeConfig.key}`}
          className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end dark:border-slate-800">
            <div className="max-w-2xl">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                {activeConfig.headline}
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {activeConfig.description}
              </p>
            </div>
            <Link
              href={compareHref}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <span>Compare these {items.length} cars</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((item) => (
              <div
                key={item.slug}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div>
                  <div className="mb-3 overflow-hidden rounded-xl bg-slate-950">
                    <Image
                      src={withBasePath(item.imageUrl)}
                      alt={`${item.brandName} ${item.modelName}`}
                      width={640}
                      height={400}
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-white px-2 py-0.5 text-[11px] font-bold uppercase text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                      {SEGMENT_LABELS[item.segment]}
                    </span>
                    {item.safetyStars !== null && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.safetyStars}★ NCAP
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                    {item.brandName} {item.modelName}
                  </p>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {item.variantName}
                  </p>
                </div>

                <div className="mt-4 space-y-1 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Ex-showroom</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {formatInrLakhs(item.exShowroomInr)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">{FUEL_TYPE_LABELS[item.fuelType]}</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {item.mileageDisplay}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
