# Personall Fitness — Local-First Synchronisation Architecture

**Date:** 2026-12-28  
**Implementation:** `src/db/database.ts` (`version(6)`) & `src/utils/syncEngine.ts`

---

## 1. Architecture Overview

- **Primary Local Store:** IndexedDB (`VishalFitDB` v6) remains the source of truth for all active gym logging, timers, and offline usage.
- **Sync Outbox (`db.syncOutbox`):** Stores pending mutations with `entityType`, `entityId`, `operation` (`upsert` | `delete`), `payloadJson`, `recordVersion`, `idempotencyKey`, `status`, `retryCount`, and `lastError`.
- **Conflict Detection (`db.syncConflicts`):** If a remote adapter reports `remoteVersion > localVersion`, the record is marked `conflict` and saved to `db.syncConflicts`—**never silently overwritten**. Users resolve conflicts explicitly (`keep_local` bumps `recordVersion` to `remoteVersion + 1`, or `accept_remote`).
- **Deletions & Retries:** Deletions use `operation: 'delete'` tombstones; failed pushes increment `retryCount` and preserve `lastError` for retry on reconnect.
- **Status Visibility:** `ProfileView` displays current sync state (`Local-only` vs `Synced` via `getLastSuccessfulSyncAt()`).
