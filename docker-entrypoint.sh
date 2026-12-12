#!/bin/sh
set -e

if [ -z "$DATABASE_URL" ]; then
  mkdir -p /app/data
  export DATABASE_URL="file:/app/data/carcompare.db"
  echo "[CarCompare] DATABASE_URL not set; using persistent SQLite at $DATABASE_URL"
fi

case "$DATABASE_URL" in
  postgres://*|postgresql://*)
    echo "[CarCompare] PostgreSQL DATABASE_URL detected; syncing Prisma schema..."
    cp /app/prisma/schema.postgres.prisma /app/prisma/schema.prisma
    prisma generate
    ;;
  *)
    echo "[CarCompare] Using SQLite Prisma schema..."
    ;;
esac

echo "[CarCompare] Ensuring database schema & seed data..."
ATTEMPTS=0
until prisma db push --skip-generate; do
  ATTEMPTS=$((ATTEMPTS + 1))
  if [ "$ATTEMPTS" -ge 15 ]; then
    echo "[CarCompare] Database unreachable after 15 attempts; exiting."
    exit 1
  fi
  echo "[CarCompare] Waiting for database to be ready (attempt $ATTEMPTS/15)..."
  sleep 2
done

tsx prisma/seed.ts

echo "[CarCompare] Starting Next.js server on port ${PORT:-3000}..."
exec node server.js
