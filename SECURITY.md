# Security Policy & Hardening Summary — CarCompare India

## 1. Input Validation & Injection Prevention

- **Server-Side Zod Validation (`src/lib/validation.ts` & `src/lib/submission-validation.ts`):** Every query parameter (`GET /api/cars`, `GET /api/compare`), path parameter (`GET /api/cars/[slug]`), and community submission payload (`POST /api/submissions`, `POST /api/admin/submissions/[id]/review`) is strictly validated and sanitized via Zod before reaching database queries.
- **Sanitized Plain Text & Bounds:** `sanitizePlainText` removes angle brackets (`<`, `>`) and control characters; numeric fields enforce realistic Indian-market bounds (e.g., positive INR pricing, ICE claimed mileage `<= 50 km/l`, realistic wheelbase/airbags/NCAP limits).
- **Parameterized Queries Only:** All database access goes through Prisma ORM (`@prisma/client`). Raw SQL string interpolation (`$queryRawUnsafe` / `$executeRawUnsafe`) is prohibited.

## 2. Spam & Abuse Protection (`POST /api/submissions` & `/admin/submissions`)

- **Sliding-Window Rate Limiting (`src/lib/rate-limit.ts` & `src/lib/api-security.ts`):** All public API routes and `POST /api/submissions` enforce per-IP rate limiting (`429 Too Many Requests` + `Retry-After`), while `POST /api/admin/login` applies a stricter login brute-force limiter (`checkAdminLoginRateLimit`).
- **Honeypot Trap:** A visually hidden, `aria-hidden` `website` input rejects automated form bots (`400 Bad Request`).
- **Cloudflare Turnstile (`src/lib/captcha.ts`):** Server-side verification against `https://challenges.cloudflare.com/turnstile/v0/siteverify`. Missing `TURNSTILE_SECRET_KEY` fails closed (`503 Service Unavailable`) in production.
- **Duplicate Rejection & Moderation Gate:** Exact matches against live catalog variants or existing `PENDING` queues return `409 Conflict`; approved cars require explicit admin moderation and never auto-publish.

## 3. Security Headers (`next.config.ts`)

- `Content-Security-Policy`: Restricts `default-src 'self'`, allows only `'self'` plus `https://challenges.cloudflare.com` (`script-src`, `frame-src`, `connect-src`) for Turnstile, blocks `object-src 'none'`, restricts `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, omits `'unsafe-eval'` in production, and upgrades insecure requests in production.
- `Strict-Transport-Security`: `max-age=63072000; includeSubDomains; preload`
- `X-Frame-Options`: `DENY`
- `X-Content-Type-Options`: `nosniff`
- `Referrer-Policy`: `strict-origin-when-cross-origin`
- `Permissions-Policy`: Disables `camera`, `microphone`, `geolocation`, and `interest-cohort`.
- `poweredByHeader: false` removes framework fingerprinting.

## 4. XSS, SSRF & URL Safety (`src/lib/url-security.ts`)

- **Zero `dangerouslySetInnerHTML`:** All React components render escaped text nodes only.
- **SSRF Prevention:** `isSafeExternalHttpsUrl` requires `https://` and blocks loopback, `.local`, `.internal`, link-local (`169.254.0.0/16`), and RFC1918 private IP ranges.
- **No Fetching User-Submitted URLs:** User-submitted `sourceUrl` links are NEVER fetched server-side during submission or moderation; `/admin/submissions` renders them strictly as plain external links with `rel="noopener noreferrer nofollow"`.
- **Polite Scheduled Audit (`scripts/refresh-data.ts`):** Re-validates HTTPS URLs, disables automatic redirects (`redirect: "manual"`), enforces per-host `robots.txt` rules and `>= 1.5s` delays, and never modifies DB data automatically.
- **Local Asset Enforcement:** `isSafeLocalCarImagePath` restricts car images strictly to `/images/cars/[a-z0-9-]+.(svg|png|webp|jpg)` with no path traversal (`..`).

## 5. Authentication, CSRF & Privacy (`src/lib/admin-auth.ts`)

- **Single-Admin Session Auth:** Uses `scrypt` password hashes (`ADMIN_PASSWORD_HASH`) verified with `crypto.timingSafeEqual`, signing short-lived HTTP-only `SameSite=Lax` cookies via `HMAC-SHA256` (`ADMIN_SESSION_SECRET`). Fails closed when unconfigured (`503`/`401`).
- **CSRF Protection:** All mutating endpoints (`/api/submissions`, `/api/admin/login`, `/api/admin/logout`, `/api/admin/submissions/[id]/review`) enforce `verifySameOrigin`.
- **IP Privacy Minimization:** Public submissions store only a keyed `HMAC-SHA256` digest (`ipHash` via `IP_HASH_SECRET`), never raw IP addresses, with a clear privacy notice on `/submit`.

## 6. Dependency Hygiene

- Dependencies are pinned to exact versions in `package.json` and audited via `npm audit` (0 high/critical vulnerabilities).
