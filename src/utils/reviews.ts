import type { ProgrammeImportPayload } from '../schemas/programmeSchema';
import type {
  BodyMeasurement,
  CardioLog,
  Equipment,
  Exercise,
  ExercisePreference,
  ExerciseSession,
  MissedWorkoutLog,
  PersonalRecord,
  Programme,
  SetLog,
  WorkoutSession,
  WorkoutTemplate,
} from '../types/fitness';
import { addDays } from './date';
import { isExerciseEquipmentAvailable } from './replacementEngine';

export interface PostWorkoutReview {
  date: string;
  title: string;
  durationMin: number;
  exercisesCompleted: number;
  exercisesSkipped: number;
  exercisesReplaced: number;
  workingSetsCompleted: number;
  warmupSetsCompleted: number;
  totalReps: number;
  totalVolumeKg: number;
  cardioMinutes: number;
  completionPct: number;
  improvedExercises: string[];
  reviewResistanceExercises: string[];
  prCount: number;
  summaryText: string;
}

export function buildPostWorkoutReview(params: {
  session: WorkoutSession;
  exerciseSessions: ExerciseSession[];
  setLogs: SetLog[];
  allHistoricalSets: SetLog[];
  cardioLogs: CardioLog[];
  prs: PersonalRecord[];
}): PostWorkoutReview {
  const { session, exerciseSessions, setLogs, allHistoricalSets, cardioLogs, prs } = params;
  const startMs = new Date(session.startedAt).getTime();
  const endMs = session.finishedAt ? new Date(session.finishedAt).getTime() : startMs;
  const durationMin = Math.max(
    1,
    Math.round((endMs - startMs) / 60000 - session.accumulatedPauseSec / 60)
  );

  const completedSets = setLogs.filter((s) => s.completed);
  const workingSets = completedSets.filter((s) => s.setType !== 'warmup');
  const warmupSets = completedSets.filter((s) => s.setType === 'warmup');
  const totalReps = workingSets.reduce((acc, s) => acc + s.reps, 0);
  const totalVolumeKg = Math.round(
    workingSets.reduce((acc, s) => acc + s.weightKg * s.reps, 0)
  );
  const cardioMinutes = cardioLogs.reduce((acc, c) => acc + c.actualDurationMin, 0);

  const activeEx = exerciseSessions.filter((e) => !e.skipped);
  const skippedEx = exerciseSessions.filter((e) => e.skipped);
  const replacedEx = exerciseSessions.filter((e) => Boolean(e.replacedFromExerciseId));
  const plannedSets = activeEx.reduce((acc, e) => acc + e.targetSets, 0);
  const completionPct =
    plannedSets > 0 ? Math.min(100, Math.round((workingSets.length / plannedSets) * 100)) : 100;

  const improvedExercises: string[] = [];
  const reviewResistanceExercises: string[] = [];

  for (const es of activeEx) {
    const curSets = workingSets.filter((s) => s.exerciseSessionId === es.id);
    if (curSets.length === 0) continue;

    if (es.formConfidence === 'poor' || curSets.some((s) => s.reps < es.targetRepsMin)) {
      reviewResistanceExercises.push(es.exerciseNameSnapshot);
    }

    const prevSets = allHistoricalSets.filter(
      (s) =>
        s.exerciseId === es.exerciseId &&
        s.workoutSessionId !== session.id &&
        s.completed &&
        s.setType !== 'warmup'
    );
    if (prevSets.length > 0) {
      const prevMaxW = Math.max(...prevSets.map((s) => s.weightKg));
      const curMaxW = Math.max(...curSets.map((s) => s.weightKg));
      if (curMaxW > prevMaxW && es.weightMethod !== 'assistance_weight') {
        improvedExercises.push(`${es.exerciseNameSnapshot} (+${(curMaxW - prevMaxW).toFixed(1)} kg)`);
      }
    }
  }

  const sessionPrs = prs.filter((p) => p.workoutSessionId === session.id);

  const summaryText = [
    `VISHAL FIT — Workout Review (${session.scheduledDate})`,
    `Session: ${session.title} (${session.mode}) • ${durationMin} min`,
    `Working Sets: ${workingSets.length} (${completionPct}% of target) • Volume: ${totalVolumeKg} kg • Cardio: ${cardioMinutes} min`,
    improvedExercises.length > 0 ? `Improved: ${improvedExercises.join(', ')}` : '',
    reviewResistanceExercises.length > 0
      ? `Review Load/Form: ${reviewResistanceExercises.join(', ')}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  return {
    date: session.scheduledDate,
    title: session.title,
    durationMin,
    exercisesCompleted: activeEx.length,
    exercisesSkipped: skippedEx.length,
    exercisesReplaced: replacedEx.length,
    workingSetsCompleted: workingSets.length,
    warmupSetsCompleted: warmupSets.length,
    totalReps,
    totalVolumeKg,
    cardioMinutes,
    completionPct,
    improvedExercises,
    reviewResistanceExercises,
    prCount: sessionPrs.length,
    summaryText,
  };
}

export interface WeeklyIntelligentReview {
  weekStart: string;
  weekEnd: string;
  plannedSessions: number;
  completedSessions: number;
  attendancePct: number;
  totalWorkingSets: number;
  totalCardioMin: number;
  totalWorkoutMin: number;
  musclesTrained: string[];
  missedReasons: string[];
  recommendations: string[];
}

export function buildWeeklyIntelligentReview(params: {
  todayStr: string;
  sessions: WorkoutSession[];
  setLogs: SetLog[];
  cardioLogs: CardioLog[];
  exerciseSessions: ExerciseSession[];
  exercises: Exercise[];
  missedLogs: MissedWorkoutLog[];
  measurements: BodyMeasurement[];
}): WeeklyIntelligentReview {
  const weekStart = addDays(params.todayStr, -6);
  const weekEnd = params.todayStr;
  const exMap = new Map(params.exercises.map((e) => [e.id, e]));

  const weekSessions = params.sessions.filter(
    (s) =>
      s.status === 'completed' &&
      !s.isRestDayActivity &&
      s.scheduledDate >= weekStart &&
      s.scheduledDate <= weekEnd
  );
  const sessionIds = new Set(weekSessions.map((s) => s.id));
  const weekSets = params.setLogs.filter(
    (s) => s.completed && s.setType !== 'warmup' && sessionIds.has(s.workoutSessionId)
  );
  const weekCardio = params.cardioLogs.filter((c) => sessionIds.has(c.workoutSessionId));
  const weekExSessions = params.exerciseSessions.filter(
    (es) => !es.skipped && sessionIds.has(es.workoutSessionId)
  );

  const totalCardioMin = weekCardio.reduce((acc, c) => acc + c.actualDurationMin, 0);
  const totalWorkoutMin = weekSessions.reduce((acc, s) => {
    const startMs = new Date(s.startedAt).getTime();
    const endMs = s.finishedAt ? new Date(s.finishedAt).getTime() : startMs;
    return acc + Math.max(1, Math.round((endMs - startMs) / 60000 - s.accumulatedPauseSec / 60));
  }, 0);

  const musclesTrained = Array.from(
    new Set(
      weekExSessions
        .map((es) => exMap.get(es.exerciseId)?.primaryMuscle)
        .filter((m): m is NonNullable<typeof m> => Boolean(m))
    )
  );

  const weekMissed = params.missedLogs.filter(
    (m) => m.scheduledDate >= weekStart && m.scheduledDate <= weekEnd
  );
  const missedReasons = weekMissed.map((m) => m.reason);

  const recommendations: string[] = [];
  if (weekSessions.length === 0) {
    recommendations.push('No completed sessions logged in the last 7 days. Start with Minimum (~20 min) mode to rebuild momentum.');
  } else if (weekSessions.length < 4) {
    recommendations.push('Use Compact or Express modes on busy evenings to protect your Mon–Fri rhythm.');
  } else {
    recommendations.push('Strong weekly attendance! Keep prioritizing controlled form and 2–3 RIR.');
  }

  if (totalCardioMin > 0 && totalCardioMin < 115) {
    recommendations.push(`Logged ${totalCardioMin} cardio minutes this week; gradually work toward your weekly target.`);
  }

  return {
    weekStart,
    weekEnd,
    plannedSessions: 5,
    completedSessions: weekSessions.length,
    attendancePct: Math.round((weekSessions.length / 5) * 100),
    totalWorkingSets: weekSets.length,
    totalCardioMin,
    totalWorkoutMin,
    musclesTrained,
    missedReasons,
    recommendations,
  };
}

/**
 * Rule-based conservative next-month training block generator.
 * Note: Not presented as clinically validated specifically for the user.
 */
export function generateNextMonthProgramme(params: {
  currentProgramme: Programme;
  currentTemplates: WorkoutTemplate[];
  exercises: Exercise[];
  preferences: ExercisePreference[];
  equipmentList: Equipment[];
  historicalSets: SetLog[];
}): ProgrammeImportPayload {
  const { currentProgramme, currentTemplates, exercises, preferences, equipmentList, historicalSets } =
    params;
  const nextStart = addDays(currentProgramme.endDate, 1);
  const exMap = new Map(exercises.map((e) => [e.id, e]));
  const eqMap = new Map(equipmentList.map((e) => [e.id, e]));
  const prefMap = new Map(preferences.map((p) => [p.exerciseId, p]));

  const updatedTemplates = currentTemplates
    .slice()
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
    .map((tpl) => {
      const updatedExercises = tpl.exercises.map((item) => {
        const orig = exMap.get(item.exerciseId);
        const pref = prefMap.get(item.exerciseId);
        let chosenId = item.exerciseId;

        // Rotate disliked/avoided exercises to a preferred confirmed alternative
        if ((pref?.status === 'avoid' || pref?.status === 'dislike') && orig && !pref.locked) {
          const alt = exercises.find(
            (c) =>
              c.id !== orig.id &&
              c.movementPattern === orig.movementPattern &&
              isExerciseEquipmentAvailable(c, eqMap) &&
              prefMap.get(c.id)?.status !== 'avoid'
          );
          if (alt) chosenId = alt.id;
        }

        const latestSet = historicalSets
          .filter((s) => s.exerciseId === chosenId && s.completed && s.setType !== 'warmup')
          .sort((a, b) => b.completedAt.localeCompare(a.completedAt))[0];

        return {
          exerciseId: chosenId,
          order: item.order,
          targetSets: item.targetSets,
          targetRepsMin: item.targetRepsMin,
          targetRepsMax: item.targetRepsMax,
          targetDurationSec: item.targetDurationSec,
          suggestedWeightKg: latestSet?.weightKg ?? item.suggestedWeightKg,
          weightNote: item.weightNote,
          weightMethod: item.weightMethod,
          preserveWeek1Sets: false,
        };
      });

      return {
        dayOfWeek: tpl.dayOfWeek as 1 | 2 | 3 | 4 | 5,
        dayLabel: tpl.dayLabel,
        title: tpl.title,
        focusMuscles: tpl.focusMuscles,
        estimatedDurationMin: tpl.estimatedDurationMin,
        warmupInstructions: tpl.warmupInstructions,
        exercises: updatedExercises,
        cardio: { ...tpl.cardio },
      };
    });

  return {
    schemaVersion: 1,
    programme: {
      name: `Month 02 — Progressive Continuation`,
      startDate: nextStart,
      durationWeeks: 4,
      description:
        'Rule-based conservative continuation preserving Mon–Fri split, Sat–Sun rest, and your latest recorded weights.',
    },
    weeks: [1, 2, 3, 4].map((w) => ({
      weekNumber: w,
      title: `Week ${w} — Steady Progression`,
      workingSetOverride: null,
      targetRirLabel: '2–3 RIR',
      allowFailure: false,
      weeklyPostCardioTargetMin: 150,
      treadmillSpeedRangeKmh: [4.0, 5.0] as [number, number],
      treadmillInclineRangePct: [2, 5] as [number, number],
      guidanceNotes:
        'Rule-based progression: add reps toward upper target before confirming smallest load step.',
    })),
    templates: updatedTemplates,
  };
}
