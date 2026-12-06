# KrishiManas

Full brief: `docs/master-brief.md`. Decisions that amend it: `docs/decisions.md` (these win).

> **Never run `git add -A` or `git add .` from the Desktop folder.** The Desktop is an unrelated git repository. Never run git there.

## Project

Early-warning system for farmer distress, piloted in Beed district, Maharashtra. Farmer, Mitra (village volunteer) and Admin portals plus a public landing page. Software finds the signal; a human delivers the help.

**Beed story:** Marathwada reported 1,129 farmer suicides in 2025 and Beed recorded the most (256), per `docs/story.md`. The question is "Can we notice earlier?"

## Folder map

| Path                                                | Job                                                                                                                                                    |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `frontend/public`                                   | Static files                                                                                                                                           |
| `frontend/src/app`                                  | Router, providers, layouts, route guards                                                                                                               |
| `frontend/src/portals/{landing,farmer,mitra,admin}` | One lazy bundle each: `pages/`, `components/`, `hooks/`                                                                                                |
| `frontend/src/shared/ui`                            | Component library                                                                                                                                      |
| `frontend/src/shared/charts`                        | Chart theme and chart components                                                                                                                       |
| `frontend/src/shared/maps`                          | Map components                                                                                                                                         |
| `frontend/src/shared/three`                         | Lazy 3D with 2D fallbacks                                                                                                                              |
| `frontend/src/shared/motion`                        | Motion tokens and helpers                                                                                                                              |
| `frontend/src/shared/hooks`, `lib`                  | Shared hooks and utilities                                                                                                                             |
| `frontend/src/shared/api`                           | One client file per backend module                                                                                                                     |
| `frontend/src/i18n`                                 | `en.json`, `hi.json`, `index.js`                                                                                                                       |
| `frontend/src/styles`                               | `tokens.css`, `base.css`                                                                                                                               |
| `frontend/src/assets`                               | Images and icons                                                                                                                                       |
| `frontend/tests`                                    | Playwright e2e                                                                                                                                         |
| `backend/src/config`                                | Env, constants, DPI, wellbeing and taluk config                                                                                                        |
| `backend/src/db`                                    | `schema.sql`, `migrate.js`, `seed/` (the only seed implementation)                                                                                     |
| `backend/src/scoring`                               | DPI engine with colocated tests                                                                                                                        |
| `backend/src/middleware`                            | Auth, roles, CSRF, validation                                                                                                                          |
| `backend/src/realtime`                              | Server-Sent Events                                                                                                                                     |
| `backend/src/jobs`                                  | Escalation and stalled-case jobs                                                                                                                       |
| `backend/src/lib`                                   | Shared server helpers                                                                                                                                  |
| `backend/src/modules/*`                             | auth, farmers, checkins, cases, mitras, schemes, documents, messages, notifications, broadcasts, admin; each `routes.js service.js schema.js index.js` |
| `backend/tests`                                     | API integration tests only                                                                                                                             |
| `docs`                                              | Documentation and `screenshots/`                                                                                                                       |
| `scripts`                                           | Thin entry points (seed, reset-db, screenshots)                                                                                                        |

No other top-level folders. `backend/src/app.js` (`createApp()`) is the one added file.

## Naming and code

- Files and folders lowercase-kebab; React components PascalCase.
- JavaScript ES modules, no TypeScript. JSDoc on scoring and shared utilities.
- Unit tests beside code; `backend/tests/` is integration only.

## Commands

`npm install` · `npm run dev` (web 5173, API 4000) · `dev:frontend` · `dev:backend` · `build` · `lint` · `format` · `format:check` · `test` · `test:e2e` · `seed` and `reset-db` (Phase 3). Pause OneDrive sync during installs and development.

## Core behaviour rules

