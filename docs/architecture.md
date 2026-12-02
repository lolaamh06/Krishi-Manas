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

## Backend

Express API with a health route only (Phase 0). See `CLAUDE.md` for the planned modules.
