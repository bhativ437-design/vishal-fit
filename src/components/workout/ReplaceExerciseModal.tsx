import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Search, Sparkles, X } from 'lucide-react';
import type {
  Equipment,
  Exercise,
  ExerciseAlternative,
  ExercisePreference,
  ExerciseSession,
  ReplacementReason,
  ReplacementScope,
  SetLog,
} from '../../types/fitness';
import { rankReplacementCandidates } from '../../utils/replacementEngine';

const REASONS: ReplacementReason[] = [
  'Machine occupied',
  'Machine unavailable',
  "Don't like this exercise",
  'Prefer a machine',
  'Prefer dumbbells',
  'Prefer cables',
  'Prefer a barbell',
  'Exercise too complicated',
  'Exercise too difficult',
  'Want more variety',
  'Uncomfortable movement',
  'Other',
];

interface Props {
  exerciseSession: ExerciseSession;
  originalExercise: Exercise;
  currentSessionExerciseIds: string[];
  allExercises: Exercise[];
  equipmentList: Equipment[];
  preferences: ExercisePreference[];
  alternatives: ExerciseAlternative[];
  historicalSets: SetLog[];
  onConfirmReplace: (params: {
    replacement: Exercise;
    conservativeWeightKg: number | null;
    reason: ReplacementReason;
    customReason?: string;
    scope: ReplacementScope;
  }) => Promise<void>;
  onCancel: () => void;
}

export const ReplaceExerciseModal: React.FC<Props> = ({
  exerciseSession,
  originalExercise,
  currentSessionExerciseIds,
  allExercises,
  equipmentList,
  preferences,
  alternatives,
  historicalSets,
  onConfirmReplace,
  onCancel,
}) => {
  const [reason, setReason] = useState<ReplacementReason>('Machine occupied');
  const [customReason, setCustomReason] = useState('');
  const [scope, setScope] = useState<ReplacementScope>('today');
  const [search, setSearch] = useState('');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);

  const ranked = useMemo(
    () =>
      rankReplacementCandidates({
        originalExercise,
        reason,
        customReason,
        currentSessionExerciseIds,
        allExercises,
        equipmentList,
        preferences,
        alternatives,
        historicalSets,
        originalTargetSets: exerciseSession.targetSets,
        originalTargetRepsMin: exerciseSession.targetRepsMin,
        originalTargetRepsMax: exerciseSession.targetRepsMax,
      }),
    [
      originalExercise,
      reason,
      customReason,
      currentSessionExerciseIds,
      allExercises,
      equipmentList,
      preferences,
      alternatives,
      historicalSets,
      exerciseSession,
    ]
  );

  const manualMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    const eqMap = new Map(equipmentList.map((e) => [e.id, e]));
    return allExercises
      .filter(
        (e) =>
          e.id !== originalExercise.id &&
          e.requiredEquipmentIds.every((id) => eqMap.get(id)?.status === 'confirmed') &&
          (e.name.toLowerCase().includes(q) ||
            e.primaryMuscle.toLowerCase().includes(q) ||
            (e.alternativeNames ?? []).some((a) => a.toLowerCase().includes(q)))
      )
      .slice(0, 8);
  }, [search, allExercises, equipmentList, originalExercise.id]);

  const selectedCand =
    ranked.candidates.find((c) => c.exercise.id === selectedCandidateId) ??
    (manualMatches.find((m) => m.id === selectedCandidateId)
      ? {
          exercise: manualMatches.find((m) => m.id === selectedCandidateId)!,
          conservativeStartWeightKg: null,
          reasonForRecommendation: 'Manual library selection',
          differencesFromOriginal: 'Selected from searchable library',
        }
      : null);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Replace ${originalExercise.name}`}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-5 pb-safe space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              Interactive Replacement Engine
            </p>
            <h2 className="text-lg font-bold">Replace {originalExercise.name}</h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close replacement modal"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--vf-border)] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-xs text-[var(--vf-text-muted)]">Reason</span>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as ReplacementReason)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2 text-xs"
            >
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs text-[var(--vf-text-muted)]">Duration Scope</span>
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as ReplacementScope)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2 text-xs"
            >
              <option value="today">Today only</option>
              <option value="remainder">Remainder of programme</option>
              <option value="permanent">Permanent in template</option>
              <option value="preferred_alt">Save as preferred alt only</option>
            </select>
          </label>
        </div>

        {reason === 'Other' && (
          <input
            type="text"
            placeholder="Custom reason..."
            value={customReason}
            onChange={(e) => setCustomReason(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-sm"
          />
        )}

        {ranked.painGuidance && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-300 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{ranked.painGuidance}</span>
          </div>
        )}

        <div className="relative">
          <Search className="w-4 h-4 text-[var(--vf-text-muted)] absolute left-3 top-3.5" />
          <input
            type="text"
            placeholder="Search all confirmed-equipment exercises..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] pl-9 pr-3 text-sm"
          />
        </div>

        <div className="space-y-2 max-h-60 overflow-y-auto">
          {search.trim() ? (
            manualMatches.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => setSelectedCandidateId(ex.id)}
                className={`w-full text-left rounded-xl border p-3 transition ${
                  selectedCandidateId === ex.id
                    ? 'border-emerald-500 bg-emerald-500/15'
                    : 'border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]'
                }`}
              >
                <p className="text-sm font-bold">{ex.name}</p>
                <p className="text-xs text-[var(--vf-text-muted)]">
                  {ex.primaryMuscle} • {ex.equipmentCategory ?? 'equipment'}
                </p>
              </button>
            ))
          ) : (
            ranked.candidates.map((c) => (
              <button
                key={c.exercise.id}
                type="button"
                onClick={() => setSelectedCandidateId(c.exercise.id)}
                className={`w-full text-left rounded-xl border p-3 space-y-1 transition ${
                  selectedCandidateId === c.exercise.id
                    ? 'border-emerald-500 bg-emerald-500/15'
                    : 'border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold">{c.exercise.name}</p>
                  <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1 shrink-0">
                    <Sparkles className="w-3 h-3" />
                    {c.conservativeStartWeightKg != null ? `${c.conservativeStartWeightKg} kg` : 'Trial'}
                  </span>
                </div>
                <p className="text-xs text-[var(--vf-text-muted)]">
                  {c.reasonForRecommendation} • {c.recommendedSets}×{c.recommendedRepsMin}–{c.recommendedRepsMax} • Rest {c.restSec}s
                </p>
                <p className="text-[11px] text-[var(--vf-text-muted)]">{c.differencesFromOriginal}</p>
              </button>
            ))
          )}
        </div>

        {selectedCand && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 space-y-2 text-xs">
            <p className="font-bold text-emerald-400">
              Preview: {originalExercise.name} → {selectedCand.exercise.name}
            </p>
            <p className="text-[var(--vf-text-muted)]">
              Conservative starting load:{' '}
              <strong>
                {selectedCand.conservativeStartWeightKg != null
                  ? `${selectedCand.conservativeStartWeightKg} kg`
                  : 'Light trial weight'}
              </strong>{' '}
              (never copied blindly from original).
            </p>
            <button
              type="button"
              onClick={() =>
                onConfirmReplace({
                  replacement: selectedCand.exercise,
                  conservativeWeightKg: selectedCand.conservativeStartWeightKg,
                  reason,
                  customReason: customReason.trim() || undefined,
                  scope,
                })
              }
              className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-black font-bold flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Confirm Replacement</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
