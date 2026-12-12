import type { Metadata } from "next";
import { CompareProvider } from "@/components/CompareProvider";
import { CompareTray } from "@/components/CompareTray";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CarCompare India — Compare SUV, MUV & Sedan Cars Side by Side",
    template: "%s | CarCompare India",
  },
  description:
    "Compare Indian-market cars across SUV, MUV/MPV, and Sedan segments side by side. Explore prices, ARAI mileage, NCAP safety ratings, engines, and features with verified sources.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "CarCompare India",
    title: "CarCompare India — Compare Indian Cars Side by Side",
    description:
      "Compare 36+ Indian cars across 13+ brands with 31 comparable specs, best-value highlights, and shareable links.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <CompareProvider>
          <SiteHeader />
          <main className="flex-1 pb-24">{children}</main>
          <SiteFooter />
          <CompareTray />
        </CompareProvider>
      </body>
    </html>
  );
}
