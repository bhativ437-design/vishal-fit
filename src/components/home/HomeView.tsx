import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  Scale,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { db } from '../../db/database';
import type { MissedReason } from '../../types/fitness';
import {
  addDays,
  formatHumanDate,
  getDayOfWeekFromStr,
  getKolkataGreeting,
  getKolkataTodayStr,
  getProgrammeWeekNumber,
  getScheduledWorkoutDates,
  isWeekendStr,
} from '../../utils/date';

const MISSED_REASONS: MissedReason[] = [
  'Lack of motivation',
  'Work commitments',
  'Poor sleep',
  'Low energy',
  'Gym crowding',
  'Limited time',
  'Soreness',
  'Travel',
  'Personal commitments',
  'Other',
];

interface Props {
  onStartWorkout: (templateId?: string) => void;
  onNavigateTab: (
    tab: 'home' | 'workout' | 'coach' | 'progress' | 'profile',
    section?: 'habits'
  ) => void;
}

export const HomeView: React.FC<Props> = ({ onStartWorkout, onNavigateTab }) => {
  const todayStr = getKolkataTodayStr();
  const todayDow = getDayOfWeekFromStr(todayStr);
  const greeting = getKolkataGreeting();

  const profile = useLiveQuery(() => db.userProfiles.toCollection().first(), []);
  const settings = useLiveQuery(() => db.userSettings.toCollection().first(), []);
  const programmes = useLiveQuery(() => db.programmes.toArray(), []);
  const activeProgramme = useMemo(
    () =>
      programmes?.find((p) => p.id === settings?.activeProgrammeId) ??
      programmes?.find((p) => p.status === 'active') ??
      programmes?.[0],
    [programmes, settings]
  );

  const templates = useLiveQuery(
    () =>
      activeProgramme
        ? db.workoutTemplates.where('programmeId').equals(activeProgramme.id).toArray()
        : [],
    [activeProgramme?.id]
  );
  const sessions = useLiveQuery(() => db.workoutSessions.toArray(), []);
  const measurements = useLiveQuery(() => db.bodyMeasurements.orderBy('date').toArray(), []);
  const habits = useLiveQuery(() => db.dailyHabits.filter((h) => h.active).toArray(), []);
  const todayHabitLogs = useLiveQuery(
    () => db.habitLogs.where('date').equals(todayStr).toArray(),
    [todayStr]
  );
  const prs = useLiveQuery(() => db.personalRecords.toArray(), []);
  const missedLogs = useLiveQuery(() => db.missedWorkoutLogs.toArray(), []);
  const todayCheckIn = useLiveQuery(
    () => db.dailyCheckIns.where('date').equals(todayStr).first(),
    [todayStr]
  );

  const [missedReason, setMissedReason] = useState<MissedReason>('Work commitments');
  const [missedSaved, setMissedSaved] = useState(false);

  const activeSession = sessions?.find(
    (s) => s.status === 'in_progress' || s.status === 'paused'
  );

  const currentWeekNum = useMemo(() => {
    if (!activeProgramme) return 1;
    return (
      getProgrammeWeekNumber(
        todayStr,
        activeProgramme.startDate,
        activeProgramme.durationWeeks
      ) ?? 1
    );
  }, [activeProgramme, todayStr]);

  const scheduledDates = useMemo(() => {
    if (!activeProgramme) return [];
    return getScheduledWorkoutDates(
      activeProgramme.startDate,
      activeProgramme.durationWeeks
    );
  }, [activeProgramme]);

  const completedRegularSessions = useMemo(
    () =>
      (sessions ?? []).filter(
        (s) => s.status === 'completed' && !s.isRestDayActivity
      ),
    [sessions]
  );

  const weeklyCompletedCount = useMemo(() => {
    const thisWeekDates = new Set(
      scheduledDates
        .filter((d) => d.weekNumber === currentWeekNum)
        .map((d) => d.date)
    );
    return completedRegularSessions.filter((s) =>
      thisWeekDates.has(s.scheduledDate)
    ).length;
  }, [scheduledDates, completedRegularSessions, currentWeekNum]);

  const monthlyCompletedCount = useMemo(() => {
    if (!activeProgramme) return 0;
    return completedRegularSessions.filter(
      (s) => s.programmeId === activeProgramme.id
    ).length;
  }, [completedRegularSessions, activeProgramme]);

  const todayTemplate = templates?.find((t) => t.dayOfWeek === todayDow);
  const todayCompletedSession = completedRegularSessions.find(
    (s) => s.scheduledDate === todayStr
  );
  const isWeekend = isWeekendStr(todayStr);

  const upcomingSlot = useMemo(() => {
    return scheduledDates.find((d) => d.date > todayStr);
  }, [scheduledDates, todayStr]);
  const upcomingTemplate = templates?.find(
    (t) => t.dayOfWeek === upcomingSlot?.dayOfWeek
  );

  const unloggedMissed = useMemo(() => {
    if (!activeProgramme) return null;
    const completedDates = new Set(
      completedRegularSessions.map((s) => s.scheduledDate)
    );
    const loggedMissedDates = new Set(
      (missedLogs ?? []).map((m) => m.scheduledDate)
    );
    const pastUnlogged = scheduledDates.filter(
      (d) =>
        d.date < todayStr &&
        !completedDates.has(d.date) &&
        !loggedMissedDates.has(d.date)
    );
    return pastUnlogged[pastUnlogged.length - 1] ?? null;
  }, [activeProgramme, scheduledDates, completedRegularSessions, missedLogs, todayStr]);

  const latestSession = useMemo(() => {
    const sorted = [...completedRegularSessions].sort((a, b) =>
      (b.finishedAt ?? b.startedAt).localeCompare(a.finishedAt ?? a.startedAt)
    );
    return sorted[0] ?? null;
  }, [completedRegularSessions]);

  const weightEntries = useMemo(
    () => (measurements ?? []).filter((m) => typeof m.weightKg === 'number'),
    [measurements]
  );
  const latestWeight = weightEntries[weightEntries.length - 1]?.weightKg ?? profile?.exactCurrentWeightKg;
  const prevWeight =
    weightEntries.length >= 2
      ? weightEntries[weightEntries.length - 2]?.weightKg
      : undefined;
  const weightDelta =
    latestWeight != null && prevWeight != null
      ? Number((latestWeight - prevWeight).toFixed(1))
      : null;

  const habitCompletedToday = (todayHabitLogs ?? []).filter((h) => h.completed).length;
  const totalHabits = habits?.length ?? 0;

  const handleLogMissed = async () => {
    if (!activeProgramme || !unloggedMissed) return;
    const tpl = templates?.find((t) => t.dayOfWeek === unloggedMissed.dayOfWeek);
    const nextOpen = upcomingSlot?.date ?? addDays(todayStr, 1);
    const now = new Date().toISOString();
    await db.missedWorkoutLogs.put({
      id: `miss-${unloggedMissed.date}`,
      programmeId: activeProgramme.id,
      scheduledDate: unloggedMissed.date,
      templateId: tpl?.id ?? '',
      reason: missedReason,
      rescheduledToDate: nextOpen,
      createdAt: now,
      updatedAt: now,
    });
    setMissedSaved(true);
    setTimeout(() => setMissedSaved(false), 3000);
  };

  return (
    <div className="space-y-4 pb-nav-safe">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[var(--vf-text-muted)]">
            {formatHumanDate(todayStr)} • {activeProgramme?.name ?? 'Month 01'}
          </p>
          <h1 className="text-2xl font-bold tracking-tight mt-0.5">
            {greeting}, {profile?.name.split(' ')[0] ?? 'Vishal'}
          </h1>
          <p className="text-[11px] text-[var(--vf-text-muted)] mt-0.5">
            Recovery:{' '}
            {todayCheckIn
              ? todayCheckIn.concerningSymptoms
                ? 'Caution — symptoms noted'
                : `Readiness ${todayCheckIn.readiness}/5 (${todayCheckIn.sleepHours}h sleep)`
              : 'Not checked in yet'}
          </p>
        </div>
        <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-emerald-500/15 text-emerald-400 shrink-0">
          Week {currentWeekNum} / {activeProgramme?.durationWeeks ?? 4}
        </span>
      </div>

      {activeSession ? (
        <div className="rounded-2xl border border-emerald-500/50 bg-emerald-500/10 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Unfinished Session Ready
            </span>
            <span className="text-xs text-[var(--vf-text-muted)] capitalize">
              {activeSession.status.replace('_', ' ')}
            </span>
          </div>
          <h2 className="text-xl font-bold">{activeSession.title}</h2>
          <button
            type="button"
            onClick={() => onStartWorkout()}
            className="w-full min-h-[50px] rounded-xl bg-emerald-500 text-black font-bold text-base flex items-center justify-center gap-2"
          >
            <Dumbbell className="w-5 h-5" />
            <span>Resume Workout</span>
          </button>
        </div>
      ) : isWeekend ? (
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-5 space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            Weekend Rest & Recovery
          </span>
          <h2 className="text-xl font-bold">Complete Rest Day</h2>
          <p className="text-sm text-[var(--vf-text-muted)]">
            Saturday and Sunday are dedicated recovery days. Optional light walking or stretching can be logged without affecting attendance.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onStartWorkout()}
              className="flex-1 min-h-[48px] rounded-xl bg-emerald-500 text-black font-bold text-sm"
            >
              Log Optional Recovery
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('profile', 'habits')}
              className="min-h-[48px] px-4 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] font-semibold text-sm"
            >
              Check-In
            </button>
          </div>
        </div>
      ) : todayCompletedSession ? (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            Completed Today
          </span>
          <h2 className="text-xl font-bold">{todayCompletedSession.title}</h2>
          <p className="text-xs text-[var(--vf-text-muted)]">
            Logged in {todayCompletedSession.mode} mode. Rest well and tick off your evening habits.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Today&apos;s Scheduled Workout
              </span>
              <h2 className="text-xl font-bold mt-0.5">
                {todayTemplate?.title ?? 'Scheduled Training'}
              </h2>
              <p className="text-xs text-[var(--vf-text-muted)] mt-0.5">
                {todayTemplate?.focusMuscles}
              </p>
            </div>
            <div className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-xl bg-[var(--vf-surface-elevated)] tabular-nums shrink-0">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>{todayTemplate?.estimatedDurationMin ?? 65} min</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onStartWorkout(todayTemplate?.id)}
            className="w-full min-h-[52px] rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] transition text-black font-bold text-base flex items-center justify-center gap-2"
          >
            <Dumbbell className="w-5 h-5" />
            <span>Start Workout</span>
          </button>
        </div>
      )}

      {unloggedMissed && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold">
                Missed {formatHumanDate(unloggedMissed.date)}?
              </p>
              <p className="text-xs text-[var(--vf-text-muted)]">
                No guilt and no double-volume makeup. Log why it happened so we can spot barriers, then continue with today&apos;s plan.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <select
              aria-label="Reason for missed workout"
              value={missedReason}
              onChange={(e) => setMissedReason(e.target.value as MissedReason)}
              className="flex-1 min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface)] px-3 text-xs"
            >
              {MISSED_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleLogMissed}
              className="min-h-[44px] px-4 rounded-xl bg-amber-400 text-black font-bold text-xs shrink-0"
            >
              Log & Move On
            </button>
          </div>
          {missedSaved && (
            <p className="text-xs text-emerald-400 font-medium">
              Logged. Your schedule stays balanced with weekend rest preserved.
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--vf-text-muted)]">
            <span>Weekly Attendance</span>
            <Calendar className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold tabular-nums">
            {weeklyCompletedCount} <span className="text-sm font-normal text-[var(--vf-text-muted)]">/ 5</span>
          </p>
          <p className="text-[11px] text-[var(--vf-text-muted)]">
            Month: {monthlyCompletedCount} / {activeProgramme?.totalScheduledWorkouts ?? 20}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--vf-text-muted)]">
            <span>Body Weight</span>
            <Scale className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold tabular-nums">
            {latestWeight != null ? `${latestWeight} kg` : '—'}
          </p>
          <p className="text-[11px] text-[var(--vf-text-muted)]">
            Target: {profile?.targetWeightMinKg ?? 80}–{profile?.targetWeightMaxKg ?? 85} kg
            {weightDelta !== null ? ` (${weightDelta > 0 ? '+' : ''}${weightDelta})` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('profile', 'habits')}
          className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-1 text-left"
        >
          <div className="flex items-center justify-between text-xs text-[var(--vf-text-muted)]">
            <span>Today&apos;s Habits</span>
            <Flame className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold tabular-nums">
            {habitCompletedToday} <span className="text-sm font-normal text-[var(--vf-text-muted)]">/ {totalHabits}</span>
          </p>
          <p className="text-[11px] text-emerald-400 flex items-center gap-0.5">
            <span>Open checklist</span>
            <ChevronRight className="w-3 h-3" />
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('progress')}
          className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-1 text-left"
        >
          <div className="flex items-center justify-between text-xs text-[var(--vf-text-muted)]">
            <span>Personal Bests</span>
            <Trophy className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold tabular-nums">{prs?.length ?? 0}</p>
          <p className="text-[11px] text-[var(--vf-text-muted)] truncate">
            {prs?.[0] ? `${prs[0].exerciseName}: ${prs[0].weightKg}kg` : 'Log sets to earn PRs'}
          </p>
        </button>
      </div>

      <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--vf-text-muted)]">
              Previous Workout
            </span>
          </div>
          <span className="text-xs text-[var(--vf-text-muted)]">
            {latestSession ? formatHumanDate(latestSession.scheduledDate) : 'None yet'}
          </span>
        </div>
        <p className="text-sm font-semibold">
          {latestSession ? `${latestSession.title} (${latestSession.mode})` : 'Complete your first workout to see your summary here.'}
        </p>

        {upcomingTemplate && upcomingSlot && (
          <div className="border-t border-[var(--vf-border)] pt-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-[var(--vf-text-muted)]">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span>Next: {upcomingTemplate.title}</span>
            </div>
            <span className="font-semibold">{formatHumanDate(upcomingSlot.date)}</span>
          </div>
        )}
      </div>
    </div>
  );
};
