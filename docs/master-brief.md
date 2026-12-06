Saved copy. The read-only instruction in section 0 applied to the briefing session only.

# KrishiManas — Master Brief for Claude Code (v2, Beed)

## 0. READ THIS FIRST: THIS IS A BRIEFING, NOT A BUILD

This message is a **briefing session**. Your only job right now is to read, understand and respond.

**Do NOT, in this session:**

- write, create, edit, move or delete any file or folder,
- install any package or run any build, test, dev-server or git-modifying command,
- start implementing any phase.

You may _read_ the working folder (list files, open files). This is a **brand-new project built from scratch**. If any files exist, do not reuse or build on them; list them in your reply (section 17, B).

After reading everything, reply in the **Briefing Reply Format** (section 17), then wait. I will send one prompt per phase. Throughout this project, **I (via my assistant) make the design and product decisions; you execute precisely and never guess.** If anything is unclear, ask a numbered question instead of inventing an answer.

---

## 1. The project in one paragraph

**KrishiManas** is an **early-warning system for farmer distress**, piloted in **Beed district, Maharashtra**. Every farmer gets a **Distress Performance Index (DPI)** from 0 to 100 built from finances, harvest, market access, weather and wellbeing answers. Every farmer has a named volunteer, a **Mitra**, **assigned at registration**. When a farmer turns Urgent, presses SOS, or answers the self-harm screening question positively, the **Mitra and district admin are alerted immediately**; unacknowledged alerts **escalate to admin**. Farmers are also matched to government schemes.

Tagline: _Beyond growth. Survival first._
Mission: _Every agri-tech helps farmers grow more. KrishiManas helps them survive long enough to grow again._

It is **not** a farming app, scheme portal or chatbot. It is a **safety net with a technology layer**: software finds the signal, **a human delivers the help**.

## 2. Why Beed (story used on the landing page and in docs)

Beed was chosen from published data. Sources are official Marathwada divisional-commissioner reports as reported by PTI, Siasat, Scroll and Business Standard. **Treat every number as `TO VERIFY` until you confirm it from its source** and record it in `docs/story.md` with URL and date accessed.

- Marathwada (8 districts): **1,129 farmer suicides in 2025, the highest in five years** (2021: 887, 2022: 1,023, 2023: 1,088, 2024: 948).
- **Beed recorded the most of any district in 2025: 256.**
- Beed Jan–Mar 2025: **71 vs 44** in the same period of 2024.
- Marathwada: **899 in Jan–Oct 2025, of which 537 in May–Oct** (rain and floods).
- Reported drivers: high farming costs, crop failure, unremunerative prices, debt, loan sharking, excess-rain damage.
- Ex gratia for 193 families: scope unclear (Beed or region); **do not use until confirmed**.

**Presentation rules:** say "reported" or "recorded", never "caused by". Do not mix sources. Aggregate statistics only, in respectful language, no graphic imagery. Story line: _"Can we notice earlier?"_ (never "nobody saw it coming").

## 3. Users and roles

| Role | Who | Device | Needs |
|---|---|---|---|
| **Farmer** | Smallholder in Beed | Cheap Android phone, low literacy possible | See status simply, check in, reach my Mitra, SOS, see schemes |
| **Mitra** | Village volunteer | Phone, tablet, sometimes laptop | See who needs me first, respond to alerts fast, record visits |
| **Admin** | District HQ officer | Desktop | See the whole district, handle escalations, manage Mitras, advisories, reports |

Roles are enforced **on the server**.

## 4. Core behaviours (binding rules)

