import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward, Timer } from 'lucide-react';

interface Props {
  activeTimer: {
    exerciseName: string;
    durationSec: number;
    startedAtMs: number;
    pausedRemainingSec: number | null;
  } | null;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  onUpdateTimer: (
    next: {
      exerciseName: string;
      durationSec: number;
      startedAtMs: number;
      pausedRemainingSec: number | null;
    } | null
  ) => void;
}

function playBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Ignore audio blocked errors
  }
}

export const RestTimerBar: React.FC<Props> = ({
  activeTimer,
  soundEnabled,
  hapticsEnabled,
  onUpdateTimer,
}) => {
  const [remainingSec, setRemainingSec] = useState(0);
  const [customSec, setCustomSec] = useState('90');

  useEffect(() => {
    if (!activeTimer) {
      setRemainingSec(0);
      return;
    }

    const computeRemaining = () => {
      if (activeTimer.pausedRemainingSec !== null) {
        return activeTimer.pausedRemainingSec;
      }
      const elapsed = Math.floor((Date.now() - activeTimer.startedAtMs) / 1000);
      return Math.max(0, activeTimer.durationSec - elapsed);
    };

    setRemainingSec(computeRemaining());

    if (activeTimer.pausedRemainingSec !== null) return;

    const interval = window.setInterval(() => {
      const rem = computeRemaining();
      setRemainingSec(rem);
      if (rem <= 0) {
        window.clearInterval(interval);
        if (soundEnabled) playBeep();
        if (hapticsEnabled && 'vibrate' in navigator) {
          try {
            navigator.vibrate([120, 80, 120]);
          } catch {
            // Ignore on unsupported iOS Safari
          }
        }
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [activeTimer, soundEnabled, hapticsEnabled]);

  if (!activeTimer) {
    return (
      <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-[var(--vf-text-muted)]">
          <Timer className="w-4 h-4 text-emerald-400" />
          <span>Custom Rest Timer</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            min={15}
            max={600}
            value={customSec}
            onChange={(e) => setCustomSec(e.target.value)}
            aria-label="Custom rest duration in seconds"
            className="w-20 min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2 text-center tabular-nums text-sm"
          />
          <button
            type="button"
            onClick={() => {
              const sec = Math.max(15, Math.min(600, Number(customSec) || 90));
              onUpdateTimer({
                exerciseName: 'Custom Rest',
                durationSec: sec,
                startedAtMs: Date.now(),
                pausedRemainingSec: null,
              });
            }}
            className="min-h-[44px] px-4 rounded-xl bg-emerald-500/15 text-emerald-400 font-semibold text-sm"
          >
            Start
          </button>
        </div>
      </div>
    );
  }

  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  const isPaused = activeTimer.pausedRemainingSec !== null;
  const isDone = remainingSec === 0;
  const pct = activeTimer.durationSec > 0 ? Math.min(100, (remainingSec / activeTimer.durationSec) * 100) : 0;

  const adjustTime = (delta: number) => {
    if (isPaused) {
      const nextRem = Math.max(0, (activeTimer.pausedRemainingSec ?? 0) + delta);
      onUpdateTimer({
        ...activeTimer,
        durationSec: Math.max(nextRem, activeTimer.durationSec + delta),
        pausedRemainingSec: nextRem,
      });
    } else {
      const nextDuration = Math.max(5, activeTimer.durationSec + delta);
      onUpdateTimer({ ...activeTimer, durationSec: nextDuration });
    }
  };

  return (
    <div
      data-testid="rest-timer-bar"
      className={`rounded-2xl border p-4 space-y-3 transition ${
        isDone
          ? 'border-emerald-500 bg-emerald-500/15'
          : 'border-[var(--vf-border)] bg-[var(--vf-surface)]'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-wider font-semibold text-emerald-400">
            {isDone ? 'Rest Complete — Next Set' : isPaused ? 'Rest Paused' : 'Rest Timer'}
          </p>
          <p className="text-xs text-[var(--vf-text-muted)] truncate">
            {activeTimer.exerciseName}
          </p>
        </div>
        <div className="text-3xl font-bold tabular-nums tracking-tight">
          {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
        </div>
      </div>

      <div className="h-1.5 w-full rounded-full bg-[var(--vf-surface-elevated)] overflow-hidden">
        <div
          className="h-full bg-emerald-500 transition-all duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="grid grid-cols-5 gap-2">
        <button
          type="button"
          onClick={() => adjustTime(-15)}
          className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-xs font-semibold tabular-nums"
        >
          -15s
        </button>
        <button
          type="button"
          onClick={() => adjustTime(15)}
          className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-xs font-semibold tabular-nums"
        >
          +15s
        </button>
        <button
          type="button"
          onClick={() => {
            if (isPaused) {
              onUpdateTimer({
                ...activeTimer,
                durationSec: activeTimer.pausedRemainingSec ?? 60,
                startedAtMs: Date.now(),
                pausedRemainingSec: null,
              });
            } else {
              onUpdateTimer({
                ...activeTimer,
                pausedRemainingSec: remainingSec,
              });
            }
          }}
          aria-label={isPaused ? 'Resume timer' : 'Pause timer'}
          className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] flex items-center justify-center"
        >
          {isPaused ? <Play className="w-4 h-4 text-emerald-400" /> : <Pause className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() =>
            onUpdateTimer({
              ...activeTimer,
              startedAtMs: Date.now(),
              pausedRemainingSec: null,
            })
          }
          aria-label="Restart timer"
          className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] flex items-center justify-center"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onUpdateTimer(null)}
          className="min-h-[44px] rounded-xl bg-emerald-500 text-black text-xs font-bold flex items-center justify-center gap-1"
        >
          <SkipForward className="w-4 h-4" />
          <span>Skip</span>
        </button>
      </div>
    </div>
  );
};
