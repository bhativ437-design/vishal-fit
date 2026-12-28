import React, { useState } from 'react';
import type { MuscleGroup } from '../../types/fitness';
import type { MuscleCoverage } from '../../utils/plateauAndWarmup';

interface Props {
  coverage: MuscleCoverage[];
}

export const MuscleMapSvg: React.FC<Props> = ({ coverage }) => {
  const [selected, setSelected] = useState<MuscleGroup>('Chest');
  const covMap = new Map(coverage.map((c) => [c.muscle, c]));

  const fillFor = (m: MuscleGroup) => {
    const c = covMap.get(m);
    const total = (c?.directSets ?? 0) + (c?.indirectSets ?? 0) * 0.5;
    if (selected === m) return '#34d399';
    if (total >= 8) return '#10b981';
    if (total >= 3) return '#059669';
    if (total > 0) return '#065f46';
    return '#334155';
  };

  const activeCov = covMap.get(selected);

  return (
    <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold">Interactive Muscle Coverage Map</h3>
        <span className="text-[11px] text-[var(--vf-text-muted)]">Tap a muscle</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-[var(--vf-surface-elevated)] p-2 text-center">
          <svg viewBox="0 0 120 180" className="w-full h-44" role="img" aria-label="Front anatomical muscle map">
            <circle cx="60" cy="18" r="10" fill="#64748b" />
            <rect x="26" y="34" width="14" height="18" rx="5" fill={fillFor('Shoulders')} onClick={() => setSelected('Shoulders')} className="cursor-pointer" />
            <rect x="80" y="34" width="14" height="18" rx="5" fill={fillFor('Shoulders')} onClick={() => setSelected('Shoulders')} className="cursor-pointer" />
            <rect x="42" y="36" width="36" height="22" rx="6" fill={fillFor('Chest')} onClick={() => setSelected('Chest')} className="cursor-pointer" />
            <rect x="22" y="54" width="12" height="24" rx="4" fill={fillFor('Biceps')} onClick={() => setSelected('Biceps')} className="cursor-pointer" />
            <rect x="86" y="54" width="12" height="24" rx="4" fill={fillFor('Biceps')} onClick={() => setSelected('Biceps')} className="cursor-pointer" />
            <rect x="44" y="60" width="32" height="32" rx="5" fill={fillFor('Core')} onClick={() => setSelected('Core')} className="cursor-pointer" />
            <rect x="40" y="96" width="17" height="40" rx="6" fill={fillFor('Quadriceps')} onClick={() => setSelected('Quadriceps')} className="cursor-pointer" />
            <rect x="63" y="96" width="17" height="40" rx="6" fill={fillFor('Quadriceps')} onClick={() => setSelected('Quadriceps')} className="cursor-pointer" />
          </svg>
          <p className="text-[11px] font-semibold text-[var(--vf-text-muted)]">Front</p>
        </div>

        <div className="rounded-xl bg-[var(--vf-surface-elevated)] p-2 text-center">
          <svg viewBox="0 0 120 180" className="w-full h-44" role="img" aria-label="Back anatomical muscle map">
            <circle cx="60" cy="18" r="10" fill="#64748b" />
            <rect x="40" y="34" width="40" height="34" rx="6" fill={fillFor('Back')} onClick={() => setSelected('Back')} className="cursor-pointer" />
            <rect x="22" y="48" width="12" height="24" rx="4" fill={fillFor('Triceps')} onClick={() => setSelected('Triceps')} className="cursor-pointer" />
            <rect x="86" y="48" width="12" height="24" rx="4" fill={fillFor('Triceps')} onClick={() => setSelected('Triceps')} className="cursor-pointer" />
            <rect x="40" y="72" width="40" height="20" rx="6" fill={fillFor('Glutes')} onClick={() => setSelected('Glutes')} className="cursor-pointer" />
            <rect x="40" y="96" width="17" height="34" rx="6" fill={fillFor('Hamstrings')} onClick={() => setSelected('Hamstrings')} className="cursor-pointer" />
            <rect x="63" y="96" width="17" height="34" rx="6" fill={fillFor('Hamstrings')} onClick={() => setSelected('Hamstrings')} className="cursor-pointer" />
            <rect x="42" y="134" width="14" height="28" rx="5" fill={fillFor('Calves')} onClick={() => setSelected('Calves')} className="cursor-pointer" />
            <rect x="64" y="134" width="14" height="28" rx="5" fill={fillFor('Calves')} onClick={() => setSelected('Calves')} className="cursor-pointer" />
          </svg>
          <p className="text-[11px] font-semibold text-[var(--vf-text-muted)]">Back</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {coverage.map((c) => (
          <button
            key={c.muscle}
            type="button"
            onClick={() => setSelected(c.muscle)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
              selected === c.muscle
                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                : 'border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]'
            }`}
          >
            {c.muscle} ({c.directSets})
          </button>
        ))}
      </div>

      <div className="rounded-xl bg-[var(--vf-surface-elevated)] p-3 text-xs space-y-1">
        <p className="font-bold text-emerald-400">{selected}</p>
        <p>
          Direct working sets: <strong>{activeCov?.directSets ?? 0}</strong> • Indirect exposure (secondary muscle):{' '}
          <strong>{activeCov?.indirectSets ?? 0}</strong>
        </p>
        <p className="text-[11px] text-[var(--vf-text-muted)]">
          Note: Set counts measure training coverage, not physiological muscle weakness or hypertrophy directly.
        </p>
      </div>
    </div>
  );
};
