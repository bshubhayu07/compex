import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Accessibility Statement",
  description: "Accessibility standards and keyboard support on CarCompare India.",
};

export default function AccessibilityPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        Accessibility
      </h1>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        CarCompare India targets WCAG AA contrast across Light and Dark modes, semantic HTML
        landmarks, keyboard-accessible controls (including the comparison table, use-case tabs,
        sliders, and FAQ accordion), and a Skip to Content link in the header.
      </p>
      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        If you encounter an accessibility barrier, please open an issue on our{" "}
        <a
          href="https://github.com/bshubhayu07/compex/issues"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-blue-700 hover:underline dark:text-blue-400"
        >
          GitHub repository
        </a>
        .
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
