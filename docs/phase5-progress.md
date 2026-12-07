# Phase 5 progress notes

Written at a clean stopping point. Nothing below is marked done unless it was run.

## Verified so far (2026-12-07)

- `npm run lint`: clean. `format:check`: clean after prettier on `frontend/src`, `frontend/tests`, `backend`.
- `npm test`: backend 220 passed, frontend 53 passed.
- `npm run check:contrast`: 132 of 132 pairs pass.
- `npm run build`: succeeds.
- `npx playwright test` (full, before the latest UI fixes): 137 passed.
- New spec `frontend/tests/admin-pages.spec.js`: 34 passed. Every admin page, light and dark, widths 1280 and 1536 (768 for the command centre), English plus Hindi for command, farmers, cases, analytics and settings. Each test also runs axe (serious or critical must be zero) and fails on console or page errors. It writes 72 screenshots to the temp folder (`$TEMP/km-shots/phase-5/`).
- Landing LCP median of 3: 2.34 to 2.37 s against the 2.5 s budget.

## Fixed in this session

- `App.test.jsx`: signed-out `/admin` now lands on the admin sign-in page.
- Map tiles: CARTO raster tiles return "API KEY REQUIRED", so the map uses OpenStreetMap standard tiles (recorded in `docs/data-sources.md`, marked TODO verify). Dark mode uses a CSS filter. The view is fitted to the Beed window and panning is limited to it.
- Command centre: KPI tiles no longer overflow; activity card sits beside the trend chart; map card is full width.
- Chart label truncation in HorizontalBars and Funnel: labels now wrap.
- Cases board: columns show at most 8 cards plus a "N more" note.

## Screenshots opened so far

Opened and inspected: command 1280 dark en (3 times, across fixes), command 1536 dark en, command 1536 light en, command 1280 light en, cases 1280 dark hi, analytics 1280 light en. That is 6 distinct images of 72. The remaining 66 are NOT yet inspected. Re-run the spec after the latest fixes before the final inspection, since earlier images are stale.
Open defects seen but not yet fixed: Radar axis label "Wellbeing answers" is clipped on the left in the analytics pillar chart.

## Not started

- Part 0: Hindi axe on farmer and Mitra routes; keyboard walkthroughs for check-in and Mitra case actions; unit tests (RequireRole, SSE, check-in, PIN reset, notification read state); route test audit with counts; animated screenshot captures; missing farmer screenshots; re-open regenerated phase-4 screenshots; farmer-path staff-string size note; Mitra-side reassignment request UI.
- Part B leftovers: `/about` page and "About and limits" in all three profiles; enable the Admin landing card; Hindi-review rows for the Phase 5 strings; 3D toggle and tile-failure fallback browser checks; admin pages other than the ones above looked at in the browser.
- Part C: production serving and `npm start`; `docs/security-review.md` with the CSRF registry-walk and SQL injection tests; `docs/accessibility.md`; performance pass; `docs/limits.md`; `docs/open-items.md`; `docs/deployment.md`; README; five-minute demo script (the current one is old); Phase 5 entries in `docs/decisions.md` (from 130), architecture, api, master-brief, CLAUDE.md; final screenshots.
- Part D: admin end-to-end journeys (live Urgent case, Mitra approval, reassignment, PIN reset, weather advisory, broadcast, CSV privacy, 3D toggle), wrong-role, expired-session and full-flow privacy tests; `npm run test:e2e:prod`.

## Git

Read-only throughout. Nothing staged or committed.