- Farmers: phone + 6-digit PIN. Mitras and admins: email + password. Roles and ownership enforced on the server. Login rate limit and lockout; CSRF for cookie auth. Admin resets PINs.
- Farmers self-register; Mitras apply and wait for approval; admins come from seed or script.
- Mitra assigned at registration: taluk, approved, active, on duty, under capacity (25 farmers), lowest load (open cases, then farmers); else nearest taluk with flag; else unassigned and notify admin. Notify the Mitra.
- Onboarding ends with a required first check-in. Questions are skippable (skip = not yes, recorded; show "based on partial answers"). Check-in every 14 days.
- Case triggers: becomes Urgent (including first score or a Mitra-fact recompute), SOS, positive safety answer. One open case per farmer. Still Urgent at the next check-in after resolution opens a new one.
- Priority: SOS/safety `critical`, zone-Urgent `high`, else `normal`; never lowered.
- Fan-out: assigned Mitra, all admins, farmer; in-app, SSE, SMS stub (logged only).
- External-facing text never mentions wellbeing or safety.
- Acknowledge within 15 min (SOS and safety 10) or escalate; job runs every minute. Escalation notifies admins once, then reminds each window, up to 3 reminders.
- SOS/safety on an acknowledged case: `needs_reack`, `critical`, notify, new deadline.
- No `contacted` within `contact_window_minutes` (120): `stalled_at`, notify admins.
- No or off-duty Mitra: alert all admins at once, top of queue, reminders each window. Admin acknowledgement starts the admin's contact timer.
- States `open → acknowledged → contacted → visited → resolved`, forward-only. Skips need a note and are recorded. Every transition is a case event. Visit and resolve need notes. Admin close = `resolved` + `closed_by_admin` + note. Reassignment resets to `open` with fresh deadline, history kept.
- Mitra-verified facts drive scoring until newer; farmer contradictions are stored and flagged.
- Previous Mitra loses access on reassignment. Farmers may request a change; admin decides.
- Schemes: rule-based sample definitions ("verify before real use"); local uploads; no government APIs.
- Weather: admin sets `normal|flood|drought` per taluk. Changes recompute after a confirmation showing zone changes and cases to open; one grouped notification per recipient.
- `/score/preview`: onboarding farmer only, writes nothing, no wellbeing. Public `POST /api/public/score-demo` (Phase 2): rate-limited, writes nothing, no wellbeing, labelled partial.
- SOS: press-and-hold with ring, plus Enter/Space confirm dialog; visible offline failure; `tel:` links. **No voice input anywhere.**
- Location: optional, rounded to 2 decimals, else taluk centroid; labelled approximate.

## DPI (`backend/src/scoring/`, pure functions, JSON config)

- F: overdue days 0→0, 1–30→0.30, 31–90→0.65, >90→1.0.
- P: good 0, partial 0.5, failed 1.0; ×1.2 (cap 1) under 2 acres.
- M: 0.6×market (active 0, low 0.5, inactive 1) + 0.4×weather (normal 0, flood 0.8, drought 0.8).
- W: share of the four non-safety items answered yes.
- raw = 30F + 25P + 15M + 30W; ×1.15 if F≥0.65 and P≥0.5; cap 100; round.
- Rises: final = raw. Falls: round(0.7 raw + 0.3 baseline). Baseline = previous `checkin` final; recomputes never move it. Store `baseline_final`.
- Floors: positive safety answer → ≥65 (`forced_by_safety`); F=1 and P=1 → ≥65 ("Severe debt together with a failed harvest").
- Zones: Safe <35, Watch 35–64, Urgent ≥65. Trend: down ≥5 improving, up ≥5 worsening.
- Store top-3 `reasons`. `loan_amount` is not scored. Client never recomputes.
- Config defaults; `settings` table overrides (validated), applied from each farmer's next score.
- Unvalidated pilot heuristic; say so in docs and the app.

## Quality bar

