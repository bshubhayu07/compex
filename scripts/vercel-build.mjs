import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

function run(cmd, env) {
  console.log(`> ${cmd}`);
  execSync(cmd, { stdio: "inherit", env });
}

function main() {
  const env = { ...process.env };
  if (!env.DATABASE_URL || env.DATABASE_URL.trim().length === 0) {
    console.log("DATABASE_URL not set; defaulting to bundled SQLite (file:./dev.db).");
    env.DATABASE_URL = "file:./dev.db";
  }

  const schemaPath = path.resolve(process.cwd(), "prisma", "schema.prisma");
  const pgSchemaPath = path.resolve(process.cwd(), "prisma", "schema.postgres.prisma");

  if (env.DATABASE_URL.startsWith("postgres://") || env.DATABASE_URL.startsWith("postgresql://")) {
    console.log("PostgreSQL DATABASE_URL detected; switching Prisma schema to postgresql.");
    fs.copyFileSync(pgSchemaPath, schemaPath);
  }

  run("npx prisma generate", env);
  run("npx prisma db push", env);
  run("npx tsx prisma/seed.ts", env);
  run("npx next build --webpack", env);
}

main();
