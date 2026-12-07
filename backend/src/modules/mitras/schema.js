import { z } from 'zod';

export const updateMitraSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    phone: z
      .string()
      .regex(/^\d{10}$/)
      .optional(),
    onDuty: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, 'Give at least one field');

export const taskCreateSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    dueAt: z.iso.datetime().optional(),
    farmerId: z.number().int().positive().optional(),
  })
  .strict();

export const taskUpdateSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    dueAt: z.iso.datetime().nullable().optional(),
    done: z.boolean().optional(),
  })
  .strict();

export const visitSchema = z
  .object({
    outcome: z.enum(['met', 'not_available', 'follow_up_needed', 'resolved_on_site']),
    notes: z.string().trim().min(1).max(1000),
    checklist: z
      .array(z.object({ id: z.number().int().positive(), done: z.boolean() }).strict())
      .max(20)
      .optional(),
    caseId: z.number().int().positive().optional(),
  })
  .strict();

export const mitraReassignmentSchema = z
  .object({ reason: z.string().trim().min(3).max(300) })
  .strict();
