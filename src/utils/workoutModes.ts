import type {
  CardioPlan,
  ProgrammeWeek,
  TemplateExerciseTarget,
  WorkoutMode,
  WorkoutTemplate,
} from '../types/fitness';

export interface ComputedWorkoutPlan {
  mode: WorkoutMode;
  exercises: TemplateExerciseTarget[];
  cardio: CardioPlan;
  estimatedDurationMin: number;
  modeNote: string;
}

export const WORKOUT_MODE_META: Record<
  WorkoutMode,
  { label: string; targetLabel: string; description: string }
> = {
  full: {
    label: 'Full Workout',
    targetLabel: '60–75 min',
    description: 'Complete strength sequence plus full pre- and post-workout cardio.',
  },
  compact: {
    label: 'Compact',
    targetLabel: '45–60 min',
    description: 'Primary exercises preserved; accessory & post-cardio trimmed slightly.',
  },
  express: {
    label: 'Express',
    targetLabel: '~30 min',
    description: 'First 3 key compound/priority exercises + 5 min cycling warm-up.',
  },
  minimum: {
    label: 'Minimum',
    targetLabel: '~20 min',
    description: 'Short warm-up + top 2 essential lifts to keep your streak alive.',
  },
};

export function buildWorkoutPlanForMode(
  template: WorkoutTemplate,
  week: ProgrammeWeek | undefined,
  mode: WorkoutMode
): ComputedWorkoutPlan {
  const applyWeekSetOverride = (ex: TemplateExerciseTarget): TemplateExerciseTarget => {
    if (week?.workingSetOverride != null && !ex.preserveWeek1Sets) {
      return { ...ex, targetSets: week.workingSetOverride };
    }
    return { ...ex };
  };

  const sorted = [...template.exercises]
    .sort((a, b) => a.order - b.order)
    .map(applyWeekSetOverride);

  if (mode === 'full') {
    const cardio = { ...template.cardio };
    const totalSets = sorted.reduce((acc, e) => acc + e.targetSets, 0);
    const est = Math.round(
      cardio.preWeightsCyclingMin +
        totalSets * 2.5 +
        cardio.postWeightsCyclingMin +
        cardio.postWeightsTreadmillMin
    );
    return {
      mode,
      exercises: sorted,
      cardio,
      estimatedDurationMin: est,
      modeNote: WORKOUT_MODE_META.full.description,
    };
  }

  if (mode === 'compact') {
    const exercises = sorted.slice(0, Math.min(5, sorted.length));
    const cardio: CardioPlan = {
      preWeightsCyclingMin: template.cardio.preWeightsCyclingMin,
      postWeightsCyclingMin: Math.min(10, template.cardio.postWeightsCyclingMin),
      postWeightsTreadmillMin: Math.min(5, template.cardio.postWeightsTreadmillMin),
    };
    const totalSets = exercises.reduce((acc, e) => acc + e.targetSets, 0);
    return {
      mode,
      exercises,
      cardio,
      estimatedDurationMin: Math.round(
        cardio.preWeightsCyclingMin +
          totalSets * 2.5 +
          cardio.postWeightsCyclingMin +
          cardio.postWeightsTreadmillMin
      ),
      modeNote: WORKOUT_MODE_META.compact.description,
    };
  }

  if (mode === 'express') {
    const exercises = sorted.slice(0, Math.min(3, sorted.length));
    const cardio: CardioPlan = {
      preWeightsCyclingMin: 5,
      postWeightsCyclingMin: 0,
      postWeightsTreadmillMin: 0,
    };
    const totalSets = exercises.reduce((acc, e) => acc + e.targetSets, 0);
    return {
      mode,
      exercises,
      cardio,
      estimatedDurationMin: Math.max(25, Math.round(5 + totalSets * 2.7)),
      modeNote: WORKOUT_MODE_META.express.description,
    };
  }

  const exercises = sorted.slice(0, Math.min(2, sorted.length)).map((e) => ({
    ...e,
    targetSets: Math.min(2, e.targetSets),
  }));
  const cardio: CardioPlan = {
    preWeightsCyclingMin: 3,
    postWeightsCyclingMin: 0,
    postWeightsTreadmillMin: 0,
  };
  return {
    mode: 'minimum',
    exercises,
    cardio,
    estimatedDurationMin: 20,
    modeNote: WORKOUT_MODE_META.minimum.description,
  };
}
