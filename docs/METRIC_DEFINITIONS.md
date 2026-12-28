# Metric Definitions — Personall Fitness

| Metric | Formula | Units | Limitations & Notes |
|---|---|---|---|
| **Attendance %** | `min(100, round((completedRegularSessions / plannedSessions) * 100))` | `%` | Excludes rest-day recovery activities. |
| **7-Day Rolling Weight** | Arithmetic mean of recorded `weightKg` values in `[date - 6d, date]` | `kg` | Computed only across actual recorded entries; missing days are not interpolated. |
| **Waist-to-Height Ratio** | `round((waistCm / heightCm) * 100) / 100` | ratio | Non-clinical indicator; requires both waist and height measurements. |
| **Working Set Volume** | `sum(weightKg * reps)` for `completed && setType !== 'warmup'` | `kg` | Not comparable across different machines or weight methods (`dumbbell_per_hand` vs `machine_stack`). |
| **Estimated Duration** | `preCardio + sum(targetSets * 2.5) + postCardio` | `min` | Estimate only; varies with gym crowding and rest choices. |
