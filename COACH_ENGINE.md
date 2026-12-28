# Personall Coach — Engine Specification

**Last Updated:** 2026-12-28  
**Implementation:** `src/utils/coachEngine.ts`, `src/utils/chatgptWorkflow.ts`, `src/components/coach/CoachView.tsx`

---

## 1. Local Smart Coach vs. ChatGPT Handoff

- **Local Smart Coach (`runLocalSmartCoach`):** 100% offline, deterministic keyword + rule engine operating on local `VishalFitDB` records. Never pretends to be an unrestricted LLM.
- **Supported Local Intents:**
  1. Shorter / 30-min workout (`shorter_workout`)
  2. Replace exercise / machine occupied / dumbbell or machine alternative (`replace_exercise`)
  3. Adapt today's workout (`adapt_workout`)
  4. Review weight / progression (`weight_progression`)
  5. Review cardio (`cardio_review`)
  6. Review today's workout (`review_today`)
  7. Missed-workout & weakest-day analysis (`attendance_review`)
  8. Progress & PR summary (`progress_summary`)
  9. Weekly review (`weekly_review`)
  10. Next training block (`next_block`)
- **Zero-Cost Ask ChatGPT Handoff:** For unsupported or complex queries, `handoffRecommended: true` routes the user to **Ask ChatGPT** with a privacy-reviewed prompt preview, clipboard copy, official ChatGPT link, and Zod-validated JSON import (`WorkoutModificationSchema`) with Undo.
