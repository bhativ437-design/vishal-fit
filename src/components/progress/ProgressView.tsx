import React, { useCallback, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Camera, FileText, Printer, Scale, Trophy } from 'lucide-react';
import { db } from '../../db/database';
import type { ProgressPhoto } from '../../types/fitness';
import { compressImageFile } from '../../utils/backup';
import { addDays, getKolkataTodayStr } from '../../utils/date';
import { computeMuscleBalance } from '../../utils/plateauAndWarmup';
import { MuscleMapSvg } from '../common/MuscleMapSvg';

type RangeKey = '7d' | '4w' | '3m' | '6m' | 'all' | 'custom';
type SubTab = 'charts' | 'body' | 'prs' | 'report';

export const ProgressView: React.FC = () => {
  const todayStr = getKolkataTodayStr();
  const [subTab, setSubTab] = useState<SubTab>('charts');
  const [range, setRange] = useState<RangeKey>('4w');
  const [customStart, setCustomStart] = useState(addDays(todayStr, -28));
  const [customEnd, setCustomEnd] = useState(todayStr);

  const profile = useLiveQuery(() => db.userProfiles.toCollection().first(), []);
  const settings = useLiveQuery(() => db.userSettings.toCollection().first(), []);
  const programmes = useLiveQuery(() => db.programmes.toArray(), []);
  const activeProgramme =
    programmes?.find((p) => p.id === settings?.activeProgrammeId) ?? programmes?.[0];

  const measurements = useLiveQuery(() => db.bodyMeasurements.orderBy('date').toArray(), []);
  const photos = useLiveQuery(() => db.progressPhotos.orderBy('date').toArray(), []);
  const sessions = useLiveQuery(() => db.workoutSessions.toArray(), []);
  const setLogs = useLiveQuery(() => db.setLogs.filter((s) => s.completed).toArray(), []);
  const cardioLogs = useLiveQuery(() => db.cardioLogs.toArray(), []);
  const exercises = useLiveQuery(() => db.exercises.toArray(), []);
  const prs = useLiveQuery(() => db.personalRecords.toArray(), []);
  const habits = useLiveQuery(() => db.dailyHabits.filter((h) => h.active).toArray(), []);
  const habitLogs = useLiveQuery(() => db.habitLogs.toArray(), []);
  const missedLogs = useLiveQuery(() => db.missedWorkoutLogs.toArray(), []);
  const allExerciseSessions = useLiveQuery(() => db.exerciseSessions.toArray(), []);

  const muscleCoverage = useMemo(
    () =>
      computeMuscleBalance(
        allExerciseSessions ?? [],
        setLogs ?? [],
        exercises ?? []
      ),
    [allExerciseSessions, setLogs, exercises]
  );

  const [selectedExerciseId, setSelectedExerciseId] = useState('ex-flat-db-press');

  const [mDate, setMDate] = useState(todayStr);
  const [weightKg, setWeightKg] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [armCm, setArmCm] = useState('');
  const [thighCm, setThighCm] = useState('');
  const [restingHr, setRestingHr] = useState('');
  const [sleepHrs, setSleepHrs] = useState('');
  const [steps, setSteps] = useState('');
  const [energy, setEnergy] = useState('4');
  const [mSaved, setMSaved] = useState(false);

  const [photoPose, setPhotoPose] = useState<'front' | 'side' | 'back'>('front');
  const [compareLeftId, setCompareLeftId] = useState('');
  const [compareRightId, setCompareRightId] = useState('');

  const { startBound, endBound } = useMemo(() => {
    if (range === 'custom') return { startBound: customStart, endBound: customEnd };
    if (range === 'all') return { startBound: '2000-01-01', endBound: '2099-12-31' };
    const daysMap: Record<Exclude<RangeKey, 'all' | 'custom'>, number> = {
      '7d': 7,
      '4w': 28,
      '3m': 90,
      '6m': 180,
    };
    return { startBound: addDays(todayStr, -daysMap[range]), endBound: todayStr };
  }, [range, customStart, customEnd, todayStr]);

  const inRange = useCallback(
    (dateStr: string) => dateStr >= startBound && dateStr <= endBound,
    [startBound, endBound]
  );

  const weightSeries = useMemo(() => {
    const pts = (measurements ?? []).filter(
      (m) => typeof m.weightKg === 'number' && inRange(m.date)
    );
    return pts.map((pt, idx) => {
      const windowStart = addDays(pt.date, -6);
      const windowPts = pts
        .slice(0, idx + 1)
        .filter((p) => p.date >= windowStart && p.weightKg != null);
      const avg =
        windowPts.reduce((acc, p) => acc + (p.weightKg ?? 0), 0) /
        Math.max(1, windowPts.length);
      return {
        date: pt.date.slice(5),
        weightKg: pt.weightKg,
        rolling7d: Number(avg.toFixed(2)),
        targetMax: profile?.targetWeightMaxKg ?? 85,
      };
    });
  }, [measurements, inRange, profile]);

  const waistSeries = useMemo(
    () =>
      (measurements ?? [])
        .filter((m) => typeof m.waistCm === 'number' && inRange(m.date))
        .map((m) => ({ date: m.date.slice(5), waistCm: m.waistCm })),
    [measurements, inRange]
  );

  const completedSessions = useMemo(
    () =>
      (sessions ?? []).filter(
        (s) => s.status === 'completed' && !s.isRestDayActivity && inRange(s.scheduledDate)
      ),
    [sessions, inRange]
  );

  const sessionDurationSeries = useMemo(
    () =>
      completedSessions
        .slice()
        .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
        .map((s) => {
          const startMs = new Date(s.startedAt).getTime();
          const endMs = s.finishedAt ? new Date(s.finishedAt).getTime() : startMs;
          const min = Math.max(
            1,
            Math.round((endMs - startMs) / 60000 - s.accumulatedPauseSec / 60)
          );
          return { date: s.scheduledDate.slice(5), minutes: min };
        }),
    [completedSessions]
  );

  const weeklyVolumeSeries = useMemo(() => {
    const byWeek = new Map<number, number>();
    const sessionMap = new Map(completedSessions.map((s) => [s.id, s]));
    for (const sl of setLogs ?? []) {
      const ws = sessionMap.get(sl.workoutSessionId);
      if (!ws) continue;
      const vol = sl.weightKg * sl.reps;
      byWeek.set(ws.weekNumber, (byWeek.get(ws.weekNumber) ?? 0) + vol);
    }
    return [...byWeek.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([week, volume]) => ({ week: `Wk ${week}`, volume: Math.round(volume) }));
  }, [completedSessions, setLogs]);

  const exerciseStrengthSeries = useMemo(() => {
    const sessionMap = new Map(completedSessions.map((s) => [s.id, s]));
    const byDate = new Map<string, { maxWeight: number; totalReps: number }>();
    for (const sl of setLogs ?? []) {
      if (sl.exerciseId !== selectedExerciseId) continue;
      const ws = sessionMap.get(sl.workoutSessionId);
      if (!ws) continue;
      const cur = byDate.get(ws.scheduledDate) ?? { maxWeight: 0, totalReps: 0 };
      cur.maxWeight = Math.max(cur.maxWeight, sl.weightKg);
      cur.totalReps += sl.reps;
      byDate.set(ws.scheduledDate, cur);
    }
    return [...byDate.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([d, v]) => ({
        date: d.slice(5),
        maxWeight: v.maxWeight,
        totalReps: v.totalReps,
      }));
  }, [completedSessions, setLogs, selectedExerciseId]);

  const cardioSeries = useMemo(() => {
    const sessionMap = new Map((sessions ?? []).map((s) => [s.id, s]));
    const byDate = new Map<
      string,
      { cardioMin: number; treadmillKm: number; cyclingMin: number }
    >();
    for (const c of cardioLogs ?? []) {
      const ws = sessionMap.get(c.workoutSessionId);
      const dateStr = ws?.scheduledDate ?? c.createdAt.slice(0, 10);
      if (!inRange(dateStr)) continue;
      const cur = byDate.get(dateStr) ?? {
        cardioMin: 0,
        treadmillKm: 0,
        cyclingMin: 0,
      };
      cur.cardioMin += c.actualDurationMin;
      if (c.modality === 'treadmill') cur.treadmillKm += c.distanceKm ?? 0;
      if (c.modality === 'cycling') cur.cyclingMin += c.actualDurationMin;
      byDate.set(dateStr, cur);
    }
    return [...byDate.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([d, v]) => ({
        date: d.slice(5),
        cardioMin: v.cardioMin,
        treadmillKm: Number(v.treadmillKm.toFixed(2)),
        cyclingMin: v.cyclingMin,
      }));
  }, [cardioLogs, sessions, inRange]);

  const habitSeries = useMemo(() => {
    const total = habits?.length ?? 0;
    if (total === 0) return [];
    const byDate = new Map<string, number>();
    for (const h of habitLogs ?? []) {
      if (!h.completed || !inRange(h.date)) continue;
      byDate.set(h.date, (byDate.get(h.date) ?? 0) + 1);
    }
    return [...byDate.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([d, count]) => ({
        date: d.slice(5),
        pct: Math.round((count / total) * 100),
      }));
  }, [habitLogs, habits, inRange]);

  const report = useMemo(() => {
    const progSessions = (sessions ?? []).filter(
      (s) =>
        s.programmeId === activeProgramme?.id &&
        s.status === 'completed' &&
        !s.isRestDayActivity
    );
    const totalScheduled = activeProgramme?.totalScheduledWorkouts ?? 20;
    const attendancePct = Math.round((progSessions.length / totalScheduled) * 100);
    const progSessionIds = new Set(progSessions.map((s) => s.id));

    const totalCardioMin = (cardioLogs ?? [])
      .filter((c) => progSessionIds.has(c.workoutSessionId))
      .reduce((acc, c) => acc + c.actualDurationMin, 0);

    const totalWorkoutMin = progSessions.reduce((acc, s) => {
      const startMs = new Date(s.startedAt).getTime();
      const endMs = s.finishedAt ? new Date(s.finishedAt).getTime() : startMs;
      return (
        acc +
        Math.max(1, Math.round((endMs - startMs) / 60000 - s.accumulatedPauseSec / 60))
      );
    }, 0);

    const weights = (measurements ?? []).filter((m) => m.weightKg != null);
    const weightChange =
      weights.length >= 2
        ? Number(
            (weights[weights.length - 1]!.weightKg! - weights[0]!.weightKg!).toFixed(1)
          )
        : null;

    const waists = (measurements ?? []).filter((m) => m.waistCm != null);
    const waistChange =
      waists.length >= 2
        ? Number((waists[waists.length - 1]!.waistCm! - waists[0]!.waistCm!).toFixed(1))
        : null;

    const barrierCounts = new Map<string, number>();
    for (const m of missedLogs ?? []) {
      barrierCounts.set(m.reason, (barrierCounts.get(m.reason) ?? 0) + 1);
    }

    return {
      completed: progSessions.length,
      totalScheduled,
      attendancePct,
      totalCardioMin,
      totalWorkoutMin,
      weightChange,
      waistChange,
      barriers: [...barrierCounts.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [sessions, activeProgramme, cardioLogs, measurements, missedLogs]);

  const handleSaveMeasurement = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    await db.bodyMeasurements.put({
      id: `bm-${mDate}-${Date.now()}`,
      date: mDate,
      weightKg: weightKg ? Number(weightKg) : undefined,
      waistCm: waistCm ? Number(waistCm) : undefined,
      chestCm: chestCm ? Number(chestCm) : undefined,
      armCm: armCm ? Number(armCm) : undefined,
      thighCm: thighCm ? Number(thighCm) : undefined,
      restingHrBpm: restingHr ? Number(restingHr) : undefined,
      sleepHours: sleepHrs ? Number(sleepHrs) : undefined,
      steps: steps ? Number(steps) : undefined,
      energyLevel: Number(energy) || 4,
      createdAt: now,
      updatedAt: now,
    });
    setWeightKg('');
    setWaistCm('');
    setChestCm('');
    setArmCm('');
    setThighCm('');
    setRestingHr('');
    setSleepHrs('');
    setSteps('');
    setMSaved(true);
    setTimeout(() => setMSaved(false), 2500);
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageFile(file);
    const now = new Date().toISOString();
    const entry: ProgressPhoto = {
      id: `photo-${todayStr}-${photoPose}-${Date.now()}`,
      date: todayStr,
      pose: photoPose,
      dataUrl,
      createdAt: now,
      updatedAt: now,
    };
    await db.progressPhotos.put(entry);
    e.target.value = '';
  };

  const leftPhoto = photos?.find((p) => p.id === compareLeftId);
  const rightPhoto = photos?.find((p) => p.id === compareRightId);

  return (
    <div className="space-y-4 pb-nav-safe">
      <div>
        <p className="text-xs uppercase tracking-wider font-semibold text-emerald-400">
          Actual Recorded Data Only
        </p>
        <h1 className="text-2xl font-bold tracking-tight">Progress</h1>
      </div>

      <div className="grid grid-cols-4 gap-1.5 no-print">
        {(
          [
            ['charts', 'Charts'],
            ['body', 'Body'],
            ['prs', 'PRs'],
            ['report', 'Report'],
          ] as Array<[SubTab, string]>
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setSubTab(k)}
            className={`min-h-[44px] rounded-xl text-xs font-bold border ${
              subTab === k
                ? 'bg-emerald-500 text-black border-emerald-500'
                : 'bg-[var(--vf-surface)] border-[var(--vf-border)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === 'charts' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['7d', '7D'],
                ['4w', '4W'],
                ['3m', '3M'],
                ['6m', '6M'],
                ['all', 'All'],
                ['custom', 'Custom'],
              ] as Array<[RangeKey, string]>
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setRange(k)}
                className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold border ${
                  range === k
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                    : 'border-[var(--vf-border)] bg-[var(--vf-surface)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {range === 'custom' && (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                aria-label="Custom start date"
                className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface)] px-3 text-xs"
              />
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                aria-label="Custom end date"
                className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface)] px-3 text-xs"
              />
            </div>
          )}

          <MuscleMapSvg coverage={muscleCoverage} />

          <ChartCard
            title="Body Weight & 7-Day Rolling Average (kg)"
            empty={weightSeries.length === 0}
            emptyText="Log at least one body weight measurement in Body tab to view your trend."
          >
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={weightSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252f38" />
                <XAxis dataKey="date" stroke="#93a1b0" fontSize={11} />
                <YAxis stroke="#93a1b0" fontSize={11} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ backgroundColor: '#12171b', borderColor: '#252f38' }} />
                <Line type="monotone" dataKey="weightKg" name="Weight" stroke="#10b981" strokeWidth={2} dot />
                <Line type="monotone" dataKey="rolling7d" name="7d Avg" stroke="#34d399" strokeDasharray="4 4" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Waist Circumference (cm)"
            empty={waistSeries.length === 0}
            emptyText="Log waist measurements in Body tab to track fat-loss proportions."
          >
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={waistSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252f38" />
                <XAxis dataKey="date" stroke="#93a1b0" fontSize={11} />
                <YAxis stroke="#93a1b0" fontSize={11} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ backgroundColor: '#12171b', borderColor: '#252f38' }} />
                <Line type="monotone" dataKey="waistCm" name="Waist (cm)" stroke="#34d399" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold">Strength & Reps Progression</h3>
              <select
                aria-label="Select exercise for strength chart"
                value={selectedExerciseId}
                onChange={(e) => setSelectedExerciseId(e.target.value)}
                className="min-h-[40px] max-w-[180px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2 text-xs"
              >
                {(exercises ?? []).map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name}
                  </option>
                ))}
              </select>
            </div>
            {exerciseStrengthSeries.length === 0 ? (
              <p className="text-xs text-[var(--vf-text-muted)] py-6 text-center">
                No completed sets recorded for this exercise in the selected range.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={exerciseStrengthSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#252f38" />
                  <XAxis dataKey="date" stroke="#93a1b0" fontSize={11} />
                  <YAxis stroke="#93a1b0" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#12171b', borderColor: '#252f38' }} />
                  <Line type="monotone" dataKey="maxWeight" name="Max Weight (kg)" stroke="#10b981" strokeWidth={2} />
                  <Line type="monotone" dataKey="totalReps" name="Total Reps" stroke="#60a5fa" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          <ChartCard
            title="Weekly Resistance Volume (kg × reps)"
            empty={weeklyVolumeSeries.length === 0}
            emptyText="Complete a resistance workout to see weekly volume."
          >
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={weeklyVolumeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252f38" />
                <XAxis dataKey="week" stroke="#93a1b0" fontSize={11} />
                <YAxis stroke="#93a1b0" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#12171b', borderColor: '#252f38' }} />
                <Bar dataKey="volume" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Cardio Minutes, Cycling & Treadmill Distance"
            empty={cardioSeries.length === 0}
            emptyText="Log cycling or treadmill sessions in Cardio Coach to view trends."
          >
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={cardioSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252f38" />
                <XAxis dataKey="date" stroke="#93a1b0" fontSize={11} />
                <YAxis stroke="#93a1b0" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#12171b', borderColor: '#252f38' }} />
                <Bar dataKey="cardioMin" name="Total Cardio (min)" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="cyclingMin" name="Cycling (min)" fill="#34d399" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Workout Duration (min)"
            empty={sessionDurationSeries.length === 0}
            emptyText="Completed workout durations appear here."
          >
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={sessionDurationSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252f38" />
                <XAxis dataKey="date" stroke="#93a1b0" fontSize={11} />
                <YAxis stroke="#93a1b0" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#12171b', borderColor: '#252f38' }} />
                <Bar dataKey="minutes" name="Minutes" fill="#34d399" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Daily Habit Completion (%)"
            empty={habitSeries.length === 0}
            emptyText="Check off habits in the Habits tab to track consistency."
          >
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={habitSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252f38" />
                <XAxis dataKey="date" stroke="#93a1b0" fontSize={11} />
                <YAxis stroke="#93a1b0" fontSize={11} domain={[0, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#12171b', borderColor: '#252f38' }} />
                <Bar dataKey="pct" name="Completion %" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      )}

      {subTab === 'body' && (
        <div className="space-y-4">
          <form
            onSubmit={handleSaveMeasurement}
            className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Scale className="w-5 h-5 text-emerald-400" />
              <h2 className="text-base font-bold">Log Body Measurements</h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <InputField label="Date" type="date" value={mDate} onChange={setMDate} />
              <InputField label="Weight (kg)" type="number" step="0.1" value={weightKg} onChange={setWeightKg} placeholder="102.4" />
              <InputField label="Waist (cm)" type="number" step="0.5" value={waistCm} onChange={setWaistCm} placeholder="100" />
              <InputField label="Chest (cm)" type="number" step="0.5" value={chestCm} onChange={setChestCm} placeholder="110" />
              <InputField label="Arm (cm)" type="number" step="0.5" value={armCm} onChange={setArmCm} placeholder="38" />
              <InputField label="Thigh (cm)" type="number" step="0.5" value={thighCm} onChange={setThighCm} placeholder="64" />
              <InputField label="Resting HR (bpm)" type="number" value={restingHr} onChange={setRestingHr} placeholder="68" />
              <InputField label="Sleep (hrs)" type="number" step="0.5" value={sleepHrs} onChange={setSleepHrs} placeholder="7.5" />
              <InputField label="Daily Steps" type="number" value={steps} onChange={setSteps} placeholder="8500" />
              <InputField label="Energy (1–5)" type="number" min="1" max="5" value={energy} onChange={setEnergy} />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-emerald-500 text-black font-bold text-sm"
            >
              Save Measurements
            </button>
            {mSaved && (
              <p className="text-xs text-emerald-400 font-medium">
                Measurement saved locally to IndexedDB.
              </p>
            )}
          </form>

          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-emerald-400" />
                <h2 className="text-base font-bold">Private Local Progress Photos</h2>
              </div>
              <span className="text-[11px] text-[var(--vf-text-muted)]">Stored on device only</span>
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Photo pose"
                value={photoPose}
                onChange={(e) => setPhotoPose(e.target.value as 'front' | 'side' | 'back')}
                className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-xs font-semibold"
              >
                <option value="front">Front Pose</option>
                <option value="side">Side Pose</option>
                <option value="back">Back Pose</option>
              </select>
              <label className="flex-1 min-h-[44px] rounded-xl bg-emerald-500 text-black font-bold text-xs flex items-center justify-center cursor-pointer">
                <span>Add & Compress Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadPhoto}
                  className="hidden"
                />
              </label>
            </div>

            {photos && photos.length >= 2 && (
              <div className="space-y-2 pt-2">
                <p className="text-xs font-semibold text-[var(--vf-text-muted)]">
                  Compare Selected Dates
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={compareLeftId}
                    onChange={(e) => setCompareLeftId(e.target.value)}
                    className="min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2 text-xs"
                  >
                    <option value="">Before...</option>
                    {photos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.date} ({p.pose})
                      </option>
                    ))}
                  </select>
                  <select
                    value={compareRightId}
                    onChange={(e) => setCompareRightId(e.target.value)}
                    className="min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2 text-xs"
                  >
                    <option value="">After...</option>
                    {photos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.date} ({p.pose})
                      </option>
                    ))}
                  </select>
                </div>
                {leftPhoto && rightPhoto && (
                  <div className="grid grid-cols-2 gap-2">
                    <img src={leftPhoto.dataUrl} alt="Before" className="rounded-xl w-full h-44 object-cover" />
                    <img src={rightPhoto.dataUrl} alt="After" className="rounded-xl w-full h-44 object-cover" />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'prs' && (
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold">Personal Records</h2>
          </div>
          {!prs || prs.length === 0 ? (
            <p className="text-xs text-[var(--vf-text-muted)] py-6 text-center">
              No personal records yet. Complete sets in Workout to automatically record PRs.
            </p>
          ) : (
            <div className="space-y-2">
              {prs.map((pr) => (
                <div
                  key={pr.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold">{pr.exerciseName}</p>
                    <p className="text-[11px] text-[var(--vf-text-muted)]">{pr.achievedDate}</p>
                  </div>
                  <p className="text-sm font-bold text-emerald-400 tabular-nums">
                    {pr.durationSec ? `${pr.weightKg}kg × ${pr.durationSec}s` : `${pr.weightKg} kg × ${pr.reps}`}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'report' && (
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-400" />
              <h2 className="text-base font-bold">4-Week Performance Report</h2>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print min-h-[40px] px-3 rounded-xl bg-emerald-500 text-black font-bold text-xs flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Print / PDF</span>
            </button>
          </div>

          <p className="text-xs text-[var(--vf-text-muted)]">
            {activeProgramme?.name} ({activeProgramme?.startDate} → {activeProgramme?.endDate}). Figures reflect actual recorded logs only.
          </p>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <StatBox label="Workouts Completed" value={`${report.completed} / ${report.totalScheduled}`} />
            <StatBox label="Attendance" value={`${report.attendancePct}%`} />
            <StatBox label="Total Cardio" value={`${report.totalCardioMin} min`} />
            <StatBox label="Total Training Time" value={`${report.totalWorkoutMin} min`} />
            <StatBox
              label="Weight Change"
              value={report.weightChange !== null ? `${report.weightChange > 0 ? '+' : ''}${report.weightChange} kg` : 'Insufficient data'}
            />
            <StatBox
              label="Waist Change"
              value={report.waistChange !== null ? `${report.waistChange > 0 ? '+' : ''}${report.waistChange} cm` : 'Insufficient data'}
            />
          </div>

          {report.barriers.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[var(--vf-text-muted)]">Common Barriers</p>
              <p className="text-xs">
                {report.barriers.map(([r, c]) => `${r} (${c}×)`).join(', ')}
              </p>
            </div>
          )}

          <div className="rounded-xl bg-[var(--vf-surface-elevated)] p-3 text-xs space-y-1">
            <p className="font-semibold text-emerald-400">Next Training Block Guidance</p>
            <p className="text-[var(--vf-text-muted)]">
              {report.attendancePct >= 80
                ? 'Strong consistency. Continue the 5-day split or import Month 02 via Profile → Programme Manager while keeping 2–3 RIR.'
                : 'Prioritise consistency using Compact or Express modes on busy evenings before increasing weekly volume.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

const ChartCard: React.FC<{
  title: string;
  empty: boolean;
  emptyText: string;
  children: React.ReactNode;
}> = ({ title, empty, emptyText, children }) => (
  <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-2">
    <h3 className="text-sm font-bold">{title}</h3>
    {empty ? (
      <p className="text-xs text-[var(--vf-text-muted)] py-6 text-center">{emptyText}</p>
    ) : (
      children
    )}
  </div>
);

const StatBox: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] p-3">
    <p className="text-[11px] text-[var(--vf-text-muted)]">{label}</p>
    <p className="text-base font-bold tabular-nums mt-0.5">{value}</p>
  </div>
);

const InputField: React.FC<{
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  step?: string;
  min?: string;
  max?: string;
  placeholder?: string;
}> = ({ label, type, value, onChange, step, min, max, placeholder }) => (
  <label className="space-y-1">
    <span className="text-xs text-[var(--vf-text-muted)]">{label}</span>
    <input
      type={type}
      step={step}
      min={min}
      max={max}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 tabular-nums text-sm"
    />
  </label>
);
