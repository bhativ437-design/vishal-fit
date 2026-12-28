import { db, type VishalFitDB } from '../db/database';
import { BackupBundleSchema } from '../schemas/programmeSchema';

export const BACKUP_FORMAT_VERSION = 2;

export async function exportFullBackupJson(targetDb: VishalFitDB = db): Promise<string> {
  const payload = {
    app: 'VISHAL_FIT' as const,
    backupVersion: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    tables: {
      userProfiles: await targetDb.userProfiles.toArray(),
      userSettings: await targetDb.userSettings.toArray(),
      equipmentProfiles: await targetDb.equipmentProfiles.toArray(),
      equipment: await targetDb.equipment.toArray(),
      exercises: await targetDb.exercises.toArray(),
      exerciseAlternatives: await targetDb.exerciseAlternatives.toArray(),
      exercisePreferences: await targetDb.exercisePreferences.toArray(),
      exerciseSubstitutions: await targetDb.exerciseSubstitutions.toArray(),
      gymCrowdingObservations: await targetDb.gymCrowdingObservations.toArray(),
      programmes: await targetDb.programmes.toArray(),
      programmeWeeks: await targetDb.programmeWeeks.toArray(),
      workoutTemplates: await targetDb.workoutTemplates.toArray(),
      workoutRevisions: await targetDb.workoutRevisions.toArray(),
      workoutSessions: await targetDb.workoutSessions.toArray(),
      exerciseSessions: await targetDb.exerciseSessions.toArray(),
      setLogs: await targetDb.setLogs.toArray(),
      cardioLogs: await targetDb.cardioLogs.toArray(),
      bodyMeasurements: await targetDb.bodyMeasurements.toArray(),
      progressPhotos: await targetDb.progressPhotos.toArray(),
      dailyHabits: await targetDb.dailyHabits.toArray(),
      habitLogs: await targetDb.habitLogs.toArray(),
      dailyCheckIns: await targetDb.dailyCheckIns.toArray(),
      personalRecords: await targetDb.personalRecords.toArray(),
      reminderSettings: await targetDb.reminderSettings.toArray(),
      programmeReports: await targetDb.programmeReports.toArray(),
      weeklyReports: await targetDb.weeklyReports.toArray(),
      missedWorkoutLogs: await targetDb.missedWorkoutLogs.toArray(),
      coachConversations: await targetDb.coachConversations.toArray(),
      chatGptConsultations: await targetDb.chatGptConsultations.toArray(),
      importedProposals: await targetDb.importedProposals.toArray(),
    },
  };
  return JSON.stringify(payload, null, 2);
}

export interface RestoreSummary {
  restoredCounts: Record<string, number>;
  skippedDuplicates: number;
}

/**
 * Safely restores a validated JSON backup into IndexedDB with duplicate detection by primary key `id`.
 */
export async function importBackupJson(
  rawJson: string,
  mode: 'merge' | 'replace',
  targetDb: VishalFitDB = db
): Promise<RestoreSummary> {
  const parsed = BackupBundleSchema.parse(JSON.parse(rawJson));
  const tables = parsed.tables;
  const restoredCounts: Record<string, number> = {};
  let skippedDuplicates = 0;

  const tableMap = [
    ['userProfiles', targetDb.userProfiles],
    ['userSettings', targetDb.userSettings],
    ['equipmentProfiles', targetDb.equipmentProfiles],
    ['equipment', targetDb.equipment],
    ['exercises', targetDb.exercises],
    ['exerciseAlternatives', targetDb.exerciseAlternatives],
    ['exercisePreferences', targetDb.exercisePreferences],
    ['exerciseSubstitutions', targetDb.exerciseSubstitutions],
    ['gymCrowdingObservations', targetDb.gymCrowdingObservations],
    ['programmes', targetDb.programmes],
    ['programmeWeeks', targetDb.programmeWeeks],
    ['workoutTemplates', targetDb.workoutTemplates],
    ['workoutRevisions', targetDb.workoutRevisions],
    ['workoutSessions', targetDb.workoutSessions],
    ['exerciseSessions', targetDb.exerciseSessions],
    ['setLogs', targetDb.setLogs],
    ['cardioLogs', targetDb.cardioLogs],
    ['bodyMeasurements', targetDb.bodyMeasurements],
    ['progressPhotos', targetDb.progressPhotos],
    ['dailyHabits', targetDb.dailyHabits],
    ['habitLogs', targetDb.habitLogs],
    ['dailyCheckIns', targetDb.dailyCheckIns],
    ['personalRecords', targetDb.personalRecords],
    ['reminderSettings', targetDb.reminderSettings],
    ['programmeReports', targetDb.programmeReports],
    ['weeklyReports', targetDb.weeklyReports],
    ['missedWorkoutLogs', targetDb.missedWorkoutLogs],
    ['coachConversations', targetDb.coachConversations],
    ['chatGptConsultations', targetDb.chatGptConsultations],
    ['importedProposals', targetDb.importedProposals],
  ] as const;

  await targetDb.transaction(
    'rw',
    tableMap.map(([, t]) => t),
    async () => {
      if (mode === 'replace') {
        for (const [, table] of tableMap) {
          await table.clear();
        }
      }

      for (const [key, rawTable] of tableMap) {
        const table = rawTable as unknown as import('dexie').Table<Record<string, unknown>, string>;
        const rows = (tables[key] ?? []) as Array<Record<string, unknown> & { id?: string }>;
        if (rows.length === 0) continue;

        if (mode === 'replace') {
          await table.bulkPut(rows);
          restoredCounts[key] = rows.length;
        } else {
          const existingIds = new Set(await table.toCollection().primaryKeys());
          const toInsert = rows.filter((r) => {
            if (!r.id) return false;
            if (existingIds.has(r.id)) {
              skippedDuplicates++;
              return false;
            }
            return true;
          });
          if (toInsert.length > 0) {
            await table.bulkPut(toInsert);
          }
          restoredCounts[key] = toInsert.length;
        }
      }
    }
  );

  return { restoredCounts, skippedDuplicates };
}

