# Personall Fitness — Founder Data Migration Plan

**Date:** 2026-12-28  
**Implementation:** `src/utils/founderMigration.ts` & `src/components/auth/FounderMigrationModal.tsx`

---

## 1. Safe Migration Workflow

1. **Backup First:** `executeFounderMigration()` automatically calls `exportFullBackupJson()` and downloads a complete JSON snapshot before queueing any records.
2. **Preview Local Records:** `previewFounderMigration()` displays exact counts for `workoutSessions`, `setLogs`, `cardioLogs`, `programmes`, `bodyMeasurements`, `habitLogs`, `dailyCheckIns`, `personalRecords`, and `progressPhotos`.
3. **Explicit Approval:** Migration cannot proceed unless the founder explicitly checks the approval confirmation (`approved === true`).
4. **Media Privacy:** `progressPhotos` are **excluded from cloud queueing** and remain local-only on the device.
5. **Idempotent Duplicate Prevention:** Every queued record uses a deterministic `idempotencyKey` (`userId:entityType:entityId:v1:upsert`) so re-running migration skips duplicates cleanly.
6. **Count Verification & Rollback:** Returns `queuedCount`, `duplicatesSkipped`, and `verifiedCount`; `rollbackFounderMigration()` clears queued outbox entries without touching local IndexedDB workout records.
7. **Founder Isolation:** Founder records are never bundled into public frontend assets for newly registered users.
