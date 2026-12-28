import type {
  Equipment,
  Exercise,
  ExercisePreference,
  ExerciseSession,
  GymCrowdingObservation,
  MuscleGroup,
  SetLog,
} from '../types/fitness';
import { isExerciseEquipmentAvailable } from './replacementEngine';

export type AdaptationGoal =
  | 'less_time'
  | 'gym_crowded'
  | 'feel_tired'
  | 'easier_exercises'
  | 'different_exercises'
  | 'machine_unavailable'
  | 'missed_previous'
  | 'muscle_focus';

export interface AdaptationProposal {
  goal: AdaptationGoal;
  title: string;
  rationale: string;
  originalExerciseNames: string[];
  proposedExercises: ExerciseSession[];
  musclesAffected: MuscleGroup[];
  originalEstimatedMin: number;
  proposedEstimatedMin: number;
  volumeDeltaSets: number;
  recoveryNote: string;
}

export function generateLiveAdaptation(params: {
  goal: AdaptationGoal;
  customMinutes?: number;
  focusMuscle?: MuscleGroup;
  currentExercises: ExerciseSession[];
  completedSetLogs: SetLog[];
  allExercises: Exercise[];
  equipmentList: Equipment[];
  preferences: ExercisePreference[];
}): AdaptationProposal {
  const {
    goal,
    customMinutes,
    focusMuscle,
    currentExercises,
    completedSetLogs,
    allExercises,
    equipmentList,
    preferences,
  } = params;

  const exMap = new Map(allExercises.map((e) => [e.id, e]));
  const eqMap = new Map(equipmentList.map((e) => [e.id, e]));
  const prefMap = new Map(preferences.map((p) => [p.exerciseId, p]));
  const completedByEs = new Set(
    completedSetLogs.filter((s) => s.completed).map((s) => s.exerciseSessionId)
  );

  const active = currentExercises.filter((e) => !e.skipped);
  const originalSets = active.reduce((acc, e) => acc + e.targetSets, 0);
  const originalMin = Math.round(originalSets * 2.7 + 10);

  // Preserve exercises that already have completed sets
  let proposed = currentExercises.map((e) => ({ ...e }));

  if (goal === 'less_time') {
    const mins = customMinutes ?? 30;
    const maxExercises = mins <= 22 ? 2 : mins <= 35 ? 3 : 4;
    let kept = 0;
    proposed = proposed.map((es) => {
      if (completedByEs.has(es.id)) {
        kept++;
        return es;
      }
      if (kept < maxExercises) {
        kept++;
        return { ...es, targetSets: mins <= 25 ? Math.min(2, es.targetSets) : es.targetSets };
      }
      return { ...es, skipped: true };
    });
  } else if (goal === 'feel_tired' || goal === 'easier_exercises') {
    proposed = proposed.map((es) => {
      if (completedByEs.has(es.id)) return es;
      return {
        ...es,
        targetSets: Math.max(2, es.targetSets - 1),
        restSecOverride: Math.max(90, (exMap.get(es.exerciseId)?.defaultRestSec ?? 90) + 15),
      };
    });
  } else if (goal === 'gym_crowded' || goal === 'machine_unavailable') {
    // Prefer dumbbell/bodyweight alternatives for remaining machine exercises
    const usedIds = new Set(proposed.map((p) => p.exerciseId));
    proposed = proposed.map((es) => {
      if (completedByEs.has(es.id)) return es;
      const orig = exMap.get(es.exerciseId);
      if (!orig) return es;
      const needsSwap =
        !isExerciseEquipmentAvailable(orig, eqMap) ||
        (goal === 'gym_crowded' && orig.equipmentCategory === 'machine');
      if (!needsSwap) return es;

      const alt = allExercises.find(
        (cand) =>
          cand.id !== orig.id &&
          !usedIds.has(cand.id) &&
          cand.movementPattern === orig.movementPattern &&
          isExerciseEquipmentAvailable(cand, eqMap) &&
          prefMap.get(cand.id)?.status !== 'avoid' &&
          (goal !== 'gym_crowded' || cand.equipmentCategory === 'dumbbell' || cand.equipmentCategory === 'bodyweight')
      );
      if (!alt) return es;
      usedIds.add(alt.id);
      return {
        ...es,
        exerciseId: alt.id,
        exerciseNameSnapshot: alt.name,
        weightMethod: alt.weightMethod,
        replacedFromExerciseId: orig.id,
      };
    });
  } else if (goal === 'different_exercises') {
    const usedIds = new Set(proposed.map((p) => p.exerciseId));
    proposed = proposed.map((es) => {
      if (completedByEs.has(es.id)) return es;
      const orig = exMap.get(es.exerciseId);
      if (!orig) return es;
      const alt = allExercises.find(
        (cand) =>
          cand.id !== orig.id &&
          !usedIds.has(cand.id) &&
          cand.movementPattern === orig.movementPattern &&
          isExerciseEquipmentAvailable(cand, eqMap) &&
          prefMap.get(cand.id)?.status !== 'avoid'
      );
      if (!alt) return es;
      usedIds.add(alt.id);
      return {
        ...es,
        exerciseId: alt.id,
        exerciseNameSnapshot: alt.name,
        weightMethod: alt.weightMethod,
        replacedFromExerciseId: orig.id,
      };
    });
  } else if (goal === 'muscle_focus' && focusMuscle) {
    proposed.sort((a, b) => {
      const aMatch = exMap.get(a.exerciseId)?.primaryMuscle === focusMuscle ? 0 : 1;
      const bMatch = exMap.get(b.exerciseId)?.primaryMuscle === focusMuscle ? 0 : 1;
      return aMatch - bMatch;
    });
    proposed = proposed.map((es, i) => ({ ...es, order: i + 1 }));
  }

  const proposedActive = proposed.filter((e) => !e.skipped);
  const proposedSets = proposedActive.reduce((acc, e) => acc + e.targetSets, 0);
  const proposedMin = Math.round(proposedSets * 2.7 + 8);

  const muscles = Array.from(
    new Set(
      proposedActive
        .map((e) => exMap.get(e.exerciseId)?.primaryMuscle)
        .filter((m): m is MuscleGroup => Boolean(m))
    )
  );

  const rationaleMap: Record<AdaptationGoal, string> = {
    less_time: `Prioritises completed and primary compound exercises to fit ~${customMinutes ?? 30} minutes safely.`,
    gym_crowded: 'Swaps remaining crowded machine/cable stations to confirmed dumbbell or bodyweight equivalents.',
    feel_tired: 'Reduces remaining working sets by 1 and adds +15s rest while keeping movement patterns intact.',
    easier_exercises: 'Lowers working-set demand to support form quality and recovery.',
    different_exercises: 'Introduces equivalent movement-pattern variations without losing target muscle coverage.',
    machine_unavailable: 'Replaces exercises requiring unavailable equipment with confirmed alternatives.',
    missed_previous: 'Keeps today’s scheduled volume balanced without doubling sets from a missed day.',
    muscle_focus: `Moves ${focusMuscle ?? 'target'} exercises earlier in the session while energy is highest.`,
  };

  return {
    goal,
    title: `Adapt: ${goal.replace(/_/g, ' ')}`,
    rationale: rationaleMap[goal],
    originalExerciseNames: active.map((e) => e.exerciseNameSnapshot),
    proposedExercises: proposed,
    musclesAffected: muscles,
    originalEstimatedMin: originalMin,
    proposedEstimatedMin: proposedMin,
    volumeDeltaSets: proposedSets - originalSets,
    recoveryNote: 'Completed sets are preserved untouched. Undo remains available.',
  };
}

