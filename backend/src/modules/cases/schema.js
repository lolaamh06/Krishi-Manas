import { z } from 'zod';
import { flag, optionalId, pageQuery } from '../../lib/validation.js';

export const caseListQuery = pageQuery.extend({
  status: z.enum(['open', 'acknowledged', 'contacted', 'visited', 'resolved']).optional(),
  priority: z.enum(['normal', 'high', 'critical']).optional(),
  talukId: optionalId,
  mitraId: optionalId,
  escalated: flag,
  stalled: flag,
});

export const noteSchema = z.object({ note: z.string().trim().max(1000).optional() }).strict();
export const requiredNoteSchema = z.object({ note: z.string().trim().min(1).max(1000) }).strict();
