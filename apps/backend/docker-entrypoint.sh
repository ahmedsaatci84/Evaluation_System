#!/bin/sh
set -e

# In docker-compose the database credentials are defined once, as the mysql image's
# MYSQL_* variables; reuse them unless DB_* are set explicitly.
export DB_NAME="${DB_NAME:-${MYSQL_DATABASE:-evaluation_db}}"
export DB_USER="${DB_USER:-${MYSQL_USER:-evaluation}}"
export DB_PASSWORD="${DB_PASSWORD:-${MYSQL_PASSWORD:-}}"

echo "================================================================"
echo "  Evaluation API - container startup"
echo "================================================================"

echo "[1/3] Running database migrations ..."
node node_modules/typeorm/cli.js -d dist/database/data-source.js migration:run

echo "[2/3] Ensuring an administrator exists ..."
node dist/scripts/seed-admin.js

echo "[3/3] Starting API on port ${PORT:-3000} ..."
exec node dist/main.js
