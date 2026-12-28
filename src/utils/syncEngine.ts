import { db, type VishalFitDB } from '../db/database';
import type { SyncConflict, SyncOutboxItem, UserRole } from '../types/auth';

const LAST_SYNC_STORAGE_KEY = 'personall_last_sync_at_v1';

/**
 * Enforces strict cross-user ownership boundaries (default deny).
 * Even administrative/trainer roles cannot read arbitrary private user records
 * without explicit backend policy & consent.
 */
export function assertRecordOwnership(
  recordUserId: string | undefined | null,
  currentUserId: string | undefined | null,
  role: UserRole = 'registered_user'
): boolean {
  if (!recordUserId || !currentUserId) return false;
  if (role === 'guest') return recordUserId === 'guest-local' && currentUserId === 'guest-local';
  return recordUserId === currentUserId;
}

export function getLastSuccessfulSyncAt(): string | null {
  if (typeof localStorage === 'undefined') return null;
  return localStorage.getItem(LAST_SYNC_STORAGE_KEY);
}

export async function enqueueSyncChange(
  params: {
    userId: string;
    entityType: string;
    entityId: string;
    operation: 'upsert' | 'delete';
    payload: unknown;
    recordVersion: number;
  },
  targetDb: VishalFitDB = db
): Promise<{ queued: boolean; duplicateSkipped: boolean; item: SyncOutboxItem }> {
  const idempotencyKey = `${params.userId}:${params.entityType}:${params.entityId}:v${params.recordVersion}:${params.operation}`;
  const existing = await targetDb.syncOutbox
    .where('idempotencyKey')
    .equals(idempotencyKey)
    .first();

  if (existing) {
    return { queued: false, duplicateSkipped: true, item: existing };
  }

  const now = new Date().toISOString();
  const item: SyncOutboxItem = {
    id: `sync-${params.entityType}-${params.entityId}-v${params.recordVersion}`,
    userId: params.userId,
    entityType: params.entityType,
    entityId: params.entityId,
    operation: params.operation,
    payloadJson: JSON.stringify(params.payload),
    recordVersion: params.recordVersion,
    idempotencyKey,
    status: 'pending',
    retryCount: 0,
    createdAt: now,
    updatedAt: now,
  };

  await targetDb.syncOutbox.put(item);
  return { queued: true, duplicateSkipped: false, item };
}

export interface RemoteSyncAdapter {
  pushRecord(item: SyncOutboxItem): Promise<
    | { ok: true }
    | { ok: false; conflict: true; remoteVersion: number; remotePayloadJson: string }
    | { ok: false; conflict?: false; error: string }
  >;
}

export async function flushSyncOutbox(
  userId: string,
  adapter: RemoteSyncAdapter,
  targetDb: VishalFitDB = db
): Promise<{
  synced: number;
  conflicts: number;
  failed: number;
  lastSyncedAt: string | null;
}> {
  const pending = await targetDb.syncOutbox
    .where('userId')
    .equals(userId)
    .filter((i) => i.status === 'pending' || i.status === 'failed')
    .toArray();

  let synced = 0;
  let conflicts = 0;
  let failed = 0;

  for (const item of pending) {
    if (!assertRecordOwnership(item.userId, userId)) {
      failed++;
      continue;
    }

    const res = await adapter.pushRecord(item);
    const now = new Date().toISOString();

    if (res.ok) {
      await targetDb.syncOutbox.update(item.id, {
        status: 'synced',
        updatedAt: now,
      });
      synced++;
    } else if (res.conflict) {
      await targetDb.syncOutbox.update(item.id, {
        status: 'conflict',
        updatedAt: now,
      });
      const conflict: SyncConflict = {
        id: `cfl-${item.entityType}-${item.entityId}`,
        userId,
        entityType: item.entityType,
        entityId: item.entityId,
        localVersion: item.recordVersion,
        remoteVersion: res.remoteVersion,
        localPayloadJson: item.payloadJson,
        remotePayloadJson: res.remotePayloadJson,
        resolved: false,
        createdAt: now,
      };
      await targetDb.syncConflicts.put(conflict);
      conflicts++;
    } else {
      await targetDb.syncOutbox.update(item.id, {
        status: 'failed',
        retryCount: item.retryCount + 1,
        lastError: res.error,
        updatedAt: now,
      });
      failed++;
    }
  }

  let lastSyncedAt = getLastSuccessfulSyncAt();
  if (synced > 0) {
    lastSyncedAt = new Date().toISOString();
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LAST_SYNC_STORAGE_KEY, lastSyncedAt);
    }
  }

  return { synced, conflicts, failed, lastSyncedAt };
}

export async function resolveSyncConflict(
  conflictId: string,
  resolution: 'keep_local' | 'accept_remote',
  targetDb: VishalFitDB = db
): Promise<void> {
  const conflict = await targetDb.syncConflicts.get(conflictId);
  if (!conflict) return;
  await targetDb.syncConflicts.update(conflictId, {
    resolved: true,
    resolution,
  });
  if (resolution === 'keep_local') {
    await targetDb.syncOutbox
      .where('entityId')
      .equals(conflict.entityId)
      .modify({
        status: 'pending',
        recordVersion: conflict.remoteVersion + 1,
        updatedAt: new Date().toISOString(),
      });
  }
}
