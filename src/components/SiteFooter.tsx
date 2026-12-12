import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white py-8 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl space-y-4 px-4 sm:px-6">
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
            aria-hidden="true"
          />
          <p className="font-medium">
            Prices and specs are indicative; verify with the dealer. Ex-showroom and approximate
            Delhi on-road estimates vary by city, RTO slab, insurance, and manufacturer revisions.
          </p>
        </div>

        <div className="flex flex-col justify-between gap-4 text-sm text-slate-600 sm:flex-row sm:items-center dark:text-slate-400">
          <p>
            <strong className="font-semibold text-slate-900 dark:text-white">
              CarCompare India
            </strong>{" "}
            — Independent Indian car specification comparison across SUV, MUV / MPV, and Sedan
            segments.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/?segment=SUV" className="hover:text-blue-700 dark:hover:text-blue-400">
              SUVs
            </Link>
            <Link href="/?segment=MUV" className="hover:text-blue-700 dark:hover:text-blue-400">
              MUVs / MPVs
            </Link>
            <Link href="/?segment=SEDAN" className="hover:text-blue-700 dark:hover:text-blue-400">
              Sedans
            </Link>
            <Link href="/compare" className="hover:text-blue-700 dark:hover:text-blue-400">
              Compare Tool
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
