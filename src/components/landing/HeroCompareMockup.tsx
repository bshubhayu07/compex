import Image from "next/image";
import Link from "next/link";
import { Award, CheckCircle2, ExternalLink } from "lucide-react";
import type { ComparisonMatrixResult } from "@/lib/compare";
import { withBasePath } from "@/lib/asset-path";
import { formatInrLakhs, formatVerifiedDate } from "@/lib/format";

interface HeroCompareMockupProps {
  matrix: ComparisonMatrixResult;
}

const PREVIEW_ROW_KEYS = new Set([
  "ex_showroom_inr",
  "power_bhp",
  "mileage_or_range",
  "ncap_rating",
  "adas",
]);

export function HeroCompareMockup({ matrix }: HeroCompareMockupProps) {
  const previewRows = matrix.groups
    .flatMap((g) => g.rows)
    .filter((r) => PREVIEW_ROW_KEYS.has(r.feature.key));

  const shareHref = `/compare?variants=${encodeURIComponent(
    matrix.variants.map((v) => v.slug).join(",")
  )}`;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xl shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40">
      {/* Window Chrome */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400/90" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/90" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/90" aria-hidden="true" />
          <span className="ml-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
            Live Comparison Matrix
          </span>
        </div>
        <Link
          href={shareHref}
          className="text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
        >
          Open full 31-spec view →
        </Link>
      </div>

      {/* Matrix Preview */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[460px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800">
              <th className="w-32 bg-slate-50/70 px-3.5 py-3 font-semibold text-slate-500 dark:bg-slate-950/40 dark:text-slate-400">
                Attribute
              </th>
              {matrix.variants.map((v) => (
                <th key={v.slug} className="px-3.5 py-3 align-top">
                  <div className="space-y-1.5">
                    <Link
                      href={`/cars/${v.modelSlug}`}
                      className="block overflow-hidden rounded-xl bg-slate-950"
                    >
                      <Image
                        src={withBasePath(v.imageUrl)}
                        alt={`${v.brandName} ${v.modelName}`}
                        width={640}
                        height={400}
                        priority
                        className="aspect-[16/10] w-full object-cover"
                      />
                    </Link>
                    <Link
                      href={`/cars/${v.modelSlug}`}
                      className="block font-bold text-slate-900 hover:text-blue-700 dark:text-white dark:hover:text-blue-400"
                    >
                      {v.brandName} {v.modelName}
                    </Link>
                    <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {v.name}
                    </p>
                    <p className="font-bold text-blue-700 dark:text-blue-400">
                      {formatInrLakhs(v.exShowroomInr)}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      <a
                        href={v.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 text-blue-700 hover:underline dark:text-blue-400"
                      >
                        Official source
                        <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                      </a>
                      <span>· Verified {formatVerifiedDate(v.lastVerifiedAt)}</span>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {previewRows.map((row) => (
              <tr key={row.feature.key}>
                <th
                  scope="row"
                  className="bg-slate-50/50 px-3.5 py-2.5 font-semibold text-slate-700 dark:bg-slate-950/30 dark:text-slate-300"
                >
                  {row.feature.label}
                </th>
                {row.cells.map((cell) => (
                  <td
                    key={cell.variantSlug}
                    className={`px-3.5 py-2.5 ${
                      cell.isWinner
                        ? "bg-emerald-50/90 font-bold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                        : "text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-1">
                      <span>{cell.displayValue}</span>
                      {cell.isWinner && row.winnerReason && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-700 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white dark:bg-emerald-600">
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

      {/* Footer note inside mockup */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/80 px-4 py-2.5 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Best values auto-highlighted per row
        </span>
        <span>Indicative ex-showroom prices</span>
      </div>
    </div>
  );
}
