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
