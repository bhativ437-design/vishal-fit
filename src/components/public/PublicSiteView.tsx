import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Calculator, CheckCircle2, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import { SEED_EXERCISES } from '../../data/exercises';
import { EDUCATIONAL_ARTICLES } from '../../data/educationalArticles';
import {
  captureAttributionFromUrl,
  deleteWaitlistEntry,
  getWaitlistEntries,
  submitWaitlistEntry,
} from '../../utils/waitlistAndAttribution';

interface Props {
  initialSection?: 'landing' | 'tools' | 'learn' | 'waitlist';
  onEnterApp: () => void;
}

export const PublicSiteView: React.FC<Props> = ({
  initialSection = 'landing',
  onEnterApp,
}) => {
  const [section, setSection] = useState<'landing' | 'tools' | 'learn' | 'waitlist'>(initialSection);
  const [variant, setVariant] = useState<'adaptive' | 'evidence'>('adaptive');

  const [toolSets, setToolSets] = useState(14);
  const [toolRestSec, setToolRestSec] = useState(90);
  const [toolCardioMin, setToolCardioMin] = useState(20);
  const [plannedWorkouts, setPlannedWorkouts] = useState(20);
  const [completedWorkouts, setCompletedWorkouts] = useState(16);
  const [replaceQuery, setReplaceQuery] = useState('chest');

  const [wlEmail, setWlEmail] = useState('');
  const [wlGoal, setWlGoal] = useState('Fat loss & strength');
  const [wlConsent, setWlConsent] = useState(false);
  const [wlMsg, setWlMsg] = useState('');
  const [wlList, setWlList] = useState(() => getWaitlistEntries());

  useMemo(() => {
    if (typeof window !== 'undefined') {
      captureAttributionFromUrl(window.location.search, variant);
    }
  }, [variant]);

  const estDurationMin = Math.round(toolSets * (0.75 + toolRestSec / 60) + toolCardioMin);
  const consistencyPct =
    plannedWorkouts > 0 ? Math.min(100, Math.round((completedWorkouts / plannedWorkouts) * 100)) : 0;

  const replacementMatches = SEED_EXERCISES.filter(
    (e) =>
      e.name.toLowerCase().includes(replaceQuery.toLowerCase()) ||
      e.primaryMuscle.toLowerCase().includes(replaceQuery.toLowerCase())
  ).slice(0, 4);

  return (
    <div className="min-h-screen bg-[#0A0D0F] text-[#F5F7FA]">
      <header className="border-b border-[#252f38] bg-[#12171b]/95 sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <img src="./logo-dark.svg" alt="Personall Fitness" className="h-6" />
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            {(
              [
                ['landing', 'Home'],
                ['tools', 'Free Tools'],
                ['learn', 'Learn'],
                ['waitlist', 'Beta'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setSection(k)}
                className={`min-h-[38px] px-2.5 rounded-lg font-semibold ${
                  section === k ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={onEnterApp}
              className="min-h-[38px] px-3 rounded-lg border border-emerald-500/40 text-emerald-300 font-semibold"
            >
              Open App
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6 text-xs">
        {section === 'landing' && (
          <div className="space-y-6">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400">Messaging Variant:</span>
              <button
                type="button"
                onClick={() => setVariant(variant === 'adaptive' ? 'evidence' : 'adaptive')}
                className="px-2.5 py-1 rounded-full border border-[#252f38] text-[11px] text-emerald-300"
              >
                {variant === 'adaptive' ? 'Adaptive Gym Focus' : 'Evidence & Transparency Focus'}
              </button>
            </div>

            <section className="rounded-3xl border border-[#252f38] bg-[#12171b] p-6 space-y-3">
              <p className="text-emerald-400 font-bold uppercase tracking-wider">
                Personall Fitness • Controlled Beta
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold leading-tight">
                {variant === 'adaptive'
                  ? 'Personall Fitness — workouts that adapt to your life.'
                  : 'Explainable, offline-first training backed by peer-reviewed science.'}
              </h1>
              <p className="text-sm text-slate-300">
                Train independently with confidence. Replace exercises when equipment is occupied, know when to increase your weights, and understand why every recommendation is made.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSection('waitlist')}
                  className="min-h-[44px] px-4 rounded-xl bg-emerald-500 text-slate-950 font-bold inline-flex items-center gap-1.5"
                >
                  Join Beta Waitlist <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onEnterApp}
                  className="min-h-[44px] px-4 rounded-xl border border-[#252f38] font-semibold inline-flex items-center gap-1.5"
                >
                  <Lock className="w-4 h-4 text-emerald-400" /> Login / Open App
                </button>
              </div>
            </section>

            <section className="grid sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[#252f38] bg-[#12171b] p-4 space-y-2">
                <img
                  src="./screenshots/03-home-dashboard.png"
                  alt="Personall Fitness Home Dashboard"
                  className="rounded-xl border border-[#252f38]"
                />
                <p className="font-bold">Clear Daily Focus</p>
                <p className="text-slate-400">One-tap Start Workout, recovery check-in, and attendance trends.</p>
              </div>
              <div className="rounded-2xl border border-[#252f38] bg-[#12171b] p-4 space-y-2">
                <img
                  src="./screenshots/05-exercise-replacement.png"
                  alt="Exercise Replacement Engine"
                  className="rounded-xl border border-[#252f38]"
                />
                <p className="font-bold">Gym Navigator & Smart Swaps</p>
                <p className="text-slate-400">Reorder free equipment first or swap to confirmed alternatives when machines are busy.</p>
              </div>
            </section>

            <section className="rounded-2xl border border-[#252f38] bg-[#12171b] p-4 space-y-1.5">
              <p className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" /> Privacy & Zero-Lock-In Commitment
              </p>
              <p className="text-slate-400">
                Offline-first IndexedDB storage, zero third-party ad trackers, and full JSON/CSV/Passport export anytime.
              </p>
            </section>
          </div>
        )}

        {section === 'tools' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Calculator className="w-5 h-5 text-emerald-400" />
              <h1 className="text-xl font-bold">Free Public Fitness Tools</h1>
            </div>

            <div className="rounded-2xl border border-[#252f38] bg-[#12171b] p-4 space-y-3">
              <h2 className="text-sm font-bold">Workout Duration & Volume Estimator</h2>
              <div className="grid grid-cols-3 gap-2">
                <label className="space-y-1">
                  <span>Working Sets</span>
                  <input
                    type="number"
                    value={toolSets}
                    onChange={(e) => setToolSets(Number(e.target.value) || 0)}
                    className="w-full min-h-[40px] rounded-xl border border-[#252f38] bg-[#1a2127] px-2 text-base"
                  />
                </label>
                <label className="space-y-1">
                  <span>Rest (sec)</span>
                  <input
                    type="number"
                    value={toolRestSec}
                    onChange={(e) => setToolRestSec(Number(e.target.value) || 0)}
                    className="w-full min-h-[40px] rounded-xl border border-[#252f38] bg-[#1a2127] px-2 text-base"
                  />
                </label>
                <label className="space-y-1">
                  <span>Cardio (min)</span>
                  <input
                    type="number"
                    value={toolCardioMin}
                    onChange={(e) => setToolCardioMin(Number(e.target.value) || 0)}
                    className="w-full min-h-[40px] rounded-xl border border-[#252f38] bg-[#1a2127] px-2 text-base"
                  />
                </label>
              </div>
              <p className="text-emerald-400 font-bold text-sm">
                Estimated Session Duration: ~{estDurationMin} minutes
              </p>
              <p className="text-[11px] text-slate-400">
                Formula: sets × (0.75 min execution + rest/60) + cardio minutes. Estimate only; actual gym wait times vary.
              </p>
            </div>

            <div className="rounded-2xl border border-[#252f38] bg-[#12171b] p-4 space-y-3">
              <h2 className="text-sm font-bold">Training Consistency Calculator</h2>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span>Completed Workouts</span>
                  <input
                    type="number"
                    value={completedWorkouts}
                    onChange={(e) => setCompletedWorkouts(Number(e.target.value) || 0)}
                    className="w-full min-h-[40px] rounded-xl border border-[#252f38] bg-[#1a2127] px-2 text-base"
                  />
                </label>
                <label className="space-y-1">
                  <span>Planned Workouts</span>
                  <input
                    type="number"
                    value={plannedWorkouts}
                    onChange={(e) => setPlannedWorkouts(Number(e.target.value) || 1)}
                    className="w-full min-h-[40px] rounded-xl border border-[#252f38] bg-[#1a2127] px-2 text-base"
                  />
                </label>
              </div>
              <p className="text-emerald-400 font-bold text-sm">
                Attendance Consistency: {consistencyPct}%
              </p>
            </div>

            <div className="rounded-2xl border border-[#252f38] bg-[#12171b] p-4 space-y-3">
              <h2 className="text-sm font-bold">Exercise Replacement Finder</h2>
              <input
                type="text"
                placeholder="Search muscle or exercise (e.g. chest, back)..."
                value={replaceQuery}
                onChange={(e) => setReplaceQuery(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#252f38] bg-[#1a2127] px-3 text-base"
              />
              <div className="space-y-1.5">
                {replacementMatches.map((ex) => (
                  <div key={ex.id} className="rounded-xl bg-[#1a2127] px-3 py-2">
                    <p className="font-semibold">{ex.name}</p>
                    <p className="text-[11px] text-slate-400">
                      {ex.primaryMuscle} • Pattern: {ex.movementPattern?.replace(/_/g, ' ')} • {ex.equipmentCategory}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === 'learn' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-400" />
              <h1 className="text-xl font-bold">Source-Verified Guides</h1>
            </div>
            {EDUCATIONAL_ARTICLES.map((art) => (
              <article key={art.id} className="rounded-2xl border border-[#252f38] bg-[#12171b] p-4 space-y-2">
                <h2 className="text-sm font-bold text-emerald-300">{art.title}</h2>
                <p className="text-slate-300">{art.summary}</p>
                {art.body.map((p, i) => (
                  <p key={i} className="text-slate-400">{p}</p>
                ))}
                <p className="text-[11px] text-slate-400 pt-1 border-t border-[#252f38]">
                  <strong>Sources:</strong> {art.sources.join(' • ')} | <strong>Limitations:</strong> {art.limitations}
                </p>
              </article>
            ))}
          </div>
        )}

        {section === 'waitlist' && (
          <div className="rounded-2xl border border-[#252f38] bg-[#12171b] p-5 space-y-3">
            <h1 className="text-lg font-bold">Controlled Beta Waitlist</h1>
            <p className="text-slate-400">
              Public registration remains closed during Founder & Controlled Beta. Register minimal details below with explicit consent, export, and deletion control.
            </p>
            <input
              type="email"
              placeholder="Email address"
              value={wlEmail}
              onChange={(e) => setWlEmail(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#252f38] bg-[#1a2127] px-3 text-base"
            />
            <input
              type="text"
              placeholder="Primary fitness goal"
              value={wlGoal}
              onChange={(e) => setWlGoal(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#252f38] bg-[#1a2127] px-3 text-base"
            />
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={wlConsent}
                onChange={(e) => setWlConsent(e.target.checked)}
                className="mt-1"
              />
              <span>I consent to storing my waitlist request locally/for beta invites (removable anytime).</span>
            </label>
            <button
              type="button"
              onClick={() => {
                const res = submitWaitlistEntry({
                  email: wlEmail,
                  goal: wlGoal,
                  consentAccepted: wlConsent,
                  variant,
                });
                setWlMsg(res.message);
                setWlList(getWaitlistEntries());
              }}
              className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-bold flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" /> Join Beta Waitlist
            </button>
            {wlMsg && <p className="text-emerald-400">{wlMsg}</p>}
            {wlList.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-[#252f38]">
                {wlList.map((w) => (
                  <div key={w.id} className="flex items-center justify-between rounded-xl bg-[#1a2127] px-3 py-2">
                    <span>{w.email} ({w.attribution.landingVariant})</span>
                    <button
                      type="button"
                      onClick={() => {
                        deleteWaitlistEntry(w.email);
                        setWlList(getWaitlistEntries());
                      }}
                      aria-label={`Delete waitlist ${w.email}`}
                      className="text-rose-300 flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
