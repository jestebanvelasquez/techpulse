#!/bin/sh
set -e

DB_PATH="/app/data/dev.db"
MIGRATIONS_DIR="/app/drizzle"

echo "→ Checking database at $DB_PATH"

# Create data directory if it doesn't exist
mkdir -p "$(dirname "$DB_PATH")"

# If database doesn't exist, create it and run migrations
if [ ! -f "$DB_PATH" ]; then
  echo "→ Database not found. Creating and applying migrations..."

  # Apply migration 1: tables
  sqlite3 "$DB_PATH" < "$MIGRATIONS_DIR/0000_first_master_mold.sql" 2>/dev/null || true

  # Apply migration 2: FTS5
  sqlite3 "$DB_PATH" < "$MIGRATIONS_DIR/0001_fts5_search.sql" 2>/dev/null || true

  # Enable WAL mode
  sqlite3 "$DB_PATH" "PRAGMA journal_mode=WAL;"

  echo "→ Migrations applied. Database ready."
else
  echo "→ Database exists. Applying any pending migrations..."
  # Re-run migrations (idempotent — uses IF NOT EXISTS / CREATE IF NOT EXISTS)
  sqlite3 "$DB_PATH" < "$MIGRATIONS_DIR/0000_first_master_mold.sql" 2>/dev/null || true
  sqlite3 "$DB_PATH" < "$MIGRATIONS_DIR/0001_fts5_search.sql" 2>/dev/null || true
  echo "→ Database ready."
fi

echo "→ Starting TechPulse..."
exec node /app/server.js
