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
76. `/design` and the dev role switcher exist only when `import.meta.env.DEV` is true; neither is in the production build (verified by grep and chunk list). TODO remove the role switcher in Phase 3a.
77. Dev-only strings (`dev.*`, `design.*`) stay in the shared JSON files and therefore ship in production (about 2 kB). Acceptable for now.
78. The farmer footer shows Tele-MANAS 14416 with a `tel:` link. TODO verify the number before launch; the Hindi text is PRIORITY review.
79. Playwright screenshots use emulated reduced motion so full-page captures show final chart states (a viewport resize restarts chart animations). One separate capture shows draw-in mid-animation.
80. Theme and language choices persist in `localStorage` (`km-theme`, `km-lang`). An inline script in `index.html` sets theme, portal and language before first paint.
81. Marathi is in `languages.js` as disabled and shown as "coming soon".