1. **Login.** Farmers: **phone number + 6-digit PIN**. Mitras and admins: **email + password**. `users.email` nullable-unique, `users.phone` unique, credential hashed in `password_hash`. Login rate limiting with temporary lockout; CSRF protection for cookie auth.
2. **Mitra at registration.** Assigned **immediately**: approved, active, on-duty Mitras in the farmer's taluk, under capacity (default 25), lowest load (open cases, then farmer count). If none, nearest taluk by centroid distance (try taluks by distance until one has an eligible Mitra) and flag admin. If none anywhere: _unassigned_, notify admin. The farmer sees their Mitra's name and phone at once; the Mitra is notified.
3. **Check-in every 14 days.** Recomputes the DPI. SOS any time.
4. **Case triggers.** Open a case when (a) zone _becomes_ Urgent, (b) SOS, (c) positive safety answer. **At most one open case per farmer**; further triggers add events and raise priority. If a farmer is **still Urgent at their next check-in after a case was resolved, open a new case.**
5. **Priority.** SOS or safety → `critical`; zone-Urgent → `high`; else `normal`. Repeat triggers raise priority, never lower it.
6. **Fan-out.** New case or SOS: notify the assigned Mitra, **all admins** and the farmer, via in-app notification, live push over SSE, and an SMS **stub** (logged only). Real SMS is out of scope; docs and demo must say plainly that a Mitra whose app is closed is not reached.
7. **Acknowledge and escalate.** Mitra must acknowledge within the escalation window (admin setting; default 15 minutes, SOS 10). If not: flag **escalated**, notify admins, admin can reassign. A job checks every minute. **SOS or safety on an already-acknowledged case:** set `needs_reack`, priority `critical`, notify again, start a fresh acknowledgement deadline.
8. **Stalled cases.** Acknowledged but no `contacted` event within `contact_window_minutes` (default 120) → flag `stalled_at`, notify admins.
9. **No Mitra or off-duty Mitra.** Alert **all admins immediately**, top of admin queue, admin acknowledgement required, reminders every escalation window.
10. **Case lifecycle.** `open → acknowledged → contacted → visited → resolved`; `escalated_at` is a flag. Every transition is a **case event** (who, when, note). Visit and resolve need notes. Admin may close from any state with a note.
11. **Ground truth.** After a visit the Mitra can update verified facts (loan days overdue, harvest outcome, land, market activity); this recomputes the DPI using the **same baseline** (no drift) and records the reason. Mitra-verified values drive scoring until a newer Mitra update. A contradicting farmer answer is stored, flagged as a **discrepancy** on the Mitra's view, and does not change scoring.
12. **Reassignment.** Admin can reassign. A farmer can _request_ a change (`reassignment_requests`); admin approves or rejects; all parties notified.
13. **Schemes.** Rule-based matching (zone, crop, land size, loan status) against scheme definitions stored as data. Seed realistic central and Maharashtra schemes (crop insurance, income support, loan relief, crop-damage relief), each marked _sample definition, verify before real use_. Document checklist and local uploads. No government API calls.
14. **Weather.** No external API. Admin sets a per-taluk advisory (`normal`, `flood`, `drought`) that feeds the DPI.
15. **Privacy.** Only the farmer, their Mitra and admins see detailed records; wellbeing answers: assigned Mitra and admins only; never written to logs. Explicit **consent screen** at registration. No full Aadhaar.
16. **Score preview.** `/score/preview`: authenticated farmer during onboarding only, writes nothing, excludes wellbeing, labelled in UI as a **partial estimate**.
17. **SOS reliability.** A visible failure state when offline, plus direct `tel:` links to the Mitra and the helpline. Voice input is optional and **never** used for wellbeing or safety answers.

## 5. The DPI model (single source of truth)

One server-side module (`backend/src/scoring/`), pure functions, JSON config, heavily unit-tested. The client never recomputes scores.

**Pillars (0–1):** Financial F: loan days overdue 0→0; 1–30→0.30; 31–90→0.65; >90→1.0. Production P: harvest good 0, partial 0.5, failed 1.0; ×1.2 (cap 1.0) if land under 2 acres. Market and weather M: `0.6×market` (active 0, low 0.5, inactive 1.0) `+ 0.4×weather` (normal 0, flood 0.8, drought 0.8). Wellbeing W: share of four items answered yes.
**Combine:** `raw = 30F + 25P + 15M + 30W`; if `F ≥ 0.65` and `P ≥ 0.5` multiply by 1.15; cap 100; round.
**Smoothing (falls only):** if `raw ≥ previous_final`, `final = raw`; else `final = round(0.7·raw + 0.3·previous_final)`. First score = raw. Every score row stores `baseline_final`; recomputes reuse it.
**Zones (configurable):** Safe <35, Watch 35–64, Urgent ≥65.
**Safety override:** a positive "thoughts of ending my life" answer forces final ≥ 65, `forced_by_safety = true`, triggers the safety flow. A later lower score never closes a case.
**Explainability:** each score stores `reasons` (top 3 pillar contributions in plain text with points). **Trend:** improving (down ≥5), worsening (up ≥5), else stable.
**Honesty:** the DPI is an **unvalidated pilot heuristic**; without any wellbeing "yes" the score tops out near 70 (about 79 with the compound rule). Say so in `docs/dpi-model.md` and the in-app "How it works".
**Wellbeing wording:** placeholder items in **one config file** (English and Hindi): sleeping badly most nights; feeling hopeless or very low; avoiding family and neighbours; afraid the family may lose the land; safety item: thoughts of ending my life.
**Helpline:** config `Tele-MANAS 14416`, marked `TODO verify before launch`, shown in the safety flow, the footer of all farmer screens, the landing footer, and any page showing suicide statistics. Never claim counselling or medical advice.

## 6. Product quality bar (applies to every portal, every phase)

The product must look and feel like a **professionally designed, production SaaS product**, comparable in polish to the best modern dashboards: restrained, precise, consistent, fast. Not a student template, not a portfolio showpiece.

**6.1 Data visualisation is a core feature, not decoration.** Every portal has rich, meaningful, correctly labelled charts, diagrams and visual summaries (inventory in section 7). Rules: every chart has a title, units, a legend where needed, accessible colours (zone colours plus a second cue such as pattern, label or icon), custom styled tooltips, an empty state, a loading skeleton of the same shape, and **animated draw-in on first view**. One shared chart theme in `frontend/src/shared/charts/` that reads CSS tokens, so light and dark both work. Charts never show invented data: all values come from the API or are clearly labelled sample data.

