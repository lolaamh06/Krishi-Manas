# API

Purpose: document the REST endpoints under `/api`, their roles, inputs, outputs and the error shape.

Errors always use `{ "error": { "code": "...", "message": "..." } }`.

## GET /api/health

Returns `{ "status": "ok", "service": "krishimanas-api" }`.

## POST /api/public/score-demo

Public and anonymous. Returns a partial score estimate. It writes nothing, sets no cookies, logs no request bodies and is sent with `Cache-Control: no-store`. Wellbeing is not an input and is not scored.

**Rate limit:** 20 requests a minute per IP, counting invalid requests. Over the limit: `429` with code `rate_limited`.

**Body (all required, unknown fields rejected):**

| Field         | Values                                |
| ------------- | ------------------------------------- |
| `loanOverdue` | `none`, `d1_30`, `d31_90`, `d90_plus` |
| `harvest`     | `good`, `partial`, `failed`           |
| `landAcres`   | number, 0 to 1000                     |
| `market`      | `active`, `low`, `inactive`           |
| `weather`     | `none`, `flood`, `drought`            |

**200 response** (for 31 to 90 days overdue, partial harvest, 1.5 acres, low market, flood advisory):

```json
{
  "pillars": { "F": 0.65, "P": 0.6, "M": 0.62 },
  "final": 50,
  "zone": "watch",
  "reasons": [
    { "code": "loan_overdue_moderate", "contribution": 22.4 },
    { "code": "harvest_partial", "contribution": 17.3 },
    { "code": "weather_flood", "contribution": 5.5 }
  ],
  "partial": true,
  "note": "partial estimate (wellbeing not included)"
}
```

`reasons` holds at most three entries, none internal. Codes are translated by the client (`reason.<code>`). The `note` is fixed.

**400:** `validation_error`, with the names of the bad or unknown fields (never the submitted values). **429:** `rate_limited`.

# Authenticated API (Phase 3)

Every route below is mounted from one registry (`backend/src/routes.js`); the access-matrix test walks it. Sign in sets two cookies: `km_session` (httpOnly JWT) and `km_csrf`. Send the CSRF token (from `GET /api/auth/csrf` or a sign-in response) as `x-csrf-token` on every non-GET request. Not signed in gives 401; a wrong role gives 403. Bodies are validated with zod and unknown fields are rejected with `validation_error`.

## Conventions

- Lists take `page` and `limit` and return `{ total, page, limit, items }`.
- Farmers sign in with a phone and a 6-digit PIN; Mitras and admins with an email and a password of at least 10 characters. Login allows 10 attempts per 15 minutes per IP and per identifier; 5 failures lock the account for 15 minutes. Errors are generic (`invalid_credentials`).
- Farmer responses never include the wellbeing pillar, wellbeing answers or the safety answer. Those are available only through the assigned Mitra and admin wellbeing routes, which are not logged.
- A farmer's case status is a plain word plus the helpline. External text never mentions wellbeing or safety.
- Dates are ISO 8601 UTC.
- Documents: PDF, PNG or JPEG, magic bytes checked, 5 MB, 20 per farmer, stored under `DATA_DIR/uploads` with generated names. There is no antivirus scan.
- CSV exports (`/api/admin/reports/*.csv`) never contain wellbeing, safety or trigger fields and guard against spreadsheet formula injection.
- `GET /api/events` is Server-Sent Events. It replays missed notifications after `Last-Event-ID` and sends a heartbeat.
- Weather advisory: `POST /api/admin/weather-advisory/preview` changes nothing and returns zone changes and cases that would open. `POST /api/admin/weather-advisory` needs `confirm: true`.

## Route list

