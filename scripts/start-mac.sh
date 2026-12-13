#!/usr/bin/env bash
# Builds and starts Prelegal in Docker.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  echo "Warning: .env not found; copy .env.example to .env to configure API keys." >&2
fi

docker compose up -d --build
echo "Prelegal is running at http://localhost:8000"
