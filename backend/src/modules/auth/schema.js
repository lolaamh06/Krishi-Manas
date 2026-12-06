import { z } from 'zod';

const phone = z.string().regex(/^\d{10}$/, 'Phone must be 10 digits');
const pin = z.string().regex(/^\d{6}$/, 'PIN must be 6 digits');
const password = z.string().min(10, 'Password must be at least 10 characters').max(128);
const name = z.string().trim().min(2).max(80);
const lang = z.enum(['en', 'hi']);

export const registerFarmerSchema = z
  .object({
    name,
    phone,
    pin,
    talukId: z.number().int().positive(),
    village: z.string().trim().min(1).max(80),
    landAcres: z.number().min(0.1).max(1000),
    preferredLang: lang.default('en'),
    location: z
      .object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) })
      .optional(),
    consentDataUse: z.literal(true),
    consentMitraContact: z.literal(true),
  })
  .strict();

export const registerMitraSchema = z
  .object({
    name,
    email: z.email().max(120),
    password,
    phone: phone.optional(),
    talukId: z.number().int().positive(),
  })
  .strict();

export const loginSchema = z
  .object({ identifier: z.string().trim().min(3).max(120), secret: z.string().min(1).max(128) })
  .strict();

export const changePinSchema = z.object({ currentPin: pin, newPin: pin }).strict();
export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1).max(128), newPassword: password })
  .strict();
export const resetPinSchema = z.object({ temporaryPin: pin }).strict();
