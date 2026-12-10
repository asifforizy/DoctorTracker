
# Doctor Tracker

A full-stack clinic management dashboard for doctors, their patients, and the analytics that keep a practice visible.

<p>
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" />
  <img alt="React" src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white" />
  <img alt="Express" src="https://img.shields.io/badge/Express-5-000000?logo=express" />
  <img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-Mongoose-47a248?logo=mongodb&logoColor=white" />
</p>

| | |
| --- | --- |
| **Demo login** | `admin@doctortracker.local` / `Admin@12345` |
| **Live app** | https://doctortracker-nu.vercel.app/login |
| **API** | https://doctortracker-nu.vercel.app/ |

---

## Description

**Doctor Tracker** is a practice-management dashboard that lets a clinic owner register doctors, keep a patient record under each doctor, and read the health of the practice at a glance. An admin signs in to a quiet, data-first interface: a doctor list with search and date filters, a profile page per doctor showing everyone under their care, a practice-wide patient register with condition, gender and doctor filters, and a dashboard that turns the register into registrations-over-time, busiest-doctor, condition, gender and age breakdowns. Underneath, it is a typed Express 5 + MongoDB API with JWT sessions, hashed single-use email OTPs, httpOnly refresh-token rotation and Google sign-in, so the UI can stay thin and the rules stay on the server.

---

## Setup Guide

### Prerequisites

| Requirement | Notes |
| --- | --- |
| **Node.js 20+** | Developed on Node 26 |
| **MongoDB** | A local instance or a MongoDB Atlas connection string |
| SMTP account | *Optional.* Without it, verification codes are printed to the server log |
| Google OAuth **Web** client ID | *Optional.* Only needed for Google sign-in |

### 1. Clone

```bash
git clone https://github.com/asifforizy/DoctorTracker.git
cd DoctorTracker
```

### 2. Install both packages

```bash
cd Server && npm install
cd ../client && npm install
cd ..
```

### 3. Create the backend environment file

```bash
cd Server
cp .env.example .env
```

