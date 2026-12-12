"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Trash2, X } from "lucide-react";
import { useCompareTray } from "@/components/CompareProvider";
import { formatInrLakhs } from "@/lib/format";

export function CompareTray() {
  const pathname = usePathname();
  const { items, isHydrated, trayMessage, removeItem, clearItems } = useCompareTray();

  if (!isHydrated || items.length === 0 || pathname === "/compare") {
    return null;
  }

  const canCompare = items.length >= 2;
  const compareHref = `/compare?variants=${encodeURIComponent(items.map((i) => i.slug).join(","))}`;

  return (
    <aside
      aria-label="Comparison tray"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/95 shadow-2xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/95"
    >
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
        {trayMessage && (
          <p
            role="status"
            className="mb-2 text-xs font-semibold text-amber-700 dark:text-amber-400"
          >
            {trayMessage}
          </p>
        )}

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-1 items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            {items.map((item) => (
              <div
                key={item.slug}
                className="flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                    {item.brandName} {item.modelName}
                  </p>
                  <p className="truncate text-[11px] text-slate-600 dark:text-slate-300">
                    {item.segment} • {formatInrLakhs(item.exShowroomInr)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.slug)}
                  aria-label={`Remove ${item.brandName} ${item.modelName} ${item.variantName} from compare`}
                  className="rounded p-1 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2 md:justify-end">
            <button
              type="button"
              onClick={clearItems}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>

            {canCompare ? (
              <Link
                href={compareHref}
                data-testid="tray-compare-link"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-800 sm:text-sm dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <span>Compare ({items.length})</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <span className="rounded-lg bg-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                Select 1 more car (2–4)
              </span>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