function escapeCsv(val: unknown): string {
  const s = val == null ? '' : String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function exportWorkoutsCsv(targetDb: VishalFitDB = db): Promise<string> {
  const sessions = await targetDb.workoutSessions.toArray();
  const sessionMap = new Map(sessions.map((s) => [s.id, s]));
  const exSessions = await targetDb.exerciseSessions.toArray();
  const exMap = new Map(exSessions.map((e) => [e.id, e]));
  const sets = await targetDb.setLogs.toArray();

  const header = [
    'scheduledDate',
    'workoutTitle',
    'mode',
    'exerciseName',
    'setNumber',
    'weightKg',
    'weightMethod',
    'reps',
    'durationSec',
    'rir',
    'completedAt',
  ].join(',');

  const lines = sets
    .filter((s) => s.completed)
    .map((s) => {
      const ws = sessionMap.get(s.workoutSessionId);
      const es = exMap.get(s.exerciseSessionId);
      return [
        ws?.scheduledDate ?? '',
        ws?.title ?? '',
        ws?.mode ?? '',
        es?.exerciseNameSnapshot ?? s.exerciseId,
        s.setNumber,
        s.weightKg,
        s.weightMethod,
        s.reps,
        s.durationSec ?? '',
        s.rir,
        s.completedAt,
      ]
        .map(escapeCsv)
        .join(',');
    });

  return [header, ...lines].join('\n');
}

export async function exportMeasurementsCsv(targetDb: VishalFitDB = db): Promise<string> {
  const rows = await targetDb.bodyMeasurements.orderBy('date').toArray();
  const header = [
    'date',
    'weightKg',
    'waistCm',
    'chestCm',
    'armCm',
    'thighCm',
    'restingHrBpm',
    'sleepHours',
    'steps',
    'energyLevel',
    'notes',
  ].join(',');

  const lines = rows.map((r) =>
    [
      r.date,
      r.weightKg ?? '',
      r.waistCm ?? '',
      r.chestCm ?? '',
      r.armCm ?? '',
      r.thighCm ?? '',
      r.restingHrBpm ?? '',
      r.sleepHours ?? '',
      r.steps ?? '',
      r.energyLevel ?? '',
      r.notes ?? '',
    ]
      .map(escapeCsv)
      .join(',')
  );

  return [header, ...lines].join('\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generates an Apple Calendar compatible .ics file for Monday-Friday gym reminders.
 */
export function generateGymScheduleIcs(
  gymTimeHHmm: string,
  startDateStr: string,
  gymName: string
): string {
  const [hh, mm] = gymTimeHHmm.split(':').map((n) => n.padStart(2, '0'));
  const dtStart = `${startDateStr.replace(/-/g, '')}T${hh ?? '19'}${mm ?? '30'}00`;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//VISHAL FIT//Personal Transformation//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:vishal-fit-gym-${Date.now()}@vishalfit.local`,
    `DTSTART;TZID=Asia/Kolkata:${dtStart}`,
    'DURATION:PT70M',
    'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
    'SUMMARY:VISHAL FIT — Gym Session',
    `LOCATION:${gymName.replace(/,/g, '\\,')}`,
    'DESCRIPTION:Evening strength + cardio session (Mon-Fri). Open VISHAL FIT to log sets.',
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Gym session in 30 minutes',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

/**
 * Compresses an uploaded image file locally using Canvas to keep IndexedDB fast.
 */
export async function compressImageFile(
  file: File,
  maxWidth = 900,
  quality = 0.72
): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Failed to decode image'));
    image.src = dataUrl;
  });

  const scale = Math.min(1, maxWidth / img.width);
  const width = Math.round(img.width * scale);
  const height = Math.round(img.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}
