import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Activity, AlertTriangle, BarChart2, FlaskConical } from 'lucide-react';
import { db } from '../../db/database';
import { computeAnalyticsSummary } from '../../utils/analyticsEngine';
import { runDataIntegrityCheck } from '../../utils/metrics';

export const FounderAnalyticsView: React.FC = () => {
  const events = useLiveQuery(() => db.productMetricEvents.toArray(), []);
  const feedback = useLiveQuery(() => db.founderFeedback.toArray(), []);
  const syncOutbox = useLiveQuery(() => db.syncOutbox.toArray(), []);
  const sessions = useLiveQuery(() => db.workoutSessions.toArray(), []);
  const setLogs = useLiveQuery(() => db.setLogs.toArray(), []);
  const exercises = useLiveQuery(() => db.exercises.toArray(), []);

  const summary = useMemo(() => {
    const integrity = runDataIntegrityCheck({
      sessions: sessions ?? [],
      setLogs: setLogs ?? [],
      exercises: exercises ?? [],
    });
    return computeAnalyticsSummary({
      events: events ?? [],
      feedback: feedback ?? [],
      syncOutbox: syncOutbox ?? [],
      integrityIssuesCount: integrity.issues.length,
    });
  }, [events, feedback, syncOutbox, sessions, setLogs, exercises]);

  return (
    <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-bold">Founder Analytics & Retention</h3>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-semibold text-[10px]">
          n = {summary.sampleSizeEvents} events
        </span>
      </div>

      <p className="text-[11px] text-[var(--vf-text-muted)]">
        Period: {summary.reportingPeriodLabel} • {summary.retentionNote}
      </p>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-[var(--vf-surface-elevated)] p-2.5">
          <p className="text-[11px] text-[var(--vf-text-muted)]">Activated (&le;7d Workout)</p>
          <p className="text-sm font-bold text-emerald-400">
            {summary.activatedWithin7Days ? 'Yes' : 'Not yet'}
          </p>
        </div>
        <div className="rounded-xl bg-[var(--vf-surface-elevated)] p-2.5">
          <p className="text-[11px] text-[var(--vf-text-muted)]">Repeat Workouts</p>
          <p className="text-sm font-bold">{summary.repeatWorkoutsCount}</p>
        </div>
        <div className="rounded-xl bg-[var(--vf-surface-elevated)] p-2.5">
          <p className="text-[11px] text-[var(--vf-text-muted)]">Coach / Evidence Views</p>
          <p className="text-sm font-bold">
            {(summary.countsByEvent['coach_used'] ?? 0) + (summary.countsByEvent['evidence_viewed'] ?? 0)}
          </p>
        </div>
        <div className="rounded-xl bg-[var(--vf-surface-elevated)] p-2.5">
          <p className="text-[11px] text-[var(--vf-text-muted)]">Referrals / Shares</p>
          <p className="text-sm font-bold">
            {(summary.countsByEvent['referral_sent'] ?? 0) + (summary.countsByEvent['programme_shared'] ?? 0)}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--vf-border)] p-3 space-y-1">
        <p className="font-semibold flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-emerald-400" /> Product Health
        </p>
        <p className="text-[var(--vf-text-muted)]">
          App errors: {summary.health.appErrors} • Failed syncs: {summary.health.failedSyncs} • Failed imports: {summary.health.failedImports} • Integrity issues: {summary.health.integrityIssues} • Open feedback: {summary.health.openFeedback}
        </p>
      </div>

      <div className="rounded-xl border border-[var(--vf-border)] p-3 space-y-1">
        <p className="font-semibold flex items-center gap-1.5">
          <FlaskConical className="w-3.5 h-3.5 text-emerald-400" /> Active Experiment Register
        </p>
        <p className="text-[var(--vf-text-muted)]">
          EXP-01: Fast Baseline vs 6-Stage Onboarding • EXP-02: Adaptive vs Evidence Landing Copy (no statistical claims until adequate sample size).
        </p>
      </div>

      {summary.health.integrityIssues > 0 && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-2 text-amber-200 flex items-center gap-1.5">
          <AlertTriangle className="w-4 h-4" /> Data integrity check flagged issues.
        </div>
      )}
    </div>
  );
};
