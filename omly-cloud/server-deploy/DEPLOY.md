# OmlyDesk Connection Server — Deployment Guide

Self-hosted RustDesk server (OSS) for **OmlyDesk**: the ID/rendezvous server
(`hbbs`) plus the relay server (`hbbr`), run with Docker Compose on a fresh VPS.

This gives OmlyDesk clients their own private ID server and relay, so sessions
never touch RustDesk's public infrastructure.

- `hbbs` — ID registration, heartbeat, NAT-type detection, hole punching (P2P setup).
- `hbbr` — relay; carries the session when a direct P2P connection can't be made.

> Ports and components below were verified against the official docs at
> https://rustdesk.com/docs/en/self-host/rustdesk-server-oss/docker/

---

## 0. Before you start — the one human gate

You need two things this guide can't create for you:

1. **A VPS** (a small cloud server). 1 vCPU / 1 GB RAM is enough; bandwidth
   matters more than CPU because relayed sessions pass through it. Give it a
   **static public IP**. Ubuntu 22.04/24.04 LTS is a fine base.
2. **A domain / subdomain you control**, pointed at that VPS. Use a domain
   (not a bare IP) for the ID server and relay so you can move or scale the
   server later **without rebuilding and re-distributing every client**.

Recommended DNS `A` records (both point at the VPS public IP for a single box):

| Record                              | Points to      | Used as                     |
|-------------------------------------|----------------|-----------------------------|
| `id.omlydesk.omly.finance`          | VPS public IP  | ID Server in the client     |
| `relay.omlydesk.omly.finance`       | VPS public IP  | Relay (`RELAY_HOST`)        |

> The **server key pair is generated on first run** (see step 5). That public
> key is the other thing clients need, and it does not exist until the server
> has started once.

---

## 1. Install Docker on the VPS

```bash
# As root (or with sudo) on Ubuntu/Debian:
curl -fsSL https://get.docker.com | sh
docker --version
docker compose version    # Compose v2 ships with modern Docker
```

## 2. Copy these files onto the VPS

Put the contents of this `server-deploy/` folder in, say, `/opt/omlydesk/`:

```bash
mkdir -p /opt/omlydesk && cd /opt/omlydesk
# ...copy docker-compose.yml, .env.example, omlydesk.sh, DEPLOY.md here...
chmod +x omlydesk.sh
```

## 3. Configure

```bash
cp .env.example .env
nano .env     # set RELAY_HOST and ID_SERVER to your domains, set TZ
```

`RELAY_HOST` is the relay's public host (e.g. `relay.omlydesk.omly.finance`).
`hbbs` is launched as `hbbs -r ${RELAY_HOST}:21117`, so it advertises this
relay to clients. Port `21117` is appended for you — put only the host.

## 4. Open the firewall

Open these on the VPS firewall **and** your cloud provider's security group.

**Required:**

| Port    | Proto | Service                                               |
|---------|-------|-------------------------------------------------------|
| `21115` | TCP   | hbbs — NAT type test                                  |
| `21116` | TCP   | hbbs — hole punching / connection service             |
| `21116` | UDP   | hbbs — ID registration & heartbeat                    |
| `21117` | TCP   | hbbr — relay service                                  |

**Optional — only if you enable the web client:**

| Port    | Proto | Service                          |
|---------|-------|----------------------------------|
| `21118` | TCP   | hbbs — web client support        |
| `21119` | TCP   | hbbr — web client support        |

> Expose 21118/21119 **only** behind a reverse proxy that sets `X-Real-IP`,
> and firewall them so only the proxy can reach them. If you don't use the web
> client, keep them closed.

**Pro-only (do not open on OSS):** `21114/TCP` is the web console, available
only in RustDesk Server **Pro**. This OSS deployment does not use it.

Example with `ufw`:

```bash
ufw allow 21115/tcp
ufw allow 21116/tcp
ufw allow 21116/udp
ufw allow 21117/tcp
# Optional web client (only behind a reverse proxy):
# ufw allow 21118/tcp
# ufw allow 21119/tcp
ufw reload
```

## 5. Bring it up and read the public key

