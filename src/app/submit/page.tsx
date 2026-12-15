import type { Metadata } from "next";
import { SubmitCarClient } from "@/components/SubmitCarClient";
import { prisma } from "@/lib/prisma";
import { getStaticCatalogFilterMetadata } from "@/lib/static-catalog";

export const metadata: Metadata = {
  title: "Submit a Missing Car — CarCompare India",
  description:
    "Suggest a missing Indian-market car model or variant with official manufacturer sources for moderator verification.",
};

export const dynamic = "force-dynamic";

export default async function SubmitPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const isStatic = process.env.STATIC_EXPORT === "1";
  const resolvedParams = isStatic ? {} : await searchParams;
  const initialQuery = typeof resolvedParams.q === "string" ? resolvedParams.q.slice(0, 80) : "";

  const brands = isStatic
    ? getStaticCatalogFilterMetadata().brands.map((b) => b.name)
    : (
        await prisma.brand.findMany({
          orderBy: { name: "asc" },
          select: { name: true },
        })
      ).map((b: { name: string }) => b.name);

  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
  const offlineTestMode =
    process.env.VERCEL_ENV !== "production" &&
    process.env.TURNSTILE_SECRET_KEY === "1x0000000000000000000000000000000AA" &&
    process.env.NEXT_PUBLIC_TURNSTILE_OFFLINE_TEST_MODE === "1";

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {isStatic ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Car Submissions Require Server Hosting
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            You are viewing the static GitHub Pages mirror. Submissions with moderation &amp; spam
            checks are active on our live server deployment (Vercel / Docker).
          </p>
        </div>
      ) : (
        <SubmitCarClient
          brands={brands}
          initialQuery={initialQuery}
          turnstileSiteKey={turnstileSiteKey}
          offlineTestMode={offlineTestMode}
        />
      )}
    </main>
  );
}
