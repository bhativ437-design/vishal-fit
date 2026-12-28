import React, { useMemo, useState } from 'react';
import { Check, Compass, X } from 'lucide-react';
import type {
  Equipment,
  Exercise,
  ExercisePreference,
  ExerciseSession,
  SetLog,
} from '../../types/fitness';
import { buildGymNavigatorPlan, type GymNavigatorPlan } from '../../utils/gymNavigator';

interface Props {
  currentExercises: ExerciseSession[];
  completedSetLogs: SetLog[];
  allExercises: Exercise[];
  equipmentList: Equipment[];
  preferences: ExercisePreference[];
  onApply: (plan: GymNavigatorPlan, occupiedIds: string[]) => Promise<void>;
  onCancel: () => void;
}

export const GymNavigatorModal: React.FC<Props> = ({
  currentExercises,
  completedSetLogs,
  allExercises,
  equipmentList,
  preferences,
  onApply,
  onCancel,
}) => {
  const [occupiedIds, setOccupiedIds] = useState<string[]>(
    equipmentList
      .filter((e) => e.status === 'temporarily_occupied')
      .map((e) => e.id)
  );

  const plan = useMemo(
    () =>
      buildGymNavigatorPlan({
        occupiedEquipmentIds: occupiedIds,
        currentExercises,
        completedSetLogs,
        allExercises,
        equipmentList,
        preferences,
      }),
    [occupiedIds, currentExercises, completedSetLogs, allExercises, equipmentList, preferences]
  );

  const confirmedEquipment = equipmentList.filter((e) => e.status === 'confirmed' || e.status === 'temporarily_occupied');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Gym Navigator"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-5 pb-safe space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-lg font-bold">Gym Navigator</h2>
              <p className="text-xs text-[var(--vf-text-muted)]">
                Mark occupied equipment to reorder or swap remaining exercises.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close Gym Navigator"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--vf-border)] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
          {confirmedEquipment.map((eq) => {
            const occ = occupiedIds.includes(eq.id);
            return (
              <button
                key={eq.id}
                type="button"
                onClick={() =>
                  setOccupiedIds((prev) =>
                    prev.includes(eq.id) ? prev.filter((id) => id !== eq.id) : [...prev, eq.id]
                  )
                }
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                  occ
                    ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                    : 'border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]'
                }`}
              >
                {eq.name}
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 space-y-1.5 text-xs">
          <p className="font-bold text-emerald-400">Proposed Sequence</p>
          <p className="text-[var(--vf-text-muted)]">{plan.summary}</p>
          {plan.proposedExercises
            .filter((e) => !e.skipped)
            .map((e, i) => (
              <p key={e.id}>
                {i + 1}. {e.exerciseNameSnapshot}
              </p>
            ))}
        </div>

        <button
          type="button"
          onClick={() => onApply(plan, occupiedIds)}
          className="w-full min-h-[48px] rounded-xl bg-emerald-500 text-black font-bold text-sm flex items-center justify-center gap-1.5"
        >
          <Check className="w-4 h-4" />
          <span>Apply Gym Navigator Sequence</span>
        </button>
      </div>
    </div>
  );
};