export interface RotationSuggestion {
  exerciseId: string;
  exerciseName: string;
  suggestedReplacementId: string;
  suggestedReplacementName: string;
  reason: string;
}

export function analyzeSmartRotations(params: {
  exercises: Exercise[];
  exerciseSessions: ExerciseSession[];
  preferences: ExercisePreference[];
  equipmentList: Equipment[];
}): RotationSuggestion[] {
  const { exercises, exerciseSessions, preferences, equipmentList } = params;
  const exMap = new Map(exercises.map((e) => [e.id, e]));
  const eqMap = new Map(equipmentList.map((e) => [e.id, e]));
  const prefMap = new Map(preferences.map((p) => [p.exerciseId, p]));

  const skipCounts = new Map<string, number>();
  for (const es of exerciseSessions) {
    if (es.skipped) {
      skipCounts.set(es.exerciseId, (skipCounts.get(es.exerciseId) ?? 0) + 1);
    }
  }

  const suggestions: RotationSuggestion[] = [];
  for (const [exId, skips] of skipCounts.entries()) {
    const pref = prefMap.get(exId);
    if (pref?.locked) continue;
    if (skips < 2 && pref?.status !== 'dislike') continue;

    const orig = exMap.get(exId);
    if (!orig) continue;
    const alt = exercises.find(
      (c) =>
        c.id !== orig.id &&
        c.movementPattern === orig.movementPattern &&
        isExerciseEquipmentAvailable(c, eqMap) &&
        prefMap.get(c.id)?.status !== 'avoid'
    );
    if (!alt) continue;

    suggestions.push({
      exerciseId: orig.id,
      exerciseName: orig.name,
      suggestedReplacementId: alt.id,
      suggestedReplacementName: alt.name,
      reason:
        skips >= 2
          ? `Skipped ${skips} times in recent sessions; rotating to ${alt.name} may improve consistency.`
          : `Marked Dislike; ${alt.name} trains the same ${orig.movementPattern?.replace(/_/g, ' ')} pattern.`,
    });
  }

  return suggestions;
}

