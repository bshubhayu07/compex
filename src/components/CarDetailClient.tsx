"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarCheck,
  Check,
  ExternalLink,
  Plus,
  Scale,
} from "lucide-react";
import { useCompareTray } from "@/components/CompareProvider";
import { IMAGE_CREDITS_BY_MODEL_SLUG } from "@/data/image-credits";
import { withBasePath } from "@/lib/asset-path";
import { isOutdatedEntry } from "@/lib/data-freshness";
import { formatInrFull, formatInrLakhs, formatVerifiedDate } from "@/lib/format";
import {
  FEATURE_GROUPS,
  FEATURE_GROUP_LABELS,
  FUEL_TYPE_LABELS,
  SEGMENT_LABELS,
  TRANSMISSION_LABELS,
  type FeatureDefinition,
  type FuelType,
  type Segment,
  type TransmissionType,
} from "@/lib/types";

interface VariantDetail {
  id: string;
  slug: string;
  name: string;
  exShowroomInr: number;
  onRoadDelhiInr: number;
  fuelType: FuelType;
  transmission: TransmissionType;
  mileageNumeric: number | null;
  safetyStars: number | null;
  isFlagship: boolean;
  sourceUrl: string;
  lastVerifiedAt: string;
  isCommunitySubmitted?: boolean;
  verifiedByLabel?: string | null;
  valuesByFeatureKey: Record<
    string,
    {
      displayValue: string;
      numericValue: number | null;
      booleanValue: boolean | null;
    }
  >;
}

interface CarDetailProps {
  car: {
    id: string;
    slug: string;
    name: string;
    segment: Segment;
    bodyStyle: string;
    imageUrl: string;
    summary: string;
    sourceUrl: string;
    lastVerifiedAt: string;
    isCommunitySubmitted?: boolean;
    verifiedByLabel?: string | null;
    brand: {
      id: string;
      name: string;
      slug: string;
      country: string;
      websiteUrl: string;
    };
    features: Array<{
      key: string;
      label: string;
      group: FeatureDefinition["group"];
      unit: string | null;
      dataType: FeatureDefinition["dataType"];
      betterDirection: FeatureDefinition["betterDirection"];
      displayOrder: number;
      description: string | null;
    }>;
    variants: VariantDetail[];
  };
}

