import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  CalendarCheck,
  Database,
  ExternalLink,
  IndianRupee,
  ShieldCheck,
} from "lucide-react";
import { BrandsAndStats } from "@/components/landing/BrandsAndStats";
import { FaqAccordion } from "@/components/landing/FaqAccordion";
import { HeroCompareMockup } from "@/components/landing/HeroCompareMockup";
import { InteractiveComparePreview } from "@/components/landing/InteractiveComparePreview";
import { UseCaseTabs } from "@/components/landing/UseCaseTabs";
import { WorkflowAndBento } from "@/components/landing/WorkflowAndBento";
import { getLandingPageData } from "@/lib/car-queries";
import { formatVerifiedDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Compare Any Car in India, Side by Side | CarCompare India",
  description:
    "Compare Indian-market SUVs, MUVs, and Sedans side by side across 31 verified specs, official manufacturer sources, NCAP safety ratings, and indicative pricing.",
};

const STACK_ITEMS = [
  "Next.js 16",
  "React 19",
  "TypeScript",
  "Tailwind CSS v4",
  "Prisma ORM",
  "SQLite / PostgreSQL",
  "Zod",
  "Vitest",
];

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const rawParams = await searchParams;
  const legacyKeys = ["segment", "brand", "fuelType", "minPrice", "maxPrice", "q", "sort", "view"];
  const hasLegacyFilter = legacyKeys.some((k) => rawParams[k] !== undefined);
  if (hasLegacyFilter) {
    const sp = new URLSearchParams();
    for (const [key, val] of Object.entries(rawParams)) {
      if (typeof val === "string") sp.set(key, val);
      else if (Array.isArray(val) && typeof val[0] === "string") sp.set(key, val[0]);
    }
    redirect(`/browse?${sp.toString()}`);
  }

  const { stats, brands, heroMatrix, allVariants, useCases } = await getLandingPageData();

  return (
    <div className="overflow-x-clip">
      {/* Section 2: Hero */}
      <section className="relative border-b border-slate-200/80 bg-gradient-to-b from-slate-50 via-white to-white dark:border-slate-800/80 dark:from-slate-950 dark:via-slate-950 dark:to-slate-950">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-20">
          <div className="space-y-6 lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-200">
              <span>{stats.modelCount} Indian models</span>
              <span aria-hidden="true">·</span>
              <span>{stats.brandCount} brands</span>
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
              Compare any car in India, side by side.
            </h1>

            <p className="text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              Evaluate SUVs, MUVs, and Sedans across pricing, mileage, NCAP safety, and ownership
              with verified manufacturer data.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/compare"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <span>Start comparing</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/browse"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <span>Browse cars</span>
              </Link>
            </div>

            <p className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
              {stats.featureCount} specs · verified prices · official sources
            </p>
          </div>

          <div className="lg:col-span-7">
            <HeroCompareMockup matrix={heroMatrix} />
          </div>
        </div>
      </section>

      {/* Section 3: Built with strip */}
      <section
        aria-label="Technology stack"
        className="border-b border-slate-200/80 bg-white py-5 dark:border-slate-800/80 dark:bg-slate-950"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-6 gap-y-2 px-4 sm:px-6">
          <span className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            Built with
          </span>
          {STACK_ITEMS.map((tech) => (
            <span
              key={tech}
              className="rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            >
              {tech}
            </span>
          ))}
        </div>
      </section>

      {/* Section 4: Interactive Preview ("Try the comparison") */}
      <InteractiveComparePreview initialMatrix={heroMatrix} allVariants={allVariants} />

      {/* Sections 5 & 6: 4-step Flow + Feature Bento Grid */}
      <WorkflowAndBento />

      {/* Section 7: How it works / Data you can trust */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:pb-20">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10 dark:border-slate-800 dark:bg-slate-900">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-700 dark:text-blue-400">
              Data you can trust
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              No invented specs. Every attribute has a source.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              CarCompare India stores structured variant records validated against strict range
              checks. Whenever an official figure is unavailable—such as an untested NCAP rating or
              engine displacement on an EV—the UI renders &ldquo;Not available&rdquo; instead of
              guessing.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700/10 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400">
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </div>
              <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                Official manufacturer pages
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Each model and variant stores a direct HTTPS link to the OEM brochure/showroom page
                plus Bharat NCAP or Global NCAP safety disclosures.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-700/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400">
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
              </div>
              <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                Explicit &ldquo;Verified on&rdquo; dates
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Every variant displays its verification timestamp (currently{" "}
                <strong className="text-slate-900 dark:text-white">
                  {formatVerifiedDate(stats.lastVerifiedAt)}
                </strong>
                ) and passes automated validation via{" "}
                <code className="rounded bg-slate-200/70 px-1 py-0.5 text-xs dark:bg-slate-800">
                  npm run data:validate
                </code>
                .
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-600/10 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400">
                <IndianRupee className="h-4 w-4" aria-hidden="true" />
              </div>
              <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                Ex-showroom vs approx. on-road
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Ex-showroom pricing is shown clearly alongside indicative Delhi on-road estimates.
                Final registration, road tax, and insurance vary by city and dealer.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              Data-driven {stats.featureCount}-attribute schema
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Prices and specs are indicative; verify with the dealer.
            </span>
          </div>
        </div>
      </section>

      {/* Section 8: Use-case Tabs */}
      <UseCaseTabs useCases={useCases} />

      {/* Sections 9 & 10: Brands/Segments Grid + Real Dataset Stats Band */}
      <BrandsAndStats brands={brands} stats={stats} />

      {/* Section 11: FAQ Accordion */}
      <FaqAccordion />

      {/* Section 12a: Final CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:pb-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-900 p-8 text-white shadow-lg sm:flex-row sm:items-center sm:p-10">
          <div className="max-w-xl space-y-2">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Ready to compare your shortlist?
            </h2>
            <p className="text-sm text-blue-100 sm:text-base">
              Pick 2 to 4 variants across {stats.modelCount} Indian cars and get a shareable
              side-by-side breakdown in seconds.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/compare"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-900 shadow-xs transition hover:bg-blue-50"
            >
              <span>Compare cars</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/browse"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20"
            >
              <span>Browse catalog</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
