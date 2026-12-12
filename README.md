# CarCompare India

Production-quality, mobile-first Next.js web application for comparing Indian-market cars across **SUV**, **MUV (MPV)**, and **Sedan** segments.

> **Disclaimer:** Prices and specs are indicative; verify with the dealer.

---

## One-Click Deployment (Zero Manual Setup)

### 1. Deploy to Vercel (1-Click)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fbshubhayu07%2Fcompex&project-name=carcompare-india&repository-name=compex)

- Works out of the box with **zero manual setup** (`vercel.json` runs `scripts/vercel-build.mjs`, which automatically initializes the schema, seeds all 36 cars / 78 variants, and builds the app).
- Optional: set `DATABASE_URL` to a Neon/Supabase PostgreSQL connection string (`postgresql://...?sslmode=require`) and `vercel-build.mjs` automatically switches Prisma to PostgreSQL.

### 2. Deploy to Render (1-Click Docker + Managed Postgres)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/bshubhayu07/compex)

- Uses [render.yaml](render.yaml) and [Dockerfile](Dockerfile) to automatically provision a PostgreSQL database and self-seeding container.

### 3. Run Locally or on Any VPS with Docker (1 Command)

**Option A — Docker Compose (App + PostgreSQL 16):**

```bash
git clone https://github.com/bshubhayu07/compex.git
cd compex
docker compose up -d --build
```

Open **http://localhost:3000**. Schema push and idempotent seeding happen automatically on container startup via [docker-entrypoint.sh](docker-entrypoint.sh).

**Option B — Single Prebuilt Container (SQLite, Zero Build):**
On every push to `main`, GitHub Actions publishes an image to GitHub Container Registry:

```bash
docker run -d -p 3000:3000 -v carcompare_data:/app/data --name carcompare ghcr.io/bshubhayu07/compex:latest
```

_(Pass `-e DATABASE_URL="postgresql://..."` if connecting to an external Postgres database instead of the built-in SQLite volume.)_

---

## Features

- **Landing Page (`/`), Browse (`/browse`), Compare (`/compare`), Detail (`/cars/[slug]`):** Polished product landing page with live hero matrix, interactive comparison preview, 4-step workflow, feature bento grid, buyer use-case tabs, dataset stats, FAQ accordion, and 3-state theme toggle (System / Light / Dark).
- **3 Segments & 13 Brands:** 36 current Indian models (16 SUV, 10 MUV/MPV, 10 Sedan) and 78 variants across Maruti Suzuki, Hyundai, Kia, Tata, Mahindra, Toyota, Honda, MG, Skoda, Volkswagen, Renault, Nissan, and BYD.
- **Data-Driven Comparison Engine:** 31 comparable attributes grouped into Pricing, Engine & Performance, Efficiency, Dimensions, Safety, Comfort & Tech, and Ownership.
- **Side-by-Side Compare (2–4 Cars):** Green best-value row highlights (`Lowest`, `Best`, `Equipped`), sticky spec-section chips, cross-segment comparisons, `"Differences only"` toggle, and shareable URLs (`/compare?variants=...`).
- **Security Hardened:** Zod validation, parameterized Prisma queries, API rate limiting (`429` + `Retry-After`), CSP/HSTS/X-Frame-Options/nosniff/Referrer-Policy headers, SSRF-safe URL validation, and `npm audit` clean pinned dependencies.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router) + TypeScript (`strict: true`) + Tailwind CSS v4
- **Database & ORM:** Prisma ORM (`6.12.0`) with SQLite (`file:./dev.db`) and PostgreSQL (`prisma/schema.postgres.prisma`)
- **Validation & Testing:** Zod v4, Vitest (unit + API integration), Playwright (E2E), ESLint, Prettier

---

## Local Development (Without Docker)

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**

   ```bash
   cp .env.example .env
   ```

3. **Initialize database, validate dataset, and seed:**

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
- `npm run build` — Generates Prisma client and builds production Next.js bundle

---

## How to Update Car Data & Images

1. Edit `src/data/cars-seed-data.ts` (or add new attributes to `src/data/features.ts`). Always provide an official `https://` `sourceUrl` and `lastVerifiedAt` (`YYYY-MM-DD`); pass `null` for unavailable values.
2. Regenerate studio car SVG illustrations under `public/images/cars/`:
   ```bash
   npx tsx scripts/generate-car-assets.ts
   ```
3. Validate and re-seed:
   ```bash
   npm run data:validate
   npm run db:seed
   ```

---

## Rollback Notes

- **Vercel:** In Vercel Dashboard → **Deployments**, promote the previous healthy deployment to Production.
- **Docker / Render:** Re-deploy the prior immutable image tag (`ghcr.io/bshubhayu07/compex:<git-sha>`) or revert the Git commit and run `docker compose up -d --build`. Because `prisma/seed.ts` uses idempotent upserts, re-running it restores previous specs cleanly.