**6.2 Motion system (exact; define once as tokens and a small helper module in `frontend/src/shared/motion/`).**

- Durations: `instant 90ms`, `fast 140ms`, `base 240ms`, `slow 420ms`, `hero 800ms`.
- Easings: `out = cubic-bezier(0.22, 1, 0.36, 1)`, `inOut = cubic-bezier(0.65, 0, 0.35, 1)`, `spring = {type:"spring", stiffness:320, damping:30}`.
- **Page transitions:** 240ms fade plus 8 px upward slide; route changes never flash blank.
- **List and card entrance:** staggered, 40 ms per item, max 8 items staggered, `out` easing.
- **Numbers:** count up over 900 ms on first view; gauges and rings sweep over 800 ms; chart lines and bars draw in over 800 ms with 60 ms stagger.
- **Micro-interactions:** hover lifts cards by 2 px with a soft shadow change over `fast`; buttons scale to 0.98 on press; focus rings animate in; toggles, tabs and segmented controls use a sliding indicator (shared-layout animation); tooltips fade in over `fast`.
- **Live data:** new alert rows slide in and flash a highlight once; counters tick; the escalation countdown is a smoothly depleting ring that turns red in the last 20%.
- **Skeletons** shimmer (1.4 s loop) and match the final layout exactly, so there is no layout shift.
- **`prefers-reduced-motion`:** replace movement with 120 ms opacity changes and show final values immediately. Nothing essential depends on animation.
- Motion libraries: Framer Motion for the product UI; GSAP + ScrollTrigger + Lenis **only** on the landing page. Never animate layout properties that cause jank; animate `transform` and `opacity`; keep 60 fps on a mid-range laptop.

**6.3 Layout and composition (exact).**

- **8 px spacing grid** (4 px for inner details). Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 96.
- Page max widths: Landing 1280, Farmer 480 (phone-first, centred on desktop), Mitra 1100 content, Admin full-width with a **12-column grid** and 24 px gutters.
- **Card anatomy (one component):** header row (title, optional info tooltip, optional action), primary value or chart, footer row (caption, comparison, link). Same padding, radius (14 px cards, 10 px controls) and border everywhere.
- Visual hierarchy: one clear primary element per screen region; at most three type sizes per card; numbers in the mono or tabular style; consistent alignment (left-align text, right-align numbers in tables).
- Navigation: Farmer bottom tab bar (mobile) and compact top bar (desktop); Mitra left rail collapsing to a bottom bar on small screens; Admin collapsible left sidebar plus top command bar with search and theme/language toggles.
- Every screen defines **loading, empty, error and offline** states; empty states carry a small illustration or icon, one headline, one sentence and one action.
- No overflow or clipped text at any specified width; test each screen at the widths in section 10.
- Icons: lucide-react only, consistent 1.75 stroke, 20 px default.

**6.4 3D is an accent, never the foundation.** Exactly four uses, each lazy-loaded with a plain 2D fallback (WebGL missing, reduced motion, or weak device):

1. Landing hero: a slowly rotating block of low-poly farm plots coloured by zone, reacting gently to the pointer.
2. Landing "how the score works": the same plots recolour live as the visitor moves the calculator sliders.
3. Farmer home: one small plot showing the farmer's own status.
4. Admin: an optional "3D district view" toggle beside the normal map (plots per taluk, towers for Mitras).
   No other 3D anywhere. 3D never loads on Mitra routes or on first paint of Farmer or Admin.

## 7. Portals, pages and the visuals each must contain

One app, one login, role-gated routes: `/` landing, `/login`, `/register`, `/farmer/*`, `/mitra/*`, `/admin/*`. Each portal is its own lazy-loaded route bundle.

### Landing (public, professional scroll story)

Sections: hero (headline, subline, 3D plots, primary call to action); **the problem** (2025 statistics as animated big numbers plus a small bar chart of the five-year Marathwada series, flagged with source); **how it works** (animated **flow diagram**: Farmer check-in → DPI → Case → Mitra → Escalation → Admin; plus the interactive **score calculator** with 3D plots); **a Mitra from day one** (animated network diagram of villages and Mitras); **three portals** (device frames with real UI previews); **safety and privacy** (consent, roles, helpline); closing call to action; footer with helpline. Smooth scroll, pinned moments (maximum two), reveal-on-scroll, language and theme toggles.

### Farmer portal (phone-first, warm, simple)

