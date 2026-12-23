# OmlyDesk — API Contract

Authoritative REST contract for the **license / accounts server**.

- **Base path:** `/api/v1`
- **Transport:** HTTPS/JSON only.
- **Auth:** JWT in `Authorization: Bearer <token>`.
- **Roles / token audiences:**
  - **user token** — issued on user login; `role: "user"`.
  - **device token** — issued on activation, bound to a `device_id`; used for heartbeat and session start/stop.
  - **admin token** — issued on admin login; `role: "admin"` (with sub-role `superadmin` / `admin` / `support`).
- **Errors:** JSON `{ "error": { "code": "snake_case_code", "message": "..." } }` with the matching HTTP status. Common codes: `unauthorized` (401), `forbidden` (403), `not_found` (404), `validation_error` (422), `quota_exceeded` (403), `device_limit_reached` (409), `conflict` (409).

JWT claims (shared shape):
```json
{ "sub": "<uuid>", "role": "user|admin", "aud": "user|device|admin",
  "device_id": "<uuid, device tokens only>", "iat": 0, "exp": 0 }
```

---

## 1. Auth — `/api/v1/auth`  (public)

### POST `/auth/signup`
Create an end-user account.
```json
Request:  { "email": "a@b.com", "password": "...", "full_name": "..." }
200:      { "user": { "id","email","full_name" }, "token": "<user JWT>" }
Errors:   409 conflict (email in use), 422 validation_error
```

### POST `/auth/login`
```json
Request:  { "email": "a@b.com", "password": "..." }
200:      { "user": { "id","email","full_name" }, "token": "<user JWT>",
            "license": { "plan_code","status","expires_at" } }
Errors:   401 unauthorized
```

### POST `/auth/forgot`
Start password reset (emails a reset token). Always 200 to avoid account enumeration.
```json
Request:  { "email": "a@b.com" }
200:      { "ok": true }
```

### POST `/auth/reset`
Complete password reset with the emailed token.
```json
Request:  { "reset_token": "...", "new_password": "..." }
200:      { "ok": true }
Errors:   400 invalid_token, 410 token_expired
```

---

## 2. Activation — `/api/v1/activate`  (user token OR license_key)

### POST `/activate`
Register/attach a device and return the plan, limits and connection-server config. Issues a **device token**.
```json
Request:  {
  "device_fingerprint": "sha256:...",
  "rustdesk_id": "123456789",
  "name": "Mohamed's Laptop",
  "platform": "windows",
  "app_version": "1.0.0",
  "license_key": "OPTIONAL-if-not-using-user-token"
}
Headers:  Authorization: Bearer <user JWT>   (or rely on license_key)

200: {
  "device": { "id","name","status" },
  "device_token": "<device JWT>",
  "plan": { "code":"basic","max_devices":2,"daily_minutes_limit":null },
  "quota": { "daily_minutes_limit": null, "used_minutes_today": 0, "remaining_minutes_today": null },
  "connection_server": { "address":"relay.omlydesk.com:21116", "key":"<server public key>" }
}
Errors:   401 unauthorized, 409 device_limit_reached (over plan.max_devices)
```

---

## 3. Devices — `/api/v1/devices`  (device token, unless noted)

### POST `/devices/register`
Alias used when a user token adds a device without starting a session (same limit checks as activate). Returns a device token.
```json
Request:  { "device_fingerprint","name","platform","app_version" }  (user JWT)
200:      { "device": {...}, "device_token": "<device JWT>" }
Errors:   409 device_limit_reached
```

### GET `/devices`  (user token)
List the authenticated user's devices.
```json
200: { "devices": [ { "id","name","platform","status","last_seen_at" } ] }
```

### POST `/devices/heartbeat`  (device token)
Mark the device online; server updates `last_seen_at` and reconciles any dangling active session.
```json
Request:  { "active_session_id": "<uuid or null>" }
200:      { "ok": true, "quota": { "remaining_minutes_today": 42 } }
```

