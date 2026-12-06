# Decisions log

Numbered, append-only. Where an entry differs from the master brief, the entry wins. Never renumber; supersede with a new entry.

## Part 1 amendments (30 Nov 2026)

### Folder, location, git

1. **P1** The project folder `Krishi_Manas` is the repo root and stays inside OneDrive. The GitHub repository is `Krishi-Manas`. Node `>=22`. Pause OneDrive sync during installs and development.
2. **P2** `git init -b Lolaa` is the single permitted write-type git command for the assistant, run only inside the project folder. The top-level check applies from then on.
3. **P3** The assistant may not run `git ls-remote`; it lists it among the owner's commands.
4. **P4** README and CLAUDE.md warn: never run `git add -A` or `git add .` from the Desktop folder.

### Accepted assumptions

5. **C1** Folder name stays `Krishi_Manas`.
6. **C2** W is the share of the four non-safety items. The safety item only triggers the override.
7. **C3** A first score already Urgent opens a case. Mitra-fact recomputes open a case if they push the farmer into Urgent.
8. **C4** The smoothing baseline is the previous check-in final (source `checkin`). Recomputes never move it.
9. **C5** Safety cases use the 10-minute SOS window.
10. **C6** Capacity counts assigned farmers. Open cases only rank load.
11. **C7** Farmers self-register. Mitras apply on a separate form and wait for approval. Admins come from the seed or a script.
12. **C8** An admin resets a forgotten PIN.
13. **C9** `dpi.config.json` holds defaults; the `settings` table overrides them, with validation.
14. **C10** External-facing text (SMS stub, push, email-style) never mentions wellbeing or safety. Example: "New high-priority case: <name>, <village>. Open KrishiManas."
15. **C11** A previous Mitra loses access to the farmer after reassignment.
16. **C12** No PWA. "Offline" means the loaded app losing its connection.
17. **C13** No voice input anywhere (removes it from brief section 4.17). Read-aloud uses browser speech synthesis, with a visible fallback when no Hindi voice exists.
18. **C14** Theme follows the system. Admin starts dark until the user chooses. The choice persists.
19. **C15** Tables or columns the rules require may be added and must be recorded here. Village is free text.
20. **Packages** Approved: `three`, `@vitejs/plugin-react`, `postcss`, `autoprefixer`, `dotenv`, `cookie-parser`, `helmet`, `express-rate-limit`, `concurrently`, `supertest`, ESLint plugins, `jsdom`, `@testing-library/react`. Anything else: ask.

### Blocking questions

21. **D1** Phase 2 builds `backend/src/scoring/` with full tests and a public, rate-limited, write-nothing `POST /api/public/score-demo` that excludes wellbeing. The calculator says "partial estimate (wellbeing not included)". Phase 3a builds on the module without rewriting it.
22. **D2** Advisory changes recompute after an admin confirmation showing how many farmers change zone and how many cases open; bulk fan-out is one grouped notification per recipient. Weight and threshold changes apply from each farmer's next score. Recomputes use source `recompute` and the same baseline.
23. **D3** The first full check-in, with wellbeing, is a required last step of onboarding. Questions are skippable; a skip counts as "not yes" and is recorded as skipped. Show "based on partial answers" when a wellbeing item was skipped. The helpline is always visible during check-in.
24. **D4** Case states are forward-only. Skipping ahead needs a note and records the skipped steps. Admin close sets `resolved` with `closed_by_admin = true` and a required note. Admin acknowledging a case with no or off-duty Mitra sets `acknowledged` and the contact timer applies to the admin. Reassignment resets to `open` with a fresh deadline and full history. A normal escalation notifies all admins once, then reminds every window up to 3 times, then stays flagged at the top of the queue.
25. **D5** Optional device location, rounded to 2 decimals before storing, else the taluk centroid. Always labelled approximate. Seed uses small deterministic offsets.
26. **D6** Draft Hindi is allowed in `hi.json`. Every string is tracked in `docs/hindi-review.md` as `DRAFT`; safety, consent and helpline strings are marked MUST BE REVIEWED BY A HUMAN BEFORE ANY REAL USE. English is the source of truth.
27. **D7** Phase 2 uses designed mock-UI previews labelled "illustrative preview". Phase 8 swaps in real screenshots.

### Risk and gap decisions

