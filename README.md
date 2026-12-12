# CarCompare India

Production-quality, mobile-first Next.js web application for comparing Indian-market cars across **SUV**, **MUV (MPV)**, and **Sedan** segments.

> **Disclaimer:** Prices and specs are indicative; verify with the dealer.

---

## Features

- **3 Segments & 13 Brands:** 36 current Indian models (16 SUV, 10 MUV/MPV, 10 Sedan) and 78 variants across Maruti Suzuki, Hyundai, Kia, Tata, Mahindra, Toyota, Honda, MG, Skoda, Volkswagen, Renault, Nissan, and BYD.
- **Data-Driven Comparison Engine:** 31 comparable attributes grouped into Pricing, Engine & Performance, Efficiency, Dimensions, Safety, Comfort & Tech, and Ownership. New attributes can be added via database/seed definitions without UI code changes.
- **Side-by-Side Compare (2–4 Cars):** Best-value cell highlighting per row (`Lowest`, `Best`, `Equipped`), cross-segment comparisons, `"Differences only"` filter, unit-aware efficiency comparison, and **shareable comparison URLs** (`/compare?variants=...`).
- **Browse & Filter:** Search, segment tabs, dual price-range slider (₹ Lakhs), fuel-type filter, brand filter, multi-criteria sort, Models vs All Variants toggle, persistent bottom Compare Tray, and detailed car pages (`/cars/[slug]`) with official source URLs and verification dates.
- **Security Hardened:** Zod validation on all inputs, parameterized Prisma queries, API rate limiting (`429` + `Retry-After`), CSP/HSTS/X-Frame-Options/nosniff/Referrer-Policy headers, SSRF-safe URL validation, and `npm audit` clean pinned dependencies.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router) + TypeScript (`strict: true`) + Tailwind CSS v4
- **Database & ORM:** Prisma ORM (`6.12.0`) with SQLite (`file:./dev.db`) for zero-config local/CI execution and PostgreSQL-compatible schema (`prisma/schema.postgres.prisma`) for managed Postgres (Neon/Supabase)
- **Validation:** Zod v4
- **Testing & Quality:** Vitest (unit + API integration), Playwright (E2E), ESLint, Prettier

---

## Local Setup

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**

   ```bash
   cp .env.example .env
   ```

   See `.env.example` for all supported variables (`DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`, `RATE_LIMIT_MAX_REQUESTS`, `RATE_LIMIT_WINDOW_MS`, `ADMIN_API_KEY`).

3. **Initialize database, generate Prisma Client, validate dataset, and seed:**

   ```bash
   npm run db:generate
   npm run db:push
   npm run data:validate
   npm run db:seed
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Scripts & Verification

- `npm run lint` — ESLint checks
- `npm run typecheck` — Strict TypeScript check (`tsc --noEmit`)
- `npm run format:check` — Prettier formatting check
- `npm run data:validate` — Validates segment/brand coverage, 20+ features per variant, bounds (no negative prices, ICE mileage <= 50 km/l), duplicate slugs, HTTPS source URLs, and image assets
- `npm test` — Vitest unit & API integration tests
- `npm run test:e2e` — Playwright E2E suite
- `npm run build` — Generates Prisma client and builds production Next.js bundle

---

## How to Update Car Data

1. Edit `src/data/cars-seed-data.ts` (or add new attributes to `src/data/features.ts` — the comparison matrix and detail views render features dynamically from the `Feature` table).
2. Always include an official `https://` manufacturer `sourceUrl` and update `lastVerifiedAt` (`YYYY-MM-DD`). For unavailable specs, pass `null` so the UI renders `"Not available"` instead of guessing.
3. If adding a new model, run the SVG asset generator or add a vetted image under `public/images/cars/`:
   ```bash
   npx tsx scripts/generate-car-assets.ts
   ```
4. Validate and re-seed:
   ```bash
   npm run data:validate
   npm run db:seed
   ```

---

## Deployment (Vercel + Managed PostgreSQL)

1. Provision a managed PostgreSQL database on **Neon** or **Supabase** and copy its pooled `DATABASE_URL` (`postgresql://...?sslmode=require`).
2. Switch Prisma provider to PostgreSQL before deploying with managed Postgres:
   ```bash
   cp prisma/schema.postgres.prisma prisma/schema.prisma
   ```
3. In **Vercel**, import the GitHub repository and set environment variables:
   - `DATABASE_URL`: your Neon/Supabase connection string
   - `NEXT_PUBLIC_SITE_URL`: your production `https://` domain
   - `RATE_LIMIT_MAX_REQUESTS`: `60`
   - `RATE_LIMIT_WINDOW_MS`: `60000`
4. Vercel runs `vercel.json` (`npx prisma db push && npm run db:seed && npm run build`) on deployment. (Alternatively, if deploying read-only with bundled SQLite, keep `prisma/schema.prisma` on `sqlite`, which is already configured in `outputFileTracingIncludes` inside `next.config.ts`.)

### Rollback Notes

- **Vercel Deployment Rollback:** In Vercel Dashboard → **Deployments**, select the previous healthy deployment → **Promote to Production** for instant zero-downtime rollback.
- **Database Rollback:** Because `prisma/seed.ts` is idempotent (`upsert`), reverting `src/data/cars-seed-data.ts` to a prior Git commit and re-running `npm run db:seed` restores previous car specifications cleanly. Keep automated daily snapshots enabled on Neon/Supabase before schema changes.
