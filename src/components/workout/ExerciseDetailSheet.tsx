import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ExternalLink, Lock, ShieldAlert, Star, X } from 'lucide-react';
import { db } from '../../db/database';
import type { Equipment, Exercise, ExercisePreferenceStatus } from '../../types/fitness';
import { ExerciseDiagram } from '../common/ExerciseDiagram';

interface Props {
  exercise: Exercise;
  equipmentMap: Map<string, Equipment>;
  alternatives: Exercise[];
  onClose: () => void;
}

export const ExerciseDetailSheet: React.FC<Props> = ({
  exercise,
  equipmentMap,
  alternatives,
  onClose,
}) => {
  const pref = useLiveQuery(
    () => db.exercisePreferences.where('exerciseId').equals(exercise.id).first(),
    [exercise.id]
  );

  const updatePref = async (status: ExercisePreferenceStatus, locked?: boolean) => {
    const now = new Date().toISOString();
    await db.exercisePreferences.put({
      id: pref?.id ?? `pref-${exercise.id}`,
      exerciseId: exercise.id,
      status,
      locked: locked ?? pref?.locked ?? false,
      preferredForMuscle: exercise.primaryMuscle,
      createdAt: pref?.createdAt ?? now,
      updatedAt: now,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={exercise.name}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-5 pb-safe space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              {exercise.primaryMuscle} • {exercise.difficulty}
              {exercise.movementPattern ? ` • ${exercise.movementPattern.replace(/_/g, ' ')}` : ''}
            </span>
            <h2 className="text-xl font-bold mt-0.5">{exercise.name}</h2>
            {exercise.alternativeNames && exercise.alternativeNames.length > 0 && (
              <p className="text-[11px] text-[var(--vf-text-muted)]">
                Also known as: {exercise.alternativeNames.join(', ')}
              </p>
            )}
            {exercise.secondaryMuscles.length > 0 && (
              <p className="text-xs text-[var(--vf-text-muted)]">
                Secondary: {exercise.secondaryMuscles.join(', ')}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close exercise details"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--vf-border)] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <ExerciseDiagram diagramKey={exercise.diagramKey} />

        {/* Preference & Lock */}
        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-1.5">
            <Star className="w-4 h-4 text-emerald-400 shrink-0" />
            <select
              aria-label="Exercise preference"
              value={pref?.status ?? 'neutral'}
              onChange={(e) => updatePref(e.target.value as ExercisePreferenceStatus)}
              className="w-full min-h-[36px] bg-transparent text-xs font-semibold"
            >
              <option value="favourite">Favourite</option>
              <option value="enjoy">Enjoy</option>
              <option value="neutral">Neutral</option>
              <option value="dislike">Dislike</option>
              <option value="avoid">Avoid</option>
              <option value="temp_unavailable">Temporarily unavailable</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => updatePref(pref?.status ?? 'neutral', !pref?.locked)}
            className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
              pref?.locked
                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                : 'border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{pref?.locked ? 'Locked' : 'Lock'}</span>
          </button>
        </div>

        <a
          href={exercise.videoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 min-h-[44px]"
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-emerald-400">Verified Video Demonstration</p>
            <p className="text-xs text-[var(--vf-text-muted)] truncate">
              {exercise.videoTitle} — {exercise.videoAuthor}
            </p>
          </div>
          <ExternalLink className="w-4 h-4 text-emerald-400 shrink-0" />
        </a>

        <div className="space-y-3 text-sm">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--vf-text-muted)]">
              Required Equipment
            </h3>
            <div className="flex flex-wrap gap-1.5 mt-1">
              {exercise.requiredEquipmentIds.map((id) => {
                const eq = equipmentMap.get(id);
                return (
                  <span
                    key={id}
                    className="text-xs px-2.5 py-1 rounded-full border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]"
                  >
                    {eq?.name ?? id}
                  </span>
                );
              })}
            </div>
          </div>

          <Section title="Machine Adjustment" text={exercise.machineAdjustment} />
          <Section title="Starting Position" text={exercise.startingPosition} />
          <Section title="Grip & Posture" text={exercise.gripAndPosture} />

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--vf-text-muted)]">
              Step-by-Step Execution
            </h3>
            <ol className="list-decimal list-inside space-y-1 mt-1 text-sm leading-relaxed">
              {exercise.executionSteps.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Section title="Breathing" text={exercise.breathing} />
            <Section title="Tempo" text={exercise.tempo} />
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--vf-text-muted)]">
              Common Mistakes
            </h3>
            <ul className="list-disc list-inside space-y-1 mt-1 text-sm text-[var(--vf-text-muted)]">
              {exercise.commonMistakes.map((m, idx) => (
                <li key={idx}>{m}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-1">
            <div className="flex items-center gap-1.5 text-amber-400 text-xs font-semibold">
              <ShieldAlert className="w-4 h-4" />
              <span>Safety Considerations</span>
            </div>
            <ul className="list-disc list-inside text-xs space-y-1">
              {exercise.safetyConsiderations.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ul>
          </div>

          {alternatives.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--vf-text-muted)]">
                Equipment-Safe Alternatives
              </h3>
              <div className="flex flex-wrap gap-2 mt-1.5">
                {alternatives.map((alt) => (
                  <span
                    key={alt.id}
                    className="text-xs px-3 py-1.5 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]"
                  >
                    {alt.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const Section: React.FC<{ title: string; text: string }> = ({ title, text }) => (
  <div>
    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--vf-text-muted)]">
      {title}
    </h3>
    <p className="text-sm mt-1 leading-relaxed">{text}</p>
  </div>
);
