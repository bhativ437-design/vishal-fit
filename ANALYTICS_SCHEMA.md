# Personall Fitness — Analytics Schema

**Last Updated:** 2026-12-28  
**Implementation:** `src/schemas/analyticsSchema.ts` & `src/utils/analyticsEngine.ts`

- **Validated Event Types (`ALLOWED_ANALYTICS_EVENTS`):** `landing_page_viewed`, `waitlist_joined`, `registration_started`, `registration_completed`, `login_completed`, `onboarding_started`, `onboarding_completed`, `programme_created`, `workout_started`, `workout_completed`, `workout_abandoned`, `exercise_replaced`, `workout_adapted`, `set_logged`, `coach_used`, `evidence_viewed`, `report_generated`, `programme_shared`, `referral_sent`, `referral_accepted`, `user_feedback_submitted`, `app_error`, `sync_failed`, `import_failed`.
- **Privacy Filter:** `ProductEventInputSchema` rejects `weightKg`, `waistCm`, `photoDataUrl`, `email`, and `password` in metadata and respects `UserSettings.analyticsOptIn`.
