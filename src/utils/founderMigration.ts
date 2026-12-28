import { db, type VishalFitDB } from '../db/database';
import type { FounderMigrationPreview, FounderMigrationResult } from '../types/auth';
import { exportFullBackupJson } from './backup';
import { enqueueSyncChange } from './syncEngine';

export async function previewFounderMigration(
  targetDb: VishalFitDB = db
): Promise<FounderMigrationPreview> {
  const [
    workoutSessions,
    setLogs,
    cardioLogs,
    programmes,
    bodyMeasurements,
    habitLogs,
    dailyCheckIns,
    personalRecords,
    progressPhotosLocalOnly,
  ] = await Promise.all([
    targetDb.workoutSessions.count(),
    targetDb.setLogs.count(),
    targetDb.cardioLogs.count(),
    targetDb.programmes.count(),
    targetDb.bodyMeasurements.count(),
    targetDb.habitLogs.count(),
    targetDb.dailyCheckIns.count(),
    targetDb.personalRecords.count(),
    targetDb.progressPhotos.count(),
  ]);

  const totalRecordsToQueue =
    workoutSessions +
    setLogs +
    cardioLogs +
    programmes +
    bodyMeasurements +
    habitLogs +
    dailyCheckIns +
    personalRecords;

  return {
    workoutSessions,
    setLogs,
    cardioLogs,
    programmes,
    bodyMeasurements,
    habitLogs,
    dailyCheckIns,
    personalRecords,
    progressPhotosLocalOnly,
    totalRecordsToQueue,
  };
}

export async function executeFounderMigration(
  founderUserId: string,
  approved: boolean,
  targetDb: VishalFitDB = db
): Promise<FounderMigrationResult> {
  if (!approved) {
    throw new Error('Explicit founder approval is required before queuing migration.');
  }

  // 1. Export complete backup snapshot before migration for guaranteed rollback
  const rollbackSnapshotJson = await exportFullBackupJson(targetDb);

  const [
    sessions,
    sets,
    cardios,
    progs,
    measurements,
    habits,
    checkIns,
    prs,
    photosCount,
  ] = await Promise.all([
    targetDb.workoutSessions.toArray(),
    targetDb.setLogs.toArray(),
    targetDb.cardioLogs.toArray(),
    targetDb.programmes.toArray(),
    targetDb.bodyMeasurements.toArray(),
    targetDb.habitLogs.toArray(),
    targetDb.dailyCheckIns.toArray(),
    targetDb.personalRecords.toArray(),
    targetDb.progressPhotos.count(),
  ]);

  const batches: Array<{ entityType: string; rows: Array<{ id: string }> }> = [
    { entityType: 'workout_session', rows: sessions },
    { entityType: 'set_log', rows: sets },
    { entityType: 'cardio_log', rows: cardios },
    { entityType: 'programme', rows: progs },
    { entityType: 'body_measurement', rows: measurements },
    { entityType: 'habit_log', rows: habits },
    { entityType: 'daily_check_in', rows: checkIns },
    { entityType: 'personal_record', rows: prs },
  ];

  let queuedCount = 0;
  let duplicatesSkipped = 0;

  for (const batch of batches) {
    for (const row of batch.rows) {
      const res = await enqueueSyncChange(
        {
          userId: founderUserId,
          entityType: batch.entityType,
          entityId: row.id,
          operation: 'upsert',
          payload: row,
          recordVersion: 1,
        },
        targetDb
      );
      if (res.queued) queuedCount++;
      if (res.duplicateSkipped) duplicatesSkipped++;
    }
  }

  const verifiedCount = await targetDb.syncOutbox
    .where('userId')
    .equals(founderUserId)
    .count();

  return {
    backupExported: true,
    queuedCount,
    duplicatesSkipped,
    verifiedCount,
    photosKeptLocal: photosCount,
    rollbackSnapshotJson,
    completedAt: new Date().toISOString(),
  };
}

export async function rollbackFounderMigration(
  founderUserId: string,
  targetDb: VishalFitDB = db
): Promise<number> {
  return targetDb.syncOutbox.where('userId').equals(founderUserId).delete();
}
