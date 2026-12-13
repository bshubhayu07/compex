import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "out");
const nextDir = path.join(root, ".next");
const apiDir = path.join(root, "src", "app", "api");
const apiStashDir = path.join(root, "src", "_api_disabled_for_pages_build");
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "/compex").replace(/\/+$/, "");
const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? `https://bshubhayu07.github.io${basePath}`
).replace(/\/+$/, "");

function restoreApiDir() {
  if (fs.existsSync(apiStashDir) && !fs.existsSync(apiDir)) {
    fs.renameSync(apiStashDir, apiDir);
  }
}

process.on("SIGINT", () => {
  restoreApiDir();
  process.exit(130);
});
process.on("SIGTERM", () => {
  restoreApiDir();
  process.exit(143);
});

fs.rmSync(outDir, { recursive: true, force: true });
fs.rmSync(nextDir, { recursive: true, force: true });

execSync("npx prisma generate && npx tsc --noEmit", { stdio: "inherit" });

if (fs.existsSync(apiDir)) {
  if (fs.existsSync(apiStashDir)) {
    fs.rmSync(apiStashDir, { recursive: true, force: true });
  }
  fs.renameSync(apiDir, apiStashDir);
}

try {
  execSync("npx prisma generate && npx next build --webpack", {
    stdio: "inherit",
    env: {
      ...process.env,
      STATIC_EXPORT: "1",
      NEXT_PUBLIC_STATIC_EXPORT: "1",
      NEXT_PUBLIC_BASE_PATH: basePath,
      NEXT_PUBLIC_SITE_URL: siteUrl,
    },
  });
} finally {
  restoreApiDir();
}

// Clean .next so subsequent non-static builds don't reuse static-export artifacts
fs.rmSync(nextDir, { recursive: true, force: true });

// Prevent GitHub Pages Jekyll from ignoring _next/ static assets
fs.writeFileSync(path.join(outDir, ".nojekyll"), "", "utf8");

console.log(`Static GitHub Pages export ready in ./out (siteUrl=${siteUrl})`);