28. **R1** Revised phases: 0, 1, 2, 3a, 3b, 4a, 4b, 5, 6, 7a, 7b, 8, each with its own report, commit and push (see CLAUDE.md).
29. **R2** If F = 1.0 and P = 1.0 then `final = max(final, 65)`, reason "Severe debt together with a failed harvest". Configurable. `loan_amount` is stored but not scored.
30. **R3** Landing first-load JavaScript target is at most 300 kB gzipped, excluding lazy 3D, charts, maps and inactive language files. Report the actual number.
31. **R4** Pick one free light and dark basemap provider (CARTO or OpenStreetMap), record its terms and attribution here, restrict the view to Beed, never invent boundaries.
32. **R5** README and demo script state: no phone verification; no real SMS; escalation depends on the server running.
33. **R6** Phase 1 uses a development-only role stub guarded by `import.meta.env.DEV`; Phase 3a removes it.
34. **R7** The Phase 3b seed has history but no cases; Phase 4b adds cases. Scheme-uptake analytics are Phase 7b.
35. **R8** Mitra approval API: 4b. Broadcasts, reports, settings: 7b. Mitra tasks, visits, checklist: 6.
36. **R9** SOS is press-and-hold with a progress ring, plus a confirm dialog opened by Enter or Space.
37. **R10** Record newer 2026 figures separately; never mix sources in one sentence.

## Key decisions from the master brief

38. Farmers sign in with phone and 6-digit PIN; Mitras and admins with email and password. Roles are enforced on the server.
39. Cookie auth (JWT, httpOnly) with CSRF protection, login rate limiting and temporary lockout.
40. A Mitra is assigned at registration: same taluk, approved, active, on duty, under capacity (25), lowest load; else nearest taluk (flag admin); else unassigned (notify admin).
41. Check-in every 14 days; SOS any time.
42. At most one open case per farmer. Triggers: becomes Urgent, SOS, positive safety answer. Still Urgent at the next check-in after resolution opens a new case.
43. Priority: SOS or safety `critical`; zone-Urgent `high`; else `normal`. Never lowered.
44. Acknowledge within 15 minutes (SOS 10) or escalate. SOS or safety on an acknowledged case sets `needs_reack` and a fresh deadline.
45. No `contacted` event within 120 minutes of acknowledgement flags the case stalled.
46. No Mitra or off-duty Mitra: alert all admins at once; admin acknowledgement required.
47. Mitra-verified facts drive scoring until a newer Mitra update; contradicting farmer answers are stored and flagged.
48. Schemes are sample definitions stored as data. Weather is an admin-set advisory. No government or weather APIs.
49. Wellbeing answers: assigned Mitra and admins only, never logged. Consent at registration. No full Aadhaar.
50. One server-side DPI module; the client never recomputes. The DPI is an unvalidated pilot heuristic.
51. Repository `https://github.com/lolaamh06/Krishi-Manas.git`, single branch `Lolaa`. The assistant never changes the index, history or remotes. One commit and one push per phase, made by the owner.
52. The Desktop-level repository is never touched.

## Phase 0 implementation decisions

53. `backend/src/app.js` is added so the API can be tested without listening on a port.
54. PostCSS is configured inside `vite.config.js`, avoiding an extra config file.
55. Tailwind stays on version 3, which uses `tailwind.config.js` with PostCSS and autoprefixer as the brief describes.
56. ESLint stays on version 9 because `eslint-plugin-react` does not yet declare support for version 10. npm reports version 9 as deprecated.
57. Tooling not named in the approved list: `globals` (ESLint environment definitions) and `@testing-library/dom` (required peer of `@testing-library/react`). Awaiting confirmation.
58. `format` and `format:check` cover JS, JSX, JSON, CSS and HTML only, so the verbatim brief and other Markdown are never rewritten.

## Phase 1 decisions

