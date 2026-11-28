#!/bin/bash

set -e

echo "Applying database migrations..."

npx prisma migrate deploy --config prisma7.config.ts

echo "Starting Backend..."

exec "$@"
