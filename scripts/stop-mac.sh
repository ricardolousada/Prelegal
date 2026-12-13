#!/usr/bin/env bash
# Stops Prelegal. The database is temporary and is recreated on the next start.
set -euo pipefail
cd "$(dirname "$0")/.."

docker compose down
echo "Prelegal stopped."
