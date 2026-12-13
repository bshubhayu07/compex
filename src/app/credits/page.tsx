import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ExternalLink, ImageIcon } from "lucide-react";
import { IMAGE_CREDITS } from "@/data/image-credits";
import { withBasePath } from "@/lib/asset-path";

export const metadata: Metadata = {
  title: "Image Credits & Licensing",
  description:
    "Attribution, author, license, and Wikimedia Commons source URLs for all car photographs on CarCompare India.",
};

export default function CreditsPage() {
  const realPhotosCount = IMAGE_CREDITS.filter((c) => !c.isFallback).length;
  const fallbackCount = IMAGE_CREDITS.filter((c) => c.isFallback).length;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 sm:py-12">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-200">
          <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {realPhotosCount} Licensed Photos · {fallbackCount} Fallback Illustration
          </span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          Image Credits &amp; Attribution
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
          Car photographs displayed across CarCompare India are sourced from Wikimedia Commons under
          permissive Creative Commons or Public Domain licenses (CC0, CC BY, CC BY-SA), converted
          locally to optimized 16:10 WebP assets without hotlinking. Models without a matching
          licensed photograph retain a fallback studio illustration.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {IMAGE_CREDITS.map((credit) => (
          <article
            key={credit.modelSlug}
            className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <Link href={`/cars/${credit.modelSlug}`} className="block overflow-hidden bg-slate-950">
              <Image
                src={withBasePath(credit.imageUrl)}
                alt={credit.modelName}
                width={credit.width}
                height={credit.height}
                className="h-44 w-full object-cover"
              />
            </Link>

            <div className="flex flex-1 flex-col gap-2 p-4 text-xs">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  <Link
                    href={`/cars/${credit.modelSlug}`}
                    className="hover:text-blue-700 dark:hover:text-blue-400"
                  >
                    {credit.modelName}
                  </Link>
                </h2>
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                    credit.isFallback
                      ? "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
                      : "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
                  }`}
                >
                  {credit.isFallback ? "Fallback SVG" : credit.license}
                </span>
              </div>

              <p className="text-slate-600 dark:text-slate-300">
                <strong className="font-semibold text-slate-800 dark:text-slate-200">
                  Author:
                </strong>{" "}
                {credit.author}
              </p>

              <p className="line-clamp-2 text-slate-500 dark:text-slate-400">
                <strong className="font-semibold text-slate-700 dark:text-slate-300">
                  Source file:
                </strong>{" "}
                {credit.title}
              </p>

              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {credit.width}×{credit.height} · {(credit.bytes / 1024).toFixed(0)} KB
              </p>

              <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                {credit.sourceUrl ? (
                  <a
                    href={credit.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline dark:text-blue-400"
                  >
                    <span>Wikimedia Commons</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="italic text-slate-400">Local project illustration</span>
                )}

                {credit.licenseUrl && (
                  <a
                    href={credit.licenseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-slate-600 hover:underline dark:text-slate-300"
                  >
                    <span>License terms</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
