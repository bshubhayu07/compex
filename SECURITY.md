# Security Policy & Hardening Summary — CarCompare India

## 1. Input Validation & Injection Prevention

- **Server-Side Zod Validation (`src/lib/validation.ts`):** Every query parameter (`GET /api/cars`, `GET /api/compare`) and path parameter (`GET /api/cars/[slug]`) is strictly validated and sanitized via Zod (`slugSchema`, `carQuerySchema`, `compareQuerySchema`) before reaching database queries.
- **Parameterized Queries Only:** All database access goes through Prisma ORM (`@prisma/client`). Raw SQL string interpolation (`$queryRawUnsafe` / `$executeRawUnsafe`) is prohibited.

## 2. Rate Limiting (`src/lib/rate-limit.ts` & `src/lib/api-security.ts`)

- All API routes (`/api/health`, `/api/cars`, `/api/cars/[slug]`, `/api/compare`) enforce a sliding-window IP rate limiter (`RATE_LIMIT_MAX_REQUESTS` per `RATE_LIMIT_WINDOW_MS`, default 60 req/min).
- Responses include `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset`. Exceeding the quota returns `429 Too Many Requests` with a `Retry-After` header.
- _Note for multi-region scale:_ The built-in limiter uses bounded in-memory storage per server instance; for multi-instance production fleets, pair with edge/WAF rate limiting (e.g., Vercel Firewall or Redis).

## 3. Security Headers (`next.config.ts`)

- `Content-Security-Policy`: Restricts `default-src 'self'`, blocks `object-src 'none'`, restricts `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, omits `'unsafe-eval'` in production, and upgrades insecure requests in production.
- `Strict-Transport-Security`: `max-age=63072000; includeSubDomains; preload`
- `X-Frame-Options`: `DENY`
- `X-Content-Type-Options`: `nosniff`
- `Referrer-Policy`: `strict-origin-when-cross-origin`
- `Permissions-Policy`: Disables `camera`, `microphone`, `geolocation`, and `interest-cohort`.
- `poweredByHeader: false` removes framework fingerprinting.

## 4. XSS, SSRF & URL Safety (`src/lib/url-security.ts`)

- **Zero `dangerouslySetInnerHTML`:** All React components render escaped text nodes only.
- **SSRF Prevention:** `isSafeExternalHttpsUrl` requires `https://` and blocks loopback, `.local`, `.internal`, link-local (`169.254.0.0/16`), and RFC1918 private IP ranges for manufacturer `sourceUrl` links. External links open with `rel="noopener noreferrer"`.
- **Local Asset Enforcement:** `isSafeLocalCarImagePath` restricts car images strictly to `/images/cars/[a-z0-9-]+.(svg|png|webp|jpg)` with no path traversal (`..`).

## 5. Secrets, Authentication & CSRF Readiness

- `.env` and SQLite `*.db` files are excluded via `.gitignore`; `.env.example` documents required variables without credentials.
- `src/lib/api-security.ts` provides timing-safe bearer authentication (`verifyAdminBearerToken` using `crypto.timingSafeEqual`) and same-origin CSRF verification (`verifySameOrigin`) for any protected/mutating endpoints.

## 6. Dependency Hygiene

- Dependencies are pinned to exact versions in `package.json` and audited via `npm audit` (0 vulnerabilities).