- Professional SaaS polish. Charts are core: title, units, legend, accessible colour plus second cue, custom tooltip, empty state, same-shape skeleton, draw-in; shared theme reading tokens; never invented data.
- Motion tokens: 90/140/240/420/800 ms; out `(0.22,1,0.36,1)`, inOut `(0.65,0,0.35,1)`, spring 320/30. Pages 240 ms fade + 8 px; stagger 40 ms (max 8); counts 900 ms; gauges 800 ms; hover lift 2 px; press 0.98; shimmer 1.4 s. Reduced motion: 120 ms opacity. Animate transform and opacity only.
- Framer Motion in product; GSAP + ScrollTrigger + Lenis on landing only.
- 8 px grid (4, 8, 12, 16, 24, 32, 48, 64, 96). Widths: Landing 1280, Farmer 480, Mitra 1100, Admin 12-column. One card anatomy; radii 14/10/999. lucide-react, 1.75 stroke, 20 px.
- Farmer bottom tabs; Mitra left rail; Admin sidebar + command bar.
- Exactly four lazy 3D uses with 2D fallbacks: landing hero, landing calculator, farmer home plot, admin 3D toggle. Never on Mitra routes or first paint of Farmer/Admin.
- Light and dark everywhere (system default; Admin starts dark). English and Hindi; Marathi addable by config. Hindi tracked `DRAFT` in `docs/hindi-review.md`; safety, consent, helpline strings need human review.

## Engineering

- Small modules; no dead or commented-out code or unused dependencies. Business logic on the server.
- No fake UI data; no `alert/confirm/prompt`. Loading, empty, error, offline on every screen.
- Widths: Farmer 360/414, Mitra 768/1024, Admin 1280/1536, Landing 360/768/1440.
- WCAG AA, keyboard, semantic HTML, `aria-live` alerts, chart text alternatives, automated contrast check.
- Landing first-load JS ≤300 kB gzipped (excluding lazy 3D, charts, maps, inactive languages); LCP ≤2.5 s; no layout shift. Report real numbers.
- zod validation, one error shape `{ error: { code, message } }`, no secrets in git.
- Database and uploads in `DATA_DIR`, outside the project.
- Dependencies: only the brief's stack plus those in decisions entry 20. Ask first for anything else.

## Safety and ethics

- Never present as counselling, therapy or crisis service; no medical or psychological advice.
- Helpline Tele-MANAS 14416 (`TODO verify before launch`) on the safety flow, farmer and landing footers, and any page with suicide statistics.
- Synthetic data only. Wellbeing: role-restricted, not logged, aggregate-only in analytics.
- Statistics: sourced, aggregate, "reported/recorded", never "caused by".

## Git (strict)

- Branch `Lolaa` only. Remote `https://github.com/lolaamh06/Krishi-Manas.git`.
- **Never** run `add, commit, push, remote add, checkout, switch, merge, rebase, reset, stash` or anything changing index, history or remotes. Never run `ls-remote`.
- Allowed: `status, diff, log, rev-parse, branch --show-current`.
- Before any git command, `git rev-parse --show-toplevel` must print this folder.
- The owner makes one commit and one push per phase.

## Phases

0 Foundation · 1 Design system and shell · 2 Landing + scoring + public demo · 3 Complete backend (schema, auth, taluks, farmers, Mitras, assignment, check-ins, recompute, discrepancies, settings, cases engine, SOS, fan-out, SSE, messages, escalation and stalled jobs, reassignment, Mitra approval, analytics, schemes and documents, Mitra tasks and visits, broadcasts and reports, seed with cases) · 4 Farmer and Mitra portals on the real API (+ farmer home 3D plot, removes the dev role switcher) · 5 Admin portal and delivery (command centre, farmers, Mitras, cases, analytics, broadcasts, reports, settings, scheme uptake, 3D toggle, then hardening).

Phase 1 role stub is dev-only (`import.meta.env.DEV`), removed in Phase 4. Phase 2 portal previews are labelled "illustrative preview".

## Frontend conventions (Phase 1)

