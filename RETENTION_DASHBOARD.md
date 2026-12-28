# Personall Fitness — Retention Dashboard Specification

**Last Updated:** 2026-12-28  
**Implementation:** `src/components/analytics/FounderAnalyticsView.tsx`

- **Metrics:** Day 1, Day 7, Day 30 retention, WAU/MAU, Repeat Workouts, Programme Completion, and Product Health (`app_error`, `sync_failed`, `import_failed`, integrity issues, open feedback).
- **Sample-Size Discipline:** Displays exact event count (`n`) and reporting period; never fabricates cohort percentages when `n < 10`.
