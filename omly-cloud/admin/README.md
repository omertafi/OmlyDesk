# OmlyDesk — لوحة إدارة OMLY (Super-Admin Web App)

واجهة الإدارة المركزية لمنتج **OmlyDesk** (سطح المكتب البعيد المُخصّص لشركة OMLY للمحاسبة).
تطبيق React + Vite + TypeScript، عربي بالكامل واتجاه RTL، بهوية OMLY الدافئة.

This is the **frontend only** — the super-admin console that talks to the OmlyDesk
license server. It does **not** include the backend, the desktop client, or the
connection server.

---

## Screens (6)

| المسار | الشاشة | الوصف |
|--------|--------|-------|
| `/` | لوحة التحكم (Dashboard) | مؤشرات، اتجاه الاتصالات الأسبوعي، النشاط الأخير |
| `/licenses` | التراخيص والأكواد (Licenses) | قائمة الأكواد، النسخ، إنشاء أكواد جديدة |
| `/devices` | الأجهزة (Devices) | كل الأجهزة المسجّلة، تصفية، حظر جهاز |
| `/blocked` | الأجهزة المحظورة (Blocked) | المحظورة فقط مع السبب ورفع الحظر |
| `/users` | المستخدمون (Users) | تفعيل / إيقاف، ربط بباقة |
| `/plans` | الخطط (Plans) | بطاقات الباقات، إنشاء / تعديل |
| `/login` | تسجيل الدخول | دخول المشرف (لا تُخزَّن كلمات المرور في الكود) |

---

## Running

```bash
npm install
npm run dev        # http://localhost:5174  (mocks on by default)
```

Build & preview:

```bash
npm run build      # type-checks then builds to dist/
npm run preview
npm run typecheck  # types only
```

### Environment

Copy `.env.example` → `.env` (or edit `.env.development`):

```ini
VITE_API_URL=https://license.omlydesk.com   # base; the client appends /api/v1
VITE_USE_MOCKS=true                          # true = run on fixtures, no backend
```

- **`VITE_USE_MOCKS=true`** (default): the whole app runs on an in-memory mock
  layer with realistic data, so it demos before the real API exists. Any
  email/password signs in.
- **`VITE_USE_MOCKS=false`**: all calls go to `${VITE_API_URL}/api/v1` with a
  `Bearer` token from `/auth/login`.

No secrets are hardcoded. The auth token lives in `localStorage` only after login.

---

## License-server contract (`/api/v1`)

Implemented in `src/api/http.ts`; mirrored by `src/api/mock.ts`.

```
POST /auth/login
GET  /admin/stats
GET  /admin/users            POST /admin/users/:id/activate
                             POST /admin/users/:id/suspend
                             POST /admin/users/:id/assign-plan   { planId }
GET  /admin/licenses         POST /admin/licenses                { planId, seats, quantity, expiresAt? }
GET  /admin/devices          POST /admin/devices/:id/block       { reason }
                             POST /admin/devices/:id/unblock
GET  /admin/plans            POST /admin/plans                   (upsert)
```

Shared request/response shapes live in `src/api/types.ts` — the single source of
truth for both transports and all screens.

---

## Structure

```
src/
  api/        types.ts · contract.ts · http.ts · mock.ts · fixtures.ts · index.ts
  components/ Shell · Icon · Modal · Toast · Badges · States · PageHeader · Toolbar · DeviceBits
  features/
    auth/      AuthContext · LoginPage · RequireAuth (routes/)
    dashboard/ DashboardPage · StatCard · TrendChart
    licenses/  LicensesPage
    devices/   DevicesPage
    blocked/   BlockedPage
    users/     UsersPage
    plans/     PlansPage
  lib/        config · session · format · useAsync
  routes/     AppRoutes · RequireAuth
  styles/     tokens.css · global.css
```

Screens depend on the `AdminApi` interface (`src/api/contract.ts`), never on a
concrete transport — swapping mocks for HTTP is one env flag.

---

## Brand

Linen `#FBF7F4`, cards `#FFFFFF`, bronze accent `#9A7455` (walnut hover `#70553F`),
espresso text `#2B2420`, hairlines `#EFE4DB`, success `#3F7A58`, terracotta
`#B5503C`. Fonts: Alata (wordmark), Jost (numbers), Tajawal (Arabic). Tokens in
`src/styles/tokens.css`.
