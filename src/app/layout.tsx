import type { Metadata } from "next";
import Script from "next/script";
import { CompareProvider } from "@/components/CompareProvider";
import { CompareTray } from "@/components/CompareTray";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getLatestDataUpdatedAt } from "@/lib/car-queries";
import { getStaticLandingPageData } from "@/lib/static-catalog";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const THEME_INIT_SCRIPT = `(function(){try{var k=localStorage.getItem('carcompare_theme');var d=k==='dark'||((!k||k==='system')&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');else document.documentElement.classList.remove('dark');}catch(e){}})();`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CarCompare India — Compare Any Car in India, Side by Side",
    template: "%s | CarCompare India",
  },
  description:
    "Compare Indian-market cars across SUV, MUV/MPV, and Sedan segments side by side. Explore verified ex-showroom prices, ARAI mileage, NCAP safety ratings, engines, and ownership specs.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "CarCompare India",
    title: "CarCompare India — Compare Any Car in India, Side by Side",
    description:
      "Compare 44 Indian cars (143 variants) across 13 brands with 31 comparable specs, best-value highlights, and shareable links.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const lastUpdatedAt =
    process.env.STATIC_EXPORT === "1"
      ? getStaticLandingPageData().stats.lastVerifiedAt
      : await getLatestDataUpdatedAt();

  return (
    <html lang="en" suppressHydrationWarning className="h-full scroll-smooth antialiased">
      <body className="flex min-h-full flex-col">
        <Script id="carcompare-theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        <CompareProvider>
          <SiteHeader />
          <main id="main-content" className="flex-1 pb-24">
            {children}
          </main>
          <SiteFooter lastUpdatedAt={lastUpdatedAt} />
          <CompareTray />
        </CompareProvider>
      </body>
    </html>
  );
}