### POST `/devices/sessions/start`  (device token)
Request permission to begin a remote session. **Enforces the daily quota.**
```json
Request:  { "peer_rustdesk_id": "987654321" }
200: {
  "session_id": "<uuid>",
  "started_at": "2026-12-24T10:00:00Z",
  "remaining_minutes_today": 60      // null when the plan is unlimited
}
Errors:   403 quota_exceeded  (daily limit reached),
          403 forbidden       (device revoked / license inactive)
```

### POST `/devices/sessions/stop`  (device token)
End a session and record its duration; decrements the daily allowance.
```json
Request:  { "session_id": "<uuid>" }
200: {
  "session_id": "<uuid>",
  "ended_at": "2026-12-24T10:45:00Z",
  "duration_seconds": 2700,
  "used_minutes_today": 45,
  "remaining_minutes_today": 15
}
Errors:   404 not_found, 409 already_ended
```

### DELETE `/devices/:id`  (user token)
Revoke/remove one of the user's own devices (frees a slot against `max_devices`).
```json
200: { "ok": true }
```

---

## 4. Admin — `/api/v1/admin`  (admin token required)

All endpoints require `role: "admin"`. Write operations may additionally require sub-role `superadmin` (noted inline). Lists support `?page=&page_size=&q=`.

### Users
- `GET  /admin/users` → `{ "users": [...], "page", "total" }`
- `GET  /admin/users/:id` → full user + current license + devices
- `POST /admin/users` → create a user `{ email, full_name, plan_code }`
- `PATCH /admin/users/:id` → `{ full_name?, status? }` (suspend/reactivate)
- `DELETE /admin/users/:id` → soft-delete (`status=deleted`) — **superadmin**

### Licenses
- `GET  /admin/licenses` → list, filter by `?plan_code=&status=`
- `POST /admin/licenses` → issue a license `{ user_id, plan_code, expires_at? }` (returns `license_key`)
- `PATCH /admin/licenses/:id` → `{ plan_code?, status?, expires_at? }` (upgrade/downgrade/cancel)

### Devices
- `GET  /admin/devices` → list, filter by `?user_id=&status=`
- `PATCH /admin/devices/:id` → `{ status }` (revoke/restore)

### Plans
- `GET  /admin/plans` → the plan catalogue
- `POST /admin/plans` → create a plan `{ code, name, max_devices, daily_minutes_limit, price_amount, price_currency, billing_period }` — **superadmin**
- `PATCH /admin/plans/:id` → edit pricing/limits/`is_active` — **superadmin**

### Stats
- `GET /admin/stats` → dashboard summary
```json
200: {
  "users":   { "total": 0, "active": 0 },
  "devices": { "total": 0, "online": 0 },
  "sessions":{ "today": 0, "minutes_today": 0 },
  "plans":   [ { "code":"basic", "active_licenses": 0 } ]
}
```
- `GET /admin/stats/sessions?from=&to=` → session/usage time series for charts.

---

## 5. Health
- `GET /api/v1/health` (public) → `{ "status": "ok", "time": "..." }` — used by the load balancer.

---

## 6. Enforcement rules (server-side, authoritative)

1. **Device cap:** `activate` / `devices/register` count the user's `active` devices; if `count >= plan.max_devices` → `409 device_limit_reached`.
2. **Daily quota:** `sessions/start` computes minutes used for `(user_id, today)`; if `plan.daily_minutes_limit` is set and `used >= limit` → `403 quota_exceeded`. Unlimited plans (`daily_minutes_limit = null`) skip this check.
3. **License state:** any `sessions/start` requires an `active` license whose `expires_at` is null or in the future, else `403 forbidden`.
4. **Role gate:** `/admin/*` rejects non-admin tokens with `403 forbidden`; sub-role is checked on the noted write endpoints.
