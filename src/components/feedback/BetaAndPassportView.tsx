import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bug, CheckCircle2, Copy, Download, FileBadge2, ShieldAlert } from 'lucide-react';
import { db } from '../../db/database';
import type { FounderFeedback } from '../../types/fitness';
import { downloadTextFile } from '../../utils/backup';
import {
  buildFitnessPassport,
  formatPassportAsText,
  type PassportSectionKey,
} from '../../utils/fitnessPassport';
import { runDataIntegrityCheck } from '../../utils/metrics';
import { FounderAnalyticsView } from '../analytics/FounderAnalyticsView';

const ALL_PASSPORT_SECTIONS: Array<{ key: PassportSectionKey; label: string }> = [
  { key: 'goals', label: 'Goals' },
  { key: 'profile', label: 'Profile' },
  { key: 'programme', label: 'Programme' },
  { key: 'equipment', label: 'Equipment' },
  { key: 'preferences', label: 'Preferences' },
  { key: 'exerciseHistory', label: 'Exercise History' },
  { key: 'strengthProgression', label: 'Strength Progression' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'measurements', label: 'Measurements' },
  { key: 'recovery', label: 'Recovery' },
  { key: 'habits', label: 'Habits' },
];

export const BetaAndPassportView: React.FC = () => {
  const [screen, setScreen] = useState('Workout');
  const [category, setCategory] = useState<FounderFeedback['category']>('suggestion');
  const [severity, setSeverity] = useState<FounderFeedback['severity']>('low');
  const [desc, setDesc] = useState('');
  const [saved, setSaved] = useState(false);
  const [passportSections, setPassportSections] = useState<PassportSectionKey[]>([
    'goals',
    'programme',
    'equipment',
    'strengthProgression',
    'attendance',
    'recovery',
    'habits',
  ]);
  const [includeSensitive, setIncludeSensitive] = useState(false);
  const [passportStatus, setPassportStatus] = useState('');

  const feedbackList = useLiveQuery(
    () => db.founderFeedback.orderBy('createdAt').reverse().toArray(),
    []
  );
  const sessions = useLiveQuery(() => db.workoutSessions.toArray(), []);
  const setLogs = useLiveQuery(() => db.setLogs.toArray(), []);
  const exercises = useLiveQuery(() => db.exercises.toArray(), []);

  const integrity = useMemo(
    () =>
      runDataIntegrityCheck({
        sessions: sessions ?? [],
        setLogs: setLogs ?? [],
        exercises: exercises ?? [],
      }),
    [sessions, setLogs, exercises]
  );

  const completedCount = (sessions ?? []).filter(
    (s) => s.status === 'completed' && !s.isRestDayActivity
  ).length;

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!desc.trim()) return;
    const now = new Date().toISOString();
    await db.founderFeedback.put({
      id: `fb-${Date.now()}`,
      screen,
      category,
      severity,
      description: desc.trim(),
      status: 'open',
      appVersion: '2.1.0-personall-beta',
      createdAt: now,
      updatedAt: now,
    });
    setDesc('');
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-2 text-xs">
        <div className="flex items-center gap-2">
          {integrity.issues.length === 0 ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : (
            <ShieldAlert className="w-4 h-4 text-amber-400" />
          )}
          <h3 className="text-sm font-bold">Data Integrity & Local Metrics</h3>
        </div>
        <p className="text-[var(--vf-text-muted)]">
          Checked {integrity.checkedSessions} sessions and {integrity.checkedSets} sets:{' '}
          <strong>
            {integrity.issues.length === 0
              ? 'No integrity issues found'
              : `${integrity.issues.length} issue(s) detected`}
          </strong>
        </p>
        <p className="text-[var(--vf-text-muted)]">
          Founder Beta Usage (single user, not multi-user traction): {completedCount} completed workouts logged locally.
        </p>
      </div>

      <form
        onSubmit={submitFeedback}
        className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3"
      >
        <div className="flex items-center gap-2">
          <Bug className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-bold">Founder Beta Feedback</h3>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <select
            aria-label="Screen"
            value={screen}
            onChange={(e) => setScreen(e.target.value)}
            className="min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2 text-xs"
          >
            <option>Home</option>
            <option>Workout</option>
            <option>Coach</option>
            <option>Progress</option>
            <option>Profile</option>
          </select>
          <select
            aria-label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as FounderFeedback['category'])}
            className="min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2 text-xs"
          >
            <option value="suggestion">Suggestion</option>
            <option value="bug">Bug</option>
            <option value="ux">UX</option>
            <option value="content">Content</option>
            <option value="performance">Performance</option>
          </select>
          <select
            aria-label="Severity"
            value={severity}
            onChange={(e) => setSeverity(e.target.value as FounderFeedback['severity'])}
            className="min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2 text-xs"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
        <textarea
          rows={2}
          placeholder="Record bug, UX note, or improvement idea locally..."
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          className="w-full rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] p-2.5 text-xs"
        />
        <button
          type="submit"
          className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-black font-bold text-xs"
        >
          Save Beta Note
        </button>
        {saved && <p className="text-xs text-emerald-400">Saved locally.</p>}

        {feedbackList && feedbackList.length > 0 && (
          <div className="space-y-1.5 pt-2 border-t border-[var(--vf-border)]">
            {feedbackList.slice(0, 4).map((f) => (
              <div
                key={f.id}
                className="text-xs rounded-xl bg-[var(--vf-surface-elevated)] px-3 py-2"
              >
                <span className="font-bold text-emerald-400">
                  [{f.screen} • {f.category}]
                </span>{' '}
                {f.description}
              </div>
            ))}
          </div>
        )}
      </form>

      <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3 text-xs">
        <div className="flex items-center gap-2">
          <FileBadge2 className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-bold">Personall Fitness Passport</h3>
        </div>
        <p className="text-[var(--vf-text-muted)]">
          Export a portable snapshot of your fitness context as Text or JSON. Personal identifiers remain excluded by default.
        </p>
        <div className="flex flex-wrap gap-1.5">
          {ALL_PASSPORT_SECTIONS.map((sec) => {
            const active = passportSections.includes(sec.key);
            return (
              <button
                key={sec.key}
                type="button"
                onClick={() =>
                  setPassportSections((prev) =>
                    prev.includes(sec.key)
                      ? prev.filter((k) => k !== sec.key)
                      : [...prev, sec.key]
                  )
                }
                className={`min-h-[34px] px-2.5 rounded-lg border font-semibold ${
                  active
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                    : 'border-[var(--vf-border)]'
                }`}
              >
                {sec.label}
              </button>
            );
          })}
        </div>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={includeSensitive}
            onChange={(e) => setIncludeSensitive(e.target.checked)}
          />
          <span>Include personal identifiers (name, exact age, gym name)</span>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={async () => {
              const p = await buildFitnessPassport(passportSections, includeSensitive);
              await navigator.clipboard?.writeText(formatPassportAsText(p));
              setPassportStatus('Copied Passport text to clipboard.');
            }}
            className="min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-bold flex items-center justify-center gap-1.5"
          >
            <Copy className="w-4 h-4" /> Copy Text
          </button>
          <button
            type="button"
            onClick={async () => {
              const p = await buildFitnessPassport(passportSections, includeSensitive);
              downloadTextFile(
                `personall-fitness-passport-${new Date().toISOString().slice(0, 10)}.json`,
                JSON.stringify(p, null, 2),
                'application/json'
              );
              setPassportStatus('Downloaded Passport JSON.');
            }}
            className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] font-bold flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Export JSON
          </button>
        </div>
        {passportStatus && <p className="text-emerald-400">{passportStatus}</p>}
      </div>

      <FounderAnalyticsView />
    </div>
  );
};
