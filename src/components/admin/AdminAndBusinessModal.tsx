import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, ClipboardCheck, Lock, Shield, Sliders, X } from 'lucide-react';
import { db } from '../../db/database';
import type { UserRole } from '../../types/auth';
import { DEFAULT_FEATURE_FLAGS, isFeatureAccessible, type FeatureFlagConfig } from '../../utils/entitlements';
import { runDataIntegrityCheck } from '../../utils/metrics';

interface Props {
  open: boolean;
  userRole: UserRole;
  onClose: () => void;
}

export const AdminAndBusinessModal: React.FC<Props> = ({ open, userRole, onClose }) => {
  const [tab, setTab] = useState<'admin' | 'wtp' | 'case_study'>(
    userRole === 'founder' || userRole === 'administrator' ? 'admin' : 'wtp'
  );
  const [flags, setFlags] = useState<FeatureFlagConfig[]>(DEFAULT_FEATURE_FLAGS);
  const [wtpModel, setWtpModel] = useState('Annual subscription');
  const [wtpBlocker, setWtpBlocker] = useState('');
  const [wtpSaved, setWtpSaved] = useState(false);

  const feedback = useLiveQuery(() => db.founderFeedback.toArray(), []);
  const sessions = useLiveQuery(() => db.workoutSessions.toArray(), []);
  const setLogs = useLiveQuery(() => db.setLogs.toArray(), []);
  const exercises = useLiveQuery(() => db.exercises.toArray(), []);
  const substitutions = useLiveQuery(() => db.exerciseSubstitutions.toArray(), []);
  const prs = useLiveQuery(() => db.personalRecords.toArray(), []);
  const auditLogs = useLiveQuery(
    () => db.auditEvents.orderBy('createdAt').reverse().limit(5).toArray(),
    []
  );

  const isAdmin = userRole === 'founder' || userRole === 'administrator';

  const integrity = useMemo(
    () =>
      runDataIntegrityCheck({
        sessions: sessions ?? [],
        setLogs: setLogs ?? [],
        exercises: exercises ?? [],
      }),
    [sessions, setLogs, exercises]
  );

  if (!open) return null;

  const toggleFlag = async (key: string) => {
    if (!isAdmin) return;
    const next = flags.map((f) => (f.key === key ? { ...f, enabled: !f.enabled } : f));
    setFlags(next);
    const now = new Date().toISOString();
    await db.auditEvents.put({
      id: `aud-${now}`,
      entityType: 'feature_flag',
      entityId: key,
      action: 'toggle',
      summary: `Admin (${userRole}) toggled feature flag ${key}`,
      createdAt: now,
      updatedAt: now,
    });
  };

  const resolveFeedback = async (id: string) => {
    if (!isAdmin) return;
    const now = new Date().toISOString();
    await db.founderFeedback.update(id, { status: 'resolved', updatedAt: now });
    await db.auditEvents.put({
      id: `aud-${now}`,
      entityType: 'feedback_moderation',
      entityId: id,
      action: 'resolve',
      summary: `Admin (${userRole}) resolved item ${id}`,
      createdAt: now,
      updatedAt: now,
    });
  };

  const completedCount = (sessions ?? []).filter(
    (s) => s.status === 'completed' && !s.isRestDayActivity
  ).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Admin, Business & Willingness-to-Pay"
      className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-3"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-5 space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold">Admin & Business Readiness</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-[var(--vf-border)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setTab('admin')}
              className={`min-h-[38px] rounded-xl border font-semibold ${
                tab === 'admin' ? 'bg-emerald-500 text-slate-950 border-emerald-500' : 'border-[var(--vf-border)]'
              }`}
            >
              Admin
            </button>
          )}
          <button
            type="button"
            onClick={() => setTab('wtp')}
            className={`min-h-[38px] rounded-xl border font-semibold ${
              tab === 'wtp' ? 'bg-emerald-500 text-slate-950 border-emerald-500' : 'border-[var(--vf-border)]'
            }`}
          >
            Value Survey
          </button>
          <button
            type="button"
            onClick={() => setTab('case_study')}
            className={`min-h-[38px] rounded-xl border font-semibold ${
              tab === 'case_study' ? 'bg-emerald-500 text-slate-950 border-emerald-500' : 'border-[var(--vf-border)]'
            }`}
          >
            Case Study
          </button>
        </div>

        {tab === 'admin' && (
          !isAdmin ? (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 flex items-center gap-2 text-rose-200">
              <Lock className="w-4 h-4" /> Least-privilege access denied: Founder or Administrator role required.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl bg-[var(--vf-surface-elevated)] p-3 space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-emerald-400" /> Feature Flags & Entitlements
                </p>
                {flags.map((f) => (
                  <div key={f.key} className="flex items-center justify-between py-1">
                    <span>
                      {f.label} <em className="text-[var(--vf-text-muted)]">({f.category})</em>
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleFlag(f.key)}
                      className={`px-2.5 py-1 rounded-lg font-semibold ${
                        isFeatureAccessible(f, userRole)
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-700 text-slate-300'
                      }`}
                    >
                      {f.enabled ? 'On' : 'Off'}
                    </button>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-[var(--vf-surface-elevated)] p-3 space-y-1.5">
                <p className="font-semibold">
                  Diagnostics & Moderation ({integrity.issues.length} integrity issues)
                </p>
                {(feedback ?? []).filter((f) => f.status === 'open').slice(0, 4).map((f) => (
                  <div key={f.id} className="flex items-center justify-between gap-2 border-t border-[var(--vf-border)] pt-1.5">
                    <span className="truncate">[{f.category}] {f.description}</span>
                    <button
                      type="button"
                      onClick={() => resolveFeedback(f.id)}
                      className="text-emerald-400 font-semibold shrink-0"
                    >
                      Resolve
                    </button>
                  </div>
                ))}
              </div>

              {auditLogs && auditLogs.length > 0 && (
                <div className="rounded-xl border border-[var(--vf-border)] p-3 space-y-1">
                  <p className="font-semibold text-[var(--vf-text-muted)]">Recent Admin Audit Log</p>
                  {auditLogs.map((a) => (
                    <p key={a.id} className="text-[11px] text-[var(--vf-text-muted)]">{a.summary}</p>
                  ))}
                </div>
              )}
            </div>
          )
        )}

        {tab === 'wtp' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const now = new Date().toISOString();
              await db.founderFeedback.put({
                id: `wtp-${Date.now()}`,
                screen: 'Value Survey',
                category: 'ux',
                severity: 'low',
                description: `[WTP-Stated-Preference] Model: ${wtpModel}; Blocker: ${wtpBlocker || 'None specified'}`,
                status: 'open',
                appVersion: '2.1.0-personall-beta',
                createdAt: now,
                updatedAt: now,
              });
              setWtpSaved(true);
              setWtpBlocker('');
            }}
            className="space-y-3"
          >
            <p className="text-[var(--vf-text-muted)]">
              Optional research survey (no payment collected; stated preferences only, not confirmed purchasing behaviour).
            </p>
            <label className="block space-y-1">
              <span className="font-semibold">Preferred future pricing model</span>
              <select
                value={wtpModel}
                onChange={(e) => setWtpModel(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3"
              >
                <option>Free local-first core</option>
                <option>Annual subscription</option>
                <option>Monthly subscription</option>
                <option>One-time / Lifetime unlock</option>
              </select>
            </label>
            <textarea
              rows={2}
              placeholder="What would prevent you from subscribing, or which feature would you miss most?"
              value={wtpBlocker}
              onChange={(e) => setWtpBlocker(e.target.value)}
              className="w-full rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] p-2.5"
            />
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-bold flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" /> Save Stated Preference
            </button>
            {wtpSaved && <p className="text-emerald-400">Saved locally as stated preference.</p>}
          </form>
        )}

        {tab === 'case_study' && (
          <div className="rounded-xl bg-[var(--vf-surface-elevated)] p-3 space-y-1.5">
            <p className="font-bold flex items-center gap-1.5">
              <ClipboardCheck className="w-4 h-4 text-emerald-400" /> Founder Beta Case Study (Live Records)
            </p>
            <p>Completed workouts: {completedCount}</p>
            <p>Exercise replacements logged: {(substitutions ?? []).length}</p>
            <p>Personal records achieved: {(prs ?? []).length}</p>
            <p className="text-[11px] text-[var(--vf-text-muted)] pt-1">
              Limitation: Single-user founder beta telemetry does not constitute general clinical or commercial proof of effectiveness.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
