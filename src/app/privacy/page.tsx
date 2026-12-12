import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy practices for CarCompare India.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        Privacy Policy
      </h1>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        CarCompare India does not require user accounts, login, or tracking cookies. Your selected
        comparison tray and theme preference (System / Light / Dark) are stored strictly in your
        browser&apos;s local storage and are never transmitted as personal profiles.
      </p>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        API requests are rate-limited using transient in-memory request counters solely to protect
        service availability.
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
