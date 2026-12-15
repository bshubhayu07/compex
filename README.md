# CarCompare India

Production-quality, mobile-first Next.js web application for comparing Indian-market cars across **SUV**, **MUV (MPV)**, and **Sedan** segments.

**Live Website (Always Hosted via GitHub Pages):** [https://bshubhayu07.github.io/compex/](https://bshubhayu07.github.io/compex/)

> **Disclaimer:** Prices and specs are indicative; verify with the dealer.

---

## Features

- **Landing Page (`/`), Browse (`/browse`), Compare (`/compare`), Detail (`/cars/[slug]`), Credits (`/credits`):** Product landing page with live comparison hero, interactive comparison preview, 4-step workflow, feature bento grid, buyer use-case tabs, dataset stats, FAQ accordion, and 3-state theme toggle (System / Light / Dark).
- **3 Segments & 13 Brands:** **44** Indian-market models (**23** SUV, **11** MUV/MPV, **10** Sedan) and **143** variants across Maruti Suzuki, Hyundai, Kia, Tata, Mahindra, Toyota, Honda, MG, Skoda, Volkswagen, Renault, Nissan, and BYD.
- **Data-Driven Comparison Engine:** **31** comparable attributes grouped into Pricing, Engine & Performance, Efficiency & Fuel, Dimensions & Capacity, Safety & Driver Assistance, Comfort & Tech, and Ownership & Warranty.
- **Side-by-Side Compare (2–4 Cars):** Green best-value row highlights (`Lowest`, `Best`, `Equipped`), sticky spec-section chips, cross-segment comparisons, `"Differences only"` toggle, and shareable URLs (`/compare?variants=...`).
- **Community Car Submissions & Moderation (`/submit` & `/admin/submissions`):** Missing-car searches offer `"Can't find your car? Add it"`. Submissions are validated with Zod + dataset bounds, gated by rate limiting, honeypot, and Cloudflare Turnstile, hashed via HMAC IP (`ipHash`), and held in `PENDING` status until verified & approved by an admin.
- **Automated Freshness & Scheduled Audit:** Footer shows `Data last updated: <date>`, car & compare pages show `Last verified` + `"May be outdated"` warnings (`> 90` days) + `"community-submitted, verified by admin"` attribution badges, and `.github/workflows/refresh-data.yml` audits `> 60`-day entries politely (`robots.txt` respected) without ever silently overwriting live data.
- **Image Credits:** Car photographs are locally hosted WebP assets sourced under permissive licenses; full attributions and source links are listed on [/credits](/credits).
- **Security Hardened:** Zod validation, parameterized Prisma queries, API rate limiting (`429` + `Retry-After`), CSP/HSTS/X-Frame-Options/nosniff/Referrer-Policy headers, SSRF-safe URL validation, and `npm audit` clean pinned dependencies.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router) + TypeScript (`strict: true`) + Tailwind CSS v4
- **Database & ORM:** Prisma ORM (`6.12.0`) with SQLite (`file:./dev.db`) and PostgreSQL (`prisma/schema.postgres.prisma`)
- **Validation & Testing:** Zod v4, Vitest (unit + API integration), Playwright (E2E), ESLint, Prettier

---

## Deployment

### GitHub Pages (Always-On Static Hosting)

