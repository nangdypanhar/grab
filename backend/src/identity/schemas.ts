import { z } from 'zod';

export const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email('Write an email address, such as name@example.com'));
export const password = z.string().min(8, 'Use at least 8 characters').max(200);
export const name = z.string().trim().min(1).max(60);
export const phone = z
  .string()
  .trim()
  .max(24)
  .regex(/^([0-9 +()-]{6,24})?$/, 'Write a phone number');

export const signInSchema = z.strictObject({
  email,
  password: z.string().min(1).max(200),
});
export const registerSchema = z.strictObject({
  name,
  org: name,
  email,
  password,
});
export const profileSchema = z.strictObject({
  name: name.optional(),
  org: name.optional(),
  email: email.optional(),
  phone: phone.optional(),
});
export const passwordLinkSchema = z.strictObject({ email });
export const passwordResetSchema = z.strictObject({
  token: z.string().min(20).max(100),
  password,
});
