import { db, type VishalFitDB } from '../db/database';

export type PassportSectionKey =
  | 'goals'
  | 'profile'
  | 'programme'
  | 'equipment'
  | 'preferences'
  | 'exerciseHistory'
  | 'strengthProgression'
  | 'attendance'
  | 'measurements'
  | 'recovery'
  | 'habits';

export interface FitnessPassportPayload {
  schemaVersion: number;
  generatedAt: string;
  sensitiveFieldsExcludedByDefault: boolean;
  sections: Partial<Record<PassportSectionKey, unknown>>;
}

export async function buildFitnessPassport(
  selectedSections: PassportSectionKey[],
  includeSensitive = false,
  targetDb: VishalFitDB = db
): Promise<FitnessPassportPayload> {
  const chosen = new Set(selectedSections);
  const sections: Partial<Record<PassportSectionKey, unknown>> = {};

  const [
    profile,
    programme,
    equipment,
    preferences,
    sessions,
    setLogs,
    prs,
    measurements,
    checkIns,
    habitLogs,
  ] = await Promise.all([
    targetDb.userProfiles.toCollection().first(),
    targetDb.programmes.filter((p) => p.status === 'active').first(),
    targetDb.equipment.toArray(),
    targetDb.exercisePreferences.toArray(),
    targetDb.workoutSessions.toArray(),
    targetDb.setLogs.toArray(),
    targetDb.personalRecords.toArray(),
    targetDb.bodyMeasurements.toArray(),
    targetDb.dailyCheckIns.toArray(),
    targetDb.habitLogs.toArray(),
  ]);

  if (chosen.has('goals') && profile) {
    sections.goals = {
      primaryGoal: profile.primaryGoal,
      secondaryGoals: profile.secondaryGoals,
      targetWeightKg: `${profile.targetWeightMinKg}-${profile.targetWeightMaxKg}`,
    };
  }
  if (chosen.has('profile') && profile) {
    sections.profile = {
      experience: profile.experience,
      timezone: profile.timezone,
      preferredDurationMin: profile.preferredDurationMin,
      diet: profile.diet,
      ...(includeSensitive
        ? { name: profile.name, exactAge: profile.exactAge, gymName: profile.gymName }
        : { note: 'Personal identifiers excluded by default' }),
    };
  }
  if (chosen.has('programme') && programme) {
    sections.programme = {
      name: programme.name,
      startDate: programme.startDate,
      endDate: programme.endDate,
      durationWeeks: programme.durationWeeks,
    };
  }
  if (chosen.has('equipment')) {
    sections.equipment = equipment
      .filter((e) => e.status === 'confirmed')
      .map((e) => e.name);
  }
  if (chosen.has('preferences')) {
    sections.preferences = preferences.map((p) => ({
      exerciseId: p.exerciseId,
      status: p.status,
      locked: Boolean(p.locked),
    }));
  }
  if (chosen.has('exerciseHistory')) {
    sections.exerciseHistory = {
      completedSets: setLogs.filter((s) => s.completed && s.setType !== 'warmup').length,
    };
  }
  if (chosen.has('strengthProgression')) {
    sections.strengthProgression = prs.map((p) => ({
      exercise: p.exerciseName,
      type: p.recordType,
      weightKg: p.weightKg,
      reps: p.reps,
      date: p.achievedDate,
    }));
  }
  if (chosen.has('attendance')) {
    sections.attendance = {
      completedSessions: sessions.filter((s) => s.status === 'completed' && !s.isRestDayActivity).length,
    };
  }
  if (chosen.has('measurements')) {
    sections.measurements = measurements.slice(-5).map((m) => ({
      date: m.date,
      weightKg: m.weightKg,
      waistCm: m.waistCm,
    }));
  }
  if (chosen.has('recovery')) {
    sections.recovery = checkIns.slice(-5).map((c) => ({
      date: c.date,
      sleepHours: c.sleepHours,
      readiness: c.readiness,
      soreness: c.soreness,
    }));
  }
  if (chosen.has('habits')) {
    sections.habits = {
      totalHabitLogs: habitLogs.filter((h) => h.completed).length,
    };
  }

  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    sensitiveFieldsExcludedByDefault: !includeSensitive,
    sections,
  };
}

export function formatPassportAsText(passport: FitnessPassportPayload): string {
  const lines: string[] = [
    'PERSONALL FITNESS PASSPORT',
    `Generated: ${passport.generatedAt}`,
    `Sensitive fields excluded: ${passport.sensitiveFieldsExcludedByDefault ? 'Yes' : 'No'}`,
    '',
  ];
  for (const [key, val] of Object.entries(passport.sections)) {
    lines.push(`## ${key.toUpperCase()}`);
    lines.push(JSON.stringify(val, null, 2));
    lines.push('');
  }
  return lines.join('\n');
}
