# DPI model

Purpose: specify the Distress Performance Index (DPI), its rules and its limits. The DPI is an **unvalidated pilot heuristic, not a clinical tool**. It has not been tested against outcomes and must not be presented as a diagnosis or a prediction.

Code: `backend/src/scoring/dpi.js` (pure functions, no database, no clock). Defaults: `backend/src/config/dpi.config.json`. Tests: `backend/src/scoring/dpi.test.js`. The client never computes a score; the landing calculator calls `POST /api/public/score-demo`.

## Inputs

| Input           | Values                                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------- |
| `loanOverdue`   | `none`, `d1_30`, `d31_90`, `d90_plus` (`loanStateFromDays(days)` converts days overdue)                 |
| `harvest`       | `good`, `partial`, `failed`                                                                             |
| `landAcres`     | number, 0 or more                                                                                       |
| `market`        | `active`, `low`, `inactive`                                                                             |
| `weather`       | `none`, `flood`, `drought` (the admin advisory for the farmer's taluk; `none` is the `normal` advisory) |
| `wellbeing`     | up to four answers, each `yes`, `no` or `skipped`; a missing answer counts as skipped                   |
| `safety`        | `yes`, `no` or `skipped`; a separate question, not one of the four wellbeing items                      |
| `previousFinal` | previous final score or `null`                                                                          |
| `loanAmount`    | stored by callers, **never scored**                                                                     |

## Pillars (each 0 to 1)

- **F (financial):** none 0, 1 to 30 days 0.30, 31 to 90 days 0.65, over 90 days 1.0.
- **P (production):** good 0, partial 0.5, failed 1.0. Multiplied by 1.2 and capped at 1.0 when land is under 2 acres.
- **M (market and weather):** `0.6 x market + 0.4 x weather`. Market: active 0, low 0.5, inactive 1.0. Weather: none 0, flood 0.8, drought 0.8.
- **W (wellbeing):** the share of the four wellbeing answers that are yes. Skipped counts as not yes.

## Combining

1. `raw = 30F + 25P + 15M + 30W`.
2. If `F >= 0.65` and `P >= 0.5`, multiply by 1.15.
3. Cap at 100 and round.
4. **Smoothing, falls only.** With no previous score, or if `raw >= previous`, `final = raw`. Otherwise `final = round(0.7 x raw + 0.3 x previous)`.
5. **Compound floor.** If `F = 1.0` and `P = 1.0`, `final = max(final, 65)`. Reason: "Severe debt together with a failed harvest".
6. **Safety override.** A positive safety answer forces `final >= 65` and sets `forced_by_safety = true`.

Zones (configurable): Safe below 35, Watch 35 to 64, Urgent 65 and above.
Trend against the previous score: `worsening` at +5 or more, `improving` at -5 or less, otherwise `steady`; `null` with no previous score.
`partial` is true when any wellbeing answer is skipped or missing.

## Output

`{ pillars, raw, final, zone, forced_by_safety, reasons, partial, trend }`.

`reasons` holds the top three entries by contribution, largest first. Each is `{ code, contribution, internal }`. Contribution is points toward `raw` (weight x pillar part x the 1.15 multiplier when it applies). The compound floor and safety override contribute the points they added. Codes are stable machine strings that the frontend translates: `loan_overdue_minor`, `loan_overdue_moderate`, `loan_overdue_severe`, `harvest_partial`, `harvest_failed`, `market_low`, `market_inactive`, `weather_flood`, `weather_drought`, `severe_debt_failed_harvest`, `wellbeing_concerns`, `safety_override`. Reasons from W and from the safety answer have `internal: true` and must never reach external-facing text.

## Maximum without wellbeing

With every wellbeing answer missing, W is 0. The highest score then needs F = 1, P = 1, inactive market and a flood or drought advisory: M = 0.92. Without the multiplier that is `30 + 25 + 13.8 = 68.8`, so **69 (about 70)**. With the compound multiplier it is `68.8 x 1.15 = 79.12`, so **79 with the compound rule**. A test computes both by brute force over every input combination and checks this page.

## Worked examples

| Case                                                     | Calculation                                 | Final                           |
| -------------------------------------------------------- | ------------------------------------------- | ------------------------------- |
| 5 acres, loan 1 to 30 days, partial harvest, rest normal | F .30, P .5: 9 + 12.5 = 21.5, no multiplier | 22 (Safe)                       |
| 1 acre, loan 31 to 90 days, partial harvest              | P .6, F .65: 19.5 + 15 = 34.5, x1.15 = 39.7 | 40 (Watch)                      |
| Loan over 90 days, failed harvest, nothing else          | raw 55 x 1.15 = 63.25 = 63, compound floor  | 65 (Urgent)                     |
| As above, but previous score 80                          | smoothed `0.7 x 63 + 0.3 x 80 = 68.1`       | 68 (Urgent)                     |
| Nothing wrong, safety answer yes                         | raw 0, safety override                      | 65 (Urgent), `forced_by_safety` |
| Raw 13, previous 60                                      | `0.7 x 13 + 0.3 x 60 = 27.1`                | 27, trend improving             |

## Assumptions and their status

1. **CONFIRMED by owner.** **Market state to number.** The brief maps active 0, low 0.5, inactive 1.0; used as written.
2. **CONFIRMED by owner.** **Safety is separate from W.** The brief says W is the share of "four items" and lists a fifth "safety item", so the safety answer is not counted in W.
3. **CONFIRMED by owner.** **"None" weather.** The brief's `normal` advisory is called `none` in the engine input.
4. **CONFIRMED by owner.** **Loan input is a state, not days.** The engine takes the four overdue bands. Callers with days use `loanStateFromDays`.
5. **CONFIRMED by owner.** **Reason contributions.** Market and weather are separate reasons, each with its share of M. The 1.15 multiplier is spread across all contributions so they add up to `raw`.
6. **CONFIRMED by owner.** **`partial`.** Only skipped or missing wellbeing answers make a score partial, not a skipped safety answer.
7. **CONFIRMED by owner.** **Compound floor reads F and P after the land boost.** A failed harvest on any land size gives P = 1.0.
8. **CONFIRMED by owner.** **Smoothing runs before the floors.** The floors always win.

## How check-ins feed the engine (Phase 3)

`checkins/scoring.js` turns a check-in into engine inputs: overdue days from the loan answer, harvest, land acres, market and the four wellbeing answers plus the safety answer. Unanswered questions are recorded as skipped and count as not yes, with "based on partial answers" shown. The previous check-in score is the baseline; recomputes (Mitra-verified facts, weather advisories) reuse the original answers, baseline and config snapshot and never move the baseline. Each score row stores its config snapshot, `baseline_final`, top-3 reasons and a `forced_by_safety` flag. Farmers see the final score, zone, trend and non-wellbeing reasons only.
