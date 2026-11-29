# Virtual Staging

Virtual staging for Nova Scotia listings. This repository currently contains the Phase 0
skeleton: a minimal Next.js App Router app and the complete local Docker development stack.
Effect, the real schema, the render pipeline, and the Redis-backed worker arrive in later
tickets.

## Local development

Prerequisites: Docker Engine with Compose v2. You do not need Node, pnpm, Postgres, Redis,
MinIO, or Mailpit installed on the host.

```sh
./scripts/dev/bootstrap.sh
```

The bootstrap script checks Docker, creates `.env` from `.env.example` when missing, builds
the development image, installs dependencies into the `node_modules` volume, starts the
stack, waits for healthchecks, runs migrations and seeds, and prints the service URLs.

| Service | URL |
| --- | --- |
| App | http://localhost:3000 |
| MinIO console | http://localhost:9001 |
| Mailpit | http://localhost:8025 |

`docker compose up -d --wait` is also safe to run directly once the stack has been built and
the `node_modules` volume populated by the bootstrap script.

## Profiles

The on-demand and optional services are profile-gated:

```sh
# Unit tests (reuses the dev image)
docker compose --profile test run --rm tests

# Playwright smoke test (Chromium-only e2e image)
docker compose --profile e2e run --rm e2e

# Stripe CLI webhook forwarding to app:3000/api/stripe/webhook
docker compose --profile payments up stripe
```

The Stripe profile requires a test-mode `STRIPE_SECRET_KEY` in `.env`. The core stack boots
without it.

## Reset

`docker compose down -v` removes the containers, network, and named volumes. Run
`./scripts/dev/bootstrap.sh` again for a clean stack; the script is idempotent.

## Stack notes

- Runtime: Node 22 LTS with pnpm. Source is bind-mounted at `/app`; `node_modules` and
  `.next` use named volumes so native modules stay Linux-native and hot reload works.
- Postgres 16, Redis 7, and MinIO use named volumes and healthchecks. Redis 7 is
  pinned by digest from Google's Docker Hub mirror (`mirror.gcr.io`) because Docker
  Hub anonymous pulls were rate-limited during setup; the digest matches the Docker
  Hub image.
- `minio-init` creates the private bucket and exits; `migrate` runs the placeholder
  migration and seed and exits. Both are one-shot services with `depends_on` completion
  conditions.
- MinIO server operations use `S3_ENDPOINT=http://minio:9000`; browser-facing signed URLs
  use `S3_PUBLIC_ENDPOINT=http://localhost:9000`.
- Mailpit catches SMTP on 1025 and serves its web UI on 8025.
- The worker is a process-liveness placeholder (`restart: unless-stopped`, no HTTP
  healthcheck); ticket #13 replaces it with the Redis-backed render consumer.
- The migration runner creates a small `_bootstrap` table only to prove database
  connectivity; ticket #5 replaces it with the real schema and seeds.
- Production images use Next.js `output: 'standalone'` and run as the non-root `node` user.
  The `prod` and `worker` targets are the deployed artifacts; `tests` reuses the `dev`
  image.
- `.env` is ignored by git. `.env.example` contains local-only defaults; never commit real
  secrets.

## E2E hostname

Playwright runs inside the compose network and targets `http://app.test:3000`, a network
alias for the `app` service. Chromium HSTS-preloads the bare `app` hostname (the `.app` TLD),
which upgrades `http://app:3000` to HTTPS and fails with `ERR_SSL_PROTOCOL_ERROR`. The alias
keeps the test container-to-container; `localhost` is never used.

## MinIO image

The official `minio/minio` image was unavailable from public registries during setup
(Docker Hub repository unavailable; Quay required authentication). The stack uses the
`pgsty/minio` community fork of MinIO (RELEASE.2026-08-04), pinned by digest. It exposes
the same S3 API and MinIO console, and includes the `mc` client used by `minio-init`.
