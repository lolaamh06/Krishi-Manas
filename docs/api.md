# API

Purpose: document the REST endpoints under `/api`, their roles, inputs, outputs and the error shape.

Errors always use `{ "error": { "code": "...", "message": "..." } }`.

## GET /api/health

Returns `{ "status": "ok", "service": "krishimanas-api" }`.

## POST /api/public/score-demo

Public and anonymous. Returns a partial score estimate. It writes nothing, sets no cookies, logs no request bodies and is sent with `Cache-Control: no-store`. Wellbeing is not an input and is not scored.

**Rate limit:** 20 requests a minute per IP, counting invalid requests. Over the limit: `429` with code `rate_limited`.

**Body (all required, unknown fields rejected):**

| Field | Values |
|---|---|
| `loanOverdue` | `none`, `d1_30`, `d31_90`, `d90_plus` |
| `harvest` | `good`, `partial`, `failed` |
| `landAcres` | number, 0 to 1000 |
| `market` | `active`, `low`, `inactive` |
| `weather` | `none`, `flood`, `drought` |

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
