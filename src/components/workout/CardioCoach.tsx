import React, { useState } from 'react';
import { Bike, CheckCircle2, Footprints } from 'lucide-react';
import type { CardioLog, CardioPlan, ProgrammeWeek } from '../../types/fitness';

interface Props {
  workoutSessionId: string;
  plan: CardioPlan;
  week?: ProgrammeWeek;
  existingLogs: CardioLog[];
  onSaveCardioLog: (log: Omit<CardioLog, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
}

export const CardioCoach: React.FC<Props> = ({
  workoutSessionId,
  plan,
  week,
  existingLogs,
  onSaveCardioLog,
}) => {
  const [tab, setTab] = useState<'cycling' | 'treadmill'>('cycling');
  const [cyclePhase, setCyclePhase] = useState<'pre_weights' | 'post_weights'>('pre_weights');
  const [cycleDuration, setCycleDuration] = useState(String(plan.preWeightsCyclingMin));
  const [cycleResistance, setCycleResistance] = useState('4');
  const [cycleRpe, setCycleRpe] = useState('5');
  const [cycleHr, setCycleHr] = useState('');

  const [treadDuration, setTreadDuration] = useState(String(plan.postWeightsTreadmillMin));
  const [treadSpeed, setTreadSpeed] = useState(
    week ? String(week.treadmillSpeedRangeKmh[0]) : '4.0'
  );
  const [treadIncline, setTreadIncline] = useState(
    week ? String(week.treadmillInclineRangePct[0]) : '1'
  );
  const [treadRpe, setTreadRpe] = useState('5');
  const [treadHr, setTreadHr] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  const plannedTreadMin = plan.postWeightsTreadmillMin || 10;
  const computedDistanceKm = Number(
    (((Number(treadDuration) || 0) / 60) * (Number(treadSpeed) || 0)).toFixed(2)
  );

  // Timed cardio phases for treadmill
  const warmupEnd = Math.min(3, Math.round(plannedTreadMin * 0.2));
  const mainEnd = Math.max(warmupEnd, plannedTreadMin - 3);
  const baseIncline = Number(treadIncline) || 0;

  const handleLogCycling = async (e: React.FormEvent) => {
    e.preventDefault();
    const planned =
      cyclePhase === 'pre_weights' ? plan.preWeightsCyclingMin : plan.postWeightsCyclingMin;
    await onSaveCardioLog({
      workoutSessionId,
      modality: 'cycling',
      phase: cyclePhase,
      plannedDurationMin: planned,
      actualDurationMin: Math.max(1, Number(cycleDuration) || planned),
      resistanceLevel: Number(cycleResistance) || 1,
      perceivedExertion: Number(cycleRpe) || 5,
      heartRateBpm: cycleHr ? Number(cycleHr) : undefined,
      completed: true,
    });
    setSavedNotice(`Logged ${cyclePhase === 'pre_weights' ? 'Pre-Weights' : 'Post-Weights'} Cycling`);
    setTimeout(() => setSavedNotice(''), 2500);
  };

  const handleLogTreadmill = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveCardioLog({
      workoutSessionId,
      modality: 'treadmill',
      phase: 'post_weights',
      plannedDurationMin: plannedTreadMin,
      actualDurationMin: Math.max(1, Number(treadDuration) || plannedTreadMin),
      speedKmh: Number(treadSpeed) || 4,
      inclinePct: Number(treadIncline) || 0,
      distanceKm: computedDistanceKm,
      perceivedExertion: Number(treadRpe) || 5,
      heartRateBpm: treadHr ? Number(treadHr) : undefined,
      completed: true,
    });
    setSavedNotice('Logged Post-Weights Treadmill');
    setTimeout(() => setSavedNotice(''), 2500);
  };

