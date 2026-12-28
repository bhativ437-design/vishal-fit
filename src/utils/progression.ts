import type {
  FormConfidence,
  SetLog,
  UserSettings,
  WeightMethod,
} from '../types/fitness';

export interface ProgressionInput {
  previousSets: SetLog[];
  targetRepsMin: number;
  targetRepsMax: number;
  targetDurationSec?: number;
  weightMethod: WeightMethod;
  formConfidence?: FormConfidence;
  reportedPain?: boolean;
  settings: Pick<
    UserSettings,
    'weightIncrementDumbbellKg' | 'weightIncrementBarbellKg' | 'weightIncrementMachineKg'
  >;
}

export interface ProgressionRecommendation {
  action: 'increase_weight' | 'maintain_build_reps' | 'reduce_weight' | 'hold_form' | 'stop_pain' | 'first_session';
  recommendedWeightKg: number | null;
  headline: string;
  rationale: string;
  requiresConfirmation: boolean;
}

export function getSmallestIncrement(
  method: WeightMethod,
  settings: ProgressionInput['settings']
): number {
  switch (method) {
    case 'dumbbell_per_hand':
      return settings.weightIncrementDumbbellKg;
    case 'barbell_total':
    case 'plate_added':
      return settings.weightIncrementBarbellKg;
    case 'machine_stack':
    case 'assistance_weight':
      return settings.weightIncrementMachineKg;
    case 'bodyweight':
    case 'timed':
      return 0;
  }
}

/**
 * Rule-based double-progression engine.
 * - Never auto-increases weight without user confirmation.
 * - Never rewards training through pain.
 * - Handles assistance_weight inversely (less assistance = harder).
 */
export function evaluateDoubleProgression(
  input: ProgressionInput
): ProgressionRecommendation {
  const completedSets = input.previousSets.filter((s) => s.completed);
  if (completedSets.length === 0) {
    return {
      action: 'first_session',
      recommendedWeightKg: null,
      headline: 'Establish baseline',
      rationale: 'Use conservative trial weight and focus on smooth form with 3–4 RIR.',
      requiresConfirmation: false,
    };
  }

  if (input.reportedPain) {
    return {
      action: 'stop_pain',
      recommendedWeightKg: null,
      headline: 'Pause or substitute',
      rationale: 'Pain was noted previously. Do not push through pain; reduce load or swap exercise.',
      requiresConfirmation: false,
    };
  }

  const lastWeight = completedSets[0]!.weightKg;

  if (input.weightMethod === 'timed') {
    const targetSec = input.targetDurationSec ?? 30;
    const allHitTarget = completedSets.every((s) => (s.durationSec ?? s.reps) >= targetSec);
    const avgRir =
      completedSets.reduce((acc, s) => acc + s.rir, 0) / completedSets.length;
    if (input.formConfidence === 'poor') {
      return {
        action: 'hold_form',
        recommendedWeightKg: lastWeight,
        headline: 'Refine posture first',
        rationale: 'Maintain current load and focus on braced core and upright posture.',
        requiresConfirmation: false,
      };
    }
    if (allHitTarget && avgRir >= 2) {
      const inc = input.settings.weightIncrementDumbbellKg;
      return {
        action: 'increase_weight',
        recommendedWeightKg: Number((lastWeight + inc).toFixed(2)),
        headline: `Optional +${inc} kg`,
        rationale: `All sets hit ${targetSec}s with ${avgRir.toFixed(1)} RIR. Confirm if you want to step up.`,
        requiresConfirmation: true,
      };
    }
    return {
      action: 'maintain_build_reps',
      recommendedWeightKg: lastWeight,
      headline: 'Hold weight & build time',
      rationale: `Keep ${lastWeight} kg until all sets reach ${targetSec}s cleanly.`,
      requiresConfirmation: false,
    };
  }

  if (input.formConfidence === 'poor' || input.formConfidence === 'unsure') {
    return {
      action: 'hold_form',
      recommendedWeightKg: lastWeight,
      headline: 'Hold weight & lock in form',
      rationale:
        input.formConfidence === 'poor'
          ? 'Form quality was rated poor last session. Maintain or slightly reduce weight until reps are controlled.'
          : 'Build form confidence at this weight before adding load.',
      requiresConfirmation: false,
    };
  }

  const anyBelowMin = completedSets.some((s) => s.reps < input.targetRepsMin);
  const inc = getSmallestIncrement(input.weightMethod, input.settings);

  if (anyBelowMin) {
    if (input.weightMethod === 'assistance_weight') {
      const moreAssistance = Number((lastWeight + inc).toFixed(2));
      return {
        action: 'reduce_weight',
        recommendedWeightKg: moreAssistance,
        headline: `Consider +${inc} kg assistance`,
        rationale: `Reps fell below ${input.targetRepsMin}. Adding assistance keeps you in the ${input.targetRepsMin}–${input.targetRepsMax} rep zone.`,
        requiresConfirmation: true,
      };
    }
    const reduced = Math.max(0, Number((lastWeight - inc).toFixed(2)));
    return {
      action: 'reduce_weight',
      recommendedWeightKg: reduced,
      headline: `Consider ${reduced} kg`,
      rationale: `At least one set was below ${input.targetRepsMin} reps. A small reduction helps keep clean form.`,
      requiresConfirmation: true,
    };
  }

  const allHitMax = completedSets.every((s) => s.reps >= input.targetRepsMax);
  const allGoodRir = completedSets.every((s) => s.rir >= 2);

  if (allHitMax && allGoodRir && inc > 0) {
    if (input.weightMethod === 'assistance_weight') {
      const lessAssistance = Math.max(0, Number((lastWeight - inc).toFixed(2)));
      return {
        action: 'increase_weight',
        recommendedWeightKg: lessAssistance,
        headline: `Optional -${inc} kg assistance`,
        rationale: `All sets reached ${input.targetRepsMax} reps with >= 2 RIR. Confirm to reduce assistance to ${lessAssistance} kg.`,
        requiresConfirmation: true,
      };
    }
    const nextWeight = Number((lastWeight + inc).toFixed(2));
    return {
      action: 'increase_weight',
      recommendedWeightKg: nextWeight,
      headline: `Ready for ${nextWeight} kg (+${inc} kg)`,
      rationale: `All sets hit ${input.targetRepsMax} reps with >= 2 RIR and solid form. Confirm to step up.`,
      requiresConfirmation: true,
    };
  }

  return {
    action: 'maintain_build_reps',
    recommendedWeightKg: lastWeight,
    headline: `Stay at ${lastWeight} kg`,
    rationale: `Keep ${lastWeight} kg and aim to add 1–2 reps per set toward ${input.targetRepsMax} reps.`,
    requiresConfirmation: false,
  };
}
