# Demo script

Purpose: step through the live demo (SOS, Mitra, escalation, admin) and state the pilot's limits aloud.

All people and numbers are synthetic. Load them with `npm run seed`; `npm run reset-db -- --yes` wipes and reloads (refused when `NODE_ENV=production`).

## Demo logins (fake, public passwords)

| Role   | Sign in with                                             | Secret            |
| ------ | -------------------------------------------------------- | ----------------- |
| Admin  | `admin@example.test`                                     | `demo-password-1` |
| Mitra  | `mitra01@example.test` to `mitra10@example.test`         | `demo-password-1` |
| Farmer | phone `5550000001` to `5550000120` (555 range, not real) | PIN `123456`      |

Mitra 08 is off duty, Mitra 09 is pending approval (cannot sign in until an admin approves), Mitra 10 has a small capacity.

## What the seed holds

11 taluks, 10 Mitras, 1 admin, 120 farmers ("Sample Farmer NNN"), about 660 check-ins over 12 weeks scored by the real engine, about 75 cases, and a set of fixed cases: open, acknowledged, contacted, visited, resolved, escalated (past 15 minutes), stalled (past 120 minutes), closed by admin, SOS, safety, plus three reassignment requests (approved, rejected, pending). Timestamps are relative to the moment you seed.

## Walk-through

1. Sign in as admin. The case queue shows the escalated SOS case first.
2. Sign in as that case's Mitra and acknowledge it. The farmer sees a plain status and the helpline.
3. Sign in as a farmer and press SOS. A critical case opens and the Mitra, all admins and the farmer are notified.
4. As admin, preview a weather change for a taluk, read the zone changes, then confirm.

## Say aloud

- The score is an unvalidated pilot heuristic, not a diagnosis.
- This is not counselling or a crisis service. Tele-MANAS 14416 is the helpline, to be verified before launch.
- Statistics are reported or recorded figures, never causes.
- SMS is a logged stub; no message leaves the system.

## Farmer and Mitra walkthrough (Phase 4)

1. Open `/farmer/login`, sign in as `5550000001` with PIN `123456`. Show Home: score gauge, zone and trend, next check-in ring, Mitra card, SOS.
2. Switch the language to Hindi and the theme to dark. Say the Hindi text is a draft that needs a human review.
3. Open Check-in. Skip a question to show "based on partial answers". Show that the helpline appears next to the safety question.
4. Open History and Schemes (sample definitions, "verify before real use"). Mention that Documents and Notifications update live.
5. Press and hold the SOS button, or press Enter for the confirm dialog. Say a case opens at once and the Mitra is told.
6. In another window sign in at `/mitra/login` as `mitra01@example.test`. Show the new case arrive without a reload (the Live indicator is on).
7. Open the case: acknowledge, contact, then try to skip a step to show the note rule. Show the "Visible to you and admins only" panel and an internal message the farmer will not see.
8. Open a farmer record, verify a fact and recompute. Show Tasks and visits and Analytics.
9. State the limits aloud: synthetic data, unvalidated pilot heuristic, not a counselling or crisis service, Tele-MANAS 14416 is `TODO verify before launch`.
