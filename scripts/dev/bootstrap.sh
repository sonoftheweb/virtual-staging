#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

fail() {
  echo "bootstrap: $*" >&2
  exit 1
}

command -v docker >/dev/null 2>&1 || fail "Docker is not installed. Install Docker Engine with Compose v2."
docker info >/dev/null 2>&1 || fail "Docker daemon is not running. Start Docker and retry."
docker compose version >/dev/null 2>&1 || fail "Docker Compose v2 is required (docker compose)."

if [ ! -f .env ]; then
  cp .env.example .env
  echo "bootstrap: created .env from .env.example"
fi

echo "bootstrap: building the development image"
docker compose build app

echo "bootstrap: ensuring pnpm dependencies match pnpm-lock.yaml"
docker compose run --rm --no-deps -e CI=true app sh -lc '
  set -eu
  lock_hash="$(sha256sum pnpm-lock.yaml | cut -d" " -f1)"
  if [ "$(cat node_modules/.lock-hash 2>/dev/null || true)" != "$lock_hash" ]; then
    pnpm install --frozen-lockfile
    printf "%s" "$lock_hash" > node_modules/.lock-hash
  else
    echo "bootstrap: dependencies already match pnpm-lock.yaml"
  fi
'

echo "bootstrap: starting the stack and waiting for healthchecks"
docker compose up -d --wait --wait-timeout 300

echo "bootstrap: running migrations and seeds"
docker compose run --rm --no-deps migrate

echo
echo "bootstrap: stack is ready"
echo "  App:           http://localhost:3000"
echo "  MinIO console: http://localhost:9001"
echo "  Mailpit:       http://localhost:8025"
echo
echo "bootstrap: useful commands"
echo "  Tests:  docker compose --profile test run --rm tests"
echo "  E2E:    docker compose --profile e2e run --rm e2e"
echo "  Stripe: docker compose --profile payments up stripe"
echo "  Reset:  docker compose down -v"
