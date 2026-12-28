import React, { useMemo, useState } from 'react';
import { Check, Sliders, X } from 'lucide-react';
import type {
  Equipment,
  Exercise,
  ExercisePreference,
  ExerciseSession,
  MuscleGroup,
  SetLog,
} from '../../types/fitness';
import {
  type AdaptationGoal,
  type AdaptationProposal,
  generateLiveAdaptation,
} from '../../utils/adaptationEngine';

const GOALS: Array<{ key: AdaptationGoal; label: string }> = [
  { key: 'less_time', label: 'I have less time' },
  { key: 'gym_crowded', label: 'The gym is crowded' },
  { key: 'feel_tired', label: 'I feel tired' },
  { key: 'easier_exercises', label: 'I want easier exercises' },
  { key: 'different_exercises', label: 'I want different exercises' },
  { key: 'machine_unavailable', label: 'A machine is unavailable' },
  { key: 'missed_previous', label: 'I missed my previous workout' },
  { key: 'muscle_focus', label: 'Focus on a muscle group' },
];

interface Props {
  currentExercises: ExerciseSession[];
  completedSetLogs: SetLog[];
  allExercises: Exercise[];
  equipmentList: Equipment[];
  preferences: ExercisePreference[];
  onApply: (proposal: AdaptationProposal) => Promise<void>;
  onCancel: () => void;
}

export const AdaptWorkoutModal: React.FC<Props> = ({
  currentExercises,
  completedSetLogs,
  allExercises,
  equipmentList,
  preferences,
  onApply,
  onCancel,
}) => {
  const [goal, setGoal] = useState<AdaptationGoal>('less_time');
  const [customMinutes, setCustomMinutes] = useState('30');
  const [focusMuscle, setFocusMuscle] = useState<MuscleGroup>('Chest');

  const proposal = useMemo(
    () =>
      generateLiveAdaptation({
        goal,
        customMinutes: Number(customMinutes) || 30,
        focusMuscle,
        currentExercises,
        completedSetLogs,
        allExercises,
        equipmentList,
        preferences,
      }),
    [
      goal,
      customMinutes,
      focusMuscle,
      currentExercises,
      completedSetLogs,
      allExercises,
      equipmentList,
      preferences,
    ]
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Adapt Today's Workout"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-5 pb-safe space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-bold">Adapt Today&apos;s Workout</h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close adaptation modal"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--vf-border)] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {GOALS.map((g) => (
            <button
              key={g.key}
              type="button"
              onClick={() => setGoal(g.key)}
              className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold text-left ${
                goal === g.key
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                  : 'border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        {goal === 'less_time' && (
          <label className="block space-y-1">
            <span className="text-xs text-[var(--vf-text-muted)]">Available Time (minutes)</span>
            <input
              type="number"
              inputMode="numeric"
              min={15}
              max={90}
              value={customMinutes}
              onChange={(e) => setCustomMinutes(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 tabular-nums"
            />
          </label>
        )}

        {goal === 'muscle_focus' && (
          <label className="block space-y-1">
            <span className="text-xs text-[var(--vf-text-muted)]">Priority Muscle Group</span>
            <select
              value={focusMuscle}
              onChange={(e) => setFocusMuscle(e.target.value as MuscleGroup)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-xs"
            >
              {['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Quadriceps', 'Hamstrings', 'Glutes'].map(
                (m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                )
              )}
            </select>
          </label>
        )}

        {/* Confirmation Preview */}
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 space-y-2 text-xs">
          <p className="font-bold text-emerald-400">Proposed Session Preview</p>
          <p>{proposal.rationale}</p>
          <p className="text-[var(--vf-text-muted)]">
            Duration: {proposal.originalEstimatedMin}m → <strong>{proposal.proposedEstimatedMin}m</strong> • Set delta:{' '}
            <strong>{proposal.volumeDeltaSets >= 0 ? `+${proposal.volumeDeltaSets}` : proposal.volumeDeltaSets}</strong> • Muscles:{' '}
            {proposal.musclesAffected.join(', ')}
          </p>
          <div className="space-y-1 pt-1">
            {proposal.proposedExercises
              .filter((e) => !e.skipped)
              .map((e, idx) => (
                <p key={e.id} className="text-[11px]">
                  {idx + 1}. {e.exerciseNameSnapshot} ({e.targetSets} sets)
                </p>
              ))}
          </div>
          <p className="text-[11px] text-[var(--vf-text-muted)]">{proposal.recoveryNote}</p>
        </div>

        <button
          type="button"
          onClick={() => onApply(proposal)}
          className="w-full min-h-[48px] rounded-xl bg-emerald-500 text-black font-bold text-sm flex items-center justify-center gap-1.5"
        >
          <Check className="w-4 h-4" />
          <span>Confirm & Apply Adaptation</span>
        </button>
      </div>
    </div>
  );
};