| Method | Path                                    | Roles              |
| ------ | --------------------------------------- | ------------------ |
| GET    | `/api/auth/csrf`                        | public             |
| POST   | `/api/auth/register/farmer`             | public             |
| POST   | `/api/auth/register/mitra`              | public             |
| POST   | `/api/auth/login`                       | public             |
| POST   | `/api/auth/logout`                      | farmer/mitra/admin |
| GET    | `/api/auth/me`                          | farmer/mitra/admin |
| POST   | `/api/auth/change-pin`                  | farmer             |
| POST   | `/api/auth/change-password`             | mitra/admin        |
| POST   | `/api/admin/farmers/:id/reset-pin`      | admin              |
| GET    | `/api/public/taluks`                    | public             |
| GET    | `/api/farmers/me`                       | farmer             |
| PATCH  | `/api/farmers/me`                       | farmer             |
| GET    | `/api/farmers/me/mitra`                 | farmer             |
| POST   | `/api/farmers/me/reassignment-requests` | farmer             |
| GET    | `/api/admin/farmers`                    | admin              |
| GET    | `/api/admin/farmers/:id`                | admin              |
| GET    | `/api/admin/farmers/:id/wellbeing`      | admin              |
| GET    | `/api/admin/mitras`                     | admin              |
| GET    | `/api/admin/taluks`                     | admin              |
| GET    | `/api/farmers/me/checkin/questions`     | farmer             |
| GET    | `/api/farmers/me/checkin/status`        | farmer             |
| POST   | `/api/farmers/me/checkins`              | farmer             |
| GET    | `/api/farmers/me/scores`                | farmer             |
| POST   | `/api/farmers/me/score-preview`         | farmer             |
| POST   | `/api/farmers/me/sos`                   | farmer             |
| GET    | `/api/farmers/me/case`                  | farmer             |
| GET    | `/api/cases`                            | mitra/admin        |
| GET    | `/api/cases/:id`                        | mitra/admin        |
| POST   | `/api/cases/:id/acknowledge`            | mitra              |
| POST   | `/api/cases/:id/contacted`              | mitra              |
| POST   | `/api/cases/:id/visited`                | mitra              |
| POST   | `/api/cases/:id/resolve`                | mitra              |
| POST   | `/api/admin/cases/:id/acknowledge`      | admin              |
| POST   | `/api/admin/cases/:id/close`            | admin              |
| GET    | `/api/cases/:id/messages`               | farmer/mitra/admin |
| POST   | `/api/cases/:id/messages`               | farmer/mitra/admin |
| GET    | `/api/notifications`                    | farmer/mitra/admin |
| POST   | `/api/notifications/read-all`           | farmer/mitra/admin |
| POST   | `/api/notifications/:id/read`           | farmer/mitra/admin |
| GET    | `/api/events`                           | farmer/mitra/admin |
| GET    | `/api/schemes`                          | farmer/mitra/admin |
| PUT    | `/api/farmers/me/schemes/:slug`         | farmer             |
| POST   | `/api/farmers/me/documents`             | farmer             |
| GET    | `/api/farmers/me/documents`             | farmer             |
| DELETE | `/api/farmers/me/documents/:id`         | farmer             |
| GET    | `/api/farmers/:id/documents`            | mitra/admin        |
| GET    | `/api/documents/:id/file`               | farmer/mitra/admin |
| GET    | `/api/mitras/me`                        | mitra              |
| PATCH  | `/api/mitras/me`                        | mitra              |
| GET    | `/api/mitras/me/farmers`                | mitra              |
| GET    | `/api/mitras/me/farmers/:id`            | mitra              |
| GET    | `/api/mitras/me/farmers/:id/wellbeing`  | mitra              |
| POST   | `/api/mitras/me/farmers/:id/verify`     | mitra              |
| GET    | `/api/mitras/me/analytics`              | mitra              |
| GET    | `/api/mitras/me/checklist`              | mitra              |
| GET    | `/api/mitras/me/tasks`                  | mitra              |
| POST   | `/api/mitras/me/tasks`                  | mitra              |
| PATCH  | `/api/mitras/me/tasks/:id`              | mitra              |
| GET    | `/api/mitras/me/visits`                 | mitra              |
| POST   | `/api/mitras/me/farmers/:id/visits`     | mitra              |
| GET    | `/api/admin/settings`                   | admin              |
| PUT    | `/api/admin/settings`                   | admin              |
| POST   | `/api/admin/weather-advisory/preview`   | admin              |
| POST   | `/api/admin/weather-advisory`           | admin              |
| GET    | `/api/admin/reassignments`              | admin              |
| POST   | `/api/admin/reassignments/:id/approve`  | admin              |
| POST   | `/api/admin/reassignments/:id/reject`   | admin              |
| POST   | `/api/admin/mitras/:id/approve`         | admin              |
| POST   | `/api/admin/mitras/:id/reject`          | admin              |
| GET    | `/api/admin/analytics`                  | admin              |
| POST   | `/api/admin/broadcasts`                 | admin              |
| GET    | `/api/admin/broadcasts`                 | admin              |
| GET    | `/api/admin/reports`                    | admin              |
| GET    | `/api/admin/reports/farmers.csv`        | admin              |
| GET    | `/api/admin/reports/cases.csv`          | admin              |
| GET    | `/api/admin/reports/mitras.csv`         | admin              |
| GET    | `/api/admin/visits`                     | admin              |
| GET    | `/api/admin/mitras/:id/tasks`           | admin              |

Body shapes are defined by the zod schema in each module's `schema.js` and exercised in `backend/tests`.

## Analytics

`GET /api/admin/analytics` and `GET /api/mitras/me/analytics` return aggregates only. Sections: `zoneDistribution`, `zoneTrend`, `casesByState`, `casesByPriority`, `responseTimes`, `escalations`, `checkinCompliance`, `talukBreakdown`, `funnel`, `scoreHistogram`. Admins also get `mitraLoad` and `schemeUptake`. `scope` says whose data it covers.

## Phase 4 notes

No routes were added in Phase 4. The portals use existing routes. `LOGIN_RATE_LIMIT` (default 10) sets the per-identifier login limit. Shapes the portals rely on: `GET /api/cases/:id` returns `{ case }`; `GET /api/cases` returns `{ total, page, limit, items }`; `GET /api/farmers/me/case` returns `{ hasCase, caseId, status, open, helpline }`; `POST /api/farmers/me/checkins` takes `{ answers }` (null is a skipped question) and returns `{ checkinId, score }`.
