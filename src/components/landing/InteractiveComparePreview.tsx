"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Award, ExternalLink, Plus, X } from "lucide-react";
import type { ComparisonMatrixResult } from "@/lib/compare";
import { formatInrLakhs, formatVerifiedDate } from "@/lib/format";
import { getStaticComparisonByVariantSlugs } from "@/lib/static-catalog";
import { FEATURE_GROUP_LABELS, type FeatureGroup, type Segment } from "@/lib/types";

const IS_STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";

export interface PreviewVariantOption {
  slug: string;
  label: string;
  segment: Segment;
  priceInr: number;
}

interface InteractiveComparePreviewProps {
  initialMatrix: ComparisonMatrixResult;
  allVariants: PreviewVariantOption[];
}

export function InteractiveComparePreview({
  initialMatrix,
  allVariants,
}: InteractiveComparePreviewProps) {
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(
    initialMatrix.variants.map((v) => v.slug)
  );
  const [serverMatrix, setServerMatrix] = useState<ComparisonMatrixResult>(initialMatrix);
  const [activeGroup, setActiveGroup] = useState<FeatureGroup>("PRICING");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const isFirstRender = useRef(true);

  const staticMatrix = useMemo(() => {
    if (!IS_STATIC_EXPORT || selectedSlugs.length < 2) return null;
    return getStaticComparisonByVariantSlugs(selectedSlugs).matrix;
  }, [selectedSlugs]);

  const matrix = staticMatrix ?? serverMatrix;

  useEffect(() => {
    if (IS_STATIC_EXPORT) return;
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (selectedSlugs.length < 2) return;

    const controller = new AbortController();
    const load = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(
          `/api/compare?variants=${encodeURIComponent(selectedSlugs.join(","))}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { matrix: ComparisonMatrixResult };
        setServerMatrix(data.matrix);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setErrorMsg("Could not refresh preview. Please try another combination.");
        }
      } finally {
        setLoading(false);
      }
    };
    load();

    return () => controller.abort();
  }, [selectedSlugs]);

  const handleSlotChange = (index: number, nextSlug: string) => {
    if (!nextSlug) return;
    if (selectedSlugs.includes(nextSlug)) return;
    setSelectedSlugs((prev) => {
      const updated = [...prev];
      updated[index] = nextSlug;
      return updated;
    });
  };

  const handleAddCar = () => {
    if (selectedSlugs.length >= 4) return;
    const candidate = allVariants.find((v) => !selectedSlugs.includes(v.slug));
    if (candidate) {
      setSelectedSlugs((prev) => [...prev, candidate.slug]);
    }
  };

  const handleRemoveSlot = (index: number) => {
    if (selectedSlugs.length <= 2) return;
    setSelectedSlugs((prev) => prev.filter((_, idx) => idx !== index));
  };

  const activeSection = matrix.groups.find((g) => g.group === activeGroup) ?? matrix.groups[0];
  const fullCompareUrl = `/compare?variants=${encodeURIComponent(selectedSlugs.join(","))}`;

  return (
    <section id="try-comparison" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-700 dark:text-blue-400">
          Interactive preview
        </p>
        <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          Try the comparison right here
        </h2>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
          Pick 2 to 4 real cars from the catalog, switch spec sections, and see best-value
          highlights update live.
        </p>
      </div>

      <div className="mt-10 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        {/* Variant Dropdown Pickers */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {selectedSlugs.map((slug, idx) => (
            <div
              key={`${idx}-${slug}`}
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor={`preview-car-${idx}`}
                  className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                >
                  Car {idx + 1}
                </label>
                {selectedSlugs.length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveSlot(idx)}
                    aria-label={`Remove Car ${idx + 1}`}
                    className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
              <select
                id={`preview-car-${idx}`}
                value={slug}
                onChange={(e) => handleSlotChange(idx, e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {allVariants.map((opt) => {
                  const usedElsewhere = selectedSlugs.includes(opt.slug) && opt.slug !== slug;
                  return (
                    <option key={opt.slug} value={opt.slug} disabled={usedElsewhere}>
                      [{opt.segment}] {opt.label} ({formatInrLakhs(opt.priceInr)})
                    </option>
                  );
                })}
              </select>
            </div>
          ))}

          {selectedSlugs.length < 4 && (
            <button
              type="button"
              onClick={handleAddCar}
              className="flex min-h-[78px] items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/40 px-4 py-3 text-xs font-bold text-slate-600 transition hover:border-blue-500 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-950/30 dark:text-slate-400 dark:hover:border-blue-500 dark:hover:text-blue-400"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Car {selectedSlugs.length + 1}</span>
            </button>
          )}
        </div>

        {/* Spec Section Toggle Chips */}
        <div
          role="tablist"
          aria-label="Specification section preview"
          className="mt-5 flex flex-wrap gap-2 border-b border-slate-200 pb-4 dark:border-slate-800"
        >
          {matrix.groups.map((grp) => {
            const active = activeSection?.group === grp.group;
            return (
              <button
                key={grp.group}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveGroup(grp.group)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-blue-700 text-white shadow-xs dark:bg-blue-600"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {FEATURE_GROUP_LABELS[grp.group]}
              </button>
            );
          })}
        </div>

        {errorMsg && (
          <p role="alert" className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">
            {errorMsg}
          </p>
        )}

        {/* Live Spec Table */}
        <div className={`mt-4 overflow-x-auto transition-opacity ${loading ? "opacity-60" : ""}`}>
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="w-44 px-3 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {activeSection?.label ?? "Specification"}
                </th>
                {matrix.variants.map((v) => (
                  <th key={v.slug} className="px-3 py-3 align-top">
                    <Link
                      href={`/cars/${v.modelSlug}`}
                      className="text-sm font-bold text-slate-900 hover:text-blue-700 dark:text-white dark:hover:text-blue-400"
                    >
                      {v.brandName} {v.modelName}
                    </Link>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {v.name}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <a
                        href={v.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 text-blue-700 hover:underline dark:text-blue-400"
                      >
                        Official source
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                      <span>· Verified {formatVerifiedDate(v.lastVerifiedAt)}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(activeSection?.rows ?? []).map((row) => (
                <tr key={row.feature.key}>
                  <th
                    scope="row"
                    className="px-3 py-3 text-xs font-semibold text-slate-700 sm:text-sm dark:text-slate-300"
                  >
                    {row.feature.label}
                  </th>
                  {row.cells.map((cell) => (
                    <td
                      key={cell.variantSlug}
                      className={`px-3 py-3 text-xs sm:text-sm ${
                        cell.isWinner
                          ? "bg-emerald-50/90 font-bold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                          : "text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={
                            cell.displayValue === "Not available"
                              ? "italic text-slate-400 dark:text-slate-500"
                              : ""
                          }
                        >
                          {cell.displayValue}
                        </span>
                        {cell.isWinner && row.winnerReason && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-700 px-2 py-0.5 text-[10px] font-bold uppercase text-white dark:bg-emerald-600">
                            <Award className="h-2.5 w-2.5" aria-hidden="true" />
                            {row.winnerReason}
                          </span>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-4 sm:flex-row dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Showing {activeSection?.rows.length ?? 0} of {matrix.totalAttributes} attributes · Best
            value highlighted in green
          </p>
          <Link
            href={fullCompareUrl}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-800 sm:text-sm dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <span>Open full comparison</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
