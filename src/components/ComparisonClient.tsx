"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Award, Check, Copy, ExternalLink, Plus, Scale, X } from "lucide-react";
import type { ComparisonMatrixResult } from "@/lib/compare";
import { withBasePath } from "@/lib/asset-path";
import { isOutdatedEntry } from "@/lib/data-freshness";
import { formatInrLakhs, formatVerifiedDate } from "@/lib/format";
import { getStaticComparisonByVariantSlugs } from "@/lib/static-catalog";
import { SEGMENT_LABELS } from "@/lib/types";
import { parseVariantSlugsSafe } from "@/lib/validation";

const IS_STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";

export interface VariantPickerOption {
  slug: string;
  label: string;
  segment: string;
  priceInr: number;
}

interface ComparisonClientProps {
  matrix: ComparisonMatrixResult | null;
  missingSlugs: string[];
  allVariants: VariantPickerOption[];
}

const PRESET_LINKS = [
  {
    title: "SUV Leaders: Creta vs Seltos vs Grand Vitara vs Elevate",
    variants:
      "hyundai-creta-sxo-turbo-dct,kia-seltos-gtx-plus-turbo-dct,maruti-grand-vitara-alpha-plus-hybrid,honda-elevate-zx-cvt",
  },
  {
    title: "Cross-Segment: Nexon (SUV) vs Dzire (Sedan) vs Ertiga (MUV)",
    variants:
      "tata-nexon-creative-plus-petrol-mt,maruti-dzire-zxi-plus-amt,maruti-ertiga-zxi-plus-at",
  },
  {
    title: "Mid-Size Sedans: Slavia vs Virtus vs Verna vs City Hybrid",
    variants:
      "skoda-slavia-prestige-1-5-dsg,vw-virtus-gt-plus-1-5-dsg,hyundai-verna-sxo-turbo-dct,honda-city-ehev-zx-hybrid",
  },
  {
    title: "Family MPVs: Innova Hycross vs Carens vs Invicto vs Triber",
    variants:
      "toyota-innova-hycross-zxo-hybrid,kia-carens-luxury-plus-diesel-at,maruti-invicto-alpha-plus-hybrid,renault-triber-rxz-amt",
  },
];

