import type {
  Exercise,
  ExerciseSession,
  MuscleGroup,
  SetLog,
  WeightMethod,
} from '../types/fitness';

export interface WarmupSuggestion {
  sets: Array<{ weightKg: number; reps: number; note: string }>;
  rationale: string;
}

export function suggestWarmupSets(params: {
  workingWeightKg: number;
  weightMethod: WeightMethod;
  muscleAlreadyTrained: boolean;
  complexity: 1 | 2 | 3;
}): WarmupSuggestion {
  const { workingWeightKg, weightMethod, muscleAlreadyTrained } = params;
  if (
    muscleAlreadyTrained ||
    workingWeightKg <= 5 ||
    weightMethod === 'timed' ||
    weightMethod === 'bodyweight' ||
    weightMethod === 'assistance_weight'
  ) {
    return {
      sets: [],
      rationale: muscleAlreadyTrained
        ? 'Target muscle is already warm from earlier exercises.'
        : 'Starting load is light enough that a dedicated warm-up set is optional.',
    };
  }

  const light = Math.max(2.5, Math.round((workingWeightKg * 0.5) / 2.5) * 2.5);
  return {
    sets: [
      {
        weightKg: light,
        reps: 8,
        note: 'Controlled tempo to groove range of motion without fatigue',
      },
    ],
    rationale: 'One light non-fatiguing prep set (~50% working weight) before working sets.',
  };
}

export interface PlateauStatus {
  isPlateau: boolean;
  sessionsEvaluated: number;
  message: string;
  suggestions: string[];
}

/**
 * Evaluates >= 3 comparable completed sessions for the same exercise.
 * Never declares a plateau from 1 session.
 */
export function detectPlateau(
  exerciseId: string,
  allCompletedSets: SetLog[]
): PlateauStatus {
  const matching = allCompletedSets
    .filter((s) => s.exerciseId === exerciseId && s.completed && s.setType !== 'warmup')
    .sort((a, b) => a.completedAt.localeCompare(b.completedAt));

  const bySession = new Map<string, SetLog[]>();
  for (const s of matching) {
    const arr = bySession.get(s.workoutSessionId) ?? [];
    arr.push(s);
    bySession.set(s.workoutSessionId, arr);
  }

  const sessionIds = [...bySession.keys()];
  if (sessionIds.length < 3) {
    return {
      isPlateau: false,
      sessionsEvaluated: sessionIds.length,
      message: `Need at least 3 comparable sessions (${sessionIds.length}/3 logged) before evaluating a plateau.`,
      suggestions: [],
    };
  }

  const recent3 = sessionIds.slice(-3).map((id) => {
    const sets = bySession.get(id)!;
    const maxW = Math.max(...sets.map((s) => s.weightKg));
    const totalReps = sets.reduce((a, s) => a + s.reps, 0);
    return { maxW, totalReps };
  });

  const noWeightGain = recent3[2]!.maxW <= recent3[0]!.maxW;
  const noRepGain = recent3[2]!.totalReps <= recent3[0]!.totalReps;

  if (noWeightGain && noRepGain) {
    return {
      isPlateau: true,
      sessionsEvaluated: 3,
      message: 'Weight and total reps have remained flat across the last 3 comparable sessions.',
      suggestions: [
        'Review repetition tempo and form control before adding load.',
        'Ensure 90–120s rest between compound sets.',
        'Consider a temporary lighter session or a movement-pattern alternative if motivation is low.',
      ],
    };
  }

  return {
    isPlateau: false,
    sessionsEvaluated: sessionIds.length,
    message: 'Trending upward across recent comparable sessions.',
    suggestions: [],
  };
}

export interface MuscleCoverage {
  muscle: MuscleGroup;
  directSets: number;
  indirectSets: number;
}

/**
 * Computes direct working sets and indirect (0.5x secondary) exposure.
 * Note: Coverage != physiological strength/weakness.
 */
export function computeMuscleBalance(
  exerciseSessions: ExerciseSession[],
  setLogs: SetLog[],
  exercises: Exercise[]
): MuscleCoverage[] {
  const exMap = new Map(exercises.map((e) => [e.id, e]));
  const direct = new Map<MuscleGroup, number>();
  const indirect = new Map<MuscleGroup, number>();

  const completedCounts = new Map<string, number>();
  for (const s of setLogs) {
    if (!s.completed || s.setType === 'warmup') continue;
    completedCounts.set(s.exerciseSessionId, (completedCounts.get(s.exerciseSessionId) ?? 0) + 1);
  }

  for (const es of exerciseSessions) {
    if (es.skipped) continue;
    const count = completedCounts.get(es.id) ?? 0;
    if (count === 0) continue;
    const ex = exMap.get(es.exerciseId);
    if (!ex) continue;

    direct.set(ex.primaryMuscle, (direct.get(ex.primaryMuscle) ?? 0) + count);
    for (const sec of ex.secondaryMuscles) {
      indirect.set(sec, (indirect.get(sec) ?? 0) + count);
    }
  }

  const muscles: MuscleGroup[] = [
    'Chest',
    'Back',
    'Shoulders',
    'Biceps',
    'Triceps',
    'Quadriceps',
    'Hamstrings',
    'Glutes',
    'Calves',
    'Core',
  ];

  return muscles.map((m) => ({
    muscle: m,
    directSets: direct.get(m) ?? 0,
    indirectSets: indirect.get(m) ?? 0,
  }));
}

export interface DeloadRecommendation {
  recommended: boolean;
  level: 'none' | 'light_session' | 'conservative_deload';
  rationale: string;
}

export function suggestConservativeDeload(params: {
  recentReadiness?: number; // 1..5
  recentSoreness?: number; // 1..5 (5 = very sore)
  sleepHours?: number;
  plateauCount: number;
}): DeloadRecommendation {
  const lowReadiness = params.recentReadiness !== undefined && params.recentReadiness <= 2;
  const highSoreness = params.recentSoreness !== undefined && params.recentSoreness >= 4;
  const lowSleep = params.sleepHours !== undefined && params.sleepHours < 6;

  if ((lowReadiness && highSoreness) || (lowReadiness && lowSleep)) {
    return {
      recommended: true,
      level: 'light_session',
      rationale:
        'Self-reported low readiness combined with soreness/short sleep. Consider Compact/Minimum mode or a recovery walk today (non-clinical decision aid).',
    };
  }

  if (params.plateauCount >= 2 && (highSoreness || lowReadiness)) {
    return {
      recommended: true,
      level: 'conservative_deload',
      rationale:
        'Multiple flat comparable sessions alongside elevated fatigue. Consider reducing working sets by 1 set or keeping 3–4 RIR this week.',
    };
  }

  return {
    recommended: false,
    level: 'none',
    rationale: 'Recovery signals and progression look steady; continue planned working sets.',
  };
}
