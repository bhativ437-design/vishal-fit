# Personall Fitness — Prioritised Backlog

**Date:** 2026-12-28  
**Prioritisation Criteria:** Customer Value, Reach, Impact, Confidence, Effort, Retention/Acquisition Potential, Security Risk, Cost (\$0 constraint).

| Priority | Item | Audit Ref | Impact | Effort | Security Risk | Cost | Target Phase |
|---|---|---|---|---|---|---|---|
| **P0** | Multi-user Auth UI + Pluggable Auth/Sync Architecture (Supabase RLS-ready + Local-First Guest Mode) | Audit #1 | Very High | High | High (Mitigated via RLS, Zod, rate limits) | \$0 | **Phase 1** |
| **P0** | Founder Account Migration Workflow (backup -> preview -> approve -> migrate -> verify -> rollback) | Audit #1, #25 | Very High | Medium | High (Zero data loss + no PII leak) | \$0 | **Phase 1** |
| **P0** | Local-First Sync Queue (`pendingChanges`, `recordVersion`, conflict detection, idempotency) | Audit #1, #24 | Very High | High | Medium | \$0 | **Phase 1** |
| **P0** | Security Hardening: CSP meta tag, Privacy Policy/Terms drafts, consent & deletion controls, controlled registration | Audit #27 | Very High | Medium | Critical | \$0 | **Phase 1** |
| **P0** | Fix `BackupBundleSchema` / export / import to include all 5 Dexie v5 tables | Audit #25 | High | Low | Low | \$0 | **Phase 1 / Hotfix** |
| **P1** | Fix PR calculation for `assistance_weight` (inverse) & exclude `warmup` sets | Audit #10 | High | Low | Low | \$0 | Phase 2 |
| **P1** | Wire `suggestWarmupSets`, `detectPlateau`, & `calculateWaistToHeightRatio` into `WorkoutView` & `ProgressView` | Audit #9, #21 | High | Low | Low | \$0 | Phase 2 |
| **P1** | Implement **Personall Fitness Passport** (JSON / Text / CSV portable summary) | Audit #18 | High | Medium | Low | \$0 | Phase 2 |
| **P1** | Complete all 12 `ModificationActionTypeSchema` handlers in `CoachView` + Undo button for `WorkoutRevision` | Audit #8, #17 | High | Medium | Low | \$0 | Phase 2 |
| **P1** | Accessibility upgrades: modal focus trapping, Escape close, skip-to-content, `fontScale` wiring, `axe-core` E2E | Audit #28 | High | Medium | Low | \$0 | Phase 2 |
| **P2** | Expand `ProfileView` to edit all `UserProfile` & v5 `UserSettings`, switch `activeProgrammeId`, and pass real `alternatives` | Audit #2, #4, #5 | Medium | Medium | Low | \$0 | Phase 2 |
| **P2** | Capture real `arrivalTime` in Gym Crowd Intelligence + add E2E tests for Cardio, Habits, Showcase, Offline mode | Audit #13, #14, #20, #24, #26 | Medium | Medium | Low | \$0 | Phase 2–3 |
| **P3** | Trainer & Gym Manager roles (schema prepared in Phase 1, UI inactive until Stage C) | Rules | High (Stage C) | High | High | Future | Stage C |
