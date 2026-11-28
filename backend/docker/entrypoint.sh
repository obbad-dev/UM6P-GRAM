#!/bin/bash
set -e

# The previous development template shipped with a short placeholder.
if [[ ${NODE_ENV:-} == development && ( -z ${SESSION_SECRET:-} || ${SESSION_SECRET:-} == 'example-secret-key' ) ]]; then
  key=/var/lib/um6pgram-auth/session-secret
  (
    flock -x 9
    if [[ ! -s "$key" ]]; then
      umask 077
      openssl rand -hex 32 > "$key.tmp"
      mv "$key.tmp" "$key"
    fi
  ) 9>"$key.lock"
  SESSION_SECRET=$(<"$key")
  export SESSION_SECRET
fi

echo "📦 Installing dependencies..."
npm ci

echo "Preparing the auth database..."
./node_modules/.bin/prisma generate --config prisma7.config.ts
./node_modules/.bin/prisma migrate deploy --config prisma7.config.ts

echo "🚀 Starting backend in dev mode..."
exec npm run start:dev
