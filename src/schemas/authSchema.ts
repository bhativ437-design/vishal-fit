import { z } from 'zod';

export const EmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address')
  .max(254);

export const PasswordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[A-Z]/, 'Include at least one uppercase letter')
  .regex(/[a-z]/, 'Include at least one lowercase letter')
  .regex(/[0-9]/, 'Include at least one number');

export const LoginInputSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1, 'Password is required').max(128),
});

export const RegisterInputSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
  inviteCode: z.string().trim().max(64).optional(),
  acceptedPrivacy: z.literal(true, {
    message: 'You must review and accept the draft Privacy Policy',
  }),
  acceptedTerms: z.literal(true, {
    message: 'You must review and accept the draft Terms of Use',
  }),
});

export const ResetPasswordInputSchema = z.object({
  token: z.string().trim().min(6, 'Verification token is required'),
  newPassword: PasswordSchema,
});

export const RegistrationModeSchema = z.enum([
  'disabled',
  'founder_only',
  'invite_only',
  'closed_beta',
  'public',
]);
