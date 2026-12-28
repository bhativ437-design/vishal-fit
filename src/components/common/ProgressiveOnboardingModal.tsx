import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';
import { db } from '../../db/database';
import type { DayOfWeek, EquipmentCategory, UserProfile } from '../../types/fitness';
import type {
  ExperienceLevel,
  FitnessGoal,
  LimitationArea,
  OnboardingDraft,
  TrainingEnvironment,
} from '../../types/onboarding';
import { getKolkataTodayStr } from '../../utils/date';
import {
  generatePersonalisedProgramme,
  logActivationEvent,
  saveIsolatedUserProgramme,
} from '../../utils/programmeRecommender';

const DRAFT_KEY = 'personall_onboarding_draft_v1';

const ALL_GOALS: Array<{ id: FitnessGoal; label: string }> = [
  { id: 'fat_loss', label: 'Fat loss' },
  { id: 'muscle_development', label: 'Muscle development' },
  { id: 'strength', label: 'Strength' },
  { id: 'general_fitness', label: 'General fitness' },
  { id: 'cardiovascular_endurance', label: 'Cardiovascular endurance' },
  { id: 'improved_mobility', label: 'Improved mobility' },
  { id: 'consistency', label: 'Consistency' },
  { id: 'sports_conditioning', label: 'Sports conditioning' },
  { id: 'maintenance', label: 'Maintenance' },
];

const EXPERIENCE_LEVELS: Array<{ id: ExperienceLevel; label: string }> = [
  { id: 'complete_beginner', label: 'Complete beginner' },
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
];

const ENVIRONMENTS: Array<{ id: TrainingEnvironment; label: string }> = [
  { id: 'commercial_gym', label: 'Commercial gym' },
  { id: 'home_gym', label: 'Home gym' },
  { id: 'dumbbells_only', label: 'Dumbbells only' },
  { id: 'bodyweight', label: 'Bodyweight' },
  { id: 'limited_equipment', label: 'Limited equipment' },
  { id: 'multiple_locations', label: 'Multiple gym locations' },
];

const EQUIP_CATEGORIES: Array<{ id: EquipmentCategory; label: string }> = [
  { id: 'machine', label: 'Machines' },
  { id: 'dumbbell', label: 'Dumbbells' },
  { id: 'cable', label: 'Cables' },
  { id: 'barbell', label: 'Barbells' },
  { id: 'bodyweight', label: 'Bodyweight' },
  { id: 'cardio', label: 'Cardio' },
];

const DAY_OPTS: Array<{ dow: DayOfWeek; label: string }> = [
  { dow: 1, label: 'Mon' },
  { dow: 2, label: 'Tue' },
  { dow: 3, label: 'Wed' },
  { dow: 4, label: 'Thu' },
  { dow: 5, label: 'Fri' },
  { dow: 6, label: 'Sat' },
  { dow: 0, label: 'Sun' },
];

function loadInitialDraft(): OnboardingDraft {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) return JSON.parse(raw) as OnboardingDraft;
  } catch {
    // ignore malformed draft
  }
  return {
    currentStep: 1,
    primaryGoal: 'fat_loss',
    secondaryGoals: ['consistency'],
    experienceLevel: 'beginner',
    ageRange: '26–29',
    environment: 'commercial_gym',
    availableEquipmentCategories: ['machine', 'dumbbell', 'cable', 'cardio'],
    preferredDays: [1, 2, 3, 4, 5],
    preferredDurationMin: 60,
    preferredModalities: ['machine', 'dumbbell', 'cable'],
    cardioPreference: 'cycling_and_treadmill',
    consistencyChallenge: 'Maintaining gym consistency & crowded evenings',
    dietaryPreference: 'Indian vegetarian with optional eggs',
    sleepHoursTypical: 7,
    limitations: ['none'],
    units: 'metric',
    timezone: 'Asia/Kolkata',
    language: 'en-IN',
    updatedAt: new Date().toISOString(),
  };
}

interface Props {
  open: boolean;
  profile: UserProfile;
  userId?: string;
  preserveExistingProgramme?: boolean;
  onClose: () => void;
  onCompleted: () => void;
}