export function CarDetailClient({ car }: CarDetailProps) {
  const defaultVariant = car.variants.find((v) => v.isFlagship) ?? car.variants[0];
  const [selectedSlug, setSelectedSlug] = useState(defaultVariant?.slug ?? "");
  const { items, isSelected, addOrToggleItem } = useCompareTray();

  const activeVariant = car.variants.find((v) => v.slug === selectedSlug) ?? defaultVariant;
  const imageCredit = IMAGE_CREDITS_BY_MODEL_SLUG[car.slug];

  if (!activeVariant) return null;

  const selected = isSelected(activeVariant.slug);

  const handleToggleCompare = () => {
    addOrToggleItem({
      slug: activeVariant.slug,
      modelSlug: car.slug,
      modelName: car.name,
      brandName: car.brand.name,
      variantName: activeVariant.name,
      segment: car.segment,
      exShowroomInr: activeVariant.exShowroomInr,
      fuelType: activeVariant.fuelType,
      imageUrl: car.imageUrl,
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex items-center justify-between gap-4">
        <Link
          href={`/browse?segment=${car.segment}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline dark:text-blue-400"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to {SEGMENT_LABELS[car.segment]}s</span>
        </Link>

        {items.length >= 2 && (
          <Link
            href={`/compare?variants=${encodeURIComponent(items.map((i) => i.slug).join(","))}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800"
          >
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open Comparison ({items.length})</span>
          </Link>
        )}
      </div>

      {/* Overview Card */}
      <section className="grid grid-cols-1 gap-6 overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:grid-cols-12 lg:p-7 dark:border-slate-800 dark:bg-slate-900">
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-2xl bg-slate-950">
            <Image
              src={withBasePath(car.imageUrl)}
              alt={`${car.brand.name} ${car.name} ${car.bodyStyle}`}
              width={640}
              height={400}
              priority
              className="aspect-[16/10] w-full object-cover"
            />
          </div>
          {imageCredit && (
            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              Photo:{" "}
              {imageCredit.sourceUrl ? (
                <a
                  href={imageCredit.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-blue-700 dark:hover:text-blue-400"
                >
                  {imageCredit.author} ({imageCredit.license})
                </a>
              ) : (
                <span>{imageCredit.attribution}</span>
              )}{" "}
              ·{" "}
              <Link
                href="/credits"
                className="underline hover:text-blue-700 dark:hover:text-blue-400"
              >
                All credits
              </Link>
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                data-testid="car-last-verified-badge"
              >
                <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Last verified: {formatVerifiedDate(activeVariant.lastVerifiedAt)}
              </span>
              {isOutdatedEntry(activeVariant.lastVerifiedAt) ? (
                <span
                  className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300"
                  data-testid="car-outdated-badge"
                >
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  May be outdated (&gt;90 days)
                </span>
              ) : null}
            </div>
            <a
              href={activeVariant.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline dark:text-blue-400"
            >
              <span>Official {car.brand.name} Page</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-5 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-200">
                {SEGMENT_LABELS[car.segment]}
              </span>
              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {car.bodyStyle}
              </span>
              {(activeVariant.isCommunitySubmitted || car.isCommunitySubmitted) && (
                <span
                  className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                  data-testid="community-verified-badge"
                >
                  {activeVariant.verifiedByLabel ??
                    car.verifiedByLabel ??
                    "community-submitted, verified by admin"}
                </span>
              )}
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
              {car.brand.name} {car.name}
            </h1>
            <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-300">
              {car.summary}
            </p>
          </div>

          {/* Variant Selector */}
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
              Select Variant ({car.variants.length})
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {car.variants.map((variant) => {
                const isActive = variant.slug === activeVariant.slug;
                return (
                  <button
                    key={variant.slug}
                    type="button"
                    onClick={() => setSelectedSlug(variant.slug)}
                    className={`rounded-xl border p-3 text-left transition ${
                      isActive
                        ? "border-blue-700 bg-blue-50/70 ring-1 ring-blue-700 dark:border-blue-500 dark:bg-blue-950/40"
                        : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {variant.name}
                      </span>
                      <span className="text-xs font-extrabold text-blue-700 dark:text-blue-400">
                        {formatInrLakhs(variant.exShowroomInr)}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                      {FUEL_TYPE_LABELS[variant.fuelType]} •{" "}
                      {TRANSMISSION_LABELS[variant.transmission]}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:bg-slate-800/80">
            <div>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                {activeVariant.name} — Ex-Showroom / Approx. On-Road Delhi
              </p>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">
                {formatInrFull(activeVariant.exShowroomInr)}{" "}
                <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                  ({formatInrFull(activeVariant.onRoadDelhiInr)} on-road*)
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={handleToggleCompare}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-5 py-3 text-sm font-bold transition ${
                selected
                  ? "border border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200"
                  : "bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              }`}
            >
              {selected ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Added to Compare</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add to Compare</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      <div
        role="note"
        className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950 sm:text-sm dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
      >
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Prices and specs are indicative; verify with the dealer.</span>
      </div>

      {/* Grouped Feature Specs */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {FEATURE_GROUPS.map((group) => {
          const groupFeatures = car.features.filter((f) => f.group === group);
          if (groupFeatures.length === 0) return null;

          return (
            <div
              key={group}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/80">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                  {FEATURE_GROUP_LABELS[group]}
                </h2>
              </div>
              <dl className="divide-y divide-slate-100 dark:divide-slate-800">
                {groupFeatures.map((feat) => {
                  const val =
                    activeVariant.valuesByFeatureKey[feat.key]?.displayValue ?? "Not available";
                  const isMissing = val === "Not available";
                  return (
                    <div
                      key={feat.key}
                      className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm"
                    >
                      <dt className="font-medium text-slate-600 dark:text-slate-400">
                        {feat.label}
                      </dt>
                      <dd
                        className={`text-right font-semibold ${
                          isMissing
                            ? "italic text-slate-400 dark:text-slate-500"
                            : "text-slate-900 dark:text-white"
                        }`}
                      >
                        {val}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          );
        })}
      </section>
    </div>
  );
}
