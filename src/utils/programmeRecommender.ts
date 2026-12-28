import { SEED_EXERCISES } from '../data/exercises';
import { db, type VishalFitDB } from '../db/database';
import type {
  DayOfWeek,
  Exercise,
  ProgrammeWeek,
  WorkoutTemplate,
} from '../types/fitness';
import type {
  OnboardingDraft,
  RecommendedProgrammePlan,
  TrainingEnvironment,
} from '../types/onboarding';
import { computeProgrammeEndDate, getKolkataTodayStr } from './date';

const DAY_NAMES: Record<DayOfWeek, string> = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
};

function allowedCategoriesForEnvironment(
  env: TrainingEnvironment,
  chosen: OnboardingDraft['availableEquipmentCategories']
): Set<string> {
  if (env === 'bodyweight') return new Set(['bodyweight']);
  if (env === 'dumbbells_only') return new Set(['dumbbell', 'bodyweight']);
  if (env === 'limited_equipment') {
    return new Set(chosen.length > 0 ? chosen : ['dumbbell', 'bodyweight']);
  }
  if (env === 'home_gym') {
    return new Set(chosen.length > 0 ? chosen : ['dumbbell', 'barbell', 'bodyweight', 'cardio']);
  }
  return new Set(
    chosen.length > 0
      ? chosen
      : ['machine', 'dumbbell', 'cable', 'barbell', 'bodyweight', 'cardio']
  );
}

function isExerciseSafeForLimitations(
  ex: Exercise,
  limitations: OnboardingDraft['limitations']
): boolean {
  if (limitations.includes('knee_sensitivity') && ex.movementPattern === 'knee_dominant') {
    return false;
  }
  if (
    limitations.includes('shoulder_sensitivity') &&
    ex.movementPattern === 'vertical_push'
  ) {
    return false;
  }
  return true;
}

export function generatePersonalisedProgramme(
  draft: OnboardingDraft
): RecommendedProgrammePlan {
  const allowedCats = allowedCategoriesForEnvironment(
    draft.environment,
    draft.availableEquipmentCategories
  );
  const safePool = SEED_EXERCISES.filter(
    (ex) =>
      ex.equipmentCategory != null &&
      allowedCats.has(ex.equipmentCategory) &&
      isExerciseSafeForLimitations(ex, draft.limitations)
  );
  const fallbackPool =
    safePool.length >= 4
      ? safePool
      : SEED_EXERCISES.filter((ex) =>
          isExerciseSafeForLimitations(ex, draft.limitations)
        );

  const isBeginner =
    draft.experienceLevel === 'complete_beginner' ||
    draft.experienceLevel === 'beginner';
  const weeklySetsPerExercise =
    draft.limitations.includes('concerning_symptoms') ||
    draft.experienceLevel === 'complete_beginner'
      ? 2
      : isBeginner
        ? 2
        : 3;

  const maxExercisesPerDay =
    draft.preferredDurationMin <= 30
      ? 3
      : draft.preferredDurationMin <= 45
        ? 4
        : 5;

  const days = (draft.preferredDays.length > 0
    ? [...draft.preferredDays]
    : ([1, 3, 5] as DayOfWeek[])
  ).sort((a, b) => a - b);

  const hasLimitations =
    draft.limitations.length > 0 && !draft.limitations.includes('none');

  const safetyGuidance: string[] = [
    'Experience level is self-reported; start conservatively with 3–4 repetitions in reserve (RIR) during Week 1.',
  ];
  if (draft.limitations.includes('concerning_symptoms')) {
    safetyGuidance.unshift(
      'Because you reported concerning symptoms, stop exercise and consult a qualified physician or physiotherapist before starting resistance training.'
    );
  } else if (hasLimitations) {
    safetyGuidance.push(
      'Exercises stressing your reported sensitive joint area have been filtered or kept conservative. Consult a qualified professional if discomfort persists.'
    );
  }

  const now = new Date().toISOString();
  const templates: WorkoutTemplate[] = days.map((dow, idx) => {
    const focus =
      days.length <= 3
        ? 'Full Body Foundation'
        : idx % 2 === 0
          ? 'Upper Body & Core'
          : 'Lower Body & Conditioning';

    const picked = fallbackPool.slice(0, maxExercisesPerDay);
    return {
      id: `tpl-custom-${dow}-${idx + 1}`,
      programmeId: 'prog-personalised-01',
      dayOfWeek: dow,
      dayLabel: DAY_NAMES[dow],
      title: `${DAY_NAMES[dow].toUpperCase()} — ${focus.toUpperCase()}`,
      focusMuscles: focus,
      estimatedDurationMin: draft.preferredDurationMin,
      warmupInstructions:
        '5 minutes easy joint mobility + light warm-up movement before working sets.',
      exercises: picked.map((ex, eIdx) => ({
        order: eIdx + 1,
        exerciseId: ex.id,
        targetSets: weeklySetsPerExercise,
        targetRepsMin: ex.weightMethod === 'timed' ? 25 : 8,
        targetRepsMax: ex.weightMethod === 'timed' ? 35 : 12,
        targetDurationSec: ex.weightMethod === 'timed' ? 30 : undefined,
        suggestedWeightKg: null,
        weightNote:
          'Select a light, controllable trial load for your first session (no fabricated preset).',
        weightMethod: ex.weightMethod,
        restSecOverride: ex.defaultRestSec,
      })),
      cardio: {
        preWeightsCyclingMin: draft.cardioPreference === 'minimal' ? 0 : 5,
        postWeightsCyclingMin:
          draft.cardioPreference === 'cycling_and_treadmill' ||
          draft.cardioPreference === 'cycling_only'
            ? draft.preferredDurationMin <= 35
              ? 8
              : 12
            : 0,
        postWeightsTreadmillMin:
          draft.cardioPreference === 'walking_only'
            ? draft.preferredDurationMin <= 35
              ? 8
              : 12
            : draft.cardioPreference === 'cycling_and_treadmill'
              ? 8
              : 0,
      },
      createdAt: now,
      updatedAt: now,
    };
  });

  const goalLabel = draft.primaryGoal.replace(/_/g, ' ');
  const envLabel = draft.environment.replace(/_/g, ' ');

  return {
    programmeName: `Personalised ${goalLabel.replace(/\b\w/g, (c) => c.toUpperCase())} Plan`,
    splitSummary: `${days.length} days/week (${days.map((d) => DAY_NAMES[d].slice(0, 3)).join(', ')}) • ~${draft.preferredDurationMin} min/session`,
    rationale: `Built for self-reported ${draft.experienceLevel.replace(/_/g, ' ')} experience, ${goalLabel} focus, ${envLabel} equipment, and ${draft.preferredDurationMin}-minute sessions without extreme training volume.`,
    safetyGuidance,
    startingWeightPolicy:
      'No starting weights are fabricated; you choose a conservative trial load on your first logged set.',
    weeklySetsPerExercise,
    templates,
  };
}