`Server/.env.example` (the canonical template — copy it, don't retype it):

```dotenv
NODE_ENV=development
PORT=5001
APP_NAME=Doctor Tracker

# MongoDB connection (MONGODB_URI wins; DATABASE_URL kept for compatibility)
MONGODB_URI=
DATABASE_URL=

GOOGLE_CLIENT_ID=

# CLIENT_URL = the origin of the Next.js app (scheme + host, no trailing slash)
CLIENT_URL=http://localhost:3000
APP_URL=http://localhost:3000
# Optional: comma-separated list, wins over CLIENT_URL (preview deployments)
CLIENT_URLS=

JWT_ACCESS_SECRET=
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_SECRET=
JWT_REFRESH_EXPIRES_IN=30d

BCRYPT_SALT_ROUNDS=10

# Leave EMPTY: resolves to "lax" in development and "none" in production.
# Never force "none" locally — browsers reject SameSite=None without HTTPS.
COOKIE_SAME_SITE=
REFRESH_COOKIE_NAME=doctor_tracker_refresh

# SMTP (optional). Without it, verification codes are written to the log.
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
EMAIL_SENDER=
SMTP_PASSWORD=

# Email OTP tuning (optional; defaults shown)
EMAIL_VERIFICATION_OTP_LENGTH=6
EMAIL_VERIFICATION_EXPIRES_IN_MINUTES=10
EMAIL_VERIFICATION_MAX_ATTEMPTS=5
EMAIL_VERIFICATION_RESEND_COOLDOWN_SECONDS=60
PASSWORD_RESET_EXPIRES_IN_MINUTES=60

# Redis (reserved for distributed rate limiting)
REDIS_USER=
REDIS_PASSWORD=
REDIS_HOST=
REDIS_PORT=

# Admin created by `npm run seed`
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@doctortracker.local
ADMIN_PASSWORD=Admin@12345
```

Minimum to boot: `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`.

> Generate the two secrets with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

### 4. Seed the admin

```bash
npm run seed
```

Flags override `.env`, so you can pick your own credentials:

```bash
npm run seed -- --email you@example.com --password "YourPass123" --name "Your Name"
```

Re-running is safe — an existing account with that email is promoted to admin, marked verified, and given the new password.

### 5. Start the API

```bash
npm run dev
```

Wait for `MongoDB connected` and the listening log on port **5001**.

### 6. Create the frontend environment file

```bash
cd ../client
cp .env.local.example .env.local
```

`client/.env.local.example`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:5001/api/v1
# Must match Server/.env GOOGLE_CLIENT_ID (a public value, safe in the browser)
NEXT_PUBLIC_GOOGLE_CLIENT_ID=
# Show the demo admin credentials on /login for testers.
# Set to "false" (or delete the block in app/login/page.tsx) before going public.
NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS=true
```

### 7. Start the frontend

```bash
npm run dev
```

Open **http://localhost:3000/login** and sign in with the demo credentials, or press **Use these** on the login page to fill the form.

### 8. *(Optional)* Load demo data

The dashboard is empty on a fresh database. To fill it with 10 doctors and ~49 patients:

```bash
cd ../Server
npm run seed:demo             # add
npm run seed:demo -- --clean  # remove again
```

Demo records all use an `@demo.local` email, so the script only ever creates and deletes its own rows.

### Deploying to production

The two env files are **mirrors of each other**: each one names the *other*
side's origin. A mismatch here is the most common reason a working local app
"breaks after deploy".

| | Where | Must be |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | **client**, in the host's env settings | the **API** origin **+ `/api/v1`** |
| `CLIENT_URL` | **server**, in the host's env settings | the **web app** origin, no trailing slash |

Deployed example (two Vercel projects):

```dotenv
# Frontend project → Settings → Environment Variables
NEXT_PUBLIC_API_URL=https://doctor-tracker-woad.vercel.app/api/v1
NEXT_PUBLIC_GOOGLE_CLIENT_ID=190395737520-xxxxxxxx.apps.googleusercontent.com
NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS=false

# API project → Settings → Environment Variables
NODE_ENV=production
CLIENT_URL=https://doctortracker-nu.vercel.app
COOKIE_SAME_SITE=            # empty → "none" in production
GOOGLE_CLIENT_ID=<same client id as the frontend>
```

**Google sign-in needs the client id in *both* projects.** `GOOGLE_CLIENT_ID`
(server) verifies the ID token; `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (client) renders
the button. With only the server value set, the login page renders no Google
button at all — by design, so a deployment never shows a broken widget.

Checklist and gotchas:

- **`NODE_ENV=production` in the API project.** It drives `secure` cookies,
  the `SameSite` default, error verbosity and Morgan's log format. If a
  deployment pins `NODE_ENV=development`, cookies are set without `Secure`.
- **Env vars are read at build time by Next** for anything prefixed
  `NEXT_PUBLIC_`. Changing `NEXT_PUBLIC_API_URL` requires a **rebuild**, not
  just a restart.
- **`http://localhost:5001` must never reach a deployed build.** If sign-in
  hangs on a deployed site, the built bundle is usually still pointing at
  localhost — check the network tab for the request URL.
- **Different sites need `SameSite=None`.** `app.vercel.app` calling
  `api.vercel.app` is cross-site (each `*.vercel.app` subdomain is a separate
  site), so a `lax` cookie is silently dropped and the session cannot be
  restored on reload. `SameSite=None` requires HTTPS, which production has.
- **CORS follows `CLIENT_URL`.** A new frontend domain (a preview URL, a custom
  domain) must be added to `CLIENT_URLS` or every request fails preflight.
- **`trust proxy` is enabled** so rate limiting sees the real client IP behind
  Vercel/Render/nginx instead of bucketing everyone under the proxy.
- **Set env vars for every environment you deploy** (Production **and**
  Preview). A preview deployment reads Preview-scoped variables only.
- **Authorise the deployed domain in Google Cloud Console** → APIs & Services
  → Credentials → your OAuth *Web* client → **Authorised JavaScript origins**,
  e.g. `https://doctortracker-nu.vercel.app`. Without it the button appears but
  Google rejects the request with `origin_mismatch`.

> Verified against the live deployment: before the fix, `POST /auth/login`
> returned `200` with `SameSite=Lax` and the following `POST
> /auth/refresh-token` returned `401 Refresh token is required`, logging the
> user out on every reload. Production now sets `SameSite=None; Secure` and the
> refresh succeeds.

### Scripts

| Where | Command | Does |
| --- | --- | --- |
| `Server/` | `npm run dev` | API with hot reload (`tsx watch`) |
| `Server/` | `npm run build` | Compile TypeScript to `dist/` |
| `Server/` | `npm start` | Run the compiled API |
| `Server/` | `npm run seed` | Create / repair the admin |
| `Server/` | `npm run seed:demo` | Fill or `--clean` demo doctors and patients |
| `Server/` | `npm run typecheck` | `tsc --noEmit` |
| `client/` | `npm run dev` | Next dev server |
| `client/` | `npm run build` | Production build |
| `client/` | `npm start` | Serve the production build |
| `client/` | `npm run lint` | Biome check |

---

## System Architecture

### High-level

```text
┌──────────────────────────── Browser ────────────────────────────┐
│  Next.js 16 (App Router)                                        │
│                                                                 │
│  app/(shell)/*            ── AppShell: sidebar + top bar        │
│    dashboard  doctors  doctors/[id]  patients                   │
│  app/login  register  verify-email  forgot / reset-password     │
│                                                                 │
│  AuthProvider (lib/auth-context.tsx)                            │
│    user + loading + isAdmin; access token held in memory only    │
│                                                                 │
│  lib/api.ts ── typed fetch wrapper                              │
│    adds `Authorization: Bearer …`, `credentials: include`,      │
│    retries once through /auth/refresh-token on a 401            │
└───────────────────────────────┬─────────────────────────────────┘
                                │  HTTPS / JSON
                                │  Authorization: Bearer <15m access token>
                                │  Cookie: doctor_tracker_refresh (httpOnly)
┌───────────────────────────────▼─────────────────────────────────┐
│  Express 5 API  —  http://localhost:5001/api/v1                 │
│                                                                 │
│  helmet → cors(credentials) → cookieParser → json → morgan      │
│  rate limit → route → validateRequest(zod) → controller         │
│                                                    │            │
│                                       service ─────┘            │
│                                          │                      │
│  routes:                                 ▼                      │
│   /auth        authenticate + bcrypt + jwt    Mongoose models   │
│   /doctors     authenticate + authorize("admin")                │
│   /patients    authenticate + authorize("admin")                │
│   /analytics   authenticate + authorize("admin")                │
└───────────────────────────────┬─────────────────────────────────┘
                                │
                    ┌───────────▼───────────┐
                    │  MongoDB (Mongoose)   │
                    │  users, doctors,      │
                    │  patients, tokens     │
                    └───────────┬───────────┘
                                │
                    ┌───────────▼───────────┐
                    │  SMTP (Nodemailer)    │  OTP + password reset mail
                    └───────────────────────┘
```

### Request lifecycle — "list patients"

1. A page calls `patientApi.list({ search, condition, page, limit })` from `lib/api.ts`.
2. The wrapper attaches the in-memory access token and `credentials: "include"`, then `fetch`es `/patients?…`.
3. `authenticate` verifies the JWT, loads the user, and attaches `req.user`.
4. `authorize("admin")` rejects anything that is not an admin.
5. `validateRequest(listPatientsQuerySchema, "query")` coerces and bounds `page` / `limit` / `sort` before the controller runs.
6. The controller delegates to the service, which builds the Mongo filter and runs the query with the pagination window.
7. `sendResponse` wraps the rows in `{ success, statusCode, message, data, meta }`; the client keeps both `items` and `meta`.
8. On a `401` (expired access token) the wrapper calls `/auth/refresh-token` once — the httpOnly cookie rides along — stores the new access token and replays the original request. A second failure surfaces a real error to the page.

### Auth flow

```text
register ──► user (isEmailVerified: false) ──► OTP hashed into `tokens` ──► email
                                                     │
login ──► password ok? ──► isEmailVerified? ──no──► 403 EMAIL_NOT_VERIFIED
                │                │                 (UI redirects to /verify-email)
                │               yes
                ▼                ▼
        access token (15m, memory) + refresh token (30d, httpOnly cookie, hashed in Mongo)
                                                     │
              on 401 ──► POST /auth/refresh-token ──► revoke old hash, issue a new pair
```

Google sign-in returns an ID token from Google Identity Services; the server verifies it, then creates or links the user and issues the exact same session pair.

### Repository layout

```text
DoctorTracker/
├── client/                        # Next.js app
│   └── src/
│       ├── app/
│       │   ├── (shell)/           # signed-in area, wrapped by AppShell
│       │   │   ├── layout.tsx
│       │   │   ├── dashboard/
│       │   │   ├── doctors/       # list + [id] profile
│       │   │   └── patients/
│       │   ├── login/ register/ verify-email/ forgot-password/ reset-password/
│       │   └── globals.css        # design tokens
│       ├── components/
│       │   ├── kit/               # AppShell, SidebarNav, PageHeader, FilterBar,
│       │   │                      # ListRow, Avatar, Badge, Pagination, …
│       │   ├── charts.tsx         # SVG area / donut / bar charts
│       │   ├── logo.tsx  ui.tsx  modal.tsx  stat-card.tsx
│       │   └── demo-credentials.tsx
│       └── lib/
│           ├── api.ts             # typed client + endpoints
│           └── auth-context.tsx   # session state
│
├── Server/                        # Express API
│   └── src/
│       ├── app.ts  server.ts  seed.ts  seed-demo.ts
│       ├── middleware/            # auth, validateRequest, error handler
│       ├── module/
│       │   ├── auth/  user/  token/
│       │   ├── doctor/  patient/
│       │   └── analytics/
│       └── utils/                 # jwt, cookie, email, crypto, ApiError
│
└── docs/screenshots/              # UI evidence
```

### API surface

| Group | Endpoints |
| --- | --- |
| `/auth` | `register`, `verify-email`, `resend-verification`, `login`, `google`, `forgot-password`, `reset-password`, `refresh-token`, `logout`, `me`, `change-password` |
| `/doctors` *(admin)* | `GET /`, `POST /`, `GET /specializations`, `GET /:id`, `DELETE /:id`, `GET /:id/patients`, `POST /:id/patients`, `DELETE /:id/patients/:patientId` |
| `/patients` *(admin)* | `GET /`, `GET /summary/conditions`, `GET /:id`, `PATCH /:id`, `DELETE /:id` |
| `/analytics` *(admin)* | `GET /overview?days=7..90&top=3..20` |

Every response uses one envelope:

```json
{ "success": true, "statusCode": 200, "message": "…", "data": {}, "meta": {} }
```

---

## Technical Decisions

### 1. A hand-written typed `fetch` layer instead of React Query

**Context.** Three pages need the same thing: server state with filters, pagination, a loading skeleton, and recovery from an expired access token. The obvious choice is React Query (or SWR), which brings caching, deduping, background refetch, and a request layer for free.

**Decision.** Ship `lib/api.ts` — a ~470-line typed wrapper over `fetch`, plus per-page `useEffect` + `useState` loading. React Query is not installed.

**Why:**

- **The token model forced it anyway.** The access token lives in memory and must be re-attached to every request, and a `401` must trigger exactly one refresh and then a *replay of the original request*. With React Query that logic still has to be written by hand inside a custom `fetcher` — the library would not have removed the hardest part.
- **Every list is server-filtered and server-paginated.** `search`, `condition`, `gender`, `doctor`, `from`, `to`, `sort`, `page`, `limit` all go to Mongo. There is no client-side cache to dedupe: changing any control is a genuinely new query, so React Query's staleness window and background refetch would mostly add surprise (a list quietly changing under a dialog) rather than remove work.
- **Debouncing is a UI concern, not a cache concern.** The search box debounces 350 ms and resets to page 1. Keeping that next to the `useState` that owns the input is more readable than splitting it between a local state and a query key.
- **One dependency, one fewer mental model.** Roughly 120 lines of `useCallback`/`requestId` guards already handle out-of-order responses (a stale request is discarded by comparing an incrementing `requestId`), which is the one race that actually appears here.

**Trade-off, stated honestly.** We re-fetch on mount and after every mutation instead of reading a cache, so navigating back to `/doctors` shows a skeleton rather than instant content. That is acceptable at this scale (a page of 10 rows), and if the app grew to cross-page shared state, React Query would be the right migration — the `request*` helpers are already the single choke point where a custom fetcher would plug in.

### 2. Stateless JWTs plus a hashed, rotating refresh token in Mongo — not sessions in Redis

**Context.** A session store (Redis) is the textbook choice for "log out everywhere" and instant revocation. Redis variables already exist in `Server/.env`, so the groundwork was there.

**Decision.** No session store. A **15-minute stateless JWT** in memory on the client + a **30-day refresh token** in an httpOnly cookie whose **SHA-256 hash** is stored in a `tokens` collection, with `revokedAt` used to invalidate.

**Why:**

- **The access token never touches disk on the client.** It is held in a module-level variable, so a successful XSS cannot read a long-lived credential out of `localStorage`, and a page reload restores the session from the httpOnly cookie instead.
- **Refresh is where revocation belongs.** A 15-minute JWT is a bounded risk window; the moment a refresh token is presented it is **revoked and replaced** (`revokedAt` + a new pair). A stolen refresh token is therefore usable at most once, and any replay is detectable because the old hash is already revoked.
- **Logout and password changes are real, not cosmetic.** `logout` revokes the refresh token that was presented; `reset-password` and `change-password` revoke **every** outstanding refresh token for that user. A replay of an already-rotated token is detected and ends all of that user's sessions — the practical outcome a session store would give, without running Redis for a single-node deployment.
- **Only hashes are persisted.** The raw refresh token exists only in the cookie; the database holds `tokenHash`. A database dump cannot be replayed into a session. The same `tokens` model doubles as the OTP store for email verification and password reset (typed, expiring, attempt-counted).

**Trade-off, stated honestly.** A revoked *access* token stays valid until it expires (≤ 15 minutes), because verifying it does not hit the database. That is the deliberate price of stateless auth; the short TTL is the mitigation. If sub-second revocation were required, `authenticate` would need a per-request token lookup, which is exactly the cost this design avoids.

---

## Visual Evidence

The following screenshots show the application on desktop and mobile screen sizes.

### Dashboard

| Desktop | Mobile |
| --- | --- |
| ![Dashboard — desktop](https://i.ibb.co.com/qYYrRWLW/dashboard-desktop.png) | ![Dashboard — mobile](https://i.ibb.co.com/mVTMsT9j/dashboard-mobile.png) |

### Doctors

| Desktop | Mobile |
| --- | --- |
| ![Doctors — desktop](https://i.ibb.co.com/BHc4ZD02/doctors-desktop.png) | ![Doctors — mobile](https://i.ibb.co.com/1G3qtzCn/doctors-mobile.png) |

### Doctor Details

| Desktop | Mobile |
| --- | --- |
| ![Doctor details — desktop](https://i.ibb.co.com/qLnXz8W4/doctor-detail-desktop.png) | ![Doctor details — mobile](https://i.ibb.co.com/qM82chjc/doctor-detail-mobile.png) |

### Patients

| Desktop | Mobile |
| --- | --- |
| ![Patients — desktop](https://i.ibb.co.com/fVFN1zS9/patients-desktop.png) | ![Patients — mobile](https://i.ibb.co.com/YVmLCtz/patients-mobile.png) |

### Authentication

| Desktop | Mobile |
| --- | --- |
| ![Login — desktop](https://i.ibb.co.com/jPXV3SKR/login-desktop.png) | ![Login — mobile](https://i.ibb.co.com/d4PVvKV0/login-mobile.png) |

### Mobile Navigation Drawer

![Mobile navigation drawer](https://i.ibb.co.com/xK8yQhtv/mobile-drawer.png)

---

## Scalability Considerations

The current design targets a single clinic on one API process. These are the known limits and the intended path past each one.

### Read path — already the right shape

- **Filtering and pagination happen in MongoDB, never in the browser.** `page` and `limit` are bounded (`limit ≤ 50`) by Zod before the query runs, so a client cannot ask for the whole register.
- **Composite indexes match the real access patterns**, not just the primary keys: `{ specialization, createdAt }`, `{ isActive, createdAt }`, `{ condition, createdAt }`, `{ gender, createdAt }`, `{ doctor, createdAt }`, plus text indexes on `{ name, email, hospital }` and `{ name, email, phone }`.
- **The dashboard is one round trip per collection.** `analytics.service.ts` uses `$facet` to compute totals, last-30-day counts and buckets in a single aggregation instead of fanning out into a dozen `countDocuments` calls.
- **Next step at ~10M patients:** the aggregation results are recomputed per request. They should move behind a short-TTL cache (Redis is already in `config`), keyed by `days`/`top`, with invalidation on write. The dashboard tolerates 60-second staleness by nature.

### Write path

- Admin-only writes keep the write volume low, and `express-rate-limit` caps abuse per IP.
- **The unique index `{ doctor, email }` on patients** is what actually prevents duplicate records under concurrency; the duplicate-key error is caught centrally and returned as a clean message rather than a 500.
- **Next step:** doctor updates and patient deletion are two-collection operations (a doctor's `patientCount` is derived, but a delete can cascade). At higher write rates these belong in a transaction, which needs a replica set — Atlas already provides one.

### Session and auth scale

- Stateless access tokens mean **no shared session lookup on the hot path**, so additional API instances need no sticky sessions.
- Refresh tokens are single-use and hashed; only `/auth/refresh-token` writes to `tokens`.
- **Next step:** rate limiting is currently per-process (`express-rate-limit` in-memory store). With more than one instance it must move to a shared store (`rate-limit-redis`), otherwise the effective limit multiplies by the instance count.

### Frontend

- The dashboard's chart code is loaded with `next/dynamic`, so it is **not in the first bundle**; list pages ship no chart code at all.
- Every management page is a client component that fetches after paint, which keeps the shell interactive immediately and makes prerendering trivial.
- **Next step:** with more pages, add route-level prefetching and a small client cache (see Technical Decision 1) so back-navigation does not re-fetch.

### Operational scale — what would change first

| Signal | Change |
| --- | --- |
| Dashboard slow | Cache `analytics/overview` in Redis, 30–60 s TTL |
| Reads saturate one node | Add a Mongo read preference / secondary reads for list endpoints |
| More than one API instance | Move the rate-limit store to Redis; share the rate-limit budget |
| Email volume grows | Send SMTP through a queue instead of inline `await`, so registration does not block on the mail server |
| Multi-tenant clinics | Doctors and patients already hang off a single `doctor` reference; add an `organization` field and scope every query and index by it |

---

## Security Notes

Implemented:

- Passwords hashed with bcrypt (`BCRYPT_SALT_ROUNDS`, default 10); `password` is `select: false`
- Access token kept in memory only; refresh token httpOnly + SameSite, **hashed at rest, rotated on use**
- Email OTPs stored **hashed**, with an expiry and a max-attempt counter, revoked after success (no replay)
- Per-endpoint rate limits (login 10, email 5, OTP 10 per window) plus a per-account attempt cap
- Helmet, CORS restricted to `CLIENT_URL` with credentials
- Zod validation on every body, query and param; centralised error handler that never leaks stack traces in production
- Admin-only routes guarded by `authenticate` + `authorize("admin")` on the router itself

Before going public:

1. **Change the demo admin password** and set `NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS=false` (or delete `<DemoCredentials />` from `client/src/app/login/page.tsx`) — the login page otherwise prints admin credentials for anyone to read.
2. Use long random `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` values.
3. Set `NODE_ENV=production` and serve the API over HTTPS.
4. Configure SMTP; otherwise OTPs only appear in the server log.

---

## Design Tokens

Defined once in `client/src/app/globals.css` as Tailwind 4 `@theme` tokens.

| Token | Value | Used for |
| --- | --- | --- |
| `app` | `#f8fafc` | page background |
| `surface` | `#ffffff` | cards, sidebar, top bar |
| `line` | `#e5e7eb` | 1px borders and dividers |
| `ink` | `#0f172a` | primary text |
| `muted` | `#64748b` | body and meta text |
| `faint` | `#94a3b8` | labels, chevrons, timestamps |
| `accent` | `#4f46e5` | active nav, links, primary button, chart series |
| `accent-soft` | `#eef2ff` | active nav pill, soft badges |

Full rationale, spacing scale and component map: [`client/design-notes.md`](client/design-notes.md).

---

## Contributing

1. Branch: `git checkout -b feature/my-change`
2. Keep types green: `cd client && npx tsc --noEmit`, `cd Server && npm run typecheck`
3. Format: `cd client && npm run format`
4. Open a PR describing the change

---

## License

No license file yet; until one is added the code is **all rights reserved** — please open an issue before reusing it.
