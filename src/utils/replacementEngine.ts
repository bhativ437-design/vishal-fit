import type {
  Equipment,
  Exercise,
  ExerciseAlternative,
  ExercisePreference,
  ReplacementReason,
  SetLog,
} from '../types/fitness';

export interface ReplacementCandidate {
  exercise: Exercise;
  score: number;
  recommendedSets: number;
  recommendedRepsMin: number;
  recommendedRepsMax: number;
  conservativeStartWeightKg: number | null;
  restSec: number;
  reasonForRecommendation: string;
  differencesFromOriginal: string;
  isPreferredAlternative: boolean;
}

export interface ReplacementInput {
  originalExercise: Exercise;
  reason: ReplacementReason;
  customReason?: string;
  currentSessionExerciseIds: string[];
  allExercises: Exercise[];
  equipmentList: Equipment[];
  preferences: ExercisePreference[];
  alternatives: ExerciseAlternative[];
  historicalSets: SetLog[];
  originalTargetSets: number;
  originalTargetRepsMin: number;
  originalTargetRepsMax: number;
  experienceLevel?: 'complete_beginner' | 'beginner' | 'intermediate' | 'advanced';
  recoveryStatus?: 'good' | 'moderate' | 'poor';
  remainingMinutes?: number;
}

export function isExerciseEquipmentAvailable(
  exercise: Exercise,
  equipmentMap: Map<string, Equipment>
): boolean {
  return exercise.requiredEquipmentIds.every(
    (id) => equipmentMap.get(id)?.status === 'confirmed'
  );
}

function getConservativeDefaultWeight(ex: Exercise): number | null {
  switch (ex.weightMethod) {
    case 'dumbbell_per_hand':
      return ex.primaryMuscle === 'Shoulders' || ex.primaryMuscle === 'Biceps' ? 5 : 7.5;
    case 'machine_stack':
      return ex.primaryMuscle === 'Back' ? 25 : 15;
    case 'plate_added':
      return 0;
    case 'barbell_total':
      return 10;
    case 'assistance_weight':
      return 35;
    case 'bodyweight':
    case 'timed':
      return 0;
  }
}

export function rankReplacementCandidates(
  input: ReplacementInput
): {
  painGuidance: string | null;
  candidates: ReplacementCandidate[];
} {
  const equipmentMap = new Map(input.equipmentList.map((e) => [e.id, e]));
  const prefMap = new Map(input.preferences.map((p) => [p.exerciseId, p]));
  const mappedAltMap = new Map(
    input.alternatives
      .filter((a) => a.exerciseId === input.originalExercise.id)
      .map((a) => [a.alternativeExerciseId, a.reason])
  );
  const sessionSet = new Set(input.currentSessionExerciseIds);

  const painGuidance =
    input.reason === 'Uncomfortable movement'
      ? 'If you feel sharp joint pain, pinching, or dizziness, stop this movement pattern and rest or consult a qualified clinician. Only continue with a pain-free range of motion.'
      : null;

  const candidates: ReplacementCandidate[] = [];

  for (const ex of input.allExercises) {
    if (ex.id === input.originalExercise.id) continue;
    if (!isExerciseEquipmentAvailable(ex, equipmentMap)) continue;

    const pref = prefMap.get(ex.id);
    if (pref?.status === 'avoid' || pref?.status === 'temp_unavailable') continue;

    const samePattern =
      ex.movementPattern != null &&
      ex.movementPattern === input.originalExercise.movementPattern;
    const samePrimary = ex.primaryMuscle === input.originalExercise.primaryMuscle;
    if (!samePattern && !samePrimary) continue;

    let score = 0;
    const reasons: string[] = [];

    if (samePattern) {
      score += 50;
      reasons.push(`Equivalent ${ex.movementPattern?.replace(/_/g, ' ')} pattern`);
    }
    if (samePrimary) {
      score += 30;
      reasons.push(`Targets ${ex.primaryMuscle}`);
    }
    if (mappedAltMap.has(ex.id)) {
      score += 20;
      reasons.push(mappedAltMap.get(ex.id)!);
    }

    if (sessionSet.has(ex.id)) {
      score -= 45;
    }

    if (pref?.status === 'favourite') {
      score += 25;
      reasons.push('Marked as Favourite');
    } else if (pref?.status === 'enjoy') {
      score += 12;
    } else if (pref?.status === 'dislike') {
      score -= 20;
    }

    if (input.reason === 'Prefer a machine' && ex.equipmentCategory === 'machine') {
      score += 25;
      reasons.push('Matches machine preference');
    }
    if (input.reason === 'Prefer dumbbells' && ex.equipmentCategory === 'dumbbell') {
      score += 25;
      reasons.push('Matches dumbbell preference');
    }
    if (input.reason === 'Prefer cables' && ex.equipmentCategory === 'cable') {
      score += 25;
      reasons.push('Matches cable preference');
    }
    if (input.reason === 'Prefer a barbell' && ex.equipmentCategory === 'barbell') {
      score += 25;
      reasons.push('Matches barbell preference');
    }
    if (
      (input.reason === 'Exercise too complicated' || input.reason === 'Exercise too difficult') &&
      (ex.complexity ?? 1) <= 1
    ) {
      score += 20;
      reasons.push('Simple beginner-friendly setup');
    }

    if (
      (input.experienceLevel === 'complete_beginner' || input.experienceLevel === 'beginner') &&
      (ex.complexity ?? 1) <= 1
    ) {
      score += 10;
      reasons.push('Matches beginner-friendly complexity');
    }

    if (input.recoveryStatus === 'poor' && (ex.complexity ?? 1) <= 1) {
      score += 12;
      reasons.push('Controlled stability for lower recovery day');
    }

    if (input.remainingMinutes !== undefined && input.remainingMinutes <= 25 && ex.defaultRestSec <= 60) {
      score += 10;
      reasons.push('Shorter rest fits remaining time');
    }

    const candidateHistory = input.historicalSets
      .filter((s) => s.exerciseId === ex.id && s.completed)
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
    const conservativeStartWeightKg =
      candidateHistory[0]?.weightKg ?? getConservativeDefaultWeight(ex);

    const diffParts: string[] = [];
    if (ex.equipmentCategory !== input.originalExercise.equipmentCategory) {
      diffParts.push(
        `Uses ${ex.equipmentCategory ?? 'different'} instead of ${input.originalExercise.equipmentCategory ?? 'original'}`
      );
    }
    if (ex.weightMethod !== input.originalExercise.weightMethod) {
      diffParts.push(`Load measured as ${ex.weightMethod.replace(/_/g, ' ')}`);
    }
    if (diffParts.length === 0) {
      diffParts.push('Similar setup and load measurement');
    }

    candidates.push({
      exercise: ex,
      score,
      recommendedSets: input.originalTargetSets,
      recommendedRepsMin: input.originalTargetRepsMin,
      recommendedRepsMax: input.originalTargetRepsMax,
      conservativeStartWeightKg,
      restSec: ex.defaultRestSec,
      reasonForRecommendation: reasons.slice(0, 2).join(' • ') || `Trains ${ex.primaryMuscle}`,
      differencesFromOriginal: diffParts.join(' • '),
      isPreferredAlternative: mappedAltMap.has(ex.id) || pref?.status === 'favourite',
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  return {
    painGuidance,
    candidates: candidates.slice(0, 8),
  };
}