export function analyzeCrowdingPatterns(
  observations: GymCrowdingObservation[],
  equipmentList: Equipment[]
): string[] {
  if (observations.length < 3) return [];
  const eqMap = new Map(equipmentList.map((e) => [e.id, e.name]));
  const insights: string[] = [];

  const eqFreq = new Map<string, number>();
  const highCrowdDays = new Map<number, number>();
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  for (const obs of observations) {
    if (obs.crowdLevel >= 4) {
      highCrowdDays.set(obs.dayOfWeek, (highCrowdDays.get(obs.dayOfWeek) ?? 0) + 1);
    }
    for (const eqId of obs.occupiedEquipmentIds) {
      eqFreq.set(eqId, (eqFreq.get(eqId) ?? 0) + 1);
    }
  }

  const topEq = [...eqFreq.entries()].sort((a, b) => b[1] - a[1])[0];
  if (topEq && topEq[1] >= 2) {
    insights.push(
      `${eqMap.get(topEq[0]) ?? topEq[0]} was reported occupied in ${topEq[1]} of ${observations.length} logged visits.`
    );
  }

  const topDay = [...highCrowdDays.entries()].sort((a, b) => b[1] - a[1])[0];
  if (topDay && topDay[1] >= 2) {
    insights.push(
      `${dayNames[topDay[0]]} evenings frequently had high crowd levels (${topDay[1]} observations).`
    );
  }

  const avgWait =
    observations.reduce((acc, o) => acc + o.waitMinutes, 0) / observations.length;
  if (avgWait >= 5) {
    insights.push(
      `Average reported machine wait time is ${avgWait.toFixed(0)} minutes (n=${observations.length}); consider dumbbell alternatives during peak hours.`
    );
  }

  if (observations.length < 6 && insights.length > 0) {
    insights.push(
      `Sample size: ${observations.length} visits logged — treat patterns as preliminary until 6+ observations are recorded.`
    );
  }

  return insights;
}
