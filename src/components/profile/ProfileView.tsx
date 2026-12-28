import React, { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bell,
  BookOpen,
  Calendar,
  Copy,
  Download,
  Dumbbell,
  Moon,
  Plus,
  Presentation,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { db } from '../../db/database';
import { ProgrammeImportSchema } from '../../schemas/programmeSchema';
import type { EquipmentStatus, Exercise, MuscleGroup } from '../../types/fitness';
import {
  analyzeCrowdingPatterns,
  analyzeSmartRotations,
} from '../../utils/adaptationEngine';
import {
  downloadTextFile,
  exportFullBackupJson,
  exportMeasurementsCsv,
  exportWorkoutsCsv,
  generateGymScheduleIcs,
  importBackupJson,
} from '../../utils/backup';
import {
  computeProgrammeEndDate,
  getDayOfWeekFromStr,
  getKolkataTodayStr,
} from '../../utils/date';
import { BetaAndPassportView } from '../feedback/BetaAndPassportView';
import { HabitsView } from '../habits/HabitsView';
import { ScienceView } from '../science/ScienceView';
import { ShowcaseModeModal } from '../showcase/ShowcaseModeModal';
import { ExerciseDetailSheet } from '../workout/ExerciseDetailSheet';
import { AuthModal } from '../auth/AuthModal';
import { FounderMigrationModal } from '../auth/FounderMigrationModal';
import { PrivacyAndLegalModal } from '../auth/PrivacyAndLegalModal';
import { ProgressiveOnboardingModal } from '../common/ProgressiveOnboardingModal';
import { GrowthAndCommunityModal } from '../social/GrowthAndCommunityModal';
import { AdminAndBusinessModal } from '../admin/AdminAndBusinessModal';
import type { AuthSession } from '../../types/auth';
import { enterGuestMode, getActiveSession } from '../../utils/authEngine';
import { getLastSuccessfulSyncAt } from '../../utils/syncEngine';

type ProfileSection =
  | 'general'
  | 'habits'
  | 'library'
  | 'equipment'
  | 'programmes'
  | 'science'
  | 'beta'
  | 'backup'
  | 'ios';

export const ProfileView: React.FC<{ initialSection?: 'general' | 'habits' }> = ({
  initialSection,
}) => {
  const [section, setSection] = useState<ProfileSection>(initialSection ?? 'general');
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [showShowcase, setShowShowcase] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showMigrationModal, setShowMigrationModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showGuidedOnboarding, setShowGuidedOnboarding] = useState(false);
  const [showGrowthModal, setShowGrowthModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [authSession, setAuthSession] = useState<AuthSession | null>(
    () => getActiveSession() ?? enterGuestMode()
  );
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | 'All'>('All');
  const [newEqName, setNewEqName] = useState('');
  const [crowdLevel, setCrowdLevel] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [waitMin, setWaitMin] = useState('5');
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (initialSection) setSection(initialSection);
  }, [initialSection]);

  const profile = useLiveQuery(() => db.userProfiles.toCollection().first(), []);
  const settings = useLiveQuery(() => db.userSettings.toCollection().first(), []);
  const equipment = useLiveQuery(() => db.equipment.toArray(), []);
  const exercises = useLiveQuery(() => db.exercises.toArray(), []);
  const programmes = useLiveQuery(() => db.programmes.toArray(), []);
  const reminders = useLiveQuery(() => db.reminderSettings.toCollection().first(), []);
  const preferences = useLiveQuery(() => db.exercisePreferences.toArray(), []);
  const exerciseSessions = useLiveQuery(() => db.exerciseSessions.toArray(), []);
  const crowdingObs = useLiveQuery(() => db.gymCrowdingObservations.toArray(), []);

  const prefMap = useMemo(
    () => new Map((preferences ?? []).map((p) => [p.exerciseId, p])),
    [preferences]
  );

  const rotationSuggestions = useMemo(
    () =>
      analyzeSmartRotations({
        exercises: exercises ?? [],
        exerciseSessions: exerciseSessions ?? [],
        preferences: preferences ?? [],
        equipmentList: equipment ?? [],
      }),
    [exercises, exerciseSessions, preferences, equipment]
  );

  const crowdingInsights = useMemo(
    () => analyzeCrowdingPatterns(crowdingObs ?? [], equipment ?? []),
    [crowdingObs, equipment]
  );

  const equipmentMap = new Map((equipment ?? []).map((e) => [e.id, e]));
  const activeProgramme =
    programmes?.find((p) => p.id === settings?.activeProgrammeId) ?? programmes?.[0];

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 4000);
  };

  const toggleTheme = async () => {
    if (!settings) return;
    const next = settings.theme === 'dark' ? 'light' : 'dark';
    await db.userSettings.update(settings.id, {
      theme: next,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleUpdateStartDate = async (newStart: string) => {
    if (!activeProgramme || !/^\d{4}-\d{2}-\d{2}$/.test(newStart)) return;
    const newEnd = computeProgrammeEndDate(newStart, activeProgramme.durationWeeks);
    await db.programmes.update(activeProgramme.id, {
      startDate: newStart,
      endDate: newEnd,
      updatedAt: new Date().toISOString(),
    });
    notify(`Updated programme dates: ${newStart} to ${newEnd}`);
  };

  const handleDuplicateProgramme = async () => {
    if (!activeProgramme) return;
    const now = new Date().toISOString();
    const newId = `prog-${Date.now()}`;
    const weeks = await db.programmeWeeks
      .where('programmeId')
      .equals(activeProgramme.id)
      .toArray();
    const templates = await db.workoutTemplates
      .where('programmeId')
      .equals(activeProgramme.id)
      .toArray();

    await db.transaction(
      'rw',
      [db.programmes, db.programmeWeeks, db.workoutTemplates],
      async () => {
        await db.programmes.put({
          ...activeProgramme,
          id: newId,
          name: `${activeProgramme.name} (Copy)`,
          status: 'archived',
          createdAt: now,
          updatedAt: now,
        });
        await db.programmeWeeks.bulkPut(
          weeks.map((w, i) => ({
            ...w,
            id: `pw-${newId}-${i + 1}`,
            programmeId: newId,
            createdAt: now,
            updatedAt: now,
          }))
        );
        await db.workoutTemplates.bulkPut(
          templates.map((t, i) => ({
            ...t,
            id: `tpl-${newId}-${i + 1}`,
            programmeId: newId,
            createdAt: now,
            updatedAt: now,
          }))
        );
      }
    );
    notify('Duplicated programme safely.');
  };

  const handleImportProgrammeJson = async () => {
    try {
      const parsed = ProgrammeImportSchema.parse(JSON.parse(importText));
      const now = new Date().toISOString();
      const progId = parsed.programme.id ?? `prog-${Date.now()}`;
      const endDate = computeProgrammeEndDate(
        parsed.programme.startDate,
        parsed.programme.durationWeeks
      );
      await db.transaction(
        'rw',
        [db.programmes, db.programmeWeeks, db.workoutTemplates, db.userSettings],
        async () => {
          await db.programmes.put({
            id: progId,
            name: parsed.programme.name,
            startDate: parsed.programme.startDate,
            endDate,
            durationWeeks: parsed.programme.durationWeeks,
            totalScheduledWorkouts: parsed.programme.durationWeeks * parsed.templates.length,
            status: 'active',
            description: parsed.programme.description,
            createdAt: now,
            updatedAt: now,
          });
          await db.programmeWeeks.bulkPut(
            parsed.weeks.map((w) => ({
              ...w,
              id: `pw-${progId}-${w.weekNumber}`,
              programmeId: progId,
              createdAt: now,
              updatedAt: now,
            }))
          );
          await db.workoutTemplates.bulkPut(
            parsed.templates.map((t) => ({
              ...t,
              id: `tpl-${progId}-${t.dayOfWeek}`,
              programmeId: progId,
              createdAt: now,
              updatedAt: now,
            }))
          );
          if (settings) {
            await db.userSettings.update(settings.id, {
              activeProgrammeId: progId,
              updatedAt: now,
            });
          }
        }
      );
      setImportText('');
      notify(`Imported & activated "${parsed.programme.name}"`);
    } catch (err) {
      notify(`Invalid programme JSON: ${(err as Error).message}`);
    }
  };

  const handleExportBackup = async () => {
    const json = await exportFullBackupJson();
    downloadTextFile(
      `vishal-fit-backup-${new Date().toISOString().slice(0, 10)}.json`,
      json,
      'application/json'
    );
    notify('Full JSON backup downloaded.');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const summary = await importBackupJson(text, 'merge');
      const count = Object.values(summary.restoredCounts).reduce((a, b) => a + b, 0);
      notify(
        `Restored ${count} records (${summary.skippedDuplicates} duplicates skipped).`
      );
    } catch (err) {
      notify(`Backup restore failed: ${(err as Error).message}`);
    }
    e.target.value = '';
  };

  const handleRequestNotifications = async () => {
    if (!reminders) return;
    if (!('Notification' in window)) {
      await db.reminderSettings.update(reminders.id, {
        notificationPermission: 'unsupported',
      });
      notify('Web Notifications not supported in this browser; use .ics Calendar export.');
      return;
    }
    if (Notification.permission === 'denied') {
      notify('Notifications were previously denied. Use Apple Calendar .ics export below.');
      return;
    }
    const perm = await Notification.requestPermission();
    await db.reminderSettings.update(reminders.id, {
      notificationPermission: perm,
      workoutRemindersEnabled: perm === 'granted',
    });
    notify(`Notification status: ${perm}`);
  };

  return (
    <div className="space-y-4 pb-nav-safe">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider font-semibold text-emerald-400">
            Settings, Library & Backups
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Profile</h1>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle dark or light mode"
          className="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface)] flex items-center justify-center"
        >
          {settings?.theme === 'dark' ? (
            <Sun className="w-5 h-5 text-amber-400" />
          ) : (
            <Moon className="w-5 h-5" />
          )}
        </button>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-300 font-medium">
          {statusMsg}
        </div>
      )}

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            ['general', 'Profile'],
            ['habits', 'Habits & Check-In'],
            ['library', 'Exercises'],
            ['equipment', 'Gym & Crowd'],
            ['programmes', 'Programmes'],
            ['science', 'Science'],
            ['beta', 'Beta & QA'],
            ['backup', 'Backup'],
            ['ios', 'iPhone PWA'],
          ] as Array<[ProfileSection, string]>
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setSection(k)}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold border shrink-0 ${
              section === k
                ? 'bg-emerald-500 text-black border-emerald-500'
                : 'bg-[var(--vf-surface)] border-[var(--vf-border)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {section === 'general' && profile && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <h2 className="text-base font-bold">Account & Local-First Sync</h2>
              </div>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-semibold">
                {authSession?.user.isGuest ? 'Guest (Offline)' : authSession?.user.role || 'guest'}
              </span>
            </div>
            <p className="text-xs text-[var(--vf-text-muted)]">
              {authSession?.user.email
                ? `Signed in as ${authSession.user.email} (${authSession.status})`
                : 'Running in offline-first Guest Mode. All data stays local in IndexedDB.'}{' '}
              • Last cloud sync: {getLastSuccessfulSyncAt() ? 'Synced' : 'Local-only'}
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-semibold"
              >
                Account & Sign In
              </button>
              <button
                type="button"
                onClick={() => setShowMigrationModal(true)}
                className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] font-semibold"
              >
                Founder Migration
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowPrivacyModal(true)}
                className="text-xs text-emerald-400 underline"
              >
                Privacy Policy & Terms (Draft)
              </button>
              <button
                type="button"
                onClick={() => setShowGrowthModal(true)}
                className="text-xs text-emerald-400 font-semibold"
              >
                Share & Referrals
              </button>
              <button
                type="button"
                onClick={() => setShowAdminModal(true)}
                className="text-xs text-emerald-400 font-semibold"
              >
                Business & Admin →
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
            <h2 className="text-base font-bold">Personal Details</h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-[var(--vf-text-muted)]">Name</span>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) =>
                    db.userProfiles.update(profile.id, { name: e.target.value })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[var(--vf-text-muted)]">Exact Age</span>
                <input
                  type="number"
                  value={profile.exactAge ?? ''}
                  onChange={(e) =>
                    db.userProfiles.update(profile.id, {
                      exactAge: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[var(--vf-text-muted)]">Height (cm)</span>
                <input
                  type="number"
                  value={profile.exactHeightCm ?? ''}
                  onChange={(e) =>
                    db.userProfiles.update(profile.id, {
                      exactHeightCm: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[var(--vf-text-muted)]">Target Weight (kg)</span>
                <input
                  type="number"
                  value={profile.targetWeightMaxKg}
                  onChange={(e) =>
                    db.userProfiles.update(profile.id, {
                      targetWeightMaxKg: Number(e.target.value) || 85,
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 tabular-nums"
                />
              </label>
            </div>
            <p className="text-xs text-[var(--vf-text-muted)]">
              Gym: {profile.gymName} • Diet: {profile.diet} • Supplements: {profile.supplements} • Timezone: {profile.timezone}
            </p>
            <button
              type="button"
              onClick={() => setShowGuidedOnboarding(true)}
              className="w-full min-h-[44px] rounded-xl border border-emerald-500/40 text-emerald-300 text-xs font-semibold"
            >
              Edit Goals, Equipment & Guided Onboarding
            </button>
          </div>

          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-emerald-400" />
              <h2 className="text-base font-bold">Reminders & Accountability</h2>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="time"
                aria-label="Preferred gym time"
                value={reminders?.preferredGymTime ?? '19:30'}
                onChange={(e) =>
                  reminders &&
                  db.reminderSettings.update(reminders.id, {
                    preferredGymTime: e.target.value,
                  })
                }
                className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-sm"
              />
              <button
                type="button"
                onClick={handleRequestNotifications}
                className="flex-1 min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-xs font-semibold"
              >
                Enable Push Alerts
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const ics = generateGymScheduleIcs(
                  reminders?.preferredGymTime ?? '19:30',
                  activeProgramme?.startDate ?? '2026-12-28',
                  profile.gymName
                );
                downloadTextFile('personall-gym-schedule.ics', ics, 'text/calendar');
                notify('Apple Calendar (.ics) downloaded.');
              }}
              className="w-full min-h-[44px] rounded-xl bg-emerald-500/15 text-emerald-400 font-semibold text-xs flex items-center justify-center gap-2"
            >
              <Calendar className="w-4 h-4" />
              <span>Export Apple Calendar Reminders (.ics)</span>
            </button>
          </div>

          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Presentation className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-bold">Personall Showcase (Investor Demo)</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowShowcase(true)}
                className="min-h-[36px] px-3 rounded-lg bg-emerald-500 text-black font-bold text-xs"
              >
                Launch Demo
              </button>
            </div>
            <p className="text-xs text-[var(--vf-text-muted)]">
              Isolated 14-step product walkthrough using clearly labelled demonstration data. Never modifies your real records.
            </p>
          </div>
        </div>
      )}

      {section === 'science' && <ScienceView />}
      {section === 'beta' && <BetaAndPassportView />}

      {section === 'habits' && <HabitsView />}

      {section === 'library' && (
        <div className="space-y-3">
          {rotationSuggestions.length > 0 && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 space-y-1.5 text-xs">
              <p className="font-bold text-emerald-400">Smart Rotation Suggestions</p>
              {rotationSuggestions.map((r) => (
                <p key={r.exerciseId} className="text-[var(--vf-text-muted)]">
                  • <strong>{r.exerciseName}</strong> → {r.suggestedReplacementName}: {r.reason}
                </p>
              ))}
            </div>
          )}

          <select
            aria-label="Filter exercises by muscle group"
            value={muscleFilter}
            onChange={(e) => setMuscleFilter(e.target.value as MuscleGroup | 'All')}
            className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface)] px-3 text-xs font-semibold"
          >
            <option value="All">All Muscle Groups ({exercises?.length ?? 0})</option>
            {['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Quadriceps', 'Hamstrings', 'Glutes', 'Calves', 'Forearms', 'Core', 'Cardio', 'Mobility'].map(
              (m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              )
            )}
          </select>

          <div className="space-y-2">
            {(exercises ?? [])
              .filter((ex) => muscleFilter === 'All' || ex.primaryMuscle === muscleFilter)
              .map((ex) => {
                const pref = prefMap.get(ex.id);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setSelectedExercise(ex)}
                    className="w-full min-h-[56px] rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] px-4 py-3 flex items-center justify-between text-left"
                  >
                    <div>
                      <p className="text-sm font-bold">
                        {ex.name}
                        {pref && pref.status !== 'neutral' ? ` • ${pref.status}` : ''}
                      </p>
                      <p className="text-xs text-[var(--vf-text-muted)]">
                        {ex.primaryMuscle} • {ex.weightMethod.replace(/_/g, ' ')}
                      </p>
                    </div>
                    <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {section === 'equipment' && (
        <div className="space-y-4">
          {/* Gym Crowding Tracker */}
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              <h2 className="text-base font-bold">Gym Crowd Intelligence</h2>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-xs text-[var(--vf-text-muted)]">Crowd Level (1–5)</span>
                <select
                  value={crowdLevel}
                  onChange={(e) => setCrowdLevel(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                  className="w-full min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2 text-xs"
                >
                  <option value={1}>1 — Very Quiet</option>
                  <option value={2}>2 — Light</option>
                  <option value={3}>3 — Moderate</option>
                  <option value={4}>4 — Busy</option>
                  <option value={5}>5 — Packed</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs text-[var(--vf-text-muted)]">Wait Time (min)</span>
                <input
                  type="number"
                  inputMode="numeric"
                  value={waitMin}
                  onChange={(e) => setWaitMin(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2 text-xs tabular-nums"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={async () => {
                const todayStr = getKolkataTodayStr();
                const now = new Date().toISOString();
                const kolkataTime = new Intl.DateTimeFormat('en-GB', {
                  timeZone: 'Asia/Kolkata',
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: false,
                }).format(new Date());
                await db.gymCrowdingObservations.put({
                  id: `crowd-${Date.now()}`,
                  date: todayStr,
                  dayOfWeek: getDayOfWeekFromStr(todayStr),
                  arrivalTime: kolkataTime,
                  crowdLevel,
                  occupiedEquipmentIds: (equipment ?? [])
                    .filter((e) => e.status === 'temporarily_occupied')
                    .map((e) => e.id),
                  waitMinutes: Number(waitMin) || 0,
                  replacedExerciseIds: [],
                  createdAt: now,
                  updatedAt: now,
                });
                notify('Logged gym crowding observation.');
              }}
              className="w-full min-h-[42px] rounded-xl bg-emerald-500 text-black font-bold text-xs"
            >
              Log Today&apos;s Gym Crowd
            </button>
            {crowdingInsights.length > 0 ? (
              <div className="space-y-1 text-xs text-[var(--vf-text-muted)]">
                {crowdingInsights.map((ins, i) => (
                  <p key={i}>• {ins}</p>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-[var(--vf-text-muted)]">
                Log at least 3 visits to unlock crowding pattern insights (never invented).
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-2.5">
            <div className="flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-emerald-400" />
              <h2 className="text-base font-bold">Hype The Gym Equipment</h2>
            </div>
            <p className="text-xs text-[var(--vf-text-muted)]">
              Only Confirmed equipment is used for automatic exercise substitutions. Temporarily occupied resets after your workout.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add equipment name..."
                value={newEqName}
                onChange={(e) => setNewEqName(e.target.value)}
                className="flex-1 min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  const trimmed = newEqName.trim();
                  if (!trimmed) return;
                  const now = new Date().toISOString();
                  await db.equipment.put({
                    id: `eq-custom-${Date.now()}`,
                    profileId: settings?.activeEquipmentProfileId ?? 'eq-prof-hype-45',
                    name: trimmed,
                    category: 'machine',
                    status: 'confirmed',
                    createdAt: now,
                    updatedAt: now,
                  });
                  setNewEqName('');
                  notify(`Added ${trimmed}`);
                }}
                aria-label="Add equipment"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-emerald-500 text-black flex items-center justify-center"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            {(equipment ?? []).map((eq) => (
              <div
                key={eq.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-2"
              >
                <span className="text-xs font-medium">{eq.name}</span>
                <select
                  aria-label={`Status for ${eq.name}`}
                  value={eq.status}
                  onChange={(e) =>
                    db.equipment.update(eq.id, {
                      status: e.target.value as EquipmentStatus,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className="min-h-[36px] rounded-lg border border-[var(--vf-border)] bg-[var(--vf-surface)] px-2 text-xs font-semibold"
                >
                  <option value="confirmed">Available</option>
                  <option value="temporarily_occupied">Temp Occupied</option>
                  <option value="temporarily_out_of_service">Out of Service</option>
                  <option value="unconfirmed">Unconfirmed</option>
                  <option value="unavailable">Unavailable</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'programmes' && (
        <div className="space-y-4">
          {activeProgramme && (
            <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
              <h2 className="text-base font-bold">{activeProgramme.name}</h2>
              <p className="text-xs text-[var(--vf-text-muted)]">
                {activeProgramme.startDate} → {activeProgramme.endDate} ({activeProgramme.totalScheduledWorkouts} scheduled workouts)
              </p>
              <label className="block space-y-1">
                <span className="text-xs text-[var(--vf-text-muted)]">
                  Edit Start Date (recalculates all future dates dynamically)
                </span>
                <input
                  type="date"
                  value={activeProgramme.startDate}
                  onChange={(e) => handleUpdateStartDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-sm"
                />
              </label>
              <button
                type="button"
                onClick={handleDuplicateProgramme}
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Copy className="w-4 h-4" />
                <span>Duplicate Programme</span>
              </button>
            </div>
          )}

          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
            <h3 className="text-sm font-bold">Import Programme JSON (Validated)</h3>
            <textarea
              rows={4}
              placeholder="Paste validated programme JSON here..."
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              className="w-full rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] p-3 text-xs font-mono"
            />
            <button
              type="button"
              onClick={handleImportProgrammeJson}
              className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-black font-bold text-xs"
            >
              Validate & Import Programme
            </button>
          </div>
        </div>
      )}

      {section === 'backup' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <h2 className="text-base font-bold">Local-First Backup & Export</h2>
            </div>
            <p className="text-xs text-[var(--vf-text-muted)]">
              iOS Safari may clear website storage if a site is unused for an extended period or device storage is critically low. Export a JSON backup periodically.
            </p>
            <button
              type="button"
              onClick={handleExportBackup}
              className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-black font-bold text-xs flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Export Full JSON Backup (with Photos)</span>
            </button>

            <label className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Restore from JSON Backup (Safe Merge)</span>
              <input
                type="file"
                accept="application/json"
                onChange={handleRestoreFile}
                className="hidden"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={async () => {
                  const csv = await exportWorkoutsCsv();
                  downloadTextFile('vishal-fit-workouts.csv', csv, 'text/csv');
                }}
                className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-xs font-semibold"
              >
                Export Workouts CSV
              </button>
              <button
                type="button"
                onClick={async () => {
                  const csv = await exportMeasurementsCsv();
                  downloadTextFile('vishal-fit-measurements.csv', csv, 'text/csv');
                }}
                className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-xs font-semibold"
              >
                Export Body CSV
              </button>
            </div>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full min-h-[44px] rounded-xl border border-red-500/30 text-red-400 text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                <span>Clear All Workout Logs</span>
              </button>
            ) : (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 space-y-2">
                <p className="text-xs text-red-300 font-semibold">
                  Confirm deleting all workout, cardio, measurement, and habit logs?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await db.transaction(
                        'rw',
                        [
                          db.workoutSessions,
                          db.exerciseSessions,
                          db.setLogs,
                          db.cardioLogs,
                          db.bodyMeasurements,
                          db.progressPhotos,
                          db.habitLogs,
                          db.dailyCheckIns,
                          db.personalRecords,
                          db.missedWorkoutLogs,
                        ],
                        async () => {
                          await db.workoutSessions.clear();
                          await db.exerciseSessions.clear();
                          await db.setLogs.clear();
                          await db.cardioLogs.clear();
                          await db.bodyMeasurements.clear();
                          await db.progressPhotos.clear();
                          await db.habitLogs.clear();
                          await db.dailyCheckIns.clear();
                          await db.personalRecords.clear();
                          await db.missedWorkoutLogs.clear();
                        }
                      );
                      setConfirmReset(false);
                      notify('Logs cleared safely.');
                    }}
                    className="flex-1 min-h-[40px] rounded-lg bg-red-500 text-white text-xs font-bold"
                  >
                    Yes, Delete Logs
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 min-h-[40px] rounded-lg border border-[var(--vf-border)] text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {section === 'ios' && (
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold">Install Personall Fitness on iPhone 15 Pro Max</h2>
          </div>
          <ol className="list-decimal list-inside space-y-2 text-xs leading-relaxed text-[var(--vf-text-muted)]">
            <li>Open the live HTTPS URL in <strong>Safari</strong> on your iPhone (not an in-app browser).</li>
            <li>Tap the <strong>Share</strong> button (square with upward arrow) in Safari&apos;s bottom toolbar.</li>
            <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
            <li>Confirm the name <strong>Personall</strong> and tap <strong>Add</strong>.</li>
            <li>Launch from your Home Screen icon for full-screen standalone mode and offline workout logging.</li>
          </ol>
        </div>
      )}

      {selectedExercise && (
        <ExerciseDetailSheet
          exercise={selectedExercise}
          equipmentMap={equipmentMap}
          alternatives={[]}
          onClose={() => setSelectedExercise(null)}
        />
      )}

      {showShowcase && <ShowcaseModeModal onClose={() => setShowShowcase(false)} />}

      <AuthModal
        open={showAuthModal}
        initialScreen={authSession?.user.isGuest ? 'welcome' : 'account_settings'}
        session={authSession}
        onSessionChange={setAuthSession}
        onClose={() => setShowAuthModal(false)}
        onOpenPrivacy={() => {
          setShowAuthModal(false);
          setShowPrivacyModal(true);
        }}
      />

      <FounderMigrationModal
        open={showMigrationModal}
        founderUserId={authSession?.user.id || 'founder-local'}
        onClose={() => setShowMigrationModal(false)}
      />

      <PrivacyAndLegalModal
        open={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
      />

      {profile && (
        <ProgressiveOnboardingModal
          open={showGuidedOnboarding}
          profile={profile}
          userId={authSession?.user.id || 'user-local'}
          preserveExistingProgramme={profile.id === 'profile-vishal'}
          onClose={() => setShowGuidedOnboarding(false)}
          onCompleted={() => {
            setShowGuidedOnboarding(false);
            notify('Updated personalised preferences.');
          }}
        />
      )}

      <GrowthAndCommunityModal
        open={showGrowthModal}
        userId={authSession?.user.id || 'user-local'}
        onClose={() => setShowGrowthModal(false)}
      />

      <AdminAndBusinessModal
        open={showAdminModal}
        userRole={authSession?.user.role || 'guest'}
        onClose={() => setShowAdminModal(false)}
      />
    </div>
  );
};
