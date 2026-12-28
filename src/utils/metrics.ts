import type { BodyMeasurement, Exercise, SetLog, WorkoutSession } from '../types/fitness';

export function calculateAttendancePct(completed: number, planned: number): number {
  if (planned <= 0) return 0;
  return Math.min(100, Math.round((completed / planned) * 100));
}

export function calculateWaistToHeightRatio(
  waistCm?: number | null,
  heightCm?: number | null
): number | null {
  if (!waistCm || !heightCm || heightCm <= 0) return null;
  return Number((waistCm / heightCm).toFixed(2));
}

export function calculateSevenDayRollingAverage(
  measurements: BodyMeasurement[]
): Array<{ date: string; weightKg: number; rollingAvgKg: number }> {
  const valid = measurements
    .filter((m): m is BodyMeasurement & { weightKg: number } => typeof m.weightKg === 'number')
    .sort((a, b) => a.date.localeCompare(b.date));

  return valid.map((pt, idx) => {
    const startIdx = Math.max(0, idx - 6);
    const slice = valid.slice(startIdx, idx + 1);
    const avg = slice.reduce((acc, s) => acc + s.weightKg, 0) / slice.length;
    return {
      date: pt.date,
      weightKg: pt.weightKg,
      rollingAvgKg: Number(avg.toFixed(2)),
    };
  });
}

export interface DataIntegrityReport {
  issues: string[];
  checkedSets: number;
  checkedSessions: number;
}

export function runDataIntegrityCheck(params: {
  sessions: WorkoutSession[];
  setLogs: SetLog[];
  exercises: Exercise[];
}): DataIntegrityReport {
  const issues: string[] = [];
  const exIds = new Set(params.exercises.map((e) => e.id));

  for (const sl of params.setLogs) {
    if (sl.weightKg < 0 || sl.weightKg > 500) {
      issues.push(`Invalid resistance ${sl.weightKg} kg in set ${sl.id}`);
    }
    if (!exIds.has(sl.exerciseId)) {
      issues.push(`Missing exercise reference ${sl.exerciseId} in set ${sl.id}`);
    }
  }

  for (const ws of params.sessions) {
    if (ws.finishedAt && ws.finishedAt < ws.startedAt) {
      issues.push(`Session ${ws.id} has finishedAt before startedAt`);
    }
  }

  return {
    issues,
    checkedSets: params.setLogs.length,
    checkedSessions: params.sessions.length,
  };
}