export async function saveIsolatedUserProgramme(
  params: {
    userId: string;
    plan: RecommendedProgrammePlan;
    startDate?: string;
    durationWeeks?: number;
  },
  targetDb: VishalFitDB = db
): Promise<string> {
  const now = new Date().toISOString();
  const startDate = params.startDate || getKolkataTodayStr();
  const durationWeeks = params.durationWeeks ?? 4;
  const progId = `prog-${params.userId}-${Date.now()}`;
  const endDate = computeProgrammeEndDate(startDate, durationWeeks);

  await targetDb.transaction(
    'rw',
    [targetDb.programmes, targetDb.programmeWeeks, targetDb.workoutTemplates, targetDb.userSettings],
    async () => {
      await targetDb.programmes.toCollection().modify({ status: 'archived' });
      await targetDb.programmes.put({
        id: progId,
        name: params.plan.programmeName,
        startDate,
        endDate,
        durationWeeks,
        totalScheduledWorkouts: durationWeeks * params.plan.templates.length,
        status: 'active',
        description: params.plan.rationale,
        createdAt: now,
        updatedAt: now,
      });

      const weeks: ProgrammeWeek[] = Array.from({ length: durationWeeks }, (_, i) => ({
        id: `pw-${progId}-${i + 1}`,
        programmeId: progId,
        weekNumber: i + 1,
        title: `Week ${i + 1}`,
        workingSetOverride: i === 0 ? 2 : null,
        targetRirLabel: i === 0 ? '3–4 RIR' : '2–3 RIR',
        allowFailure: false,
        weeklyPostCardioTargetMin: 90 + i * 15,
        treadmillSpeedRangeKmh: [3.5, 4.5],
        treadmillInclineRangePct: [0, 3],
        guidanceNotes: params.plan.rationale,
        createdAt: now,
        updatedAt: now,
      }));
      await targetDb.programmeWeeks.bulkPut(weeks);

      await targetDb.workoutTemplates.bulkPut(
        params.plan.templates.map((t, idx) => ({
          ...t,
          id: `tpl-${progId}-${t.dayOfWeek}-${idx + 1}`,
          programmeId: progId,
        }))
      );

      await targetDb.userSettings.toCollection().modify({
        activeProgrammeId: progId,
        updatedAt: now,
      });
    }
  );

  return progId;
}

export async function logActivationEvent(
  eventName:
    | 'onboarding_started'
    | 'onboarding_completed'
    | 'programme_previewed'
    | 'first_workout_started'
    | 'first_workout_completed',
  metadata?: Record<string, string | number | boolean>,
  targetDb: VishalFitDB = db
): Promise<void> {
  const settings = await targetDb.userSettings.toCollection().first();
  if (settings && settings.analyticsOptIn === false) return;
  const now = new Date().toISOString();
  await targetDb.productMetricEvents.put({
    id: `evt-${eventName}-${Date.now()}`,
    eventName,
    date: getKolkataTodayStr(),
    metadata,
    createdAt: now,
    updatedAt: now,
  });
}