Every push to `main` triggers [.github/workflows/pages.yml](.github/workflows/pages.yml), which validates the dataset, builds a static Next.js export (`STATIC_EXPORT=1`) with client-side filtering and comparison in `./out`, and publishes directly to **[https://bshubhayu07.github.io/compex/](https://bshubhayu07.github.io/compex/)**.

To build the static export locally:

```bash
npm run build:pages
```

### Option A — Docker Compose (App + PostgreSQL 16)

```bash
git clone https://github.com/bshubhayu07/compex.git
cd compex
docker compose up -d --build
```

Open **http://localhost:3000**. Schema push and idempotent seeding run automatically on container startup via [docker-entrypoint.sh](docker-entrypoint.sh).

### Option B — Prebuilt GHCR Image (SQLite)

On every push to `main`, GitHub Actions publishes an image to GitHub Container Registry:

```bash
docker run -d -p 3000:3000 -v carcompare_data:/app/data --name carcompare ghcr.io/bshubhayu07/compex:latest
```

Pass `-e DATABASE_URL="postgresql://..."` if connecting to an external PostgreSQL database instead of the built-in SQLite volume.

### Rollback Notes

Redeploy the previous immutable image tag (`ghcr.io/bshubhayu07/compex:<git-sha>`) or revert the commit and run `docker compose up -d --build`.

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

## User Submissions, Admin Moderation & Scheduled Updates

### 1. Environment Variables Required in Production

Set these in Vercel Project Settings (or your host `.env`) — never commit real keys to the repository:

| Variable                               | Purpose                                                                                  |
| :------------------------------------- | :--------------------------------------------------------------------------------------- |
| `ADMIN_USERNAME`                       | Single moderator username for `/admin/submissions`                                       |
| `ADMIN_PASSWORD_HASH`                  | `scrypt` password hash generated via `npx tsx scripts/hash-admin-password.ts`            |
| `ADMIN_SESSION_SECRET`                 | Random secret (`>= 24` chars) signing HTTP-only admin cookies                            |
| `IP_HASH_SECRET`                       | Random secret (`>= 16` chars) used for HMAC-SHA256 `ipHash` on submissions               |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`       | Cloudflare Turnstile public site key rendered on `/submit`                               |
| `TURNSTILE_SECRET_KEY`                 | Cloudflare Turnstile server verification secret (submissions fail closed `503` if unset) |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | _(Optional)_ Sends review outcome emails when submitters include an optional email       |

### 2. Applying the Submission Database Migration

- **Local / SQLite:** Run `npm run db:generate && npm run db:push` (migration SQL tracked in [prisma/migrations/20261214_add_car_submissions/migration.sql](prisma/migrations/20261214_add_car_submissions/migration.sql)).
- **Production PostgreSQL (Neon / Supabase):** Apply [prisma/migrations-postgres/0001_add_car_submissions.sql](prisma/migrations-postgres/0001_add_car_submissions.sql) against your database (`psql "$DATABASE_URL" -f prisma/migrations-postgres/0001_add_car_submissions.sql`) before deploying the updated app.

### 3. Moderation & ISR Revalidation Workflow

1. Users submit missing cars via `/submit` (pre-filled when a search has 0 results). Entries land in `CarSubmission` (`status = PENDING`) and never appear publicly until approved.
2. Sign in at `/admin/submissions`. Pending entries display submitted specs alongside validation warnings, possible catalog duplicate matches, and an external official link (`rel="noopener noreferrer nofollow"` — never fetched server-side).
3. **Approve** or **Edit Before Approve** atomically creates/updates `Brand`, `CarModel`, `Variant`, and `FeatureValue` rows tagged `community-submitted, verified by admin`, and calls Next.js `revalidatePath` so `/`, `/browse`, `/compare`, and `/cars/[slug]` refresh immediately alongside 12-hour ISR (`revalidate = 43200`).

### 4. Scheduled Data Refresh (GitHub Actions)

- [.github/workflows/refresh-data.yml](.github/workflows/refresh-data.yml) runs weekly (`cron: "0 2 * * 1"`) and manually via **Actions -> Scheduled Car Data Refresh -> Run workflow**.
- It invokes `scripts/refresh-data.ts`, flags variants older than **60 days**, checks `robots.txt` per manufacturer host using a descriptive `User-Agent` and `>= 1.5s` polite delay, skips disallowed or JS-rendered pages without guessing, and creates/updates a `[Data Refresh]` GitHub Issue with the markdown diff report instead of mutating live data automatically.
- Add `DATABASE_URL` as a GitHub Repository Secret so the workflow audits your live production database; otherwise it falls back to the seeded local SQLite dataset.

---

## Scripts & Verification

- `npm run lint` — ESLint checks
- `npm run typecheck` — Strict TypeScript check (`tsc --noEmit`)
- `npm run format:check` — Prettier formatting check
- `npm run data:validate` — Validates segment/brand coverage, 20+ features per variant, bounds (no negative prices, ICE mileage <= 50 km/l), duplicate slugs, HTTPS source URLs, image file sizes, and credit entries
- `npm test` — Vitest unit & API integration tests
- `npm run build` — Generates Prisma client and builds production Next.js bundle
- `npm run build:pages` — Builds the static GitHub Pages export in `./out` with `/compex` base path