export function ComparisonClient({
  matrix: initialMatrix,
  missingSlugs: initialMissingSlugs,
  allVariants,
}: ComparisonClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selectedToAdd, setSelectedToAdd] = useState("");
  const [builderSelection, setBuilderSelection] = useState<string[]>([]);
  const [serverFetchResult, setServerFetchResult] = useState<{
    variantsKey: string;
    matrix: ComparisonMatrixResult | null;
    missingSlugs: string[];
  } | null>(null);

  const rawVariantsParam = searchParams.get("variants");
  const parsedSlugs = useMemo(
    () => parseVariantSlugsSafe(rawVariantsParam ?? undefined),
    [rawVariantsParam]
  );
  const variantsKey = parsedSlugs.join(",");

  const optimisticStatic = useMemo(() => {
    if (initialMatrix && !rawVariantsParam) {
      return { matrix: initialMatrix, missingSlugs: initialMissingSlugs };
    }
    if (parsedSlugs.length < 2) {
      return { matrix: null, missingSlugs: parsedSlugs };
    }
    return getStaticComparisonByVariantSlugs(parsedSlugs);
  }, [initialMatrix, initialMissingSlugs, rawVariantsParam, parsedSlugs]);

  useEffect(() => {
    if (IS_STATIC_EXPORT || parsedSlugs.length < 2) return;
    let cancelled = false;
    fetch(`/api/compare?variants=${encodeURIComponent(variantsKey)}`, { cache: "no-store" })
      .then(async (res) => {
        if (cancelled) return;
        const body = (await res.json()) as {
          matrix?: ComparisonMatrixResult;
          missingSlugs?: string[];
        };
        if (res.ok && body.matrix) {
          setServerFetchResult({
            variantsKey,
            matrix: body.matrix,
            missingSlugs: body.missingSlugs ?? [],
          });
        } else {
          setServerFetchResult({
            variantsKey,
            matrix: null,
            missingSlugs: body.missingSlugs ?? parsedSlugs,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setServerFetchResult({
            variantsKey,
            matrix: null,
            missingSlugs: parsedSlugs,
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [parsedSlugs, variantsKey]);

  const waitingForServer =
    !IS_STATIC_EXPORT &&
    parsedSlugs.length >= 2 &&
    optimisticStatic.missingSlugs.length > 0 &&
    serverFetchResult?.variantsKey !== variantsKey;

  const { matrix, missingSlugs } =
    !IS_STATIC_EXPORT && serverFetchResult?.variantsKey === variantsKey
      ? { matrix: serverFetchResult.matrix, missingSlugs: serverFetchResult.missingSlugs }
      : optimisticStatic;

  useEffect(() => {
    if (matrix && matrix.variants.length >= 2) {
      const names = matrix.variants.map((v) => `${v.brandName} ${v.modelName}`).join(" vs ");
      document.title = `Compare ${names} | CarCompare India`;
    } else {
      document.title = "Compare Cars Side by Side | CarCompare India";
    }
  }, [matrix]);

  const activeSlugs = matrix ? matrix.variants.map((v) => v.slug) : [];
  const availableToAdd = allVariants.filter((v) => !activeSlugs.includes(v.slug));

  const navigateWithSlugs = (slugs: string[]) => {
    router.push(`/compare?variants=${encodeURIComponent(slugs.join(","))}`);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  if (waitingForServer) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-slate-600 dark:text-slate-400">
        Loading side-by-side comparison...
      </div>
    );
  }

  if (!matrix || matrix.variants.length < 2) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 text-blue-700 dark:text-blue-400">
            <Scale className="h-6 w-6" aria-hidden="true" />
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Side-by-Side Car Comparison
            </h1>
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Select 2 to 4 variants (within or across SUV, MUV, and Sedan segments) to compare all 31
            specifications with automatic best-value highlighting.
          </p>

          {missingSlugs.length > 0 && (
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
              Unknown variant slug(s) ignored: {missingSlugs.join(", ")}
            </p>
          )}

          {/* Quick Builder */}
          <div className="mt-6 space-y-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/70">
            <label
              htmlFor="builder-variant-select"
              className="block text-sm font-bold text-slate-900 dark:text-white"
            >
              Pick cars directly ({builderSelection.length}/4 selected)
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                id="builder-variant-select"
                value={selectedToAdd}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val && !builderSelection.includes(val) && builderSelection.length < 4) {
                    setBuilderSelection([...builderSelection, val]);
                  }
                  setSelectedToAdd("");
                }}
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="">Choose a variant to add...</option>
                {allVariants
                  .filter((v) => !builderSelection.includes(v.slug))
                  .map((v) => (
                    <option key={v.slug} value={v.slug}>
                      [{v.segment}] {v.label} — {formatInrLakhs(v.priceInr)}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                disabled={builderSelection.length < 2}
                onClick={() => navigateWithSlugs(builderSelection)}
                className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 dark:disabled:bg-slate-700 dark:disabled:text-slate-400"
              >
                Compare Now ({builderSelection.length})
              </button>
            </div>

            {builderSelection.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {builderSelection.map((slug) => {
                  const opt = allVariants.find((v) => v.slug === slug);
                  return (
                    <span
                      key={slug}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      {opt?.label ?? slug}
                      <button
                        type="button"
                        onClick={() =>
                          setBuilderSelection(builderSelection.filter((s) => s !== slug))
                        }
                        aria-label={`Remove ${opt?.label ?? slug}`}
                        className="text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-6">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
              Popular Pre-Built Comparisons
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {PRESET_LINKS.map((preset) => (
                <Link
                  key={preset.variants}
                  href={`/compare?variants=${encodeURIComponent(preset.variants)}`}
                  className="rounded-xl border border-slate-200 p-4 text-sm font-semibold text-slate-900 transition hover:border-blue-400 hover:bg-blue-50/40 dark:border-slate-700 dark:text-white dark:hover:border-blue-600 dark:hover:bg-blue-950/30"
                >
                  {preset.title} →
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <Link
              href="/browse"
              className="text-sm font-semibold text-blue-700 hover:underline dark:text-blue-400"
            >
              ← Browse all {allVariants.length} variants in the catalog
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isCrossSegment = new Set(matrix.variants.map((v) => v.segment)).size > 1;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl dark:text-white">
              Comparing {matrix.variants.length} Cars
            </h1>
            {isCrossSegment && (
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
                Cross-Segment
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm dark:text-slate-400">
            {matrix.totalAttributes} comparable specs • {matrix.differingAttributes} differences •
            Best values highlighted in green
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={differencesOnly}
              onChange={(e) => setDifferencesOnly(e.target.checked)}
              className="h-4 w-4 rounded accent-blue-700"
            />
            <span>Differences only</span>
          </label>

          <button
            type="button"
            onClick={handleCopyLink}
            data-testid="copy-share-link-btn"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Link Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy Shareable Link</span>
              </>
            )}
          </button>

          {matrix.variants.length < 4 && availableToAdd.length > 0 && (
            <div className="flex items-center gap-1.5">
              <label htmlFor="add-variant-compare" className="sr-only">
                Add another variant to compare
              </label>
              <select
                id="add-variant-compare"
                value={selectedToAdd}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val) {
                    navigateWithSlugs([...activeSlugs, val]);
                  }
                  setSelectedToAdd("");
                }}
                className="max-w-[200px] rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="">+ Add car ({matrix.variants.length}/4)</option>
                {availableToAdd.map((v) => (
                  <option key={v.slug} value={v.slug}>
                    [{v.segment}] {v.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Spec-Section Chips */}
      <nav
        aria-label="Specification groups"
        className="sticky top-[61px] z-30 -mx-4 flex flex-wrap gap-2 border-y border-slate-200/80 bg-slate-50/95 px-4 py-2.5 backdrop-blur-md sm:mx-0 sm:rounded-xl sm:border dark:border-slate-800/80 dark:bg-slate-950/95"
      >
        {matrix.groups.map((grp) => (
          <a
            key={grp.group}
            href={`#group-${grp.group}`}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-blue-400"
          >
            {grp.label}
          </a>
        ))}
      </nav>

      {/* Comparison Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800">
              <th
                scope="col"
                className="sticky left-0 z-20 w-44 min-w-[170px] bg-slate-50 p-4 align-bottom text-xs font-bold uppercase tracking-wider text-slate-600 sm:w-56 dark:bg-slate-950 dark:text-slate-400"
              >
                Specification
              </th>
              {matrix.variants.map((variant) => (
                <th
                  key={variant.slug}
                  scope="col"
                  data-testid={`compare-col-${variant.slug}`}
                  className="min-w-[190px] p-4 align-top"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {SEGMENT_LABELS[variant.segment]}
                      </span>
                      {matrix.variants.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            navigateWithSlugs(activeSlugs.filter((s) => s !== variant.slug))
                          }
                          aria-label={`Remove ${variant.brandName} ${variant.modelName} from comparison`}
                          className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <Link
                      href={`/cars/${variant.modelSlug}`}
                      className="block overflow-hidden rounded-xl bg-slate-950"
                    >
                      <Image
                        src={withBasePath(variant.imageUrl)}
                        alt={`${variant.brandName} ${variant.modelName}`}
                        width={640}
                        height={400}
                        className="aspect-[16/10] w-full object-cover"
                      />
                    </Link>

                    <div>
                      <Link
                        href={`/cars/${variant.modelSlug}`}
                        className="text-base font-extrabold text-slate-900 hover:text-blue-700 dark:text-white dark:hover:text-blue-400"
                      >
                        {variant.brandName} {variant.modelName}
                      </Link>
                      <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        {variant.name}
                      </p>
                      <p className="mt-1 text-sm font-extrabold text-blue-700 dark:text-blue-400">
                        {formatInrLakhs(variant.exShowroomInr)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <a
                        href={variant.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline dark:text-blue-400"
                      >
                        <span>Official source</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                      <span>• Verified {formatVerifiedDate(variant.lastVerifiedAt)}</span>
                      {isOutdatedEntry(variant.lastVerifiedAt) ? (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                          May be outdated
                        </span>
                      ) : null}
                      {variant.isCommunitySubmitted ? (
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                          Community verified
                        </span>
                      ) : null}
                    </div>
                  </div>
                </th>
              ))}
              {matrix.variants.length < 4 && (
                <th scope="col" className="hidden min-w-[140px] p-4 align-middle lg:table-cell">
                  <Link
                    href="/browse"
                    className="flex h-36 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 text-xs font-semibold text-slate-600 transition hover:border-blue-500 hover:text-blue-700 dark:border-slate-700 dark:text-slate-400 dark:hover:border-blue-500 dark:hover:text-blue-400"
                  >
                    <Plus className="h-5 w-5" aria-hidden="true" />
                    <span>Add Car</span>
                  </Link>
                </th>
              )}
            </tr>
          </thead>

          <tbody>
            {matrix.groups.map((grp) => {
              const visibleRows = differencesOnly
                ? grp.rows.filter((r) => r.hasDifferences)
                : grp.rows;
              if (visibleRows.length === 0) return null;

              return (
                <FragmentGroup
                  key={grp.group}
                  groupKey={grp.group}
                  label={grp.label}
                  colSpan={matrix.variants.length + 1 + (matrix.variants.length < 4 ? 1 : 0)}
                  rows={visibleRows}
                  hasExtraCol={matrix.variants.length < 4}
                />
              );
            })}
          </tbody>
        </table>
      </div>

      <div
        role="note"
        className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950 sm:text-sm dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
      >
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Prices and specs are indicative; verify with the dealer.</span>
      </div>
    </div>
  );
}

function FragmentGroup({
  groupKey,
  label,
  colSpan,
  rows,
  hasExtraCol,
}: {
  groupKey: string;
  label: string;
  colSpan: number;
  rows: ComparisonMatrixResult["groups"][number]["rows"];
  hasExtraCol: boolean;
}) {
  return (
    <>
      <tr id={`group-${groupKey}`} className="scroll-mt-32 bg-slate-100 dark:bg-slate-800/90">
        <th
          colSpan={colSpan}
          scope="colgroup"
          className="px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200"
        >
          {label}
        </th>
      </tr>
      {rows.map((row) => (
        <tr
          key={row.feature.key}
          data-testid={`compare-row-${row.feature.key}`}
          className="border-b border-slate-100 last:border-b-0 dark:border-slate-800"
        >
          <th
            scope="row"
            className="sticky left-0 z-10 bg-white px-4 py-3 font-semibold text-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <span>{row.feature.label}</span>
          </th>
          {row.cells.map((cell) => {
            const isUnavailable = cell.displayValue === "Not available";
            return (
              <td
                key={cell.variantSlug}
                data-winner={cell.isWinner ? "true" : "false"}
                className={`px-4 py-3 align-middle ${
                  cell.isWinner
                    ? "bg-emerald-50/90 font-bold text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200"
                    : "text-slate-700 dark:text-slate-300"
                }`}
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={isUnavailable ? "italic text-slate-400 dark:text-slate-500" : ""}
                  >
                    {cell.displayValue}
                  </span>
                  {cell.isWinner && row.winnerReason && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white dark:bg-emerald-600">
                      <Award className="h-3 w-3" aria-hidden="true" />
                      {row.winnerReason}
                    </span>
                  )}
                </div>
              </td>
            );
          })}
          {hasExtraCol && <td className="hidden lg:table-cell" />}
        </tr>
      ))}
    </>
  );
}
