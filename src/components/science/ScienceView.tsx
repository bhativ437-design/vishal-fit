import React from 'react';
import { BookCheck, ExternalLink } from 'lucide-react';
import { EVIDENCE_SOURCES, SCIENTIFIC_CLAIMS } from '../../utils/science';

export const ScienceView: React.FC = () => {
  const sourceMap = new Map(EVIDENCE_SOURCES.map((s) => [s.id, s]));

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
    </div>
  );
};
