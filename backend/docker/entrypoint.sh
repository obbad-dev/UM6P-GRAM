#!/bin/bash
set -e

echo "📦 Installing dependencies..."
npm ci

echo "🚀 Starting backend in dev mode..."
exec npm run start:dev
