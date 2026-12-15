import Link from "next/link";
import { AlertTriangle, CarFront } from "lucide-react";
import { formatVerifiedDate } from "@/lib/format";

export function SiteFooter({ lastUpdatedAt }: { lastUpdatedAt?: string }) {
  const formattedLastUpdated = lastUpdatedAt ? formatVerifiedDate(lastUpdatedAt) : "12 Dec 2026";
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white py-12 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6">
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-2xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-sm text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
            aria-hidden="true"
          />
          <p className="font-medium">
            Prices and specs are indicative; verify with the dealer. Ex-showroom and approximate
            Delhi on-road estimates vary by city, RTO slab, insurance, and manufacturer updates.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-8 md:grid-cols-5">
          <div className="col-span-2 space-y-3 md:col-span-1">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-slate-900 dark:text-white"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 text-white">
                <CarFront className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-base font-bold tracking-tight">CarCompare India</span>
            </Link>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Transparent, source-verified car comparison for Indian buyers across SUVs, MUVs, and
              Sedans.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Product
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link href="/compare" className="hover:text-blue-700 dark:hover:text-blue-400">
                  Compare tool
                </Link>
              </li>
              <li>
                <Link
                  href="/#try-comparison"
                  className="hover:text-blue-700 dark:hover:text-blue-400"
                >
                  Interactive preview
                </Link>
              </li>
              <li>
                <Link href="/#features" className="hover:text-blue-700 dark:hover:text-blue-400">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="hover:text-blue-700 dark:hover:text-blue-400">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Browse by segment
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link href="/browse" className="hover:text-blue-700 dark:hover:text-blue-400">
                  All cars
                </Link>
              </li>
              <li>
                <Link
                  href="/browse?segment=SUV"
                  className="hover:text-blue-700 dark:hover:text-blue-400"
                >
                  SUVs
                </Link>
              </li>
              <li>
                <Link
                  href="/browse?segment=MUV"
                  className="hover:text-blue-700 dark:hover:text-blue-400"
                >
                  MUVs / MPVs
                </Link>
              </li>
              <li>
                <Link
                  href="/browse?segment=SEDAN"
                  className="hover:text-blue-700 dark:hover:text-blue-400"
                >
                  Sedans
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Data and sources
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link
                  href="/#how-it-works"
                  className="hover:text-blue-700 dark:hover:text-blue-400"
                >
                  Data verification
                </Link>
              </li>
              <li>
                <Link
                  href="/#brands-segments"
                  className="hover:text-blue-700 dark:hover:text-blue-400"
                >
                  Supported brands
                </Link>
              </li>
              <li>
                <Link href="/credits" className="hover:text-blue-700 dark:hover:text-blue-400">
                  Image credits
                </Link>
              </li>
              <li>
                <Link href="/submit" className="hover:text-blue-700 dark:hover:text-blue-400">
                  Submit a missing car
                </Link>
              </li>
              <li>
                <Link href="/sitemap.xml" className="hover:text-blue-700 dark:hover:text-blue-400">
                  Sitemap
                </Link>
              </li>
              <li>
                <a
                  href="https://github.com/bshubhayu07/compex"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-blue-700 dark:hover:text-blue-400"
                >
                  GitHub repository
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Legal
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link href="/privacy" className="hover:text-blue-700 dark:hover:text-blue-400">
                  Privacy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-blue-700 dark:hover:text-blue-400">
                  Terms
                </Link>
              </li>
              <li>
                <Link
                  href="/accessibility"
                  className="hover:text-blue-700 dark:hover:text-blue-400"
                >
                  Accessibility
                </Link>
              </li>
              <li>
                <a
                  href="https://github.com/bshubhayu07/compex/issues"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-blue-700 dark:hover:text-blue-400"
                >
                  Report an issue
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center dark:border-slate-800 dark:text-slate-400">
          <p>
            © {new Date().getFullYear()} CarCompare India. Open-source specification comparison.
          </p>
          <p data-testid="footer-last-updated">
            Data last updated:{" "}
            <strong className="font-semibold text-slate-700 dark:text-slate-300">
              {formattedLastUpdated}
            </strong>{" "}
            · Indicative INR pricing · Official OEM &amp; NCAP citations
          </p>
        </div>
      </div>
    </footer>
  );
}
