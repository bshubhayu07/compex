"use client";

import Link from "next/link";
import { CarFront, Scale } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useCompareTray } from "@/components/CompareProvider";

export function SiteHeader() {
  const { items } = useCompareTray();
  const compareHref =
    items.length >= 2
      ? `/compare?variants=${encodeURIComponent(items.map((i) => i.slug).join(","))}`
      : "/compare";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-white"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700 text-white shadow-sm">
            <CarFront className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="text-base font-bold tracking-tight sm:text-lg">
              CarCompare <span className="text-blue-700 dark:text-blue-400">India</span>
            </span>
            <span className="hidden text-[11px] font-medium text-slate-600 sm:block dark:text-slate-400">
              SUV • MUV / MPV • Sedan Specs
            </span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            Browse
          </Link>
          <Link
            href={compareHref}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <Scale className="h-4 w-4" aria-hidden="true" />
            <span>Compare</span>
            {items.length > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-xs font-bold text-blue-800">
                {items.length}
              </span>
            )}
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
