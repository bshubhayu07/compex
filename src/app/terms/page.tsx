import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Terms of use and data disclaimer for CarCompare India.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        Terms of Use
      </h1>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        Prices and specs are indicative; verify with the dealer. Ex-showroom prices and approximate
        Delhi on-road estimates are compiled from official manufacturer websites and public
        safety/certification publications and may change without notice due to state taxes, RTO
        revisions, insurance, or variant updates.
      </p>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        Every vehicle entry includes a direct citation to its official source URL and a last
        verified date so you can inspect primary manufacturer disclosures before making a purchase.
      </p>
      <Link
        href="/"
        className="inline-block text-sm font-semibold text-blue-700 hover:underline dark:text-blue-400"
      >
        ← Back to home
      </Link>
    </div>
  );
}
