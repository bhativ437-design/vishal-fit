import React from 'react';
import { FileText, Shield, X } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
}

export const PrivacyAndLegalModal: React.FC<Props> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Privacy Policy and Terms of Use"
      className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-3"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-5 space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold">Privacy & Terms (Draft)</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy and legal modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-[var(--vf-border)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-amber-200 font-semibold">
          DRAFT LEGAL DOCUMENTS — Marked for professional legal review before public commercial launch.
        </div>

        <section className="space-y-1.5">
          <h3 className="text-sm font-bold flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-emerald-400" /> Local vs. Cloud Storage
          </h3>
          <p className="text-[var(--vf-text-muted)]">
            By default, Personall Fitness stores all workouts, measurements, habits, check-ins, and progress photographs locally on your device in IndexedDB. Optional cloud synchronisation only runs when you explicitly sign in and enable sync. Progress photographs stay local-only unless separately approved.
          </p>
        </section>

        <section className="space-y-1.5">
          <h3 className="text-sm font-bold">Draft Privacy Policy (v0.1-draft)</h3>
          <ul className="list-disc pl-4 space-y-1 text-[var(--vf-text-muted)]">
            <li>Zero third-party ad networks, trackers, or data brokers.</li>
            <li>Optional ChatGPT consultation prompts are shown to you in full before you copy them.</li>
            <li>You can export a complete JSON/CSV backup or delete your account credentials at any time.</li>
          </ul>
        </section>

        <section className="space-y-1.5">
          <h3 className="text-sm font-bold">Draft Terms of Use (v0.1-draft)</h3>
          <ul className="list-disc pl-4 space-y-1 text-[var(--vf-text-muted)]">
            <li>Personall Fitness is an educational training companion, not a medical device or clinical diagnosis tool.</li>
            <li>Stop exercising and seek qualified medical advice if you experience chest pain, dizziness, or sharp joint pain.</li>
          </ul>
        </section>
      </div>
    </div>
  );
};
