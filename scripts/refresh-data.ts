import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import {
  formatRefreshMarkdownReport,
  generateRefreshDiff,
  isNeedsReview,
  type FetchedVariantObservation,
  type RefreshSkippedEntry,
  type VariantFreshnessSnapshot,
} from "../src/lib/data-freshness";
import { validateDataset } from "../src/lib/data-validation";
import { BRANDS_SEED, MODELS_SEED, buildVariantFeatureMap } from "../src/data/cars-seed-data";
import { FEATURE_DEFINITIONS } from "../src/data/features";
import { isSafeExternalHttpsUrl } from "../src/lib/url-security";

const BOT_USER_AGENT = "CarCompareIndiaBot/1.0 (+https://github.com/bshubhayu07/compex)";
const DEFAULT_POLITE_DELAY_MS = 1500;
const REQUEST_TIMEOUT_MS = 8000;

interface RobotsRules {
  disallowPrefixes: string[];
  allowPrefixes: string[];
  crawlDelayMs: number;
}

function parseRobotsTxt(rawText: string): RobotsRules {
  const lines = rawText.split(/\r?\n/);
  let currentGroup: "target" | "wildcard" | "other" = "other";
  const targetRules: RobotsRules = {
    disallowPrefixes: [],
    allowPrefixes: [],
    crawlDelayMs: DEFAULT_POLITE_DELAY_MS,
  };
  const wildcardRules: RobotsRules = {
    disallowPrefixes: [],
    allowPrefixes: [],
    crawlDelayMs: DEFAULT_POLITE_DELAY_MS,
  };
  let sawTargetGroup = false;

  for (const rawLine of lines) {
    const clean = rawLine.split("#")[0]?.trim() ?? "";
    if (!clean) continue;
    const colonIdx = clean.indexOf(":");
    if (colonIdx <= 0) continue;

    const field = clean.slice(0, colonIdx).trim().toLowerCase();
    const value = clean.slice(colonIdx + 1).trim();

    if (field === "user-agent") {
      const ua = value.toLowerCase();
      if (ua.includes("carcompareindiabot")) {
        currentGroup = "target";
        sawTargetGroup = true;
      } else if (ua === "*") {
        currentGroup = "wildcard";
      } else {
        currentGroup = "other";
      }
      continue;
    }

    if (currentGroup === "other") continue;
    const bucket = currentGroup === "target" ? targetRules : wildcardRules;

    if (field === "disallow" && value) {
      bucket.disallowPrefixes.push(value);
    } else if (field === "allow" && value) {
      bucket.allowPrefixes.push(value);
    } else if (field === "crawl-delay") {
      const parsedDelay = Number(value);
      if (Number.isFinite(parsedDelay) && parsedDelay > 0 && parsedDelay <= 30) {
        bucket.crawlDelayMs = Math.max(DEFAULT_POLITE_DELAY_MS, parsedDelay * 1000);
      }
    }
  }

  return sawTargetGroup ? targetRules : wildcardRules;
}

function isPathAllowedByRobots(pathname: string, rules: RobotsRules): boolean {
  let longestDisallow = -1;
  for (const prefix of rules.disallowPrefixes) {
    if (prefix === "/" || pathname.startsWith(prefix)) {
      longestDisallow = Math.max(longestDisallow, prefix.length);
    }
  }
  if (longestDisallow < 0) return true;

  let longestAllow = -1;
  for (const prefix of rules.allowPrefixes) {
    if (pathname.startsWith(prefix)) {
      longestAllow = Math.max(longestAllow, prefix.length);
    }
  }
  return longestAllow > longestDisallow;
}

