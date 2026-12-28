# VISHAL FIT — Database Schema (`VishalFitDB`)

Engine: **IndexedDB via Dexie.js** (`src/db/database.ts`).

## Migrations

- **Version 1:** Initialises all 21 object stores with primary key `id` and secondary indexes.
- **Version 2:** Adds compound index `[programmeId+scheduledDate]` on `workoutSessions` and backfills `stepTarget = 8000` on `userSettings`.
- **Version 3:** Migrates Month 01 `workoutTemplates` in-place to the revised weekly split (Mon: Pull, Tue: Legs, Wed: Push, Thu: Lower Body & Core, Fri: Upper Body) while preserving all existing user data and workout history.
- **Version 4:** Upgrades to VISHAL FIT 2.0 (30 tables) adding `equipmentProfiles`, `exercisePreferences`, `exerciseSubstitutions`, `gymCrowdingObservations`, `workoutRevisions`, `weeklyReports`, `coachConversations`, `chatGptConsultations`, and `importedProposals`, plus expanded exercise library upsert with zero data loss.

## Tables

| Table | Primary Key | Key Indexes | Purpose |
|---|---|---|---|
| `userProfiles` | `id` | `updatedAt` | Vishal's profile & onboarding baseline |
| `userSettings` | `id` | `activeProgrammeId` | Theme, weight increments, rest defaults |
| `equipment` | `id` | `status, category` | Confirmed / unconfirmed / unavailable gear |
| `exercises` | `id` | `primaryMuscle, difficulty` | Exercise library & form instructions |
| `exerciseAlternatives` | `id` | `exerciseId, alternativeExerciseId` | Equipment-safe substitutions |
| `programmes` | `id` | `status, startDate` | Training blocks |
| `programmeWeeks` | `id` | `programmeId, weekNumber` | Weekly overrides, RIR, cardio targets |
| `workoutTemplates` | `id` | `programmeId, dayOfWeek` | Mon–Fri split templates |
| `workoutSessions` | `id` | `programmeId, scheduledDate, status, [programmeId+scheduledDate]` | Active/completed/paused sessions |
| `exerciseSessions` | `id` | `workoutSessionId, exerciseId, order` | Per-session exercise snapshots |
| `setLogs` | `id` | `workoutSessionId, exerciseSessionId, exerciseId, completedAt` | Individual logged sets |
| `cardioLogs` | `id` | `workoutSessionId, modality, phase` | Treadmill & cycling logs |
| `bodyMeasurements` | `id` | `date` | Weight, waist, circumferences, steps, HR |
| `progressPhotos` | `id` | `date, pose` | Compressed local JPEG progress photos |
| `dailyHabits` | `id` | `order, active` | Editable daily habit definitions |
| `habitLogs` | `id` | `date, habitId, [date+habitId]` | Daily habit completions |
| `dailyCheckIns` | `id` | `date` | 30-second readiness & symptom check-ins |
| `personalRecords` | `id` | `exerciseId, achievedDate` | Auto-detected PRs |
| `reminderSettings` | `id` | — | Gym time & notification status |
| `programmeReports` | `id` | `programmeId, generatedAt` | Saved 4-week reports |
| `missedWorkoutLogs` | `id` | `programmeId, scheduledDate` | Missed-workout reasons & rescheduling |
