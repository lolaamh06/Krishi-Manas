# KrishiManas

**Beyond growth. Survival first.**

KrishiManas is an early-warning system for farmer distress, piloted in Beed district, Maharashtra. Every farmer gets a Distress Performance Index (DPI) from 0 to 100 and a named volunteer, a Mitra, from registration. When a farmer needs attention, the Mitra and district admin are alerted, and unanswered alerts escalate.

It is not a farming app, scheme portal or chatbot, and it is not counselling or a crisis service. It is a safety net with a technology layer: software finds the signal, a human delivers the help.

**Status:** Phase 2 (landing page, scoring engine and public score demo). The Farmer, Mitra and Admin portals still show sample data only. The score calculator on the landing page calls `POST /api/public/score-demo`; it stores nothing.

> **Warning: nested repository.** This folder sits inside a Desktop folder that is an unrelated git repository. **Never run `git add -A` or `git add .` from the Desktop folder.** Before any git command here, check that `git rev-parse --show-toplevel` prints this project folder.

## Install and run

Requires Node 22 or newer. Pause OneDrive syncing first.

```powershell
npm install
npx playwright install chromium
npm run dev
```

- Web app: http://localhost:5173
- API: http://localhost:4000 (health check: `/api/health`)

In development, open http://localhost:5173/design for the design lab (tokens, type, every component and chart, motion replays) and the design lab exists only in development.

To use the portals, seed demo data and run both servers: `npm run seed`, then `npm run dev`. Open http://localhost:5173/farmer/login or /mitra/login. Demo logins are in `docs/demo-script.md` (farmer phone `5550000001`, PIN `123456`; Mitra `mitra01@example.test`, password `demo-password-1`). Stop any process on port 4000 before `npm run test:e2e`, which starts its own throwaway seeded backend.

Optional: copy `.env.example` to `.env` to change settings.

| Command                           | Does                                                                        |
| --------------------------------- | --------------------------------------------------------------------------- |
| `npm run dev`                     | Frontend and backend together                                               |
| `npm run build`                   | Production build of the frontend                                            |
| `npm run lint`                    | ESLint                                                                      |
| `npm run format` / `format:check` | Prettier                                                                    |
| `npm run test`                    | Vitest, both workspaces                                                     |
| `npm run test:e2e`                | Playwright                                                                  |
| `npm run check:contrast`          | Colour contrast table for both themes                                       |
| `npm run migrate`                 | Create or upgrade the database in `DATA_DIR`                                |
| `npm run seed`                    | Load synthetic demo data once (idempotent); logins in `docs/demo-script.md` |
| `npm run reset-db -- --yes`       | Delete and reseed the database (refuses in production)                      |
| `npm run create-admin`            | Create an admin from flags or prompts                                       |

## Folder map

| Folder      | Holds                                                           |
| ----------- | --------------------------------------------------------------- |
| `frontend/` | React app: landing page and the Farmer, Mitra and Admin portals |
| `backend/`  | Express API, database, scoring, jobs                            |
| `docs/`     | Brief, decisions, story, model, API, demo script, screenshots   |
| `scripts/`  | Thin entry points                                               |

Details are in `CLAUDE.md`.

## Notes

- The DPI is an **unvalidated pilot heuristic**.
- All data is **synthetic**.
- **SMS is a stub** (logged only). A Mitra whose app is closed is **not reached**.
- **No phone verification:** anyone could register another person's number. Acceptable for a pilot demo only.
- **Escalation depends on the server process running.**
- English and Hindi for now; Marathi is Beed's main language. Hindi needs human review.
- **Pause OneDrive syncing while developing:** `node_modules` creates thousands of files.
- The database and uploads live **outside the project folder** (`DATA_DIR`; default `%LOCALAPPDATA%\krishimanas` on Windows, `~/.local/share/krishimanas` elsewhere).
