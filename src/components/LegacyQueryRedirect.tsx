"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

const LEGACY_KEYS = ["segment", "brand", "fuelType", "minPrice", "maxPrice", "q", "sort", "view"];

export function LegacyQueryRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const hasLegacy = LEGACY_KEYS.some((key) => searchParams.has(key));
    if (!hasLegacy) return;

    const sp = new URLSearchParams();
    for (const key of LEGACY_KEYS) {
      const value = searchParams.get(key);
      if (value !== null) {
        sp.set(key, value);
      }
    }
    const qs = sp.toString();
    router.replace(qs ? `/browse?${qs}` : "/browse");
  }, [router, searchParams]);

  return null;
}
