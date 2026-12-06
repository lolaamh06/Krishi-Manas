# Architecture

Purpose: describe how the system is put together. Updated each phase.

## Frontend (Phase 1)

- **Stack:** React 19, Vite, Tailwind 3, React Router 7, TanStack Query, Radix, Recharts, framer-motion, i18next.
- **App shell** (`src/app`): providers (error boundary, query client, router, theme, toast), offline banner, 404, three layouts, dev-only role switcher and design lab.
- **Portals** (`src/portals/*`): one lazy bundle each. Phase 1 pages are samples built from real components and marked "Sample data".
- **Shared** (`src/shared`): `ui` components, `charts`, `motion`, `lib` (theme, sample data), `hooks`, `api`.
- **Theming:** tokens in `styles/tokens.css` as RGB channels; light is the default, `[data-theme='dark']` overrides. `data-portal` sets the accent. System preference by default, admin starts dark, the choice is stored and applied by an inline script before first paint.
- **Typography:** `styles/typography.css`, four fonts, scale as CSS variables.
- **Motion:** tokens (90/140/240/420/800 ms, stagger 40 ms, count 900 ms, draw-in 800 ms with 60 ms per series). Reduced motion removes slides and draw-in.
- **Charts:** `ChartFrame` gives title, subtitle, skeleton, empty state, legend and the text alternative; each chart reads colours from the live tokens.
- **i18n:** `src/i18n` with `en.json`, draft `hi.json`, `languages.js`. A test checks key parity and that every key used in source exists. Hindi strings are tracked in `docs/hindi-review.md`.

## Landing (Phase 2)

- `portals/landing`: `components/` (ten sections), `diagrams/` (hand-built SVG), `data/` (verified figures, pillar weights read from `dpi.config.json`), `hooks/useSmoothScroll.js`.
- First load is the app entry, the shared UI chunk and the landing chunk. Lenis, GSAP, ScrollTrigger and the 3D scene are dynamic imports started after the page has loaded.
- `shared/three`: `Lazy3D` (gating, error boundary, fade-in), `PlotGrid` (2D fallback), `PlotsScene` (React Three Fiber, lazy), `zones.js` (colours read from the tokens).
- `shared/api/publicScore.js` posts to the demo endpoint and maps failures to `offline`, `rate_limited`, `invalid` or `failed`.

## Backend

- `src/app.js` mounts `/api/health` and `/api/public` (see `docs/api.md`).
- `src/scoring`: the DPI engine, pure functions, config in `src/config/dpi.config.json`, specified in `docs/dpi-model.md`. Nothing else in the backend reads the weights.
- `src/modules/public`: `routes.js`, `service.js`, `schema.js`, `index.js`.
- See `CLAUDE.md` for the planned modules.

## Backend (Phase 3)

- **Shape:** `createApp({ ctx })` builds Express from a route registry (`src/routes.js`). Each module exports a factory returning `route({ method, path, roles, body, query, handler })` definitions. `app.js` mounts them behind the session, CSRF and role middleware, then validation. The access-matrix test reads the same registry from `app.locals.routes`.
- **Context:** `{ db, clock, config, bus }`. Tests and the seed pass a manual clock, so history and escalation timing are exact. No ORM; `better-sqlite3` with numbered SQL migrations (`src/db/migrations`, tracked in `schema_migrations`).
- **Storage:** the database and uploads live in `DATA_DIR`, outside the project. WAL mode, foreign keys on.
- **Modules:** auth, farmers, checkins, cases, mitras, messages, notifications, schemes, documents, admin, public. Business rules sit in `service.js`; routes only parse and respond.
- **Jobs:** `startJobs` runs `runEscalation` every 60 seconds (escalation, up to 3 reminders, stalled flags). No extra scheduler package.
- **Privacy:** wellbeing and safety answers exist only in `checkin_answers`. The farmer score view drops the wellbeing pillar and internal reasons. Audit metadata holds field names, never values.

### Authentication

```mermaid
sequenceDiagram
  participant C as Client
  participant A as API
  C->>A: GET /api/auth/csrf
  A-->>C: km_csrf cookie and token
  C->>A: POST /api/auth/login (x-csrf-token)
  A->>A: rate limit, lock check, bcrypt compare
  A-->>C: km_session (httpOnly JWT), new CSRF
  C->>A: later requests (cookie, x-csrf-token on writes)
  A->>A: load role from the database, apply requireRoles
```

### Mitra assignment

1. Search the farmer's taluk first, then rings of neighbouring taluks (breadth-first over the adjacency list, then distance, then slug).
2. A Mitra is eligible if approved, active, on duty, user active and under capacity (25 farmers).
3. Choose the lowest load: fewest open cases, then fewest farmers, then lowest id.
4. Same taluk gives a plain assignment. A neighbour taluk is assigned with a flag. No candidate leaves the farmer unassigned and notifies admins.

### Data model

```mermaid
erDiagram
  users ||--o| credentials : has
  users ||--o| farmers : is
  users ||--o| mitras : is
  taluks ||--o{ farmers : contains
  taluks ||--o{ mitras : covers
  taluks ||--o{ taluk_adjacency : borders
  farmers ||--o{ assignments : has
  mitras ||--o{ assignments : serves
  farmers ||--o{ consents : gives
  farmers ||--o{ checkins : submits
  checkins ||--o{ checkin_answers : holds
  checkins ||--o{ scores : produces
  farmers ||--o{ scores : has
  farmers ||--o{ mitra_verifications : verified_by
  farmers ||--o{ discrepancies : flags
  farmers ||--o{ cases : opens
  cases ||--o{ case_events : records
  cases ||--o{ messages : holds
  users ||--o{ notifications : receives
  notifications ||--o| sms_outbox : stubs
  farmers ||--o{ reassignment_requests : makes
  farmers ||--o{ documents : uploads
  farmers ||--o{ farmer_schemes : tracks
  schemes ||--o{ farmer_schemes : defines
  mitras ||--o{ mitra_tasks : owns
  mitras ||--o{ visits : records
  checklist_items ||--o{ visits : used_in
  users ||--o{ broadcasts : sends
```

`settings`, `audit_log`, `login_attempts` and `schema_migrations` stand alone.

### Access matrix

Farmers reach only their own records. A Mitra reaches farmers and cases currently assigned to them and loses access on reassignment. Admins reach everything except that wellbeing detail is a separate admin-only route. Public routes are health, taluks, the demo score and auth. `backend/tests/access-matrix.test.js` checks 401 and 403 on every route in the registry.

## Frontend data flow (Phase 4)

- `shared/api/client.js` is the only place that calls `fetch`. It adds credentials, the CSRF header, a timeout and GET-only retry, and throws `ApiError` with the server's `{ error: { code, message } }`.
- `shared/api/auth.jsx` holds the session (`AuthProvider`), `RequireRole` guards and the login redirect. The cookie decides who is signed in. The check runs only on portal routes.
- `shared/api/hooks.js` wraps every endpoint in a TanStack Query hook; keys are in `keys.js`. Writes invalidate the affected keys. A write that fails shows an error with Retry.
- `shared/api/live.js` opens `/api/events` (SSE). On a `notification` event it refreshes the notification, case and score queries. On failure it backs off, then polls every 30 s. It closes on sign-out.
- Farmers pass through two gates in `FarmerLayout`: a forced PIN change, then the required first check-in.
- The client never computes a score or zone. It shows what the server returns.
