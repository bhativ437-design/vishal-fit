import { z } from 'zod';

export const ALLOWED_ANALYTICS_EVENTS = [
  'landing_page_viewed',
  'waitlist_joined',
  'registration_started',
  'registration_completed',
  'login_completed',
  'onboarding_started',
  'onboarding_completed',
  'programme_created',
  'workout_started',
  'workout_completed',
  'workout_abandoned',
  'exercise_replaced',
  'workout_adapted',
  'set_logged',
  'coach_used',
  'evidence_viewed',
  'report_generated',
  'programme_shared',
  'referral_sent',
  'referral_accepted',
  'user_feedback_submitted',
  'app_error',
  'sync_failed',
  'import_failed',
] as const;

export const AnalyticsEventNameSchema = z.enum(ALLOWED_ANALYTICS_EVENTS);

const SafeMetadataValue = z.union([z.string().max(80), z.number(), z.boolean()]);

export const ProductEventInputSchema = z.object({
  eventName: AnalyticsEventNameSchema,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  metadata: z
    .record(z.string().max(40), SafeMetadataValue)
    .optional()
    .refine(
      (obj) => {
        if (!obj) return true;
        const forbidden = ['weightKg', 'waistCm', 'photoDataUrl', 'email', 'password'];
        return !Object.keys(obj).some((k) => forbidden.includes(k));
      },
      { message: 'Private user measurements, credentials, or photos are prohibited in analytics' }
    ),
});