59. `globals` and `@testing-library/dom` approved by the owner.
60. `.gitattributes` added with exactly `* text=auto eol=lf`.
61. Colour tokens are RGB channels (`--color-bg: 233 239 232`) and Tailwind uses `rgb(var(--color-x) / <alpha-value>)`, so opacity modifiers such as `bg-ok/15` work (verified in Playwright).
62. Token set follows the Phase 1 prompt. `warn` is the watch mark `#b3720a`; the old `#d9961b` is removed. `warn-chip` `#c27f0a` carries ink text. Light-theme fills are never used as text; text uses the `*-text` tokens.
63. Portal accent (`--accent`, `--accent-text`, `--on-accent`) is set by `data-portal` on the root: landing and farmer use the green `ok-text`, mitra teal, admin blue. The Phase 0 marigold accent is now only `marigold-text`.
64. White on the light safe fill `#2f8f4e` is 4.07:1, so it is never used as a button or chip fill with white text. Safe chips use a tint with `ok-text`.
65. Active navigation uses a 10% accent tint (15% failed 4.5:1 for teal on the page background). A contrast pair for it was added to the script.
66. RESOLVED (owner chose option a): the warn chip fill `#c27f0a` is 2.84:1 against the page background, so the chip now has a 1px `warn-text` border. The border carries the 3:1 non-text requirement and the contrast script checks "warn-text border on bg" instead of the fill. Ink text on the chip fill stays checked at 4.5:1.
67. Contrast script `scripts/check-contrast.mjs` holds the single list of pairs; the Vitest test imports it. `npm run check:contrast` prints the table.
68. `react/prop-types` is off: props are documented with JSDoc, not PropTypes.
69. Fonts: Bricolage Grotesque 600 and 700, Instrument Sans 400 to 600, JetBrains Mono 400 and 500, Noto Sans Devanagari 400 to 600, Latin and Devanagari subsets only.
70. Type scale is CSS variables (`--fs-*`, `--lh-*`, `--ls-*`, `--fw-*`) exposed as Tailwind `text-*` classes. `:lang(hi)` raises line heights and removes negative tracking. Tabular numbers are on by default.
71. Motion kit in `shared/motion`: tokens in milliseconds, `useReducedMotion` built on `matchMedia`. Reduced motion means opacity only at 90 ms, no slide, no draw-in, final numbers.
72. Charts read colours through `useChartTheme` (CSS variables, re-read when `data-theme` or `data-portal` changes). The drawn graphic is `aria-hidden`; a visually hidden data summary is the text alternative. Tooltips are pointer only because focusable tooltip targets inside hidden graphics fail axe. Recharts `accessibilityLayer` is off for the same reason.
73. The gauge draws zone bands at 35 and 65 for display only; the zone itself is passed in, never computed on the client.
74. Radix is used for behaviour (dialog, drawer, tooltip, tabs, switch, dropdown, select, checkbox, radio). The toast system is our own because Radix Toast was not on the approved list.
75. Portal bundles are lazy. Shared UI, charts and Recharts land in shared chunks that the portals import, so portal chunks themselves are small.
76. `/design` and the dev role switcher exist only when `import.meta.env.DEV` is true; neither is in the production build (verified by grep and chunk list). TODO remove the role switcher in Phase 4.
77. Dev-only strings (`dev.*`, `design.*`) stay in the shared JSON files and therefore ship in production (about 2 kB). Acceptable for now.
78. The farmer footer shows Tele-MANAS 14416 with a `tel:` link. TODO verify the number before launch; the Hindi text is PRIORITY review.
79. Playwright screenshots use emulated reduced motion so full-page captures show final chart states (a viewport resize restarts chart animations). One separate capture shows draw-in mid-animation.
80. Theme and language choices persist in `localStorage` (`km-theme`, `km-lang`). An inline script in `index.html` sets theme, portal and language before first paint.
81. Marathi is in `languages.js` as disabled and shown as "coming soon".

## Phase 2 decisions

