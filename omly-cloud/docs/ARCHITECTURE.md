# OmlyDesk — Architecture

This document describes the four components of OmlyDesk, how data flows between them, and how the system is designed to scale.

---

## 1. Components

### 1.1 RustDesk client (repo root)
- OMLY-branded fork of the RustDesk desktop/mobile client (Rust core + Flutter UI).
- Two independent server relationships:
  - **License server** — for identity, plan and quota.
  - **Connection server** — for the remote session itself.
- Build-time configuration (connection-server address + public key, and the license-server base URL) is injected via environment/CI secrets, **never** hard-coded. This lets OMLY repoint builds without touching source.

### 1.2 Connection server — `hbbs` + `hbbr`
- **`hbbs`** (ID/rendezvous + signal server): registers device IDs, helps two peers find each other, and coordinates NAT hole-punching for a direct P2P connection.
- **`hbbr`** (relay server): relays the encrypted session when a direct connection cannot be established.
- Self-hosted on a VPS. The server key pair is **generated on first run** of `hbbs`; the public key is what clients are built with.
- Stateless with respect to accounts — it knows nothing about plans or quotas. Authorization is the license server's job.

### 1.3 License / accounts server
- Node.js + TypeScript, **Fastify** HTTP framework, **Prisma** ORM, **PostgreSQL** (hosted on **Supabase**).
- Responsibilities:
  - User & admin accounts, authentication (signup/login/forgot), JWT issuance.
  - Plans catalogue and license assignment.
  - Device registration, heartbeat, and the **daily-quota** enforcement for session start/stop.
  - Admin API for the dashboard (users, licenses, devices, plans, stats).
- Exposes REST under base path `/api/v1` (see **API.md**).

### 1.4 Admin web app
- React + Vite + TypeScript SPA.
- Authenticates as an **admin** against the license server and calls only the admin endpoints.
- No direct database access and no contact with the connection server.

---

## 2. Data flow

### 2.1 Activation (client ↔ license server)
```
Client launch
   │  POST /api/v1/activate   { device fingerprint, license_key or user JWT }
   ▼
License server
   │  - find/attach user
   │  - register device (reject if over plan's max devices)
   │  - return plan, device limit, daily limit, and the connection-server address
   ▼
Client caches plan + connection-server config
```

### 2.2 Remote session (client ↔ license server, then client ↔ connection server)
```
User starts a remote session
   │  POST /api/v1/devices/sessions/start   (device JWT)
   ▼
License server checks DAILY QUOTA
   │  - sum today's used minutes for this user/device
   │  - if plan has a daily limit and it is exhausted → 403 quota_exceeded
   │  - else create a `sessions` row (status=active) and return session_id + remaining minutes
   ▼
Client opens the remote connection THROUGH hbbs/hbbr
   │  ...remote control runs over the connection server...
   ▼
Session ends
   │  POST /api/v1/devices/sessions/stop   { session_id }
   ▼
License server records ended_at + duration, decrements remaining daily allowance
```

Heartbeats (`POST /api/v1/devices/heartbeat`) keep the device marked online and let the server reconcile long-running or crashed sessions against the daily quota.

### 2.3 Administration (admin ↔ license server)
```
Admin dashboard (React)
   │  admin JWT in Authorization header
   ▼
License server /api/v1/admin/*
   - list/create/update users, licenses, devices, plans
   - read usage stats
```

---

## 3. Scalability

The system is designed so that **growth is a configuration change, not a rebuild**.

### 3.1 Multiple relays with nearest selection
- Run several `hbbr` relay instances in different regions.
- `hbbs` hands clients a relay list; clients pick the **nearest/fastest** relay (latency probe) so sessions stay close to the user.
- Adding a relay in a new region = deploy another `hbbr` and add it to the relay list via env — no client or server rebuild.

### 3.2 Stateless license API behind a load balancer
- The license server keeps **no in-memory session state**; all state lives in PostgreSQL and the JWTs the clients carry.
- Because every instance is interchangeable, OMLY can run N instances behind a load balancer and scale horizontally under load. Health checks allow rolling restarts with zero downtime.

### 3.3 Managed PostgreSQL
- PostgreSQL is hosted on **Supabase** (managed), so backups, connection pooling and vertical scaling are handled by the provider.
- Prisma connects through a pooled connection string, which keeps connection counts sane when the API scales out.

### 3.4 Everything externalized to env
- Connection-server addresses and key, database URL, JWT secret, relay list, plan pricing overrides, CORS origins — **all read from environment variables**.
- Consequence: spinning up another API node, another relay, or a staging copy is purely a matter of providing a different env file. **Adding a server is config, not a code change.**

### 3.5 Separation of concerns as a scaling lever
- Because the connection server (traffic) and the license server (authorization) scale independently, a spike in remote-session traffic scales relays without touching the API, and a spike in signups/admin load scales the API without touching relays.

---

## 4. Security notes (summary)
- All client↔server HTTP is HTTPS/TLS.
- Remote-session traffic through `hbbs`/`hbbr` is end-to-end encrypted by RustDesk's own protocol; the relay sees only ciphertext.
- Passwords are stored as salted hashes (argon2/bcrypt) — never plaintext.
- JWTs are short-lived for access; roles (`user`, `admin`) gate the admin API. See **API.md**.
- Secrets (JWT secret, DB URL, server key) live only in the deployment environment. See **DEPLOYMENT.md**.