- Colours: tokens only, never hex in components. Tokens are RGB channels; use Tailwind names (`bg-surface`, `text-ink`, `bg-ok/15`). Text uses the `*-text` tokens; fills are never text. `scripts/check-contrast.mjs` must pass.
- Portal accent comes from `data-portal`; use `accent`, `accent-text`, `on-accent`.
- Motion: use `shared/motion` only; honour reduced motion (opacity only, no slide or draw-in).
- Charts: use `shared/charts` with `ChartFrame`; always title, subtitle, loading, empty, text alternative; never colour alone.
- i18n: every string through `t()`; add to `en.json`, `hi.json` and `docs/hindi-review.md`; no em dashes.
- Sample data: any placeholder region carries `SampleBadge` and uses obviously fake labels.
- Dev-only code is guarded by `import.meta.env.DEV`.

- Landing must not load Recharts, the shared charts chunk or any portal chunk. Check the built chunk graph (`node scripts/chunk-report.mjs`) and `npm run test:e2e:prod`.
- Landing diagrams and the calculator gauge are hand-built SVG in `portals/landing`; do not import `shared/charts` there.
- Landing statistics come only from `portals/landing/data/figures.js`, which a test checks against VERIFIED rows of `docs/story.md`.
- GSAP ScrollTrigger and Lenis load lazily, on the landing only, and are off under reduced motion. three and R3F load lazily from `shared/three`; every scene has a 2D fallback and the page works if the chunk fails.
- Exactly two 3D accents on the landing: hero plots and calculator plots. The calculator never computes a score; it calls the API.

## Protocol

Read → plan (ask numbered questions if blocked) → build only this phase → verify (install, build, lint, tests, run; Playwright screenshots for UI, light/dark, EN/HI, phase widths) → design self-review → report → stop. Never claim what you did not observe. The owner makes design and product decisions.

```
PHASE REPORT — Phase <N>: <name>
1. Summary
2. What was built
3. Commands run and results
4. Acceptance checklist (PASS / FAIL / NOT RUN + evidence)
5. Screenshots
6. Design self-review
7. Decisions and deviations
8. Known issues and risks
9. Questions for me
10. Suggested next step
11. GIT COMMANDS FOR ME (one commit, one push, PowerShell-safe)
```

## Backend conventions (Phase 3)

- Every route is a `route({...})` definition in a module's `routes.js`, collected by `backend/src/routes.js`. A new route needs `roles`, zod schemas and a row in the access-matrix coverage (automatic) plus tests.
- Business rules in `service.js`; take `ctx` (`db`, `clock`, `config`, `bus`). Use `ctx.now()`, never `Date.now()`, so tests and the seed control time.
- Wellbeing and safety answers live only in `checkin_answers`. Never log them, put them in audit metadata, farmer responses, errors, CSVs or analytics rows. Farmer-facing text and SMS go through `assertExternalSafe`.
- Seed (`backend/src/db/seed`) uses the real services on a manual clock; synthetic names and 555 phones only. `reset-db` needs `--yes` and refuses in production. Admins come from `npm run create-admin`.
- Tests: `backend/tests` is integration (supertest over `makeApp()`); unit tests sit beside code.

## Frontend API and auth conventions (Phase 4)

- All HTTP goes through `shared/api/client.js`; never call `fetch` in a page. Add hooks to `shared/api/hooks.js` and keys to `shared/api/keys.js`.
- Gate portal routes with `RequireRole`. Never trust client state for the role.
- Use `QueryBoundary` for loading, empty, error and offline states. Writes show failure with Retry.
- Browser storage holds only theme and language. Nothing sensitive in URLs, storage or console.
- Farmer screens never show internal reasons or wellbeing detail. Staff-only panels say "Visible to you and admins only".
- The session check runs only on `/farmer` and `/mitra`; keep the landing page free of API calls.
- `npx playwright test` starts a throwaway seeded backend; stop anything on port 4000 first. Screenshots go to a temp folder unless `UPDATE_SCREENSHOTS=1`.