export const ProgressiveOnboardingModal: React.FC<Props> = ({
  open,
  profile,
  userId = 'user-local',
  preserveExistingProgramme = false,
  onClose,
  onCompleted,
}) => {
  const [draft, setDraft] = useState<OnboardingDraft>(() => loadInitialDraft());
  const [applyNewProgramme, setApplyNewProgramme] = useState(!preserveExistingProgramme);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      logActivationEvent('onboarding_started').catch(() => {});
    }
  }, [open]);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // ignore storage quota errors
    }
  }, [draft]);

  const plan = useMemo(() => generatePersonalisedProgramme(draft), [draft]);

  if (!open) return null;

  const update = (patch: Partial<OnboardingDraft>) =>
    setDraft((prev) => ({ ...prev, ...patch, updatedAt: new Date().toISOString() }));

  const toggleDay = (dow: DayOfWeek) => {
    const exists = draft.preferredDays.includes(dow);
    const next = exists
      ? draft.preferredDays.filter((d) => d !== dow)
      : [...draft.preferredDays, dow];
    update({ preferredDays: next });
  };

  const toggleEquip = (cat: EquipmentCategory) => {
    const exists = draft.availableEquipmentCategories.includes(cat);
    const next = exists
      ? draft.availableEquipmentCategories.filter((c) => c !== cat)
      : [...draft.availableEquipmentCategories, cat];
    update({ availableEquipmentCategories: next });
  };

  const toggleLimitation = (lim: LimitationArea) => {
    if (lim === 'none') {
      update({ limitations: ['none'] });
      return;
    }
    const base = draft.limitations.filter((l) => l !== 'none');
    const next = base.includes(lim) ? base.filter((l) => l !== lim) : [...base, lim];
    update({ limitations: next.length === 0 ? ['none'] : next });
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const today = getKolkataTodayStr();
      await db.userProfiles.update(profile.id, {
        primaryGoal: draft.primaryGoal.replace(/_/g, ' '),
        secondaryGoals: draft.secondaryGoals.map((g) => g.replace(/_/g, ' ')),
        experience: `${draft.experienceLevel.replace(/_/g, ' ')} (self-reported)`,
        ageRange: draft.ageRange,
        exactAge: draft.exactAge ?? profile.exactAge,
        exactHeightCm: draft.exactHeightCm ?? profile.exactHeightCm,
        exactCurrentWeightKg: draft.exactCurrentWeightKg ?? profile.exactCurrentWeightKg,
        exactWaistCm: draft.exactWaistCm ?? profile.exactWaistCm,
        preferredDurationMin: `${draft.preferredDurationMin} minutes`,
        diet: draft.dietaryPreference,
        majorChallenge: draft.consistencyChallenge,
        timezone: draft.timezone,
        onboardingCompleted: true,
        updatedAt: now,
      });

      if (draft.exactCurrentWeightKg || draft.exactWaistCm) {
        await db.bodyMeasurements.put({
          id: `bm-onboard-${today}`,
          date: today,
          weightKg: draft.exactCurrentWeightKg ?? undefined,
          waistCm: draft.exactWaistCm ?? undefined,
          notes: 'Guided onboarding baseline',
          createdAt: now,
          updatedAt: now,
        });
      }

      if (applyNewProgramme) {
        await saveIsolatedUserProgramme({ userId, plan });
      }

      await logActivationEvent('onboarding_completed', {
        goal: draft.primaryGoal,
        environment: draft.environment,
        appliedNewProgramme: applyNewProgramme,
      });
      localStorage.removeItem(DRAFT_KEY);
      onCompleted();
    } finally {
      setSaving(false);
    }
  };

  const totalSteps = 6;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Personalised Guided Onboarding"
      className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-3"
    >
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-5 space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              Step {draft.currentStep} of {totalSteps}
            </p>
            <h2 className="text-base font-bold">Personalise Personall Fitness</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guided onboarding"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-[var(--vf-border)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="h-1.5 rounded-full bg-[var(--vf-surface-elevated)] overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all"
            style={{ width: `${(draft.currentStep / totalSteps) * 100}%` }}
          />
        </div>

        {draft.currentStep === 1 && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold">Welcome & Goals</h3>
            <p className="text-[var(--vf-text-muted)]">
              Answer only what helps right now—optional steps can be skipped and edited anytime in Profile.
            </p>
            <label className="block space-y-1">
              <span className="font-semibold">Primary Fitness Goal</span>
              <select
                value={draft.primaryGoal}
                onChange={(e) => update({ primaryGoal: e.target.value as FitnessGoal })}
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3"
              >
                {ALL_GOALS.map((g) => (
                  <option key={g.id} value={g.id}>{g.label}</option>
                ))}
              </select>
            </label>
            <div className="space-y-1">
              <span className="font-semibold">Self-Reported Experience Level</span>
              <p className="text-[11px] text-[var(--vf-text-muted)]">
                Experience levels are self-reported and guide conservative starting sets.
              </p>
              <div className="grid grid-cols-2 gap-2">
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => update({ experienceLevel: lvl.id })}
                    className={`min-h-[44px] rounded-xl border px-2 font-semibold ${
                      draft.experienceLevel === lvl.id
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                        : 'border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]'
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {draft.currentStep === 2 && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold">Age & Optional Body Measurements</h3>
            <p className="text-[11px] text-[var(--vf-text-muted)]">
              Optional—skip any measurement you prefer not to enter now. We never fabricate numbers.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span>Age Range</span>
                <input
                  type="text"
                  value={draft.ageRange}
                  onChange={(e) => update({ ageRange: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-base"
                />
              </label>
              <label className="space-y-1">
                <span>Height (cm, optional)</span>
                <input
                  type="number"
                  value={draft.exactHeightCm ?? ''}
                  onChange={(e) => update({ exactHeightCm: e.target.value ? Number(e.target.value) : null })}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-base"
                />
              </label>
              <label className="space-y-1">
                <span>Weight (kg, optional)</span>
                <input
                  type="number"
                  value={draft.exactCurrentWeightKg ?? ''}
                  onChange={(e) => update({ exactCurrentWeightKg: e.target.value ? Number(e.target.value) : null })}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-base"
                />
              </label>
              <label className="space-y-1">
                <span>Waist (cm, optional)</span>
                <input
                  type="number"
                  value={draft.exactWaistCm ?? ''}
                  onChange={(e) => update({ exactWaistCm: e.target.value ? Number(e.target.value) : null })}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-base"
                />
              </label>
            </div>
          </div>
        )}

        {draft.currentStep === 3 && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold">Training Environment & Equipment</h3>
            <div className="grid grid-cols-2 gap-2">
              {ENVIRONMENTS.map((env) => (
                <button
                  key={env.id}
                  type="button"
                  onClick={() => update({ environment: env.id })}
                  className={`min-h-[44px] rounded-xl border px-2 font-semibold ${
                    draft.environment === env.id
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                      : 'border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]'
                  }`}
                >
                  {env.label}
                </button>
              ))}
            </div>
            <div className="space-y-1">
              <span className="font-semibold">Available Equipment</span>
              <div className="flex flex-wrap gap-1.5">
                {EQUIP_CATEGORIES.map((eq) => (
                  <button
                    key={eq.id}
                    type="button"
                    onClick={() => toggleEquip(eq.id)}
                    className={`min-h-[38px] px-3 rounded-xl border font-semibold ${
                      draft.availableEquipmentCategories.includes(eq.id)
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                        : 'border-[var(--vf-border)]'
                    }`}
                  >
                    {eq.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {draft.currentStep === 4 && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold">Schedule, Duration & Cardio</h3>
            <div className="flex flex-wrap gap-1.5">
              {DAY_OPTS.map((d) => (
                <button
                  key={d.dow}
                  type="button"
                  onClick={() => toggleDay(d.dow)}
                  className={`min-h-[44px] px-3 rounded-xl border font-semibold ${
                    draft.preferredDays.includes(d.dow)
                      ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                      : 'border-[var(--vf-border)]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
            <label className="block space-y-1">
              <span>Preferred Workout Duration (minutes)</span>
              <input
                type="number"
                min={20}
                max={90}
                value={draft.preferredDurationMin}
                onChange={(e) => update({ preferredDurationMin: Number(e.target.value) || 45 })}
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-base"
              />
            </label>
            <label className="block space-y-1">
              <span>Cardio Preference</span>
              <select
                value={draft.cardioPreference}
                onChange={(e) =>
                  update({
                    cardioPreference: e.target.value as OnboardingDraft['cardioPreference'],
                  })
                }
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3"
              >
                <option value="cycling_and_treadmill">Cycling & Treadmill Walking</option>
                <option value="walking_only">Treadmill / Walking Only</option>
                <option value="cycling_only">Stationary Cycling Only</option>
                <option value="minimal">Minimal Cardio</option>
              </select>
            </label>
          </div>
        )}

        {draft.currentStep === 5 && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold">Lifestyle, Recovery & Exercise Readiness</h3>
            <label className="block space-y-1">
              <span>Main Consistency Challenge</span>
              <input
                type="text"
                value={draft.consistencyChallenge}
                onChange={(e) => update({ consistencyChallenge: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-base"
              />
            </label>
            <label className="block space-y-1">
              <span>Dietary Preference</span>
              <input
                type="text"
                value={draft.dietaryPreference}
                onChange={(e) => update({ dietaryPreference: e.target.value })}
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-base"
              />
            </label>
            <div className="space-y-1">
              <span className="font-semibold">Relevant Limitations / Readiness</span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['none', 'None'],
                    ['knee_sensitivity', 'Knee sensitivity'],
                    ['lower_back_sensitivity', 'Lower back sensitivity'],
                    ['shoulder_sensitivity', 'Shoulder sensitivity'],
                    ['concerning_symptoms', 'Chest pain / dizziness / acute pain'],
                  ] as Array<[LimitationArea, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleLimitation(id)}
                    className={`min-h-[38px] px-3 rounded-xl border font-semibold ${
                      draft.limitations.includes(id)
                        ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                        : 'border-[var(--vf-border)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {draft.limitations.includes('concerning_symptoms') && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-rose-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Do not start training through chest pain, dizziness, or acute joint pain. Consult a qualified physician or physiotherapist first.
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {draft.currentStep === 6 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-emerald-400 font-bold">
              <Sparkles className="w-4 h-4" /> Recommended Programme Preview
            </div>
            <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] p-3 space-y-1.5">
              <p className="font-bold text-sm">{plan.programmeName}</p>
              <p className="text-emerald-300 font-semibold">{plan.splitSummary}</p>
              <p className="text-[var(--vf-text-muted)]">{plan.rationale}</p>
              <p className="text-[11px] text-[var(--vf-text-muted)]">{plan.startingWeightPolicy}</p>
            </div>
            {plan.safetyGuidance.map((note, idx) => (
              <p key={idx} className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl p-2">
                {note}
              </p>
            ))}
            {preserveExistingProgramme && (
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={applyNewProgramme}
                  onChange={(e) => setApplyNewProgramme(e.target.checked)}
                  className="mt-1"
                />
                <span>
                  Replace my active programme with this generated plan (unchecked preserves my current Month 01 programme).
                </span>
              </label>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-2">
          <button
            type="button"
            disabled={draft.currentStep === 1}
            onClick={() => update({ currentStep: Math.max(1, draft.currentStep - 1) })}
            className="min-h-[44px] px-3 rounded-xl border border-[var(--vf-border)] flex items-center gap-1 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </button>
          {draft.currentStep < totalSteps ? (
            <button
              type="button"
              onClick={() => {
                const next = draft.currentStep + 1;
                if (next === totalSteps) {
                  logActivationEvent('programme_previewed').catch(() => {});
                }
                update({ currentStep: next });
              }}
              className="min-h-[44px] px-4 rounded-xl bg-emerald-500 text-slate-950 font-semibold flex items-center gap-1"
            >
              Next / Skip Optional <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleFinish}
              className="min-h-[44px] px-4 rounded-xl bg-emerald-500 text-slate-950 font-semibold flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" /> {saving ? 'Saving...' : 'Approve & Enter Dashboard'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
