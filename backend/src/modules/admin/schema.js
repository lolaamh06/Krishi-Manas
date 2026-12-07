import { z } from 'zod';

const minutes = z.number().int().min(1).max(1440);

export const settingsSchema = z
  .object({
    'dpi.weights': z
      .object({
        F: z.number().min(0).max(100),
        P: z.number().min(0).max(100),
        M: z.number().min(0).max(100),
        W: z.number().min(0).max(100),
      })
      .strict()
      .refine((w) => Math.abs(w.F + w.P + w.M + w.W - 100) < 0.001, 'Weights must add up to 100'),
    'dpi.zones': z
      .object({
        safeBelow: z.number().int().min(1).max(99),
        urgentFrom: z.number().int().min(2).max(100),
      })
      .strict()
      .refine((z2) => z2.safeBelow < z2.urgentFrom, 'safeBelow must be lower than urgentFrom'),
    'escalation.ackMinutes': minutes,
    'escalation.sosAckMinutes': minutes,
    'escalation.contactWindowMinutes': minutes,
    'escalation.maxReminders': z.number().int().min(0).max(10),
    helpline: z
      .object({
        name: z.string().trim().min(1).max(40),
        number: z.string().regex(/^\d{3,12}$/),
        todoVerify: z.boolean(),
      })
      .strict(),
  })
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, 'Give at least one setting');

export const advisorySchema = z
  .object({ talukId: z.number().int().positive(), advisory: z.enum(['none', 'flood', 'drought']) })
  .strict();

export const advisoryApplySchema = advisorySchema.extend({ confirm: z.literal(true) }).strict();

export const approveReassignmentSchema = z
  .object({
    mitraId: z.number().int().positive().optional(),
    note: z.string().trim().max(300).optional(),
  })
  .strict();

export const rejectReassignmentSchema = z
  .object({ note: z.string().trim().min(1).max(300) })
  .strict();

export const broadcastSchema = z
  .object({
    audience: z.enum(['all', 'taluk']),
    talukId: z.number().int().positive().optional(),
    message: z.string().trim().min(1).max(300),
  })
  .strict();

export const reassignmentQuery = z.object({
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
});

export const auditQuery = z.object({
  action: z.string().trim().min(1).max(40).optional(),
  entity: z.string().trim().min(1).max(40).optional(),
  entityId: z.coerce.number().int().positive().optional(),
  actorId: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export const capacitySchema = z.object({ capacity: z.number().int().min(1).max(100) }).strict();

export const directReassignSchema = z
  .object({
    mitraId: z.number().int().positive().optional(),
    note: z.string().trim().min(3).max(300),
  })
  .strict();

export const broadcastPreviewSchema = z
  .object({
    audience: z.enum(['all', 'taluk']),
    talukId: z.number().int().positive().optional(),
  })
  .strict();

export const analyticsQuery = z.object({
  talukId: z.coerce.number().int().positive().optional(),
  weeks: z.coerce.number().int().min(4).max(26).default(12),
});

export const approveMitraSchema = z
  .object({ note: z.string().trim().max(300).optional() })
  .strict();

export const rejectMitraSchema = z.object({ note: z.string().trim().min(3).max(300) }).strict();
