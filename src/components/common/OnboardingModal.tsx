import React, { useState } from 'react';
import { db } from '../../db/database';
import type { UserProfile } from '../../types/fitness';
import { getKolkataTodayStr } from '../../utils/date';
import { ProgressiveOnboardingModal } from './ProgressiveOnboardingModal';

interface Props {
  profile: UserProfile;
  onComplete: () => void;
}

export const OnboardingModal: React.FC<Props> = ({ profile, onComplete }) => {
  const [age, setAge] = useState(profile.exactAge ? String(profile.exactAge) : '');
  const [heightCm, setHeightCm] = useState(
    profile.exactHeightCm ? String(profile.exactHeightCm) : ''
  );
  const [weightKg, setWeightKg] = useState(
    profile.exactCurrentWeightKg ? String(profile.exactCurrentWeightKg) : ''
  );
  const [waistCm, setWaistCm] = useState(
    profile.exactWaistCm ? String(profile.exactWaistCm) : ''
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showGuided, setShowGuided] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsedAge = Number(age);
    const parsedHeight = Number(heightCm);
    const parsedWeight = Number(weightKg);
    const parsedWaist = Number(waistCm);

    if (!Number.isFinite(parsedAge) || parsedAge < 16 || parsedAge > 90) {
      setError('Please enter your exact age (16–90 years).');
      return;
    }
    if (!Number.isFinite(parsedHeight) || parsedHeight < 130 || parsedHeight > 230) {
      setError('Please enter your exact height in cm (e.g. 184).');
      return;
    }
    if (!Number.isFinite(parsedWeight) || parsedWeight < 40 || parsedWeight > 250) {
      setError('Please enter your exact current weight in kg.');
      return;
    }
    if (!Number.isFinite(parsedWaist) || parsedWaist < 50 || parsedWaist > 200) {
      setError('Please enter your exact waist measurement in cm.');
      return;
    }

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const today = getKolkataTodayStr();
      await db.userProfiles.update(profile.id, {
        exactAge: parsedAge,
        exactHeightCm: parsedHeight,
        exactCurrentWeightKg: parsedWeight,
        exactWaistCm: parsedWaist,
        onboardingCompleted: true,
        updatedAt: now,
      });

      await db.bodyMeasurements.put({
        id: `bm-init-${today}`,
        date: today,
        weightKg: parsedWeight,
        waistCm: parsedWaist,
        notes: 'Initial onboarding baseline',
        createdAt: now,
        updatedAt: now,
      });

      onComplete();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-6 shadow-2xl space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Welcome, {profile.name}
          </p>
          <h1 id="onboarding-title" className="text-2xl font-bold tracking-tight">
            Set Your Exact Baseline
          </h1>
          <p className="text-sm text-[var(--vf-text-muted)]">
            Your profile is preconfigured for Hype The Gym (Sector 45, Gurugram). Enter your exact
            starting measurements below — we never invent numbers from ranges.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--vf-text-muted)]">
                Exact Age (yrs)
              </span>
              <input
                type="number"
                inputMode="numeric"
                placeholder="e.g. 27"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                required
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-[var(--vf-text)] focus:outline-none focus:border-emerald-500"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--vf-text-muted)]">
                Height (cm)
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                placeholder="e.g. 184"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                required
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-[var(--vf-text)] focus:outline-none focus:border-emerald-500"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--vf-text-muted)]">
                Current Weight (kg)
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                placeholder="e.g. 104.5"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-[var(--vf-text)] focus:outline-none focus:border-emerald-500"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--vf-text-muted)]">
                Waist (cm)
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                placeholder="e.g. 102"
                value={waistCm}
                onChange={(e) => setWaistCm(e.target.value)}
                required
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-[var(--vf-text)] focus:outline-none focus:border-emerald-500"
              />
            </label>
          </div>

          {error && (
            <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] transition text-black font-bold text-base"
          >
            {saving ? 'Saving...' : 'Save & Enter Personall Fitness'}
          </button>

          <button
            type="button"
            onClick={() => setShowGuided(true)}
            className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] text-xs font-semibold text-emerald-400"
          >
            Or Use 6-Stage Guided Personalisation (Skip Optional Steps)
          </button>
        </form>
      </div>

      <ProgressiveOnboardingModal
        open={showGuided}
        profile={profile}
        preserveExistingProgramme={profile.id === 'profile-vishal'}
        onClose={() => setShowGuided(false)}
        onCompleted={() => {
          setShowGuided(false);
          onComplete();
        }}
      />
    </div>
  );
};
