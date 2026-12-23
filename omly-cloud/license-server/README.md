# OmlyDesk License / Activation / Accounts Server

Private backend for **OmlyDesk** (OMLY's branded remote-desktop product, a fork
of RustDesk). It issues and validates licenses, activates devices, enforces
device limits and daily-time quotas, and provides an admin API for managing
users, licenses, devices and plans.

> This repo is the **license/accounts server only**. It does not include the
> OmlyDesk client, the admin UI, or the relay/connection server.

## Stack

- **Node 20** + **TypeScript** (ES modules)
- **Fastify 5** (HTTP), **@fastify/jwt** (auth), **@fastify/cors**, **@fastify/helmet**, **@fastify/rate-limit**
- **Prisma 6** + **PostgreSQL** (Supabase-compatible)
- **Zod** (request validation), **bcryptjs** (password hashing)
- **Vitest** (tests)

## Architecture (layers)

```
src/
  routes/        HTTP endpoints — parse (Zod) → call service → serialize response
  services/      business logic (activation, quotas, admin ops) — no HTTP, no SQL
  repositories/  data access — the ONLY place that talks to Prisma per entity
  schemas/       Zod request schemas
  lib/           env, prisma client, errors, password, codes, time, serialize
  plugins/       cross-cutting Fastify plugins (auth/JWT, error handler)
  types/         Fastify type augmentation
prisma/          schema.prisma + seed.ts
tests/           unit + service tests (repositories mocked; no DB needed)
```

Each layer only depends on the one below it. Swapping the database or the HTTP
framework touches one layer, not the whole codebase.

## Getting started

### 1. Install

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# edit .env — at minimum set DATABASE_URL, DIRECT_URL, JWT_SECRET, SUPER_ADMIN_PASSWORD
```

For **Supabase**: use the pooled URL (`:6543`, `?pgbouncer=true`) for
`DATABASE_URL` and the direct URL (`:5432`) for `DIRECT_URL`.

### 3. Generate client + migrate + seed

```bash
npm run prisma:generate      # generate the Prisma client
npm run prisma:migrate:dev   # create & apply the initial migration (dev)
npm run prisma:seed          # seed plans + super-admin from .env
```

In production use `npm run prisma:migrate` (`prisma migrate deploy`).

### 4. Run

```bash
npm run dev     # watch mode (tsx)
# or
npm run build && npm start
```

Server listens on `http://localhost:3000` by default.

### 5. Test / typecheck

```bash
npm test        # vitest (no database required — repositories are mocked)
npm run typecheck
```

## Seed data

Plans (from `prisma/seed.ts`):

| key           | name        | device_limit | daily_minutes | price_aed | period |
| ------------- | ----------- | ------------ | ------------- | --------- | ------ |
| `client_free` | Client Free | 3            | —             | —         | —      |
| `daily_free`  | Daily Free  | 1            | 60            | —         | —      |
| `basic`       | Basic       | 2            | —             | 29        | month  |
| `pro`         | Pro         | 5            | —             | 79        | month  |

Plus one **super-admin** from `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD`.

## API

Base path: `/api/v1`. All responses are JSON. Errors use a stable shape:

```json
{ "error": { "code": "device_limit_reached", "message": "...", "details": { } } }
```

### Health
- `GET /health` — liveness
- `GET /ready` — readiness (checks DB)

### Auth (`/api/v1`)
- `POST /auth/signup` — `{ name, email, password, type? }` → `{ user, token }`
- `POST /auth/login` — `{ email, password }` → `{ user, token }`
- `POST /auth/forgot` — `{ email }` → generic acknowledgement (no enumeration)
- `POST /auth/admin/login` — `{ email, password }` → `{ admin, token }`

### Activation
- `POST /activate` — `{ code, device_uid, os, name }`
  Validates the code + plan, enforces `device_limit`, binds the device, returns
  `{ token, device, license, plan }`. Re-activating the same device on the same
  license is idempotent (no extra seat).

### Devices & sessions
- `POST /devices/register` — `{ device_uid, name, os, ip? }`
- `POST /devices/:id/heartbeat` — refreshes `last_seen`; runs quota enforcement
  (stops the open session if the daily cap is hit) → `{ device, quota, sessionStopped }`
- `POST /sessions/start` — `{ device_uid }` → `{ session, quota }`
  (denied with `daily_quota_exceeded` when a capped plan is out of minutes)
- `POST /sessions/stop` — `{ session_id }` → `{ session }` (records minutes)

### Admin (`/api/v1/admin`, requires admin JWT)
- `GET /admin/users` · `POST /admin/users/:id/activate|suspend|assign-plan`
- `GET /admin/licenses` · `POST /admin/licenses` (generate a code)
- `GET /admin/devices` · `POST /admin/devices/:id/block|unblock`
- `GET /admin/plans` · `POST /admin/plans` (**super-admin only**)
- `GET /admin/stats`

Send the token as `Authorization: Bearer <jwt>`.

## Quota model

- A plan's `daily_minutes = null` means **unlimited**.
- A capped plan (e.g. `daily_free` = 60) sums the device's session minutes for
  the current **UTC day**. New sessions are denied once the cap is reached, and
  a running session is stopped on the next heartbeat.
- Day boundaries are UTC; change `src/lib/time.ts` to use a different timezone.

## Docker

```bash
docker build -t omlydesk-license-server .
docker run --rm -p 3000:3000 --env-file .env omlydesk-license-server
```

The image runs `prisma migrate deploy` on boot, then starts the server. Seed
separately (`npm run prisma:seed`) the first time.

## Security notes

- Secrets come only from environment variables; nothing is hard-coded.
- Password hashes are never serialized into responses (`src/lib/serialize.ts`).
- `helmet` sets security headers; per-IP rate limiting is enabled outside tests.
- JWTs separate the **user** and **admin** principal spaces via a `kind` claim.
