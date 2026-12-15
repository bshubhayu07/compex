"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RotateCcw, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { CarCard } from "@/components/CarCard";
import { withBasePath } from "@/lib/asset-path";
import type { CatalogFilterMetadata, CatalogItem } from "@/lib/car-queries";
import { formatInrLakhs } from "@/lib/format";
import { listStaticCatalogCars } from "@/lib/static-catalog";
import {
  FUEL_TYPES,
  FUEL_TYPE_LABELS,
  SEGMENTS,
  SEGMENT_LABELS,
  type FuelType,
  type Segment,
} from "@/lib/types";
import { carQuerySchema, type SortOption } from "@/lib/validation";

const IS_STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";

interface CarCatalogClientProps {
  initialItems: CatalogItem[];
  metadata: CatalogFilterMetadata;
  initialFilters: {
    segment?: Segment;
    brand?: string;
    fuelType?: FuelType;
    minPrice?: number;
    maxPrice?: number;
    q?: string;
    sort: SortOption;
    view: "models" | "variants";
  };
}

const QUICK_COMPARISONS = [
  {
    label: "Compact SUV Showdown: Nexon vs Brezza vs XUV 3XO",
    href: "/compare?variants=tata-nexon-creative-plus-petrol-mt,maruti-brezza-zxi-plus-at,mahindra-xuv-3xo-ax7l-tgdi-at",
  },
  {
    label: "Cross-Segment Battle: Creta (SUV) vs Verna (Sedan) vs Carens (MUV)",
    href: "/compare?variants=hyundai-creta-sxo-turbo-dct,hyundai-verna-sxo-turbo-dct,kia-carens-luxury-plus-turbo-dct",
  },
  {
    label: "Family MPVs: Ertiga vs Innova Hycross vs Triber",
    href: "/compare?variants=maruti-ertiga-zxi-plus-at,toyota-innova-hycross-zxo-hybrid,renault-triber-rxz-amt",
  },
];

