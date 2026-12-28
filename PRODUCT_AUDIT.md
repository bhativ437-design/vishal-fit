# Personall Fitness — Phase 0 Product Audit

**Audit Date:** 2026-12-28  
**Audited Commit:** `a93c57d6` / `8f2f4f62`  
**Live URL:** `https://bhativ437-design.github.io/vishal-fit/`  
**Verification Baseline:** `npm run lint` (0 errors), `npm test` (19/19 passed), `npm run typecheck` (0 errors), `npm audit --omit=dev` (0 vulnerabilities), Playwright Chromium & WebKit `430×932` (1/1 passed each).

---

## 1. Classification Key

- **Complete and verified:** Underlying logic works end-to-end and is verified by automated tests or direct inspection.
- **Functional but incomplete:** Core behaviour works, but specific edge cases, fields, or UI controls are missing or partially wired.
- **Implemented but untested:** Logic and UI exist, but lack unit or E2E test coverage.
- **Missing:** Advertised or specified capability has no working implementation.
- **Broken:** Implemented feature fails to operate as intended.
- **Planned:** Explicitly deferred to a later stage.
- **Not applicable:** Not relevant to current architecture.

---

## 2. Feature Inventory (30 Audited Areas)

| # | Area | Classification | Primary Files & Symbols | Gaps / Defects Identified |
|---|---|---|---|---|
| 1 | Authentication | **Planned** | `DEVELOPMENT_STATUS.md`, `docs/KNOWN_LIMITATIONS.md` | No authentication, login, session token, or multi-user isolation exists in `src/` (targeted in Phase 1). |
| 2 | User profiles | **Functional but incomplete** | `src/db/database.ts`, `src/components/profile/ProfileView.tsx`, `src/App.tsx` | `ProfileView` edits `name`, `exactAge`, `exactHeightCm`, `targetWeightMaxKg`, and `theme`. Most `UserProfile` fields (`gymName`, `diet`, `supplements`, `preferredGymTime`, `gymClosingTime`, `targetWeightMinKg`, `primaryGoal`) are read-only in UI; v5 `UserSettings` fields (`fontScale`, `dashboardDensity`, `dashboardWidgets`, `analyticsOptIn`, `recoveryTrackingEnabled`) lack UI controls. |
| 3 | Onboarding | **Complete and verified** | `src/components/common/OnboardingModal.tsx`, `src/App.tsx`, `e2e/app.spec.ts` | Blocks until `onboardingCompleted` is true; validates age, height, weight, waist; writes initial `bodyMeasurements`. |
| 4 | Workout programmes | **Functional but incomplete** | `src/data/seedData.ts`, `src/schemas/programmeSchema.ts`, `src/utils/date.ts`, `src/utils/reviews.ts`, `ProfileView.tsx` | `handleDuplicateProgramme` creates an archived copy, but `ProfileView` lacks an **Activate Programme** switcher for `activeProgrammeId`. `generateNextMonthProgramme` lacks tests. |
| 5 | Exercise library | **Functional but incomplete** | `src/data/exercises.ts`, `ProfileView.tsx`, `ExerciseDetailSheet.tsx`, `ExerciseDiagram.tsx` | `ProfileView.tsx` passes `alternatives={[]}` hardcoded to `ExerciseDetailSheet` instead of resolving `db.exerciseAlternatives`. No UI to add custom exercises or edit `db.exerciseSetupNotes` (added in v5). |
| 6 | Workout tracking | **Complete and verified** | `src/components/workout/WorkoutView.tsx`, `src/utils/workoutModes.ts`, `e2e/app.spec.ts` | 4 modes (`full`, `compact`, `express`, `minimum`), Week 1 2-set overrides, pause/resume timer, Screen Wake Lock, set logging, reload persistence, post-workout review. |
| 7 | Exercise substitutions | **Implemented but untested** | `src/utils/replacementEngine.ts`, `ReplaceExerciseModal.tsx`, `WorkoutView.tsx` | Movement-pattern ranking works in unit tests (`fitness.test.ts`), but `ReplaceExerciseModal` UI and `replaceExerciseInSession` DB transaction lack E2E coverage. |
| 8 | Workout editing | **Functional but incomplete** | `WorkoutView.tsx`, `AdaptWorkoutModal.tsx`, `src/utils/adaptationEngine.ts` | `WorkoutRevision` stores `previousSnapshotJson` for undo, but `WorkoutView` has no UI button to undo an applied adaptation. |
| 9 | Progressive overload | **Functional but incomplete** | `src/utils/progression.ts`, `src/utils/plateauAndWarmup.ts`, `WorkoutView.tsx` | `evaluateDoubleProgression` works with user confirmation. `suggestWarmupSets` and `detectPlateau` in `plateauAndWarmup.ts` are unit-tested but not yet surfaced in `WorkoutView` or `ProgressView`. |
| 10 | Personal records | **Functional but incomplete** | `WorkoutView.tsx` (`finishWorkout`), `ProgressView.tsx`, `HomeView.tsx` | `finishWorkout` compares `bestSet.weightKg > existingPr.weightKg` without inverting for `assistance_weight` exercises (lower assistance = stronger) and does not filter out `setType === 'warmup'`. |
| 11 | Muscle maps | **Implemented but untested** | `src/components/common/MuscleMapSvg.tsx`, `src/utils/plateauAndWarmup.ts` (`computeMuscleBalance`), `ProgressView.tsx` | Interactive front/back SVG map renders in `ProgressView`, but lacks unit/E2E tests. |
| 12 | Gym Navigator | **Implemented but untested** | `src/utils/gymNavigator.ts`, `GymNavigatorModal.tsx`, `WorkoutView.tsx` | `buildGymNavigatorPlan` is unit-tested, but `GymNavigatorModal` UI lacks E2E tests. |
| 13 | Gym crowd intelligence | **Functional but incomplete** | `ProfileView.tsx`, `src/utils/adaptationEngine.ts` (`analyzeCrowdingPatterns`) | `arrivalTime` is hardcoded to `'19:30'` in `ProfileView.tsx` instead of capturing current time or user input; `replacedExerciseIds` is always `[]`. |
| 14 | Cardio | **Implemented but untested** | `src/components/workout/CardioCoach.tsx`, `WorkoutView.tsx` | Cycling and Treadmill logging persist to `db.cardioLogs`, but lack unit/E2E tests. |
| 15 | Timers | **Complete and verified** | `src/components/workout/RestTimerBar.tsx`, `WorkoutView.tsx`, `e2e/app.spec.ts` | Timestamp-based rest timer in `localStorage`, auto-starts on set completion, `+/-15s`, pause/resume, restart, skip, Web Audio beep. |
| 16 | Local Coach | **Complete and verified** | `src/utils/coachEngine.ts`, `CoachView.tsx`, `fitness.test.ts`, `e2e/app.spec.ts` | Deterministic offline coach supporting 6 intents + explicit ChatGPT handoff; persists to `db.coachConversations`. |
| 17 | ChatGPT consultation | **Functional but incomplete** | `src/utils/chatgptWorkflow.ts`, `src/schemas/programmeSchema.ts`, `CoachView.tsx` | `handleApplyProposal` in `CoachView.tsx` implements 4 of 12 `ModificationActionTypeSchema` actions; the remaining 8 schema-valid actions are silent no-ops. |
| 18 | Fitness Passport | **Missing** | `src/components/feedback/BetaAndPassportView.tsx`, `ShowcaseModeModal.tsx` | `ShowcaseModeModal` step 11 describes a portable Fitness Passport, but `BetaAndPassportView` only renders Data Integrity and Founder Beta Feedback. |
| 19 | Recovery | **Complete and verified** | `src/components/habits/HabitsView.tsx`, `HomeView.tsx`, `WorkoutView.tsx`, `e2e/app.spec.ts` | 30-second daily check-in with `concerningSymptoms` medical caution, persisted to `db.dailyCheckIns` and surfaced in `HomeView`. |
| 20 | Nutrition habits | **Implemented but untested** | `src/components/habits/HabitsView.tsx`, `src/data/seedData.ts` | Checklist habits, custom habit creation/archiving, 7d/30d % and streaks lack unit/E2E tests. |
| 21 | Progress analytics | **Implemented but untested** | `src/components/progress/ProgressView.tsx`, `src/utils/metrics.ts`, `src/utils/backup.ts` | 7 Recharts charts, date filters, measurements, and compressed local progress photos work; `calculateWaistToHeightRatio` is not yet surfaced in UI; lacks E2E tests. |
| 22 | Reports | **Implemented but untested** | `ProgressView.tsx`, `CoachView.tsx`, `src/utils/reviews.ts` | On-the-fly post-workout, 7-day, and printable 4-week reports exist; `db.weeklyReports` and `db.programmeReports` tables are unused; `reviews.ts` lacks tests. |
| 23 | Evidence verification | **Complete and verified** | `src/utils/science.ts`, `src/components/science/ScienceView.tsx`, `EVIDENCE.md`, `fitness.test.ts` | 6 verified sources with DOIs, limitations, and verification dates mapped to 4 scientific claims. |
| 24 | Offline functionality | **Implemented but untested** | `vite.config.ts`, `src/App.tsx` | Workbox precaching + offline banner + deferred SW update banner; reload persistence is E2E tested, but offline network-disabled mode is not E2E tested. |
| 25 | Backup and restore | **Functional but incomplete** | `src/utils/backup.ts`, `src/schemas/programmeSchema.ts`, `ProfileView.tsx` | `BackupBundleSchema`, `exportFullBackupJson`, and `importBackupJson` omit the 5 Dexie v5 tables (`exerciseSetupNotes`, `milestoneGoals`, `founderFeedback`, `productMetricEvents`, `auditEvents`). |
| 26 | Investor Showcase | **Implemented but untested** | `src/components/showcase/ShowcaseModeModal.tsx`, `ProfileView.tsx` | 14-step modal walkthrough with `DEMONSTRATION DATA` badge; isolated from `VishalFitDB`; lacks E2E test. |
| 27 | Security | **Functional but incomplete** | `src/utils/chatgptWorkflow.ts`, `src/schemas/programmeSchema.ts`, `index.html` | Zero tracking SDKs, `npm audit --omit=dev` = 0 vulnerabilities, Zod validation on imports. Missing Content Security Policy (CSP) meta tag in `index.html` and no server-side auth/RLS yet. |
| 28 | Accessibility | **Functional but incomplete** | `src/App.tsx`, `src/index.css`, `OnboardingModal.tsx` | Landmarks, `aria-label`, `role="dialog"`, `>=44px` tap targets, `reducedMotion` exist. Modals lack focus trapping/Escape close; no skip-to-content link; `fontScale` has no CSS wiring; no `axe-core` E2E check. |
| 29 | Mobile responsiveness | **Complete and verified** | `index.html`, `src/index.css`, `playwright.config.ts`, `e2e/app.spec.ts` | `max-w-lg`, safe-area insets, `>=16px` input font-size, 0 horizontal overflow verified at `430×932` in Chromium & WebKit. |
| 30 | Deployment | **Complete and verified** | `.github/workflows/deploy.yml`, `vite.config.ts` | GitHub Actions builds with `VITE_BASE_PATH=/vishal-fit/`, runs `npm test`, deploys to GitHub Pages. CI does not yet run `npm run lint` or `npm run test:e2e`. |
