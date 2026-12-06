import { z } from 'zod';
import { QUESTIONS } from '../../config/checkin-questions.js';

function answerSchema(question) {
  const base =
    question.kind === 'choice'
      ? z.enum(question.options)
      : question.kind === 'number'
        ? z.number().min(question.min).max(question.max)
        : z.enum(['yes', 'no']);
  return z.union([base, z.literal('skipped'), z.null()]).optional();
}

/** Every question is optional: a missing, null or "skipped" answer is stored as skipped. */
export const checkinSchema = z
  .object({
    answers: z.object(Object.fromEntries(QUESTIONS.map((q) => [q.id, answerSchema(q)]))).strict(),
  })
  .strict();

export const scorePreviewSchema = z
  .object({
    loanOverdue: z.enum(['none', 'd1_30', 'd31_90', 'd90_plus']),
    harvest: z.enum(['good', 'partial', 'failed']),
    landAcres: z.number().min(0).max(1000),
    market: z.enum(['active', 'low', 'inactive']),
    weather: z.enum(['none', 'flood', 'drought']).optional(),
  })
  .strict();

export const verifySchema = z
  .object({
    facts: z
      .object({
        loanOverdue: z.enum(['none', 'd1_30', 'd31_90', 'd90_plus']).optional(),
        harvest: z.enum(['good', 'partial', 'failed']).optional(),
        landAcres: z.number().min(0).max(1000).optional(),
        market: z.enum(['active', 'low', 'inactive']).optional(),
      })
      .strict(),
    note: z.string().trim().min(1).max(500),
  })
  .strict();