export function CarCatalogClient({
  initialItems,
  metadata,
  initialFilters,
}: CarCatalogClientProps) {
  const searchParams = useSearchParams();
  const minBoundLakhs = Math.floor(metadata.minPriceInr / 100_000);
  const maxBoundLakhs = Math.ceil(metadata.maxPriceInr / 100_000);

  const urlParsed = (() => {
    const raw: Record<string, string> = {};
    for (const key of [
      "segment",
      "brand",
      "fuelType",
      "minPrice",
      "maxPrice",
      "q",
      "sort",
      "view",
    ]) {
      const val = searchParams.get(key);
      if (val !== null) raw[key] = val;
    }
    const parsed = carQuerySchema.safeParse(raw);
    return parsed.success ? parsed.data : initialFilters;
  })();

  const hasUrlOverrides =
    urlParsed.segment !== initialFilters.segment ||
    urlParsed.brand !== initialFilters.brand ||
    urlParsed.fuelType !== initialFilters.fuelType ||
    urlParsed.minPrice !== initialFilters.minPrice ||
    urlParsed.maxPrice !== initialFilters.maxPrice ||
    urlParsed.q !== initialFilters.q ||
    urlParsed.sort !== initialFilters.sort ||
    urlParsed.view !== initialFilters.view;

  const [serverItems, setServerItems] = useState<CatalogItem[]>(initialItems);
  const [segment, setSegment] = useState<Segment | "">(urlParsed.segment ?? "");
  const [brand, setBrand] = useState<string>(urlParsed.brand ?? "");
  const [fuelType, setFuelType] = useState<FuelType | "">(urlParsed.fuelType ?? "");
  const [minLakhs, setMinLakhs] = useState<number>(
    urlParsed.minPrice !== undefined ? Math.floor(urlParsed.minPrice / 100_000) : minBoundLakhs
  );
  const [maxLakhs, setMaxLakhs] = useState<number>(
    urlParsed.maxPrice !== undefined ? Math.ceil(urlParsed.maxPrice / 100_000) : maxBoundLakhs
  );
  const [query, setQuery] = useState<string>(urlParsed.q ?? "");
  const [sort, setSort] = useState<SortOption>(urlParsed.sort);
  const [view, setView] = useState<"models" | "variants">(urlParsed.view);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const staticItems = useMemo(() => {
    if (!IS_STATIC_EXPORT) return initialItems;
    return listStaticCatalogCars({
      segment: segment || undefined,
      brand: brand || undefined,
      fuelType: fuelType || undefined,
      minPrice: minLakhs > minBoundLakhs ? minLakhs * 100_000 : undefined,
      maxPrice: maxLakhs < maxBoundLakhs ? maxLakhs * 100_000 : undefined,
      q: query.trim() || undefined,
      sort,
      view,
    });
  }, [
    initialItems,
    segment,
    brand,
    fuelType,
    minLakhs,
    maxLakhs,
    query,
    sort,
    view,
    minBoundLakhs,
    maxBoundLakhs,
  ]);

  const items = IS_STATIC_EXPORT ? staticItems : serverItems;

  const isFirstRender = useRef(!hasUrlOverrides || IS_STATIC_EXPORT);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const sp = new URLSearchParams();
    if (segment) sp.set("segment", segment);
    if (brand) sp.set("brand", brand);
    if (fuelType) sp.set("fuelType", fuelType);
    if (minLakhs > minBoundLakhs) sp.set("minPrice", String(minLakhs * 100_000));
    if (maxLakhs < maxBoundLakhs) sp.set("maxPrice", String(maxLakhs * 100_000));
    if (query.trim()) sp.set("q", query.trim());
    if (sort !== "price_asc") sp.set("sort", sort);
    if (view !== "models") sp.set("view", view);
    const qs = sp.toString();
    const nextUrl = withBasePath(qs ? `/browse?${qs}` : "/browse");

    if (IS_STATIC_EXPORT) {
      window.history.replaceState(null, "", nextUrl);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const url = qs ? `/api/cars?${qs}` : "/api/cars";
        const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as { items: CatalogItem[] };
        setServerItems(data.items);
        window.history.replaceState(null, "", nextUrl);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setErrorMsg("Unable to refresh car list right now. Please try again.");
        }
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    segment,
    brand,
    fuelType,
    minLakhs,
    maxLakhs,
    query,
    sort,
    view,
    minBoundLakhs,
    maxBoundLakhs,
  ]);

  const resetFilters = () => {
    setSegment("");
    setBrand("");
    setFuelType("");
    setMinLakhs(minBoundLakhs);
    setMaxLakhs(maxBoundLakhs);
    setQuery("");
    setSort("price_asc");
    setView("models");
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Hero Section */}
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-6 text-white shadow-lg sm:p-8">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/20 px-3 py-1 text-xs font-semibold text-blue-200">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {metadata.totalModels} Models • {metadata.brands.length} Brands • Verified Specs
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
            Compare Indian Cars Side by Side — SUVs, MUVs &amp; Sedans
          </h1>
          <p className="text-sm text-slate-200 sm:text-base">
            Pick 2 to 4 cars across any segment or powertrain. Inspect 31 verified specifications
            with instant best-value highlighting and shareable comparison links.
          </p>
        </div>

        {/* Search + Quick Matchups */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="car-search-input" className="sr-only">
              Search cars by brand, model, or variant
            </label>
            <input
              id="car-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Nexon, Creta, Ertiga, Dzire, Hybrid, Skoda..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900/90 py-3 pl-10 pr-4 text-sm text-white placeholder:text-slate-400 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-400/40"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowMobileFilters((v) => !v)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>{showMobileFilters ? "Hide Filters" : "Filters & Budget"}</span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_COMPARISONS.map((preset) => (
            <Link
              key={preset.href}
              href={preset.href}
              className="rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-white/20"
            >
              {preset.label} →
            </Link>
          ))}
        </div>
      </section>

      {/* Segment Tabs */}
      <div
        role="tablist"
        aria-label="Filter by car segment"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={segment === ""}
          onClick={() => setSegment("")}
          data-testid="segment-tab-ALL"
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            segment === ""
              ? "bg-blue-700 text-white shadow-sm dark:bg-blue-600"
              : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          }`}
        >
          All Segments ({metadata.totalModels})
        </button>
        {SEGMENTS.map((seg) => (
          <button
            key={seg}
            type="button"
            role="tab"
            aria-selected={segment === seg}
            onClick={() => setSegment(seg)}
            data-testid={`segment-tab-${seg}`}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              segment === seg
                ? "bg-blue-700 text-white shadow-sm dark:bg-blue-600"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            {SEGMENT_LABELS[seg]} ({metadata.segmentCounts[seg]})
          </button>
        ))}
      </div>

      {/* Filters Panel */}
      <section
        aria-label="Catalog filters"
        className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 ${
          showMobileFilters ? "block" : "hidden lg:block"
        }`}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label
              htmlFor="filter-brand"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Brand
            </label>
            <select
              id="filter-brand"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">All Brands ({metadata.brands.length})</option>
              {metadata.brands.map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-fuel"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Fuel Type
            </label>
            <select
              id="filter-fuel"
              value={fuelType}
              onChange={(e) => setFuelType(e.target.value as FuelType | "")}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">All Fuel Types</option>
              {FUEL_TYPES.map((ft) => (
                <option key={ft} value={ft}>
                  {FUEL_TYPE_LABELS[ft]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-sort"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Sort By
            </label>
            <select
              id="filter-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="mileage_desc">Mileage: High to Low</option>
              <option value="safety_desc">Safety Rating: Highest</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
              Budget: {formatInrLakhs(minLakhs * 100_000)} – {formatInrLakhs(maxLakhs * 100_000)}
            </span>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="min-price-range"
                  className="w-8 text-[11px] font-medium text-slate-600 dark:text-slate-400"
                >
                  Min
                </label>
                <input
                  id="min-price-range"
                  type="range"
                  min={minBoundLakhs}
                  max={maxBoundLakhs}
                  value={minLakhs}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setMinLakhs(Math.min(next, maxLakhs));
                  }}
                  aria-label="Minimum ex-showroom price in Lakhs"
                  className="w-full accent-blue-700"
                />
              </div>
              <div className="flex items-center gap-2">
                <label
                  htmlFor="max-price-range"
                  className="w-8 text-[11px] font-medium text-slate-600 dark:text-slate-400"
                >
                  Max
                </label>
                <input
                  id="max-price-range"
                  type="range"
                  min={minBoundLakhs}
                  max={maxBoundLakhs}
                  value={maxLakhs}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setMaxLakhs(Math.max(next, minLakhs));
                  }}
                  aria-label="Maximum ex-showroom price in Lakhs"
                  className="w-full accent-blue-700"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-2">
            <div>
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                Granularity
              </span>
              <div className="inline-flex w-full rounded-xl border border-slate-300 p-0.5 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setView("models")}
                  className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    view === "models"
                      ? "bg-blue-700 text-white"
                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  Models
                </button>
                <button
                  type="button"
                  onClick={() => setView("variants")}
                  className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    view === "variants"
                      ? "bg-blue-700 text-white"
                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  All Variants
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          </div>
        </div>
      </section>

      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="font-medium text-slate-700 dark:text-slate-300" data-testid="results-count">
          Showing <span className="font-bold text-slate-900 dark:text-white">{items.length}</span>{" "}
          {view === "models" ? "models" : "variants"}
          {loading ? " (updating...)" : ""}
        </p>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
          <span>Tip: Select 2–4 cars from any segment to compare side by side.</span>
          {!IS_STATIC_EXPORT ? (
            <Link
              href={query.trim() ? `/submit?q=${encodeURIComponent(query.trim())}` : "/submit"}
              className="font-semibold text-blue-700 hover:underline dark:text-blue-400"
            >
              Can&apos;t find your car? Add it →
            </Link>
          ) : null}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      {/* Results Grid */}
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-base font-bold text-slate-900 dark:text-white">
            No cars match your current filters
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Try widening your budget range, clearing fuel/brand filters, or submit a missing car for
            review.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Reset All Filters
            </button>
            {!IS_STATIC_EXPORT ? (
              <Link
                href={query.trim() ? `/submit?q=${encodeURIComponent(query.trim())}` : "/submit"}
                className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                data-testid="missing-car-add-link"
              >
                Can&apos;t find your car? Add it
              </Link>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, idx) => (
            <CarCard
              key={item.variantId}
              item={item}
              showVariantBadge={view === "variants"}
              priority={idx < 3}
            />
          ))}
        </div>
      )}
    </div>
  );
}
