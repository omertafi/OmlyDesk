# OmlyDesk

OmlyDesk is OMLY's branded remote-desktop product, built as a **private fork of [RustDesk](https://github.com/rustdesk/rustdesk)**. It lets a user remotely view and control another machine, while OMLY controls **who** may connect, **how many** devices they may use, and **how long per day**, through its own license/accounts layer.

This repository is a **monorepo**: the RustDesk client lives at the repo root (so it tracks upstream cleanly), and everything OMLY adds lives under `omly-cloud/`.

---

## The 4 components

| # | Component | Tech | What it does |
|---|-----------|------|--------------|
| 1 | **RustDesk client** | Rust + Flutter (upstream fork) | The desktop/mobile app the end user installs. OMLY-branded. On launch it talks to the **license server** to activate and check its plan/quota, then connects through the **connection server** for the actual remote session. |
| 2 | **Connection server** (`hbbs` + `hbbr`) | RustDesk server binaries (Rust) | The rendezvous/signal server (`hbbs`) and the relay server (`hbbr`). They broker the peer-to-peer connection and relay traffic when a direct connection is not possible. Self-hosted on a VPS so all remote traffic stays on OMLY infrastructure. |
| 3 | **License / accounts server** | Node.js + TypeScript + Fastify + Prisma + PostgreSQL (Supabase) | The brain of the product. Owns users, admins, plans, licenses, devices and session records. Issues JWTs, activates devices, enforces the **daily quota**, and serves the admin app. Exposes a REST API under `/api/v1`. |
| 4 | **Admin web app** | React + Vite + TypeScript | The OMLY staff dashboard. Manages users, licenses, devices and plans, and shows usage stats. Talks only to the license server's admin API with an admin JWT. |

---

## How they fit together

```
                         ┌─────────────────────────┐
                         │   Admin web app (React)  │
                         │   omly-cloud/admin       │
                         └────────────┬─────────────┘
                                      │  admin JWT  (/api/v1/admin/*)
                                      ▼
┌───────────────────┐  activate /    ┌──────────────────────────────┐
│  RustDesk client  │  heartbeat /   │  License / accounts server   │
│  (repo root)      │  quota         │  Fastify + Prisma            │
│                   │───────────────▶│  omly-cloud/license-server   │
│                   │  JWT           │              │               │
└─────────┬─────────┘                └──────────────┼───────────────┘
          │                                         │
          │  remote session                         ▼
          │  (signal + relay)              ┌─────────────────┐
          ▼                                │   PostgreSQL     │
┌───────────────────────────┐             │   (Supabase)     │
│  Connection server         │             └─────────────────┘
│  hbbs (signal) + hbbr      │
│  (relay)  — self-hosted VPS│
└───────────────────────────┘
```

1. **Client → License server**: On launch/activation the client calls the license server to register the device, confirm the user's plan, and read its daily-quota allowance. Each remote session asks the license server to **start** (quota check) and **stop** (record usage).
2. **Client → Connection server**: The actual remote-control traffic flows through `hbbs`/`hbbr`. The client is configured with the connection server's address and public key.
3. **Admin → License server**: OMLY staff manage everything through the admin app, which calls the license server's admin API.

The license server and the connection server are **independent**: the connection server moves pixels and input; the license server decides whether a session is allowed to exist.

---

## Folder map

```
/                           # RustDesk client (upstream fork) — repo root
├── src/                    #   client Rust source (upstream)
├── flutter/                #   client Flutter UI (upstream)
├── ...                     #   other upstream client files
│
└── omly-cloud/             # Everything OMLY adds
    ├── license-server/     # Node/TS/Fastify/Prisma license & accounts API
    │   ├── prisma/         #   schema.prisma + migrations
    │   ├── src/            #   routes, services, auth, quota logic
    │   └── package.json
    │
    ├── admin/              # React + Vite + TS admin dashboard
    │   ├── src/
    │   └── package.json
    │
    ├── server-deploy/      # Connection server (hbbs/hbbr) deploy assets
    │   ├── docker-compose.yml
    │   └── .env.example    #   externalized config
    │
    └── docs/               # These documents
        ├── README.md
        ├── ARCHITECTURE.md
        ├── DATA-MODEL.md
        ├── API.md
        └── DEPLOYMENT.md
```

> Keeping the client fork at the repo root means `git` merges from upstream RustDesk stay simple; all OMLY-specific code is quarantined under `omly-cloud/`.

---

## Plans at a glance

| Plan | Code | Max devices | Daily limit | Price |
|------|------|-------------|-------------|-------|
| Client (free) | `client_free` | 3 | — | Free |
| Daily (free) | `daily_free` | 1 | 60 min/day | Free |
| Basic | `basic` | 2 | — | 29 AED/mo |
| Pro | `pro` | 5 | — | 79 AED/mo |

See **DATA-MODEL.md** for how plans are stored and **API.md** for how limits are enforced.

---

## Documents in this folder

- **ARCHITECTURE.md** — the four components, data flow, and the scalability design.
- **DATA-MODEL.md** — database tables, fields and relations.
- **API.md** — the authoritative `/api/v1` contract (payloads, JWT, roles).
- **DEPLOYMENT.md** — how all pieces deploy, and the gates that need the user.
