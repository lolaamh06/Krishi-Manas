import { z } from 'zod';
import { flag, optionalId, pageQuery } from '../../lib/validation.js';

export const updateFarmerSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    village: z.string().trim().min(1).max(80).optional(),
    preferredLang: z.enum(['en', 'hi']).optional(),
    location: z
      .object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) })
      .optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, 'Give at least one field');

export const reassignmentRequestSchema = z
  .object({ reason: z.string().trim().min(3).max(300) })
  .strict();

export const farmerListQuery = pageQuery.extend({
  talukId: optionalId,
  mitraId: optionalId,
  zone: z.enum(['safe', 'watch', 'urgent']).optional(),
  unassigned: flag,
  overdue: flag,
  search: z.string().trim().min(1).max(60).optional(),
});

export const mitraListQuery = pageQuery.extend({
  talukId: optionalId,
  approval: z.enum(['pending', 'approved', 'rejected']).optional(),
});