82. Scoring lives in `backend/src/scoring/dpi.js` as pure functions. Defaults are in `backend/src/config/dpi.config.json`; `computeDpi(input, config)` takes the previous score and answers as arguments and reads no clock. Phase 3a builds on it.
83. CONFIRMED by owner: the engine takes the loan as one of four bands (`none`, `d1_30`, `d31_90`, `d90_plus`); `loanStateFromDays` converts days.
84. CONFIRMED by owner: the safety answer is separate from the four wellbeing items, so it is not counted in W. A positive answer only forces the floor and `forced_by_safety`.
85. CONFIRMED by owner: the market answer maps to 0, 0.5 and 1.0 (active, low, inactive) and the weather advisory `none` is the brief's `normal`.
86. CONFIRMED by owner: reason contributions are weight x pillar part x the 1.15 multiplier when it applies; market and weather are separate reasons; the compound floor and safety override are reasons carrying the points they added. Reasons from W and from safety carry `internal: true`.
87. CONFIRMED by owner: `partial` is true only when a wellbeing answer is skipped or missing. Trend is `steady` (not `stable`) inside plus or minus 5.
88. The maximum score without wellbeing is 69 without the compound multiplier and 79 with it, computed by brute force in a test that also checks `docs/dpi-model.md`. The brief's "about 70" is the first figure.
89. `POST /api/public/score-demo` uses zod `.strict()`, `express-rate-limit` (20 a minute per IP, JSON 429), `Cache-Control: no-store`, sets no cookies and logs no bodies. Invalid requests count toward the limit. Packages `zod` and `express-rate-limit` are in the brief stack and decision 20.
90. Landing packages approved by the owner: `gsap`, `lenis`, `three`, `@react-three/fiber`. `@react-three/drei` was approved but is not used, so it was removed (no unused dependencies).
91. Landing first load (gzipped): about 230 kB JS and 8 kB CSS, no Recharts, charts or portal chunk. GSAP, ScrollTrigger, Lenis and the 3D scene load after first paint. `scripts/chunk-report.mjs` reads the Vite manifest (`build.manifest` is on).
92. Landing diagrams, the series chart and the gauge are hand-built SVG in `portals/landing` and do not import `shared/charts`, so the charts chunk stays out of first load. Colour comes from Tailwind `fill-*` and `stroke-*` classes on the tokens, so no new tokens were needed.
93. 3D lives in `shared/three`: `Lazy3D` always draws the 2D `PlotGrid` first and fades the canvas in over it. The canvas is only mounted when WebGL exists, reduced motion is off, data saving is off, the page has loaded, and (for the calculator) the block is near the viewport. A chunk or WebGL error drops back to 2D through an error boundary.
94. The pinned explainer is a horizontal slide driven by ScrollTrigger at 768 px and wider, 640 px tall and higher, without reduced motion. Otherwise, or if GSAP fails to load, the three steps are stacked and static. Lenis is off under reduced motion; anchor links work either way.
95. Landing statistics: rows 1, 2, 3 and 8 of `docs/story.md` only. A test compares `figures.js` and the landing copy to VERIFIED rows. Source name and date appear on every figure; the Tele-MANAS 14416 number sits beside them.
96. The footer credit is one constant in `frontend/src/portals/landing/credit.js`, keyed by language. Default text: "A student project. Team and institution credit to be added." TODO owner to supply the real team and institution credit; no names are invented. Helpline 14416 stays `TODO verify before launch`.
97. The portal cards use disabled-looking buttons (`aria-disabled`) with a "Coming soon" tooltip and visible text, until the portals are wired to auth in Phase 4.
98. Landing Hindi strings are drafts listed in `docs/hindi-review.md`; the statistics labels, helpline lines, "What KrishiManas is not" and the calculator error messages are marked PRIORITY.
99. `buttonClasses` is exported from `shared/ui/Button.jsx` so links can look like buttons. No behaviour change for `Button`.
100.  Landing SVG text renders at no less than 11 px at 360 px width. The series chart sizes its viewBox to its container (one unit is one pixel); the diagrams use a 320 unit viewBox with 12 unit minimum text. A Playwright test measures every visible SVG text element at 360 px.
101.  Landing performance is measured on the production build by `frontend/tests/prod/perf.spec.js` (LCP and CLS, mobile and desktop profiles, light and dark). It fails if CLS is above 0.1 or LCP above 2.5 s.
102.  The Phase 1 draw-in capture is no longer rewritten by the normal Playwright run; set `UPDATE_PHASE1_DRAWIN=1` to regenerate it.
103.  **Phase plan change.** The owner has little time, so all remaining work is three phases. Phase 3: the complete backend. Phase 4: Farmer and Mitra portals on the real API, plus the dev role switcher removal. Phase 5: Admin portal and delivery. Old labels map as: 3a, 3b, 4a, 4b become 3; 5 and 6 become 4; 7a, 7b and 8 become 5. Earlier entries that name old phases keep their text; read them through this mapping.
104.  dpi-model assumptions 7 and 8 are CONFIRMED by owner.
105.  The reduced-motion spec waits for the gauge arc and samples on every DOM mutation as well as every animation frame. The old fixed 2 s wait raced a cold dev-server compile, and a busy first frame could skip a 240 ms slide.
106.  Backend uses `better-sqlite3`, plain SQL migrations and no ORM. The database and uploads live in `DATA_DIR`. `npm run reset-db -- --yes` refuses when `NODE_ENV=production`.
107.  Session is an httpOnly SameSite=Lax JWT cookie (8 hours, renewed under 4 hours left). CSRF is a double-submit token in `x-csrf-token`. The role is read from the database on every request, never from the token.
108.  A route registry drives mounting, documentation and the access-matrix test. 78 routes at the end of Phase 3.
109.  Escalation and stalled checks run from `setInterval` every minute (unref'd). `node-cron` is not used. The unused `ESCALATION_*` environment variables were removed in Phase 4; the windows come from the `settings` table.
110.  Taluk adjacency is written from general geography. ASSUMPTION, confirm: replace with an official source. It only orders the search for a Mitra.
111.  Four taluk centroids (Parli, Patoda, Shirur-Kasar, Dharur) are null because no source could be fetched. QUESTION for the owner: supply sourced values.
112.  A question a farmer has never answered counts as the benign default for scoring (`none`, `good`, `active`, wellbeing not yes) and is shown as "based on partial answers". CONFIRMED by owner.
113.  The weather advisory is set per taluk (`taluks.weather`). Preview is a dry run; applying needs `confirm: true` and recomputes in one transaction with one grouped notification per recipient.
114.  Case priority is included in the cases CSV; trigger, wellbeing and safety are not. CONFIRMED by owner.
115.  Case messages default to visible to the farmer and the assigned Mitra and admins. CONFIRMED by owner.
116.  Document uploads check magic bytes, size (5 MB) and count (20 per farmer). There is no antivirus scan, a stated limitation. A non-owner asking for a document gets 404, not 403, so existence is not revealed.
117.  The seed replays 12 weeks on a manual clock through the real services, so scores, cases and notifications carry realistic timestamps. It is deterministic in data and idempotent through a `seed.version` setting. Demo credentials are public and fake; bcrypt cost is 4 in the seed. Never use the seed in production.
118.  The seed's "stalled" and "escalated" cases come from the real escalation job, not hand-set flags. A few older seeded cases stay open for days because the seed does not progress every case; this is sample data, not a claim about real response times.

119.  The browser talks to the API through one client (`shared/api/client.js`): cookies included, CSRF token header on writes with one refetch on `csrf_invalid`, a 15 s timeout, retry on GET only, a typed `ApiError`, and a single 401 handler that ends the session and shows "your session ended". Query keys live in `shared/api/keys.js`.
120.  The session check (`GET /api/auth/me`) runs only on `/farmer` and `/mitra` routes. The landing page makes no API call at load, which keeps its first load unchanged. The server stays the only source of truth for the role; the client only chooses which screens to show.
121.  Live updates use Server-Sent Events with a 30 s polling fallback, backoff reconnects and `Last-Event-ID`. The stream closes on sign-out. A "Live" indicator shows the connection state. Browser storage holds only theme and language.
122.  Farmer score views drop internal reasons and the wellbeing pillar. The farmer sees a zone, a trend, a plain-language top reason and a "based on partial answers" note. Mitra-only panels carry the label "Visible to you and admins only". A test checks that internal Mitra notes never reach the farmer's messages.
123.  The farmer home plot (the one lazy 3D accent in the Farmer portal) is drawn from the last 9 check-in zones. No data is invented; grey plots mean no check-in yet. It falls back to a 2D grid without WebGL, with reduced motion, or when the chunk fails. ASSUMPTION, confirm: nine plots is the wanted count.
124.  The next-check-in ring shows days left in the 14-day window, not a minutes countdown, because a countdown that reads thousands of minutes is not useful to a farmer.
125.  Document upload shows an "uploading" state only. `fetch` has no upload progress and no package was added for it. ASSUMPTION, confirm: acceptable for a 5 MB limit.
126.  The Mitra cannot request a reassignment from a case. The backend only has the farmer-side request. QUESTION for the owner: add a Mitra-side route in Phase 5 or leave it to admins.
127.  `LOGIN_RATE_LIMIT` (default 10) sets the per-identifier login limit so the end-to-end tests do not trip it. The default behaviour is unchanged.
128.  Playwright writes phase screenshots to a temp folder. Set `UPDATE_SCREENSHOTS=1` to write them to `docs/screenshots/phase-4/`. End-to-end runs start a throwaway seeded backend through `scripts/e2e-backend.mjs`.
129.  The landing mobile LCP on the throttled profile measured 2.43 to 2.87 s across runs in Phase 4, so it sits at the 2.5 s budget and fails intermittently. First-load JS is 243.3 kB gzipped (243.2 kB in Phase 2), so the change is not the bundle. Not resolved; see the report.
