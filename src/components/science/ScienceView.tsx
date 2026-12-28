import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertCircle, BookCheck, ExternalLink, HelpCircle } from 'lucide-react';
import { db } from '../../db/database';
import { EVIDENCE_SOURCES, SCIENTIFIC_CLAIMS } from '../../utils/science';

const WHY_THIS_ITEMS = [
  {
    q: 'Why these repetitions (8–12 or 12–15)?',
    a: 'Research support: ACSM (2009) supports 8–12 RM for novice/intermediate hypertrophy and strength, while calves/endurance exercises use 12–15. Product heuristic: starting with 2 sets in Week 1 limits soreness.',
  },
  {
    q: 'Why this rest duration (60–120s)?',
    a: 'Research support: 1–2 min rest intervals balance hypertrophy stimulus and session duration. Product heuristic: 90–120s for multi-joint compounds, 60–90s for isolations.',
  },
  {
    q: 'Why double progression + 2 RIR?',
    a: 'Research support: Zourdos et al. (2016) validates RIR-based autoregulation. Product heuristic: we require all working sets at top reps with >= 2 RIR and solid form before suggesting the smallest weight step-up.',
  },
];

export const ScienceView: React.FC = () => {
  const sourceMap = new Map(EVIDENCE_SOURCES.map((s) => [s.id, s]));
  const [issueType, setIssueType] = useState('Broken video link');
  const [issueDetail, setIssueDetail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const reports = useLiveQuery(
    () =>
      db.founderFeedback
        .filter((f) => f.category === 'content')
        .reverse()
        .toArray(),
    []
  );

  const submitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueDetail.trim()) return;
    const now = new Date().toISOString();
    await db.founderFeedback.put({
      id: `corr-${Date.now()}`,
      screen: 'Science / Content',
      category: 'content',
      severity: 'medium',
      description: `[${issueType}] ${issueDetail.trim()}`,
      status: 'open', // Held in moderation queue; never auto-published
      appVersion: '2.1.0-personall-beta',
      createdAt: now,
      updatedAt: now,
    });
    setIssueDetail('');
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-2">
        <div className="flex items-center gap-2">
          <BookCheck className="w-5 h-5 text-emerald-400" />
          <h2 className="text-base font-bold">Personall Science — Evidence & Provenance</h2>
        </div>
        <p className="text-xs text-[var(--vf-text-muted)]">
          Every core training recommendation maps to verified peer-reviewed literature or public health guidelines. General scientific support does not guarantee individual transformation outcomes.
        </p>
      </div>

      <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-2.5 text-xs">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-bold">Why This? — Research Evidence vs. Product Heuristics</h3>
        </div>
        {WHY_THIS_ITEMS.map((item) => (
          <div key={item.q} className="rounded-xl bg-[var(--vf-surface-elevated)] p-3 space-y-1">
            <p className="font-semibold text-emerald-300">{item.q}</p>
            <p className="text-[var(--vf-text-muted)]">{item.a}</p>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        {SCIENTIFIC_CLAIMS.map((clm) => (
          <div
            key={clm.id}
            className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-2 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold uppercase tracking-wider text-emerald-400">
                {clm.evidenceStrength}
              </span>
              <span className="text-[11px] text-[var(--vf-text-muted)]">
                Verified {clm.reviewDate}
              </span>
            </div>
            <p className="text-sm font-semibold">{clm.claim}</p>
            <p className="text-[var(--vf-text-muted)]">
              <strong>Caveats:</strong> {clm.caveats}
            </p>
            <div className="space-y-1 pt-1 border-t border-[var(--vf-border)]">
              {clm.sourceIds.map((sid) => {
                const src = sourceMap.get(sid);
                if (!src) return null;
                return (
                  <a
                    key={sid}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 text-emerald-300 hover:underline py-1"
                  >
                    <span className="truncate">
                      {src.organisation} ({src.publicationDate}) — {src.title}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={submitCorrection}
        className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3 text-xs"
      >
        <div className="flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-bold">Report Content or Evidence Correction</h3>
        </div>
        <p className="text-[var(--vf-text-muted)]">
          Reports enter a moderation queue (<code>status: open</code>) and are never auto-published without verification.
        </p>
        <select
          aria-label="Correction category"
          value={issueType}
          onChange={(e) => setIssueType(e.target.value)}
          className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3"
        >
          <option>Incorrect exercise instructions</option>
          <option>Incorrect muscle mapping</option>
          <option>Broken video link</option>
          <option>Unsupported claim</option>
          <option>Outdated reference</option>
          <option>Incorrect calculation</option>
        </select>
        <textarea
          rows={2}
          placeholder="Describe the issue and reference..."
          value={issueDetail}
          onChange={(e) => setIssueDetail(e.target.value)}
          className="w-full rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] p-2.5"
        />
        <button
          type="submit"
          className="w-full min-h-[44px] rounded-xl bg-amber-500 text-slate-950 font-bold"
        >
          Submit for Moderation Review
        </button>
        {submitted && (
          <p className="text-emerald-400">Correction queued for review (not auto-published).</p>
        )}
        {reports && reports.length > 0 && (
          <div className="space-y-1 pt-2 border-t border-[var(--vf-border)]">
            <p className="font-semibold text-[var(--vf-text-muted)]">
              Moderation Queue ({reports.length})
            </p>
            {reports.slice(0, 3).map((r) => (
              <div key={r.id} className="rounded-xl bg-[var(--vf-surface-elevated)] px-3 py-2">
                <span className="text-amber-300 font-semibold">[{r.status}]</span> {r.description}
              </div>
            ))}
          </div>
        )}
      </form>
    </div>
  );
};
