import type {
  Equipment,
  Exercise,
  ExercisePreference,
  ExerciseSession,
  SetLog,
} from '../types/fitness';
import { isExerciseEquipmentAvailable } from './replacementEngine';

export interface GymNavigatorPlan {
  proposedExercises: ExerciseSession[];
  reorderedCount: number;
  swappedCount: number;
  summary: string;
}

/**
 * Reorders remaining exercises around occupied equipment first;
 * swaps to confirmed free-equipment alternatives only if needed.
 * Preserves completed sets intact.
 */
export function buildGymNavigatorPlan(params: {
  occupiedEquipmentIds: string[];
  currentExercises: ExerciseSession[];
  completedSetLogs: SetLog[];
  allExercises: Exercise[];
  equipmentList: Equipment[];
  preferences: ExercisePreference[];
}): GymNavigatorPlan {
  const occupiedSet = new Set(params.occupiedEquipmentIds);
  const exMap = new Map(params.allExercises.map((e) => [e.id, e]));
  const effectiveEquipment = params.equipmentList.map((eq) =>
    occupiedSet.has(eq.id) ? { ...eq, status: 'temporarily_occupied' as const } : eq
  );
  const eqMap = new Map(effectiveEquipment.map((e) => [e.id, e]));
  const prefMap = new Map(params.preferences.map((p) => [p.exerciseId, p]));
  const completedEsIds = new Set(
    params.completedSetLogs.filter((s) => s.completed).map((s) => s.exerciseSessionId)
  );

  const completed: ExerciseSession[] = [];
  const freeRemaining: ExerciseSession[] = [];
  const blockedRemaining: ExerciseSession[] = [];

  for (const es of params.currentExercises) {
    if (completedEsIds.has(es.id) || es.skipped) {
      completed.push({ ...es });
      continue;
    }
    const ex = exMap.get(es.exerciseId);
    const isBlocked =
      ex != null && ex.requiredEquipmentIds.some((id) => occupiedSet.has(id));
    if (isBlocked) {
      blockedRemaining.push({ ...es });
    } else {
      freeRemaining.push({ ...es });
    }
  }

  let swappedCount = 0;
  const usedIds = new Set(params.currentExercises.map((e) => e.exerciseId));
  const resolvedBlocked = blockedRemaining.map((es) => {
    const orig = exMap.get(es.exerciseId);
    if (!orig) return es;
    const alt = params.allExercises.find(
      (c) =>
        c.id !== orig.id &&
        !usedIds.has(c.id) &&
        c.movementPattern === orig.movementPattern &&
        isExerciseEquipmentAvailable(c, eqMap) &&
        prefMap.get(c.id)?.status !== 'avoid'
    );
    if (!alt) return es;
    usedIds.add(alt.id);
    swappedCount++;
    return {
      ...es,
      exerciseId: alt.id,
      exerciseNameSnapshot: alt.name,
      weightMethod: alt.weightMethod,
      replacedFromExerciseId: orig.id,
    };
  });

  const combined = [...completed, ...freeRemaining, ...resolvedBlocked].map(
    (es, idx) => ({ ...es, order: idx + 1 })
  );

  return {
    proposedExercises: combined,
    reorderedCount: freeRemaining.length > 0 && blockedRemaining.length > 0 ? freeRemaining.length : 0,
    swappedCount,
    summary: `Moved ${freeRemaining.length} free-equipment exercises first and prepared ${swappedCount} confirmed-equipment swaps for occupied gear.`,
  };
}
