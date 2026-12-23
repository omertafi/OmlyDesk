# OmlyDesk — Deployment

How the four components deploy together, and — importantly — the **gates that need the user** (things only Mohamed can do: provision accounts, buy domains, hold secrets).

---

## 1. Deployment topology

| Component | Where it runs | How it's deployed |
|-----------|---------------|-------------------|
| Connection server (`hbbs` + `hbbr`) | A **VPS** (OMLY-controlled) | Docker Compose in `omly-cloud/server-deploy/`. Key pair generated on first `hbbs` run. |
| License / accounts server | Node host (Supabase-backed) | Container/Node process; horizontally scalable behind a load balancer. DB = Supabase Postgres. |
| Admin web app | Static hosting / CDN | `vite build` → static assets; points at the license-server API base URL. |
| RustDesk client | End-user machines | Built in CI with injected secrets, distributed as signed installers. |

```
Internet
   │
   ├── relay.omlydesk.com   → VPS: hbbs (21114-21119) + hbbr (21117)
   ├── api.omlydesk.com     → License server (LB → N stateless nodes) → Supabase Postgres
   └── admin.omlydesk.com   → Admin SPA (static) → calls api.omlydesk.com
```

---

## 2. Deploy order

1. **Connection server** on the VPS (generates the server key).
2. **License server** against a Supabase project (needs DB + secrets).
3. **Admin app**, pointed at the license-server API base URL.
4. **Client builds** in CI, injected with the connection-server address + key and the license-server URL.

---

## 3. ⚠️ Gates that need the user

These cannot be completed by the build automation alone — each needs Mohamed to provision an account, buy something, or hold a secret. **Flagged clearly here so they are not forgotten.**

### Gate A — VPS + domain for the connection server
- **User must:** provision a VPS and point a domain/subdomain (e.g. `relay.omlydesk.com`) at it.
- **Key generated on first run:** when `hbbs` starts the first time it writes a key pair (`id_ed25519` / `id_ed25519.pub`). The **public key** must be copied out — the client build and the `activate` response both need it.
- **Action:** run the stack, then record the public key as a secret for the client build (Gate C).

### Gate B — Supabase project + secrets for the license server
- **User must:** create a **Supabase** project and provide:
  - `DATABASE_URL` (pooled connection string),
  - `JWT_SECRET` (a strong random secret for signing tokens),
  - SMTP / email provider credentials (for signup verification & forgot-password).
- **Action:** run `prisma migrate deploy` and seed the four plans.

### Gate C — GitHub secrets for the client build
- **User must:** add repository secrets in GitHub Actions so the client is built pointed at OMLY infrastructure:
  - `OMLY_CONNECTION_SERVER_ADDRESS` (e.g. `relay.omlydesk.com`),
  - `OMLY_CONNECTION_SERVER_KEY` (the public key from Gate A),
  - `OMLY_LICENSE_SERVER_URL` (e.g. `https://api.omlydesk.com`).
- These are injected at build time; **no secret is hard-coded in source.**

### Gate D — Payment gateway (later)
- **User must (when billing goes live):** open a payment-gateway account (e.g. a UAE-supported gateway for the 29 / 79 AED plans) and provide API keys as license-server secrets.
- Until then `basic` / `pro` can be assigned manually by an admin; `client_free` / `daily_free` work with no gateway.

### Gate E — App signing & distribution (later)
- **User must:** obtain code-signing certificates (Windows Authenticode, Apple Developer ID / notarization) and set up store/distribution channels.
- Needed for trusted installers; unsigned dev builds work for testing but warn on install.

> **None of Gates A–E can be done by the build itself.** They are the hand-off points where OMLY must create accounts, buy domains/certs, or paste secrets.

---

## 4. Configuration — everything via env

No component hard-codes infrastructure. Representative variables:

**License server**
```
DATABASE_URL=postgresql://...supabase...
JWT_SECRET=<random>
JWT_ACCESS_TTL=3600
CONNECTION_SERVER_ADDRESS=relay.omlydesk.com:21116
CONNECTION_SERVER_KEY=<server public key>
RELAY_LIST=relay-eu.omlydesk.com,relay-me.omlydesk.com   # for nearest selection
SMTP_URL=smtp://...
CORS_ORIGINS=https://admin.omlydesk.com
PORT=8080
```

**Admin app (build-time)**
```
VITE_API_BASE_URL=https://api.omlydesk.com/api/v1
```

**Connection server (`server-deploy/.env`)**
```
RELAY_SERVERS=relay.omlydesk.com
ENCRYPTED_ONLY=1
# key pair written to ./data on first run
```

Because all of the above is externalized, adding a region, scaling the API, or standing up a staging copy is **a new env file, not a rebuild** (see ARCHITECTURE.md §3).

---

## 5. Post-deploy checklist
- [ ] `hbbs` running; public key recorded (Gate A).
- [ ] Supabase migrated + 4 plans seeded (Gate B).
- [ ] License server `GET /api/v1/health` returns `ok` behind the load balancer.
- [ ] Admin app loads and an admin can log in.
- [ ] A client built via CI with the injected secrets (Gate C) can `activate`, start a session (quota enforced), and connect through the relay.
- [ ] Payment gateway (Gate D) and signing/distribution (Gate E) scheduled for the billing/release phase.
