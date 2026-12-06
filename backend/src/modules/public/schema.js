import { z } from 'zod';
import {
  HARVEST_OUTCOMES,
  LOAN_STATES,
  MARKET_STATES,
  WEATHER_ADVISORIES,
} from '../../scoring/index.js';

/** Body of POST /api/public/score-demo. Unknown fields are rejected; there are no wellbeing fields. */
export const scoreDemoSchema = z
  .object({
    loanOverdue: z.enum(LOAN_STATES),
    harvest: z.enum(HARVEST_OUTCOMES),
    landAcres: z.number().min(0).max(1000),
    market: z.enum(MARKET_STATES),
    weather: z.enum(WEATHER_ADVISORIES),
  })
  .strict();