Onboarding (identity, taluk and village, land and crop, loan and market, **live partial-estimate gauge**). **Home:** animated radial DPI gauge with zone colour, trend arrow and chip; "Why this score" **horizontal pillar bars** with plain-language reasons; **12-week score area chart** with zone bands; Mitra card (photo-less avatar, call, message); SOS button with press-and-hold confirmation and state animation; next check-in **progress ring**; weather advisory card; small 3D plot. **Check-in:** one question per screen, progress bar, large targets, result screen with before/after gauge. **My progress:** score history line chart, check-in **streak strip** (calendar-style heat strip), activity timeline. **Schemes:** matched scheme cards with **match-strength rings**, document checklist **progress bars**, upload. **My land and crops:** editable profile. **Messages and notifications.** **Help:** helpline, read-aloud, how it works (small diagram), privacy.

### Mitra portal (practical field tool, blue accent)

**Dashboard:** KPI tiles with sparklines (open alerts, avg acknowledgement time, farmers at Urgent, visits due); **caseload donut by zone**; **alert queue with countdown rings**; **response-time trend line** vs district average; today's task list; **workload gauge** (load vs capacity). **My farmers:** table with inline **risk sparklines**, urgency sort, filters, search, map toggle. **Field map:** markers by zone, visit-order suggestion. **Case page:** score breakdown **radar or bar chart**, trend chart, **case lifecycle stepper** (animated), timeline, checklist, notes, verified-facts form with before/after score preview, discrepancy flags, escalate, messaging. **Alerts:** live feed. **Schedule.** **My performance:** resolved-cases trend, acknowledgement-time histogram, load vs district bar.

### Admin portal (control room, dark-first, teal accent)

**Command centre:** Beed district **map** (centroid markers and heat circles sized by Urgent count, no invented boundary polygons) with live alert feed; **KPI tiles with sparklines** (farmers, Urgent now, open cases, escalations, median acknowledgement time, unassigned); **average DPI over time** line; **zone distribution over time** stacked area; **taluk-by-week risk heatmap grid**; **case-state funnel**; **acknowledgement-time histogram**; escalations timeline; optional **3D district toggle**. **Farmers:** registry with search, filters, risk sparklines, side-drawer detail. **Mitras:** approvals, **workload bars vs capacity**, response-time ranking, reassign. **Cases and escalations:** kanban-style columns by state with overdue and escalated highlighting; detail drawer with timeline. **Analytics:** DPI distribution histogram, pillar contribution breakdown (stacked bars), taluk comparison radar, scheme uptake funnel, Mitra network diagram (Mitras and the farmers they cover). **Broadcasts.** **Reports:** CSV and printable view. **Settings:** thresholds and weights (validated), escalation windows, taluks and centroids, weather advisories.

## 8. Technology (fixed; ask before substituting)