  return (
    <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold">Cardio Coach</h3>
          <p className="text-xs text-[var(--vf-text-muted)]">
            Conversational pace • Pre-weights cycling is separate from weekly post-cardio total
          </p>
        </div>
        {week && (
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400">
            Wk {week.weekNumber} Target: {week.weeklyPostCardioTargetMin}m
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setTab('cycling')}
          className={`min-h-[44px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2 border ${
            tab === 'cycling'
              ? 'bg-emerald-500 text-black border-emerald-500'
              : 'bg-[var(--vf-surface-elevated)] border-[var(--vf-border)]'
          }`}
        >
          <Bike className="w-4 h-4" />
          <span>Cycling</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('treadmill')}
          className={`min-h-[44px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2 border ${
            tab === 'treadmill'
              ? 'bg-emerald-500 text-black border-emerald-500'
              : 'bg-[var(--vf-surface-elevated)] border-[var(--vf-border)]'
          }`}
        >
          <Footprints className="w-4 h-4" />
          <span>Treadmill</span>
        </button>
      </div>

      {tab === 'cycling' ? (
        <form onSubmit={handleLogCycling} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setCyclePhase('pre_weights');
                setCycleDuration(String(plan.preWeightsCyclingMin));
              }}
              className={`min-h-[44px] rounded-xl text-xs font-semibold border ${
                cyclePhase === 'pre_weights'
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                  : 'border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]'
              }`}
            >
              Pre-Weights ({plan.preWeightsCyclingMin}m)
            </button>
            <button
              type="button"
              onClick={() => {
                setCyclePhase('post_weights');
                setCycleDuration(String(plan.postWeightsCyclingMin || 10));
              }}
              className={`min-h-[44px] rounded-xl text-xs font-semibold border ${
                cyclePhase === 'post_weights'
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                  : 'border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]'
              }`}
            >
              Post-Weights ({plan.postWeightsCyclingMin}m)
            </button>
          </div>

          <div className="rounded-xl bg-[var(--vf-surface-elevated)] p-3 text-xs text-[var(--vf-text-muted)] space-y-1">
            <p className="font-semibold text-[var(--vf-text)]">Guided Cycling Phases</p>
            <p>1. Low-resistance warm-up (easy spin)</p>
            <p>2. Steady moderate resistance (able to speak in short sentences)</p>
            <p>3. Easy 1–2 min cooldown spin</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-xs text-[var(--vf-text-muted)]">Actual Duration (min)</span>
              <input
                type="number"
                inputMode="numeric"
                value={cycleDuration}
                onChange={(e) => setCycleDuration(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-[var(--vf-text-muted)]">Resistance Level</span>
              <input
                type="number"
                inputMode="numeric"
                value={cycleResistance}
                onChange={(e) => setCycleResistance(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-[var(--vf-text-muted)]">Effort (RPE 1–10)</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={10}
                value={cycleRpe}
                onChange={(e) => setCycleRpe(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-[var(--vf-text-muted)]">Heart Rate (optional)</span>
              <input
                type="number"
                inputMode="numeric"
                placeholder="bpm"
                value={cycleHr}
                onChange={(e) => setCycleHr(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 tabular-nums"
              />
            </label>
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-black font-bold text-sm"
          >
            Log Cycling Session
          </button>
        </form>
      ) : (
        <form onSubmit={handleLogTreadmill} className="space-y-3">
          {week && (
            <div className="rounded-xl bg-[var(--vf-surface-elevated)] p-3 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold">
                  Week {week.weekNumber} Range: {week.treadmillSpeedRangeKmh[0]}–{week.treadmillSpeedRangeKmh[1]} km/h • {week.treadmillInclineRangePct[0]}–{week.treadmillInclineRangePct[1]}%
                </span>
              </div>
              {/* Visual Incline Profile */}
              <div className="space-y-1">
                <div className="flex items-end gap-1.5 h-10 pt-2">
                  <div className="flex-1 bg-emerald-500/30 rounded-t h-3" title="Warm-up" />
                  <div
                    className="flex-[3] bg-emerald-500/70 rounded-t transition-all"
                    style={{ height: `${Math.min(40, 14 + baseIncline * 5)}px` }}
                    title="Moderate Walk"
                  />
                  <div className="flex-1 bg-emerald-500/30 rounded-t h-3" title="Cooldown" />
                </div>
                <div className="flex justify-between text-[11px] text-[var(--vf-text-muted)]">
                  <span>0–{warmupEnd}m Easy</span>
                  <span>
                    {warmupEnd}–{mainEnd}m Moderate ({treadIncline}%)
                  </span>
                  <span>{mainEnd}–{plannedTreadMin}m Flat</span>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-xs text-[var(--vf-text-muted)]">Duration (min)</span>
              <input
                type="number"
                inputMode="numeric"
                value={treadDuration}
                onChange={(e) => setTreadDuration(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-[var(--vf-text-muted)]">Speed (km/h)</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={treadSpeed}
                onChange={(e) => setTreadSpeed(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-[var(--vf-text-muted)]">Incline (%)</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                value={treadIncline}
                onChange={(e) => setTreadIncline(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-[var(--vf-text-muted)]">Effort (RPE 1–10)</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={10}
                value={treadRpe}
                onChange={(e) => setTreadRpe(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 tabular-nums"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 items-end">
            <div className="rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-2.5">
              <p className="text-[11px] text-[var(--vf-text-muted)]">Est. Distance</p>
              <p className="text-base font-bold tabular-nums">{computedDistanceKm} km</p>
            </div>
            <label className="space-y-1">
              <span className="text-xs text-[var(--vf-text-muted)]">HR (optional)</span>
              <input
                type="number"
                inputMode="numeric"
                placeholder="bpm"
                value={treadHr}
                onChange={(e) => setTreadHr(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 tabular-nums"
              />
            </label>
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-black font-bold text-sm"
          >
            Log Treadmill Session
          </button>
        </form>
      )}

      {savedNotice && (
        <p className="text-xs text-emerald-400 font-medium flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" />
          <span>{savedNotice}</span>
        </p>
      )}

      {existingLogs.length > 0 && (
        <div className="border-t border-[var(--vf-border)] pt-3 space-y-1.5">
          <p className="text-xs font-semibold text-[var(--vf-text-muted)]">Logged This Session</p>
          {existingLogs.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between text-xs rounded-lg bg-[var(--vf-surface-elevated)] px-3 py-2"
            >
              <span className="capitalize">
                {c.modality} ({c.phase.replace('_', ' ')})
              </span>
              <span className="tabular-nums font-semibold text-emerald-400">
                {c.actualDurationMin} min
                {c.distanceKm ? ` • ${c.distanceKm} km` : ''}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