```bash
./omlydesk.sh up        # pulls images, starts hbbs+hbbr, then prints the key
```

On first start, `hbbs` generates an Ed25519 key pair in the data volume:

- `./data/id_ed25519`      — **private key** (keep secret, back it up)
- `./data/id_ed25519.pub`  — **public key** (clients need this)

Read the public key any time:

```bash
./omlydesk.sh key
# or directly:
cat ./data/id_ed25519.pub
# or from the logs:
docker compose logs hbbs | grep -i 'Key:'
```

## 6. Configure OmlyDesk clients

In each client's network settings:

- **ID Server:** `id.omlydesk.omly.finance`
- **Relay Server:** `relay.omlydesk.omly.finance` (leave blank to use the `-r` default)
- **Key:** the contents of `id_ed25519.pub` from step 5

> Because clients point at a **domain**, you can later move the server to new
> hardware (repoint DNS) or add relay capacity **without rebuilding clients**.

## 7. Verify

```bash
./omlydesk.sh status    # both containers "Up"
./omlydesk.sh logs      # watch registrations/heartbeats arrive
```

Connect two clients configured as above and start a session.

---

## Scaling — adding relay nodes in other regions

A session is relayed through `hbbr` when the two peers can't connect directly.
Relay traffic is bandwidth-heavy and latency-sensitive, so for users spread
across regions you add **extra relay (`hbbr`) nodes** near them. There is one
ID server (`hbbs`); it steers each client to a relay.

RustDesk supports multiple relays via the **`rendezvous_servers`** mechanism:
`hbbs` measures the latency from each client to each known relay and hands the
client the **lowest-latency** relay. So "nearest relay" is automatic once the
relays are registered with the ID server.

### How to add a relay in another region

1. **Spin up a second VPS** in the target region (e.g. EU, US). Open the relay
   port on it: **`21117/TCP`** (plus `21119/TCP` only if you use the web client
   behind a proxy). A pure relay node does **not** need 21115/21116.

2. **Run only `hbbr`** on that VPS. A minimal `docker-compose.yml`:

   ```yaml
   services:
     hbbr:
       container_name: omlydesk-hbbr
       image: rustdesk/rustdesk-server:latest
       command: hbbr
       volumes:
         - ./data:/root
       network_mode: host
       restart: always
   ```

   Give it its own domain, e.g. `relay-eu.omlydesk.omly.finance`.

3. **Tell the ID server about every relay.** On the main box, start `hbbs`
   with a comma-separated relay list via `-r`:

   ```bash
   # hbbs command becomes, e.g.:
   hbbs -r relay.omlydesk.omly.finance:21117,relay-eu.omlydesk.omly.finance:21117
   ```

   In `docker-compose.yml` you can drive this from `.env`, e.g. set
   `RELAY_HOST` to the comma-separated list, or hard-code the extra relays in
   the `command:` line. `hbbs` then distributes clients to the nearest relay by
   measured latency.

4. **Keep the key pair consistent.** All nodes in one OmlyDesk deployment must
   share the **same** `id_ed25519` / `id_ed25519.pub`. Copy the `./data` key
   files from the main box to each relay node's `./data` before first start, so
   every node presents the same public key clients already trust.

> Scale the **relay (`hbbr`)** horizontally for capacity and regional reach.
> The ID server (`hbbs`) stays single; for its own high availability, run it on
> a reliable host and back up `./data` (keys + sqlite).

---

## Operations

| Task                 | Command                      |
|----------------------|------------------------------|
| Start / update       | `./omlydesk.sh up`           |
| Stop                 | `./omlydesk.sh down`         |
| Restart              | `./omlydesk.sh restart`      |
| Follow logs          | `./omlydesk.sh logs`         |
| Show public key      | `./omlydesk.sh key`          |
| Container status     | `./omlydesk.sh status`       |

**Back up** the `./data` directory — it holds the key pair (`id_ed25519*`) and
the `db_v2.sqlite3` database. Lose the key and every client must be
reconfigured with the new one.

**Upgrade:** `./omlydesk.sh up` re-pulls `rustdesk/rustdesk-server:latest` and
recreates the containers; `./data` (and your keys) persist across upgrades.
