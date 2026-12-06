import { z } from 'zod';

export const pageQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(25),
});

export const flag = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true')
  .optional();

export const optionalId = z.coerce.number().int().positive().optional();
