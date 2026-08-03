#!/usr/bin/env bash
# Pull latest code and rebuild/restart the Docker stack.
# Usage: ./deploy.sh
set -euo pipefail

cd "$(dirname "$0")"

echo "==> Pulling latest code from git"
git pull --ff-only

echo "==> Copying .env if missing"
if [ ! -f .env ]; then
  if [ -f .env.example ]; then
    cp .env.example .env
    echo "    Created .env from .env.example (please review the secrets)"
  else
    echo "    ERROR: .env.example missing, cannot bootstrap .env"
    exit 1
  fi
fi

echo "==> Building images"
docker compose build

echo "==> Starting stack"
docker compose up -d

echo "==> Done. Open: https://${NEW_OPENIMIS_HOST:-localhost}"