function extractStructuredExShowroomInr(html: string): number | null {
  const ldJsonRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;

  while ((match = ldJsonRegex.exec(html)) !== null) {
    const rawJson = match[1]?.trim();
    if (!rawJson) continue;
    try {
      const parsed = JSON.parse(rawJson) as
        Record<string, unknown> | Array<Record<string, unknown>>;
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        const offers = item.offers as
          Record<string, unknown> | Array<Record<string, unknown>> | undefined;
        const offerList = Array.isArray(offers) ? offers : offers ? [offers] : [];
        for (const offer of offerList) {
          const currency = String(offer.priceCurrency ?? "").toUpperCase();
          if (currency && currency !== "INR") continue;
          const rawPrice = offer.price ?? offer.lowPrice;
          const numeric =
            typeof rawPrice === "number"
              ? rawPrice
              : Number(String(rawPrice ?? "").replace(/,/g, ""));
          if (Number.isFinite(numeric) && numeric >= 200_000 && numeric <= 100_000_000) {
            return Math.round(numeric);
          }
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks cleanly
    }
  }

  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const checkAll = args.includes("--check-all");
  const reportArg = args.find((a) => a.startsWith("--report="));
  const reportPath = reportArg
    ? path.resolve(process.cwd(), reportArg.split("=")[1] ?? "refresh-report.md")
    : path.resolve(process.cwd(), "refresh-report.md");

  const prisma = new PrismaClient();
  const robotsCache = new Map<string, RobotsRules | "UNREACHABLE">();
  const lastFetchByHost = new Map<string, number>();

  try {
    const seedValidation = validateDataset({
      brands: BRANDS_SEED,
      models: MODELS_SEED,
      features: FEATURE_DEFINITIONS,
      buildFeatureMap: buildVariantFeatureMap,
    });

    const dbVariants = await prisma.variant.findMany({
      include: {
        model: {
          include: { brand: true },
        },
      },
      orderBy: [{ lastVerifiedAt: "asc" }],
    });

    const now = new Date();
    const snapshots: VariantFreshnessSnapshot[] = dbVariants.map((v) => ({
      variantSlug: v.slug,
      brandName: v.model.brand.name,
      modelName: v.model.name,
      variantName: v.name,
      exShowroomInr: v.exShowroomInr,
      mileageNumeric: v.mileageNumeric,
      sourceUrl: v.sourceUrl,
      lastVerifiedAt: v.lastVerifiedAt.toISOString(),
    }));

    const observations: FetchedVariantObservation[] = [];
    const skipped: RefreshSkippedEntry[] = [];

    for (const v of snapshots) {
      if (!isNeedsReview(v.lastVerifiedAt, now) && !checkAll) {
        continue;
      }

      if (!isSafeExternalHttpsUrl(v.sourceUrl)) {
        skipped.push({
          variantSlug: v.variantSlug,
          brandName: v.brandName,
          modelName: v.modelName,
          sourceUrl: v.sourceUrl,
          reason: "URL failed HTTPS/SSRF safety check.",
        });
        continue;
      }

      if (dryRun) {
        skipped.push({
          variantSlug: v.variantSlug,
          brandName: v.brandName,
          modelName: v.modelName,
          sourceUrl: v.sourceUrl,
          reason: "Dry-run mode: flagged (>60 days) without outbound HTTP fetch.",
        });
        continue;
      }

      const parsedUrl = new URL(v.sourceUrl);
      const origin = parsedUrl.origin;

      let rules = robotsCache.get(origin);
      if (!rules) {
        try {
          const robotsRes = await fetch(`${origin}/robots.txt`, {
            headers: { "User-Agent": BOT_USER_AGENT },
            redirect: "manual",
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
          });
          if (robotsRes.ok) {
            rules = parseRobotsTxt(await robotsRes.text());
          } else {
            rules =
              robotsRes.status === 404
                ? {
                    disallowPrefixes: [],
                    allowPrefixes: [],
                    crawlDelayMs: DEFAULT_POLITE_DELAY_MS,
                  }
                : "UNREACHABLE";
          }
        } catch {
          rules = "UNREACHABLE";
        }
        robotsCache.set(origin, rules);
      }

      if (rules === "UNREACHABLE") {
        skipped.push({
          variantSlug: v.variantSlug,
          brandName: v.brandName,
          modelName: v.modelName,
          sourceUrl: v.sourceUrl,
          reason: "robots.txt unreachable/blocked; skipped without guessing.",
        });
        continue;
      }

      if (!isPathAllowedByRobots(parsedUrl.pathname, rules)) {
        skipped.push({
          variantSlug: v.variantSlug,
          brandName: v.brandName,
          modelName: v.modelName,
          sourceUrl: v.sourceUrl,
          reason: "Path disallowed by OEM robots.txt.",
        });
        continue;
      }

      const prevFetch = lastFetchByHost.get(parsedUrl.hostname) ?? 0;
      const elapsed = Date.now() - prevFetch;
      if (elapsed < rules.crawlDelayMs) {
        await sleep(rules.crawlDelayMs - elapsed);
      }
      lastFetchByHost.set(parsedUrl.hostname, Date.now());

      try {
        const res = await fetch(v.sourceUrl, {
          headers: {
            "User-Agent": BOT_USER_AGENT,
            Accept: "text/html,application/xhtml+xml",
          },
          redirect: "manual",
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });

        if (!res.ok) {
          skipped.push({
            variantSlug: v.variantSlug,
            brandName: v.brandName,
            modelName: v.modelName,
            sourceUrl: v.sourceUrl,
            reason: `HTTP ${res.status}; skipped without guessing.`,
          });
          continue;
        }

        const contentType = res.headers.get("content-type") ?? "";
        if (!contentType.includes("text/html") && !contentType.includes("application/xhtml")) {
          skipped.push({
            variantSlug: v.variantSlug,
            brandName: v.brandName,
            modelName: v.modelName,
            sourceUrl: v.sourceUrl,
            reason: `Non-HTML content-type (${contentType}).`,
          });
          continue;
        }

        const observedPrice = extractStructuredExShowroomInr(await res.text());
        if (observedPrice === null) {
          skipped.push({
            variantSlug: v.variantSlug,
            brandName: v.brandName,
            modelName: v.modelName,
            sourceUrl: v.sourceUrl,
            reason:
              "No structured INR JSON-LD price found (JS-rendered OEM brochure); manual check needed.",
          });
          continue;
        }

        observations.push({
          variantSlug: v.variantSlug,
          observedExShowroomInr: observedPrice,
          httpStatus: res.status,
        });
      } catch (err) {
        skipped.push({
          variantSlug: v.variantSlug,
          brandName: v.brandName,
          modelName: v.modelName,
          sourceUrl: v.sourceUrl,
          reason: `Fetch error (${err instanceof Error ? err.message : "unknown"}).`,
        });
      }
    }

    const report = generateRefreshDiff(
      snapshots,
      observations,
      skipped,
      seedValidation.errors,
      now
    );
    const markdown = formatRefreshMarkdownReport(report);
    fs.writeFileSync(reportPath, markdown, "utf8");

    console.log(
      `Refresh audit complete: Checked=${report.totalChecked}, Stale(>60d)=${report.staleOver60Days.length}, Outdated(>90d)=${report.outdatedOver90Days.length}, Diffs=${report.diffs.length}, Skipped=${report.skipped.length}. Report -> ${reportPath}`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Scheduled refresh script failed:", error);
  process.exit(1);
});