**Language:** JavaScript (ES modules), no TypeScript; JSDoc on scoring and shared utilities.
**Frontend:** React + Vite, React Router, Tailwind CSS driven by CSS-variable tokens, TanStack Query, Framer Motion, GSAP + ScrollTrigger + Lenis (landing only), React Three Fiber + drei (lazy), Leaflet + react-leaflet, Recharts (plus small hand-built SVG components for gauges, rings and sparklines), react-i18next, lucide-react, `@fontsource` fonts. Ask before adding any other runtime dependency.
**Backend:** Node (LTS), Express, **SQLite via better-sqlite3**, zod, bcryptjs, JWT in httpOnly cookie, Server-Sent Events, multer, node-cron or interval.
**Quality:** ESLint, Prettier, Vitest, Playwright.
**Languages:** **English and Hindi**, defined in one config so Marathi (Beed's main language) can be added or swapped without code changes; Hindi flagged for human review; never guess translations.

### Repository layout (fixed; no other top-level folders)

```
Krishi-Manas/                  ← repo root = the working folder
  README.md  CLAUDE.md  package.json (npm workspaces: frontend, backend)
  .env.example  .gitignore  .editorconfig  .prettierrc  eslint.config.js
  frontend/
    index.html  vite.config.js  tailwind.config.js  package.json
    public/
    src/
      main.jsx
      app/                     router, providers, layouts, route guards
      portals/
        landing/  farmer/  mitra/  admin/      each: pages/, components/, hooks/
      shared/
        ui/  charts/  maps/  three/  motion/  hooks/  lib/
        api/                   one client file per backend module
      i18n/                    en.json, hi.json, index.js
      styles/                  tokens.css, base.css
      assets/
    tests/                     Playwright e2e
  backend/
    package.json
    src/
      index.js
      config/                  env, constants, dpi.config.json, wellbeing.config.json, taluks.config.json
      db/                      schema.sql, migrate.js, seed/
      scoring/                 DPI engine + colocated *.test.js
      middleware/  realtime/  jobs/  lib/
      modules/                 auth farmers checkins cases mitras schemes documents
                               messages notifications broadcasts admin  (each: routes.js service.js schema.js index.js)
    tests/                     API integration tests only
  docs/                        story.md architecture.md api.md dpi-model.md decisions.md demo-script.md screenshots/
  scripts/                     thin entry points (seed, reset-db, screenshots)
```

Files and folders lowercase-kebab; React components PascalCase. Unit tests sit beside code; `backend/tests/` is integration only; the one seed implementation lives in `backend/src/db/seed/`.

**Data model (SQLite, plain SQL migrations):** `users`(id, role, email, phone, password_hash, name, preferred_lang[en|hi], status, created_at) · `farmers`(user_id, taluk, village, lat, lng, land_acres, primary_crop, crop_outcome, loan_days_overdue, loan_amount, market_activity, assigned_mitra_id, consent_at, verified_at, verified_fields_json, current_score, current_zone, trend, last_checkin_at) · `mitras`(user_id, taluk, capacity_max, on_duty, status, approved_by, approved_at, lat, lng) · `checkins`(id, farmer_id, created_at, answers_json, raw_score, baseline_final, final_score, zone, reasons_json, forced_by_safety, source[checkin|recompute]) · `cases`(id, farmer_id, mitra_id, trigger, priority, state, opened_at, acknowledged_at, ack_deadline_at, contact_deadline_at, needs_reack, escalated_at, stalled_at, resolved_at) · `case_events` · `reassignment_requests`(id, farmer_id, from_mitra_id, requested_by, reason, status, decided_by, decided_at, created_at) · `messages` · `notifications` · `schemes`(code, name_en, name_hi, rules_json, benefit_en, benefit_hi, documents_json, deadline) · `farmer_schemes` · `documents` · `broadcasts` · `taluks`(name, lat, lng, weather_advisory) · `settings` · `audit_log`.
**Database and uploads live outside the project folder** (OneDrive-safe): `DATA_DIR` in `.env`, default `%LOCALAPPDATA%/krishimanas` on Windows and `~/.local/share/krishimanas` elsewhere, created at startup.
**API (REST JSON under `/api`):** auth, farmers, checkins, cases, mitras, schemes, documents, messages, notifications, broadcasts, admin (KPIs, analytics aggregates, map data, reports, settings), stream (SSE). Validate everything with zod; one error shape; enforce role and ownership on every route. Analytics endpoints return **ready-to-chart series** (time buckets, zone counts, histograms) so the client does no data crunching.
**Taluks (11):** Beed, Ashti, Georai (Gevrai), Ambajogai, Kaij, Parli (Vaijnath), Majalgaon, Patoda, Shirur (Kasar), Wadwani, Dharur. Approximate centroid coordinates in config, marked **approximate, verify**. If you cannot verify a value, say so.
**Seed (one command):** about 60 synthetic farmers across the 11 taluks and all zones, 8–10 Mitras, 2 admins, **12 weeks of generated check-in history** (so every chart is populated and realistic), resolved and open cases, one scripted "demo story" farmer, flood advisories on a few taluks. All synthetic; README says so.
**Maps:** free tile source with attribution, light and dark variants, **no invented polygons**; a clear fallback panel with taluk markers if tiles fail.

## 9. Design system (tokens)

**Fonts (self-hosted via `@fontsource`):** Bricolage Grotesque (display), Instrument Sans (UI), JetBrains Mono (numbers), Noto Sans Devanagari (Hindi). Type scale (px, line-height): 12/16, 14/20, 16/24, 18/28, 22/30, 28/36, 36/44, 48/56, 64/68 (landing display). Numbers use tabular figures.
**Colour tokens (CSS variables, light / dark):**

- bg `#e9efe8 / #0a1411`, surface `#f4f8f2 / #0f1d18`, ink `#10241b / #e8f1ea`, muted `#4d6458 / #93a99c`.
- Semantic: ok `#2f8f4e / #3fcf72`, warn `#d9961b / #f0b429`, crit `#d1432f / #ff5a43`, info `#2a78c9 / #4aa8ff`.
- Accents: Landing and Farmer marigold `#a85a0c / #f2b544`; Mitra blue `#1f6fd1 / #4aa8ff`; Admin teal `#0b7d68 / #2dd4b0`.
- **Contrast:** add darker light-theme text variants for accents and semantics; never use `warn` as text on light backgrounds; ship an **automated contrast check** (script plus test) for every token pair. WCAG AA.
  **Radii** 10 (controls), 14 (cards), 999 (pills). **Elevation:** three levels with soft, layered shadows in light and border-glow plus subtle shadows in dark.
  **Personalities:** Landing and Farmer warm, calm, large type, 48 px touch targets, light-first. Mitra practical, medium density, strong status chips. Admin control room, dark-first, dense, keyboard-friendly.
  **Themes:** every screen works in light and dark; persistent toggle; system default; check contrast in both; do not just invert.

## 10. Engineering rules

- Small focused modules; no dead code, commented-out blocks or unused dependencies. Business logic on the **server**.
- No fake data in the UI; no `alert()`, `confirm()`, `prompt()`; in-app dialogs and toasts.
- Every screen: loading, empty, error, offline states.
- Test widths: Farmer 360 and 414; Mitra 768 and 1024; Admin 1280 and 1536; Landing 360, 768 and 1440.
- Accessibility: WCAG AA, focus rings, keyboard navigation, semantic HTML, `aria-live` for alerts, labels everywhere, charts with text alternatives.
- Performance budgets: Landing first load JS ≤ 250 kB gzipped excluding lazy 3D chunk; LCP ≤ 2.5 s on a throttled mid device; no layout shift on skeleton-to-content swap. Report actual numbers.
- Tests: unit (scoring, assignment, escalation, scheme matching), API (auth and roles), Playwright (core journeys and screenshots).
- Security: cookie auth with CSRF protection, login rate limits, input validation, no secrets in git.

## 11. Safety and ethics (non-negotiable)

Never present the product as counselling, therapy or a crisis service; always show the helpline where the safety flow, the landing and farmer footers, and suicide statistics appear. No medical or psychological advice in copy. Synthetic data only. Wellbeing answers: role-restricted on the server, not logged, aggregate-only in analytics. Statistics respectful, sourced, aggregate.

## 12. GIT AND DELIVERY RULES (strict)

- Repository: `https://github.com/lolaamh06/Krishi-Manas.git`. Single branch: **`Lolaa`** (create with `git init -b Lolaa` in the working folder). The working folder sits inside OneDrive and inside the Desktop folder, which contains an **unrelated git repository** (cloned team project, branch `master`). **Never run any git command against that repository; never run git from the Desktop folder; never `git add` outside this project folder.** Before any git command confirm `git rev-parse --show-toplevel` prints this project folder.
- **You must NEVER run `git add`, `git commit`, `git push`, `git remote add`, `git checkout`, `git switch`, `git merge`, `git rebase`, `git reset`, `git stash` or any command that changes history, the index or remotes.** Allowed git commands are read-only: `status`, `diff`, `log`, `rev-parse`, `branch --show-current`, plus `git init -b Lolaa` in Phase 0 only.
- **One commit and one push per phase, made by me, never in between.** At the end of every phase, in your report, give me a section **"GIT COMMANDS FOR ME"** with exact copy-paste PowerShell-safe commands (one per line, no `&&`): a `git status` check, the `git add` for explicit paths, a `git commit -m` with a clear message (`phase N: <title>` plus a short body listing what changed), and `git push -u origin Lolaa`. In Phase 0 also include `git remote add origin https://github.com/lolaamh06/Krishi-Manas.git`. If the GitHub repository already has commits, tell me the safe command to pull first.
- Do not commit generated junk: `.gitignore` must cover `node_modules`, build output, `.env`, Playwright reports and local data. Screenshots under `docs/screenshots/` are committed (keep each under 500 kB where possible).

## 13. Phase roadmap (orientation only; do not start any of it)

0. **Foundation:** nested repo on branch `Lolaa`, tooling, folder layout, docs skeleton.
1. **Design system and app shell:** tokens, themes, i18n, motion kit, chart theme, component library, role-gated shells, a hidden `/design` lab page showing every component, chart type and motion pattern, contrast check.
2. **Landing page** with the professional scroll story and the two 3D accents.
3. **Backend A:** schema, migrations, auth, DPI engine with tests, assignment, farmers, check-ins, taluks, 12-week seed.
4. **Backend B:** cases, SOS, notifications, SSE, escalation and stalled-case jobs, messages, reassignment requests, analytics aggregate endpoints.
5. **Farmer portal** (with schemes and documents API).
6. **Mitra portal.**
7. **Admin portal** (with broadcasts, reports, settings, 3D toggle).
8. **Hardening and delivery:** accessibility, performance, Hindi review, end-to-end tests, docs, demo script.

## 14. Out of scope

Real SMS or WhatsApp, payments, native apps, machine learning, IoT, real government API integrations, external weather APIs, multi-district support, any 3D beyond section 6.4.

## 15. How every phase works (protocol)

1. **Read first.** Re-read `CLAUDE.md` and relevant code. Do not assume.
2. **Plan before coding.** Short plan: files, decisions, ambiguities. Ask a numbered question if blocked; otherwise proceed and flag assumptions.
3. **Build only that phase's scope.** No early work, no unrequested refactors.
4. **Verify yourself.** Install, build, lint, unit tests, start the app. For UI, use **Playwright** screenshots in light and dark, English and Hindi, at the phase's widths, including **mid-animation states and populated charts**. Walk the acceptance checklist; mark PASS / FAIL / NOT RUN with evidence.
5. **Design self-review.** Before reporting, review your own screenshots against section 6 (charts present and animated, motion tokens used, spacing grid, hierarchy, no clipping, states present) and list any shortfalls honestly.
6. **Never claim success you did not observe.** State exactly what you could not run and why.
7. **Report in the format below, including the Git commands section. Then stop.** I review with my assistant before the next phase.

```
PHASE REPORT — Phase <N>: <name>
1. Summary (3 to 6 lines)
2. What was built (files and folders, grouped by area)
3. Commands run and results (command, exit status, key output, test counts)
4. Acceptance checklist (every item PASS / FAIL / NOT RUN + evidence)
5. Screenshots (file paths; what each shows: theme, language, width, state)
6. Design self-review (against section 6; shortfalls listed honestly)
7. Decisions and deviations (and why)
8. Known issues and risks
9. Questions for me
10. Suggested next step
11. GIT COMMANDS FOR ME (exact, copy-paste, one commit and one push)
```

## 16. What "done" means for the whole project

Three working portals plus a landing page that a judge could use without help; seeded demo data making every chart meaningful; a live alert demo (SOS → Mitra → escalation → admin) that works end to end; light and dark; English and Hindi; documented honestly (pilot heuristic, SMS stub, synthetic data, Marathi note).

## 17. Briefing Reply Format (reply to THIS message in exactly this shape)

```
BRIEFING REPLY
A. My understanding (at most 25 bullets: product, place and story, roles, core rules,
   DPI model, quality bar, portals and visuals, stack, folder layout, git rules, phases, protocol)
B. What I found in the working folder (or "empty")
C. Assumptions I will make unless you say otherwise
D. Blocking questions (numbered; only things that would change the design; else "none")
E. Risks or concerns about the plan, scope or stack (honest and specific)
F. Contradictions or gaps I noticed in this brief
G. Confirmation: "Ready for Phase 0" or what I still need
```

Reminder: **do not create, edit, install or run anything.** Read, think, reply in the format above, and wait.

---

# Part 1 amendments

## PART 1 — DECISIONS AND AMENDMENTS (binding for all phases)

### Folder, location, git

- **P1. Folder name and location.** The project folder is `C:\Users\Lolaa M H\OneDrive\Desktop\Krishi_Manas` (underscore). Keep that name; it is the repo root. The project **stays inside OneDrive** (I cannot move it). The remote GitHub repository is named `Krishi-Manas` (hyphen); the different local name is fine. Pin `"engines": { "node": ">=22" }`. The README must say: pause OneDrive sync during `npm install` and while developing.
- **P2. Git init exception.** Confirmed: `git init -b Lolaa` is the single permitted write-type git command, run only inside the project folder; the "confirm top level first" rule applies from that point on.
- **P3. Remote check.** You may **not** run `git ls-remote`. In your git commands for me, include `git ls-remote --heads origin` as a line for me to run and say what each output means.
- **P4. Nested repo warning.** Put a prominent warning in README and CLAUDE.md: never run `git add -A` or `git add .` from the Desktop folder.

### Your assumptions C1–C15: all ACCEPTED, with these clarifications

- C2: the safety item is separate from W (W is the share of the four other items); the safety item only triggers the override.
- C3: a first score already in Urgent opens a case. Mitra-fact recomputes can open cases (if they push the farmer into Urgent).
- C4: the baseline is the previous **check-in** final (source `checkin`); recomputes never move the baseline.
- C5: safety cases use the 10-minute SOS window.
- C6: capacity counts assigned farmers; open cases only rank load.
- C8: a forgotten PIN is reset by an admin.
- C9: `dpi.config.json` holds defaults; the `settings` table overrides them, with validation.
- C10: **external-facing text (SMS stub, push, email-style notifications) never mentions wellbeing or safety** because phones may be shared. Example: "New high-priority case: <name>, <village>. Open KrishiManas." Detail appears only after login.
- C11: a previous Mitra loses access to the farmer after reassignment.
- C12: no PWA; "offline" means the loaded app losing connection.
- C13: **no voice input anywhere** (remove it from the brief). Read-aloud uses the browser's speech synthesis, with a visible fallback message when no Hindi voice exists.
- C14: theme follows the system setting; Admin starts dark until the user chooses; the choice persists.
- C15: you may add tables or columns that the rules require (sessions or lockout, tasks, visits, checklist items, reminder timestamps); record each in `docs/decisions.md`. Village is free text. **Approved packages:** `three`, `@vitejs/plugin-react`, `postcss`, `autoprefixer`, `dotenv`, `cookie-parser`, `helmet`, `express-rate-limit`, `concurrently`, `supertest`, ESLint plugins, `jsdom`, `@testing-library/react`. Anything else: ask.

### Answers to blocking questions

- **D1 Landing calculator and scoring.** Agreed. **Phase 2 builds the DPI scoring module** (`backend/src/scoring/`, full unit tests) **and a public, rate-limited, write-nothing demo endpoint** `POST /api/public/score-demo` that excludes wellbeing. The calculator labels its result **"partial estimate (wellbeing not included)"**. Phase 3a then builds on this module and does not rewrite it.
- **D2 Settings and weather changes.** Recompute on advisory changes **after an admin confirmation dialog showing how many farmers would change zone and how many cases would open**; bulk case fan-out is batched into one grouped notification per recipient. Weight and threshold changes apply **only from each farmer's next score**. Recomputes use source `recompute` and the same baseline.
- **D3 First score.** The first full check-in, including wellbeing, is a **required last step of onboarding**. Individual questions are skippable; a skip counts as "not yes" but is **recorded as skipped**, and the UI shows a small "based on partial answers" note when any wellbeing item was skipped. The helpline is always visible during check-in.
- **D4 Case states.** Forward-only. Skipping ahead is allowed (for example acknowledged → visited) but the note is required and the skipped steps are recorded in the event. Admin closing a case sets state `resolved` with `closed_by_admin = true` and a required note (no separate `closed` state). When an admin acknowledges a case that has no Mitra or an off-duty Mitra, the state becomes `acknowledged` and the **contact timer applies to the admin**; reassigning to a new Mitra resets the case to `open` for that Mitra with a fresh deadline and keeps full history. A normal escalation notifies all admins once at escalation, then **reminds every escalation window, up to 3 reminders**, then the case stays flagged at the top of the admin queue.
- **D5 Locations.** Optional device location at registration, **rounded to 2 decimals (about 1 km)** before storing; otherwise the taluk centroid. Always labelled **approximate** in the UI. Seed data uses small deterministic offsets inside each taluk.
- **D6 Hindi.** You may write **draft Hindi** into `hi.json`. Every Hindi string is tracked in `docs/hindi-review.md` with status `DRAFT`; safety, consent and helpline strings are additionally marked **MUST BE REVIEWED BY A HUMAN BEFORE ANY REAL USE**. English is the source of truth.
- **D7 Landing portal previews.** Phase 2 uses **designed mock-UI components** with sample data, labelled "illustrative preview", not grey placeholders. Phase 8 replaces them with real screenshots.

### Your risk and gap findings: decisions

- **R1 Phase split (accepted).** The roadmap becomes the list below; **each lettered part is its own phase with its own report, commit and push.**
- **R2 Scoring floor (accepted).** Add a configurable rule to the DPI: **if F = 1.0 and P = 1.0 (over 90 days overdue plus failed harvest) then final = max(final, 65)**, reason text "Severe debt together with a failed harvest". `loan_amount` stays stored but is **not scored**; document that in `docs/dpi-model.md`.
- **R3 Performance budget.** Landing first-load JavaScript target is **≤ 300 kB gzipped**, excluding lazy 3D, charts, maps and non-active language files. Report the actual number and justify any overrun.
- **R4 Maps and tiles.** Use a light and a dark free basemap (CARTO Positron and Dark Matter or OpenStreetMap standard tiles; check each provider's current terms, pick one, and record the terms and attribution in `docs/decisions.md`). Restrict the view to Beed's bounds. Never invent boundary polygons.
- **R5 Documented limits.** README and demo script must state: no phone verification (anyone could register another person's number; acceptable for a pilot demo only); no real SMS (a closed app reaches nobody); escalation depends on the server process running.
- **R6 Role stub.** Phase 1 uses a **development-only role stub** (query-string or dev switcher, clearly marked, guarded by `import.meta.env.DEV`); Phase 3a removes it.
- **R7 Seed and analytics.** The Phase 3b seed has history but **no cases**; Phase 4b extends it with cases. Scheme-uptake analytics are built in Phase 7b.
- **R8 Placement of previously unplaced APIs.** Mitra approval API: Phase 4b. Broadcasts, reports and settings APIs and UIs: Phase 7b. Mitra tasks, visits and checklist: Phase 6.
- **R9 SOS accessibility.** SOS is press-and-hold with a progress ring **and** a keyboard and screen-reader alternative (a confirm dialog opened by Enter or Space).
- **R10 Statistics.** Today is 30 November 2026. Look for newer 2026 figures; record them separately and never mix sources in one sentence.

### Revised phase list (replaces brief section 13)

0 Foundation · 1 Design system and shell · 2 Landing + scoring + public demo · 3 Complete backend (schema, auth, taluks, farmers, Mitras, assignment, check-ins, recompute, discrepancies, settings, cases engine, SOS, fan-out, SSE, messages, escalation and stalled jobs, reassignment, Mitra approval, analytics, schemes and documents, Mitra tasks and visits, broadcasts and reports, seed with cases) · 4 Farmer and Mitra portals on the real API (+ farmer home 3D plot, removes the dev role switcher) · 5 Admin portal and delivery (command centre, farmers, Mitras, cases, analytics, broadcasts, reports, settings, scheme uptake, 3D toggle, then hardening).

**Record all of Part 1 as numbered entries in `docs/decisions.md`, and summarise the binding ones in `CLAUDE.md`.** Use the revised phase list in `CLAUDE.md` and `docs/master-brief.md` (append "Part 1 amendments" to the saved brief copy).

### Phase plan change (supersedes the phase list above)

All remaining work is merged into three phases: 3 (complete backend), 4 (Farmer and Mitra portals), 5 (Admin portal and delivery). Old labels map as: 3a, 3b, 4a, 4b to Phase 3; 5 and 6 to Phase 4; 7a, 7b and 8 to Phase 5. See decisions entry 103.

- **Phase 4 status.** Built: Farmer and Mitra portals on the real API, with the dev role switcher removed. Admin portal remains Phase 5. See decisions 119 to 129.
