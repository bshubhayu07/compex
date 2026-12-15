import { randomBytes, scryptSync } from "node:crypto";
import { defineConfig } from "@playwright/test";

function buildEphemeralScryptHash(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

const e2eAdminPassword = process.env.E2E_ADMIN_PASSWORD ?? "E2E-Local-Admin-Test!2026";
const e2eAdminHash = process.env.ADMIN_PASSWORD_HASH ?? buildEphemeralScryptHash(e2eAdminPassword);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  retries: 0,
  timeout: 45_000,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:3099",
    channel: process.env.CI ? undefined : "chrome",
    headless: true,
    launchOptions: {
      args: ["--no-sandbox", "--disable-gpu"],
    },
    trace: "off",
  },
  webServer: {
    command: "npx next start -p 3099 -H 127.0.0.1",
    url: "http://127.0.0.1:3099/api/health",
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      ...(process.env as Record<string, string>),
      DATABASE_URL: process.env.DATABASE_URL ?? "file:./dev.db",
      ADMIN_USERNAME: process.env.ADMIN_USERNAME ?? "admin",
      ADMIN_PASSWORD_HASH: e2eAdminHash,
      ADMIN_SESSION_SECRET:
        process.env.ADMIN_SESSION_SECRET ?? "e2e-local-only-session-secret-minimum-32-chars",
      IP_HASH_SECRET:
        process.env.IP_HASH_SECRET ?? "e2e-local-only-ip-hash-secret-minimum-32-chars",
      NEXT_PUBLIC_TURNSTILE_SITE_KEY:
        process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "1x00000000000000000000AA",
      TURNSTILE_SECRET_KEY:
        process.env.TURNSTILE_SECRET_KEY ?? "1x0000000000000000000000000000000AA",
      TURNSTILE_OFFLINE_TEST_MODE: "1",
      NEXT_PUBLIC_TURNSTILE_OFFLINE_TEST_MODE: "1",
    },
  },
});
