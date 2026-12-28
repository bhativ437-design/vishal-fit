import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Presentation, X } from 'lucide-react';

const DEMO_STEPS = [
  {
    title: '1. Personalised Onboarding',
    metric: 'Demo Profile: Alex R. • Goal: Fat loss & strength',
    body: 'Collects only relevant training goals, equipment access, and optional baseline measurements without inventing numbers.',
  },
  {
    title: '2. Today’s Workout & Customisable Home',
    metric: 'Demo Schedule: Mon Pull • Tue Legs • Wed Push',
    body: 'Modular home dashboard with configurable widgets, Asia/Kolkata scheduling, and one-tap Start Workout.',
  },
  {
    title: '3. Live Gym Mode',
    metric: 'Demo Latency: Instant IndexedDB write per set',
    body: 'Distraction-minimised logging with large +/- controls, RIR selector, warm-up/working set distinction, and screen wake lock.',
  },
  {
    title: '4. Interactive Exercise Replacement',
    metric: '12 replacement reasons • 4 duration scopes',
    body: 'Ranks alternatives by movement pattern, confirmed gym equipment, and preferences — never blindly copying weights.',
  },
  {
    title: '5. Gym Navigator',
    metric: 'Real-time occupied equipment reordering',
    body: 'Mark occupied machines and automatically reorder free-equipment exercises first while preserving completed sets.',
  },
  {
    title: '6. Adaptive Double Progression',
    metric: 'Demo: Lat Pulldown 30kg × 12/12/12 @ 2 RIR → +5kg',
    body: 'Deterministic progression engine requiring user confirmation and halting increases when form is poor or pain is reported.',
  },
  {
    title: '7. Interactive Anatomical Muscle Map',
    metric: 'Direct vs Secondary Exposure',
    body: 'Front & back SVG muscle maps distinguish direct working sets from secondary involvement without clinical overclaims.',
  },
  {
    title: '8. Personall Coach & Zero-Cost ChatGPT',
    metric: '0.00 INR / $0 API cost',
    body: 'Deterministic Local Smart Coach handles routine gym intents offline, with privacy-previewed ChatGPT handoff & Zod JSON import.',
  },
  {
    title: '9. Personall Science & Provenance',
    metric: '6 Peer-Reviewed Sources • Verified DOIs',
    body: 'Every core rule links to ACSM, WHO, or peer-reviewed meta-analyses with explicit evidence strength and limitations.',
  },
  {
    title: '10. Transformation Analytics & Reports',
    metric: 'Demo 4-Wk Attendance: 18/20 (90%)',
    body: '7-day rolling weight average, waist trends, PR separation, and printable monthly transformation reports.',
  },
  {
    title: '11. Personall Fitness Passport',
    metric: 'Portable JSON / Text / CSV',
    body: 'User-owned portable fitness context with explicit privacy preview (progress photos excluded by default).',
  },
  {
    title: '12. Next-Block Programme Generator',
    metric: 'Rule-based + ChatGPT JSON import',
    body: 'Generates conservative next 4-week blocks respecting preferences and equipment without overwriting history.',
  },
  {
    title: '13. Privacy & Data Ownership',
    metric: 'Local-First IndexedDB • Zero Tracking',
    body: 'No third-party ad SDKs, no mandatory cloud lock-in, full JSON/CSV backup & duplicate-safe restore.',
  },
  {
    title: '14. Commercial Scalability Roadmap',
    metric: 'Stage A (Founder Beta) → B (Demo) → C (Launch)',
    body: 'Repository-ready schema prepared for future multi-user auth, cloud sync, and trainer-authored programmes.',
  },
];

export const ShowcaseModeModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [step, setStep] = useState(0);
  const current = DEMO_STEPS[step]!;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Personall Investor Showcase Mode"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-emerald-500/40 bg-[var(--vf-surface)] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Presentation className="w-5 h-5 text-emerald-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300">
              DEMONSTRATION DATA (ISOLATED)
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit Showcase Mode"
            className="min-w-[40px] min-h-[40px] rounded-xl border border-[var(--vf-border)] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-xs text-[var(--vf-text-muted)]">
            Personall Showcase • Step {step + 1} of {DEMO_STEPS.length}
          </p>
          <h2 className="text-xl font-bold">{current.title}</h2>
          <p className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
            {current.metric}
          </p>
          <p className="text-sm text-[var(--vf-text-muted)] leading-relaxed">
            {current.body}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="min-h-[44px] px-4 rounded-xl border border-[var(--vf-border)] text-xs font-semibold flex items-center gap-1 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Prev</span>
          </button>
          <button
            type="button"
            onClick={() =>
              step === DEMO_STEPS.length - 1 ? onClose() : setStep((s) => s + 1)
            }
            className="min-h-[44px] px-4 rounded-xl bg-emerald-500 text-black text-xs font-bold flex items-center gap-1"
          >
            <span>{step === DEMO_STEPS.length - 1 ? 'Exit Showcase' : 'Next'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
