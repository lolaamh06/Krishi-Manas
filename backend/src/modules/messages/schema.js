import { z } from 'zod';

export const postMessageSchema = z
  .object({ body: z.string().trim().min(1).max(1000), visibleToFarmer: z.boolean().optional() })
  .strict();
