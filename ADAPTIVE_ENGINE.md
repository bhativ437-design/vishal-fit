# Personall Fitness — Adaptive Engine Specification

**Last Updated:** 2026-12-28  
**Architecture Principle:** Deterministic, explainable, user-approved rules—never black-box weights or forced progression.

---

## 1. Intelligent Exercise Replacement (`src/utils/replacementEngine.ts`)
- **Inputs:** Original exercise, replacement reason (including discomfort/pain), confirmed `Equipment` status, `ExercisePreference`, `experienceLevel`, `recoveryStatus`, `remainingMinutes`, current session exercises, and historical sets.
- **Decision Logic:** Filters out exercises requiring unconfirmed/unavailable equipment or marked `avoid`/`temp_unavailable`. Scores candidates by movement pattern (`+45`), primary muscle (`+25`), secondary overlap (`+10`), favourite/enjoy preferences, beginner complexity (`+10` when beginner or poor recovery), and rest fit (`+10` when time is tight).
- **Outputs & Limitations:** Ranked `ReplacementCandidate[]` with conservative starting load and plain-language rationale. Does not transfer resistance blindly across different machines.

## 2. Gym Navigator (`src/utils/gymNavigator.ts`)
- **Inputs:** User-reported `occupiedEquipmentIds`, current `ExerciseSession[]`, completed `SetLog[]`, confirmed `Equipment[]`, and preferences.
- **Decision Logic:** Preserves completed/skipped exercises, moves free-equipment exercises first, and swaps blocked exercises to confirmed-available same-pattern alternatives. Computes `estimatedRevisedMinutes` and suggests Compact/Express shortening if blocked exercises lack free swaps.
- **Limitation:** Never claims real-time gym availability beyond what the user reports.

## 3. Gym Crowd Intelligence (`src/utils/adaptationEngine.ts`)
- **Inputs:** `GymCrowdingObservation[]` (day, real `Asia/Kolkata` arrival time, crowd level 1–5, occupied machines, wait minutes).
- **Decision Logic:** Requires `>= 3` observations before surfacing patterns; explicitly displays sample size (`n`) and preliminary-pattern uncertainty when `n < 6`.

## 4. Adaptive Progression, Warm-Up, Plateau & Deload (`src/utils/progression.ts`, `src/utils/plateauAndWarmup.ts`)
- **Double Progression:** Recommends smallest equipment increment only when all working sets hit top target reps with `>= 2 RIR` and controlled form; treats `assistance_weight` inversely (lower assistance = progression). Requires explicit user confirmation.
- **Warm-Up Calculator:** Suggests 1 non-fatiguing ~50% prep set when target muscle is not yet warm and load is `> 5 kg`.
- **Plateau & Conservative Deload:** Evaluates `>= 3` comparable completed sessions (never 1 session) and combines self-reported readiness/soreness/sleep as a non-clinical decision aid.

## 5. Training Coverage & Smart Workout Modes (`src/utils/plateauAndWarmup.ts`, `src/utils/workoutModes.ts`)
- **Muscle Coverage:** Tracks direct working sets and secondary involvement across 10 muscle groups; explicitly notes that set coverage does not measure physiological strength or hypertrophy directly.
- **Smart Modes:** Supports `full`, `compact`, `express`, `minimum`, and `customMinutes` using historical minutes-per-set when available.
