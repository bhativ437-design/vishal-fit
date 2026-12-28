# VISHAL FIT — System Architecture

## Overview

VISHAL FIT is a **local-first, offline-capable Single-Page Progressive Web App** built with React 19, TypeScript (strict mode), Tailwind CSS v4, Dexie.js (IndexedDB), Recharts, and Workbox (`vite-plugin-pwa`).

```
┌──────────────────────────────────────────────────────────┐
│                     React 19 UI Layer                    │
│  HomeView │ WorkoutView │ ProgressView │ Habits │ Profile│
└─────────────────────────┬────────────────────────────────┘
                          │ dexie-react-hooks (useLiveQuery)
┌─────────────────────────▼────────────────────────────────┐
│              Domain & Validation Utilities               │
│  date.ts (Asia/Kolkata) │ progression.ts │ workoutModes  │
│  backup.ts (JSON/CSV/ICS) │ programmeSchema.ts (Zod)     │
└─────────────────────────┬────────────────────────────────┘
                          │
┌─────────────────────────▼────────────────────────────────┐
│           Dexie.js v4 (VishalFitDB — IndexedDB)          │
│     21 Versioned Tables • v1 -> v2 Migration Support     │
└──────────────────────────────────────────────────────────┘
```

## Key Architectural Decisions

1. **Historical Target Snapshotting:** When a `WorkoutSession` starts, `ExerciseSession` snapshots `targetSets`, `targetRepsMin`, `targetRepsMax`, `suggestedWeightKg`, and `weightMethod` from the template. Editing a programme later never corrupts historical logs.
2. **Timestamp-Based Timers:** Both the session elapsed timer and the rest countdown timer compute elapsed seconds from `startedAt` / `startedAtMs` timestamps (persisted in IndexedDB / `localStorage`), remaining accurate when iOS Safari backgrounds the PWA.
3. **Equipment-Safe Substitutions:** `WorkoutView` filters `ExerciseAlternative` candidates against `Equipment.status === 'confirmed'`, ensuring unconfirmed or unavailable gym machines are never suggested automatically.
4. **Offline-First PWA:** `vite-plugin-pwa` generates a Workbox service worker (`sw.js`) precaching all JS, CSS, HTML, SVG, and PNG assets with `registerType: 'prompt'` for safe updates.
