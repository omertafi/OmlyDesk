# OmlyDesk — Data Model

The license/accounts server owns all persistent data in **PostgreSQL** (Supabase), accessed through **Prisma**. This document describes the tables, their fields and their relations. It is the source of truth for `prisma/schema.prisma`.

Conventions:
- All ids are UUID (`uuid` default `gen_random_uuid()`).
- All tables carry `created_at` and `updated_at` (`timestamptz`, defaults `now()`).
- Money is stored in minor units where relevant; here plan prices are stored as a decimal AED amount plus a currency code.

---

## Entity overview

```
plans ──< licenses >── users ──< devices ──< sessions
                                   │
admins (separate)                  └─ (a device belongs to one user)
```

- A **user** has at most one active **license**, which points to one **plan**.
- A **user** owns many **devices** (bounded by the plan's `max_devices`).
- A **device** has many **sessions** (remote-control sessions), each with a duration used for daily-quota accounting.
- **admins** are OMLY staff and are kept separate from end-user accounts.

---

## 1. `users`
End-user accounts (people who use the OmlyDesk client).

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | |
| `email` | text, unique, not null | login identifier |
| `password_hash` | text, not null | argon2/bcrypt hash |
| `full_name` | text | |
| `status` | enum (`active`, `suspended`, `deleted`) | default `active` |
| `email_verified_at` | timestamptz, nullable | |
| `reset_token` | text, nullable | for forgot-password |
| `reset_token_expires_at` | timestamptz, nullable | |
| `created_at` / `updated_at` | timestamptz | |

Relations: `users 1───* devices`, `users 1───1 licenses` (current), `users 1───* sessions` (through devices).

---

## 2. `admins`
OMLY staff who use the admin dashboard. Separated from `users` so end users can never hold admin rights.

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | |
| `email` | text, unique, not null | |
| `password_hash` | text, not null | |
| `full_name` | text | |
| `role` | enum (`superadmin`, `admin`, `support`) | default `admin` — scopes what admin endpoints are allowed |
| `status` | enum (`active`, `disabled`) | default `active` |
| `last_login_at` | timestamptz, nullable | |
| `created_at` / `updated_at` | timestamptz | |

---

## 3. `plans`
The catalogue of subscription plans. Seeded with the four OMLY plans but editable by admins.

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | |
| `code` | text, unique, not null | `client_free`, `daily_free`, `basic`, `pro` |
| `name` | text, not null | display name |
| `max_devices` | int, not null | device cap for the plan |
| `daily_minutes_limit` | int, nullable | null = unlimited; e.g. `60` for `daily_free` |
| `price_amount` | numeric(10,2), not null | monthly price; `0` for free plans |
| `price_currency` | text, not null | `AED` |
| `billing_period` | enum (`none`, `monthly`) | `none` for free plans |
| `is_active` | boolean | default `true` — hide retired plans |
| `created_at` / `updated_at` | timestamptz | |

**Seed values**

| code | name | max_devices | daily_minutes_limit | price_amount | currency | billing_period |
|------|------|-------------|---------------------|--------------|----------|----------------|
| `client_free` | Client (Free) | 3 | `null` | 0.00 | AED | none |
| `daily_free` | Daily (Free) | 1 | 60 | 0.00 | AED | none |
| `basic` | Basic | 2 | `null` | 29.00 | AED | monthly |
| `pro` | Pro | 5 | `null` | 79.00 | AED | monthly |

---

## 4. `licenses`
Binds a user to a plan for a period. One **current/active** license per user.

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | |
| `user_id` | uuid FK → `users.id`, not null | |
| `plan_id` | uuid FK → `plans.id`, not null | |
| `license_key` | text, unique, not null | opaque key the client can activate with |
| `status` | enum (`active`, `expired`, `cancelled`) | default `active` |
| `starts_at` | timestamptz, not null | |
| `expires_at` | timestamptz, nullable | null = no expiry (free plans) |
| `created_at` / `updated_at` | timestamptz | |

Relations: `licenses *───1 users`, `licenses *───1 plans`.
Index: unique partial index on `(user_id)` where `status = 'active'` to enforce one active license per user.

---

## 5. `devices`
A machine registered to a user through the client. Device count per user is capped by the plan's `max_devices`.

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | |
| `user_id` | uuid FK → `users.id`, not null | |
| `device_fingerprint` | text, not null | stable hardware/install id from the client |
| `rustdesk_id` | text, nullable | the RustDesk peer ID, for correlation |
| `name` | text | user-friendly label |
| `platform` | enum (`windows`, `macos`, `linux`, `android`, `ios`) | |
| `app_version` | text | client build version |
| `status` | enum (`active`, `revoked`) | default `active` |
| `last_seen_at` | timestamptz, nullable | updated by heartbeat |
| `created_at` / `updated_at` | timestamptz | |

Relations: `devices *───1 users`, `devices 1───* sessions`.
Index: unique on `(user_id, device_fingerprint)` so the same machine registers once per user.

---

## 6. `sessions`
A single remote-control session, used both as an audit record and as the basis for daily-quota accounting.

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | returned to the client as `session_id` |
| `device_id` | uuid FK → `devices.id`, not null | the controlling device |
| `user_id` | uuid FK → `users.id`, not null | denormalized for fast daily sums |
| `peer_rustdesk_id` | text, nullable | the controlled peer |
| `status` | enum (`active`, `ended`, `aborted`) | default `active` |
| `started_at` | timestamptz, not null | default `now()` |
| `ended_at` | timestamptz, nullable | set on stop |
| `duration_seconds` | int, nullable | computed on stop (also recomputed from heartbeats for crashed sessions) |
| `quota_day` | date, not null | the local calendar day the session counts against (for daily-limit grouping) |
| `created_at` / `updated_at` | timestamptz | |

Relations: `sessions *───1 devices`, `sessions *───1 users`.
Index: `(user_id, quota_day)` to make "minutes used today" a fast aggregate.

**Daily-quota rule:** for a plan with `daily_minutes_limit` set, the server sums `duration_seconds` of today's `ended` sessions plus elapsed time of the current `active` session for `(user_id, quota_day = today)`. If that meets or exceeds the limit, `sessions/start` returns `403 quota_exceeded`.

---

## 7. Relations summary

| From | To | Cardinality |
|------|----|-------------|
| `licenses.user_id` | `users.id` | many licenses historically, one active → 1 user |
| `licenses.plan_id` | `plans.id` | many → 1 |
| `devices.user_id` | `users.id` | many → 1 |
| `sessions.device_id` | `devices.id` | many → 1 |
| `sessions.user_id` | `users.id` | many → 1 (denormalized) |

`admins` has no FK to the user-side tables by design.
