import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  Check,
  Flame,
  HeartPulse,
  Plus,
  Trash2,
} from 'lucide-react';
import { db } from '../../db/database';
import { FLEXIBLE_MEAL_IDEAS, INDIAN_FOOD_LIBRARY } from '../../data/indianFoods';
import { addDays, getKolkataTodayStr } from '../../utils/date';

export const HabitsView: React.FC = () => {
  const todayStr = getKolkataTodayStr();

  const habits = useLiveQuery(
    () => db.dailyHabits.orderBy('order').toArray(),
    []
  );
  const allHabitLogs = useLiveQuery(() => db.habitLogs.toArray(), []);
  const checkIns = useLiveQuery(() => db.dailyCheckIns.toArray(), []);
  const missedLogs = useLiveQuery(() => db.missedWorkoutLogs.toArray(), []);

  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [newHabitCategory, setNewHabitCategory] = useState<
    'training' | 'nutrition' | 'recovery' | 'activity'
  >('nutrition');
  const [dietFilter, setDietFilter] = useState<'all' | 'vegetarian' | 'eggetarian' | 'vegan'>('all');

  const todayCheckIn = checkIns?.find((c) => c.date === todayStr);
  const [sleepHours, setSleepHours] = useState(
    todayCheckIn ? String(todayCheckIn.sleepHours) : '7'
  );
  const [sleepQuality, setSleepQuality] = useState(todayCheckIn?.sleepQuality ?? 4);
  const [energy, setEnergy] = useState(todayCheckIn?.energy ?? 4);
  const [motivation, setMotivation] = useState(todayCheckIn?.motivation ?? 4);
  const [stress, setStress] = useState(todayCheckIn?.stress ?? 2);
  const [soreness, setSoreness] = useState(todayCheckIn?.soreness ?? 2);
  const [readiness, setReadiness] = useState(todayCheckIn?.readiness ?? 4);
  const [concerningSymptoms, setConcerningSymptoms] = useState(
    todayCheckIn?.concerningSymptoms ?? false
  );
  const [checkInNotes, setCheckInNotes] = useState(todayCheckIn?.notes ?? '');
  const [checkInSaved, setCheckInSaved] = useState(false);

  const activeHabits = useMemo(
    () => (habits ?? []).filter((h) => h.active),
    [habits]
  );

  const todayCompletedIds = useMemo(() => {
    const set = new Set<string>();
    for (const log of allHabitLogs ?? []) {
      if (log.date === todayStr && log.completed) {
        set.add(log.habitId);
      }
    }
    return set;
  }, [allHabitLogs, todayStr]);

  const toggleHabit = async (habitId: string) => {
    const existing = (allHabitLogs ?? []).find(
      (l) => l.date === todayStr && l.habitId === habitId
    );
    const now = new Date().toISOString();
    if (existing) {
      await db.habitLogs.update(existing.id, {
        completed: !existing.completed,
        updatedAt: now,
      });
    } else {
      await db.habitLogs.put({
        id: `hl-${todayStr}-${habitId}`,
        date: todayStr,
        habitId,
        completed: true,
        createdAt: now,
        updatedAt: now,
      });
    }
  };

  const addCustomHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newHabitTitle.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    await db.dailyHabits.put({
      id: `hab-${Date.now()}`,
      title: trimmed,
      category: newHabitCategory,
      order: (habits?.length ?? 0) + 1,
      active: true,
      createdAt: now,
      updatedAt: now,
    });
    setNewHabitTitle('');
  };

  const archiveHabit = async (id: string) => {
    await db.dailyHabits.update(id, {
      active: false,
      updatedAt: new Date().toISOString(),
    });
  };

  const habitAnalytics = useMemo(() => {
    const total = activeHabits.length;
    if (total === 0) {
      return { weeklyPct: 0, monthlyPct: 0, streak: 0, mostMissed: [] as string[] };
    }

    const last7Dates = Array.from({ length: 7 }, (_, i) => addDays(todayStr, -i));
    const last30Dates = Array.from({ length: 30 }, (_, i) => addDays(todayStr, -i));

    const completedSet = new Set(
      (allHabitLogs ?? [])
        .filter((l) => l.completed)
        .map((l) => `${l.date}|${l.habitId}`)
    );

    let weekDone = 0;
    for (const d of last7Dates) {
      for (const h of activeHabits) {
        if (completedSet.has(`${d}|${h.id}`)) weekDone++;
      }
    }

    let monthDone = 0;
    for (const d of last30Dates) {
      for (const h of activeHabits) {
        if (completedSet.has(`${d}|${h.id}`)) monthDone++;
      }
    }

    let streak = 0;
    for (let i = 0; i < 60; i++) {
      const d = addDays(todayStr, -i);
      const count = activeHabits.filter((h) => completedSet.has(`${d}|${h.id}`)).length;
      if (count / total >= 0.7) {
        streak++;
      } else if (i === 0) {
        continue;
      } else {
        break;
      }
    }

    const missCounts = activeHabits.map((h) => {
      const hits = last7Dates.filter((d) => completedSet.has(`${d}|${h.id}`)).length;
      return { title: h.title, misses: 7 - hits };
    });
    missCounts.sort((a, b) => b.misses - a.misses);

    return {
      weeklyPct: Math.round((weekDone / (7 * total)) * 100),
      monthlyPct: Math.round((monthDone / (30 * total)) * 100),
      streak,
      mostMissed: missCounts.slice(0, 2).map((m) => m.title),
    };
  }, [activeHabits, allHabitLogs, todayStr]);

  const barrierSummary = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of missedLogs ?? []) {
      counts.set(m.reason, (counts.get(m.reason) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [missedLogs]);

  const saveCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    await db.dailyCheckIns.put({
      id: todayCheckIn?.id ?? `ci-${todayStr}`,
      date: todayStr,
      sleepHours: Number(sleepHours) || 7,
      sleepQuality,
      energy,
      motivation,
      stress,
      soreness,
      readiness,
      concerningSymptoms,
      notes: checkInNotes.trim() || undefined,
      createdAt: todayCheckIn?.createdAt ?? now,
      updatedAt: now,
    });
    setCheckInSaved(true);
    setTimeout(() => setCheckInSaved(false), 3000);
  };

  const readinessSuggestion = useMemo(() => {
    if (concerningSymptoms) {
      return {
        tone: 'danger',
        text: 'You reported concerning symptoms (e.g., chest pain, dizziness, sharp joint pain). Stop exercise and seek qualified medical advice.',
      };
    }
    if (readiness <= 2 || energy <= 2 || Number(sleepHours) < 5.5) {
      return {
        tone: 'warn',
        text: 'Recovery looks low today. Consider Express (~30 min) or Minimum (~20 min) mode with lighter loads and extra rest.',
      };
    }
    return {
      tone: 'good',
      text: 'Readiness is solid. Proceed with your scheduled session at controlled RIR.',
    };
  }, [concerningSymptoms, readiness, energy, sleepHours]);

  return (
    <div className="space-y-5 pb-nav-safe">
      <div>
        <p className="text-xs uppercase tracking-wider font-semibold text-emerald-400">
          Daily Consistency & Recovery
        </p>
        <h1 className="text-2xl font-bold tracking-tight">Habits & Check-In</h1>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-3 text-center">
          <p className="text-xl font-bold tabular-nums text-emerald-400">
            {habitAnalytics.weeklyPct}%
          </p>
          <p className="text-[11px] text-[var(--vf-text-muted)]">7-Day</p>
        </div>
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-3 text-center">
          <p className="text-xl font-bold tabular-nums">{habitAnalytics.monthlyPct}%</p>
          <p className="text-[11px] text-[var(--vf-text-muted)]">30-Day</p>
        </div>
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-3 text-center">
          <p className="text-xl font-bold tabular-nums flex items-center justify-center gap-1">
            <Flame className="w-4 h-4 text-emerald-400" />
            {habitAnalytics.streak}d
          </p>
          <p className="text-[11px] text-[var(--vf-text-muted)]">Streak</p>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">
            Today&apos;s Checklist ({todayCompletedIds.size}/{activeHabits.length})
          </h2>
          <span className="text-[11px] text-[var(--vf-text-muted)]">No calorie counting</span>
        </div>

        <div className="space-y-2">
          {activeHabits.map((h) => {
            const done = todayCompletedIds.has(h.id);
            return (
              <div
                key={h.id}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition ${
                  done
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleHabit(h.id)}
                  className="flex-1 min-h-[44px] flex items-center gap-3 text-left"
                >
                  <span
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                      done
                        ? 'bg-emerald-500 text-black'
                        : 'border border-[var(--vf-border)] bg-[var(--vf-surface)]'
                    }`}
                  >
                    {done && <Check className="w-4 h-4" />}
                  </span>
                  <span className="text-sm font-medium">{h.title}</span>
                </button>
                <button
                  type="button"
                  onClick={() => archiveHabit(h.id)}
                  aria-label={`Remove ${h.title}`}
                  className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[var(--vf-text-muted)] hover:text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>

        <form onSubmit={addCustomHabit} className="flex gap-2 pt-2">
          <input
            type="text"
            placeholder="Add custom habit..."
            value={newHabitTitle}
            onChange={(e) => setNewHabitTitle(e.target.value)}
            className="flex-1 min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-sm"
          />
          <select
            aria-label="Habit category"
            value={newHabitCategory}
            onChange={(e) =>
              setNewHabitCategory(
                e.target.value as 'training' | 'nutrition' | 'recovery' | 'activity'
              )
            }
            className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2 text-xs"
          >
            <option value="nutrition">Nutrition</option>
            <option value="training">Training</option>
            <option value="recovery">Recovery</option>
            <option value="activity">Activity</option>
          </select>
          <button
            type="submit"
            aria-label="Add habit"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-emerald-500 text-black flex items-center justify-center"
          >
            <Plus className="w-5 h-5" />
          </button>
        </form>

        {habitAnalytics.mostMissed.length > 0 && (
          <p className="text-xs text-[var(--vf-text-muted)] pt-1">
            Focus areas this week: {habitAnalytics.mostMissed.join(' • ')}
          </p>
        )}
      </div>

      <form
        onSubmit={saveCheckIn}
        className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HeartPulse className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold">30-Second Daily Check-In</h2>
          </div>
          {todayCheckIn && (
            <span className="text-xs text-emerald-400 font-semibold">Logged Today</span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-xs text-[var(--vf-text-muted)]">Sleep Duration (hrs)</span>
            <input
              type="number"
              inputMode="decimal"
              step="0.5"
              min={0}
              max={16}
              value={sleepHours}
              onChange={(e) => setSleepHours(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 tabular-nums"
            />
          </label>
          <RatingPicker label="Sleep Quality" value={sleepQuality} onChange={setSleepQuality} />
          <RatingPicker label="Energy Level" value={energy} onChange={setEnergy} />
          <RatingPicker label="Motivation" value={motivation} onChange={setMotivation} />
          <RatingPicker label="Stress (1=Low, 5=High)" value={stress} onChange={setStress} />
          <RatingPicker label="Soreness (1=None, 5=High)" value={soreness} onChange={setSoreness} />
        </div>

        <RatingPicker label="Overall Workout Readiness (1–5)" value={readiness} onChange={setReadiness} />

        <label className="flex items-center gap-3 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] p-3 cursor-pointer">
          <input
            type="checkbox"
            checked={concerningSymptoms}
            onChange={(e) => setConcerningSymptoms(e.target.checked)}
            className="w-5 h-5 accent-red-500"
          />
          <span className="text-xs">
            I am experiencing concerning symptoms (dizziness, chest pain, or sharp joint pain)
          </span>
        </label>

        <div
          className={`rounded-xl p-3 text-xs flex items-start gap-2 ${
            readinessSuggestion.tone === 'danger'
              ? 'bg-red-500/15 border border-red-500/40 text-red-300'
              : readinessSuggestion.tone === 'warn'
                ? 'bg-amber-500/15 border border-amber-500/40 text-amber-300'
                : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
          }`}
        >
          {readinessSuggestion.tone !== 'good' && (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{readinessSuggestion.text}</span>
        </div>

        <input
          type="text"
          placeholder="Optional check-in notes..."
          value={checkInNotes}
          onChange={(e) => setCheckInNotes(e.target.value)}
          className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-sm"
        />

        <button
          type="submit"
          className="w-full min-h-[48px] rounded-xl bg-emerald-500 text-black font-bold text-sm"
        >
          Save Daily Check-In
        </button>
        {checkInSaved && (
          <p className="text-xs text-emerald-400 font-medium">Check-in saved locally.</p>
        )}
      </form>

      {barrierSummary.length > 0 && (
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-2">
          <h2 className="text-sm font-bold">Recurring Consistency Barriers</h2>
          <div className="space-y-1.5">
            {barrierSummary.map(([reason, count]) => (
              <div
                key={reason}
                className="flex items-center justify-between text-xs rounded-xl bg-[var(--vf-surface-elevated)] px-3 py-2"
              >
                <span>{reason}</span>
                <span className="font-bold tabular-nums text-amber-400">{count}×</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold">Indian Food Reference & Meal Ideas</h3>
          <select
            aria-label="Diet preference filter"
            value={dietFilter}
            onChange={(e) =>
              setDietFilter(e.target.value as 'all' | 'vegetarian' | 'eggetarian' | 'vegan')
            }
            className="min-h-[36px] rounded-lg border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2"
          >
            <option value="all">All</option>
            <option value="vegetarian">Vegetarian</option>
            <option value="eggetarian">Eggetarian</option>
            <option value="vegan">Vegan</option>
          </select>
        </div>
        <p className="text-[11px] text-[var(--vf-text-muted)]">
          Educational reference from ICMR-NIN IFCT 2017 & USDA (per 100g edible portion; raw vs prepared states noted). Not medical nutrition therapy.
        </p>
        <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
          {INDIAN_FOOD_LIBRARY.filter(
            (f) => dietFilter === 'all' || f.dietTags.includes(dietFilter)
          ).map((f) => (
            <div
              key={f.id}
              className="rounded-xl bg-[var(--vf-surface-elevated)] px-3 py-2 space-y-0.5"
            >
              <div className="flex items-center justify-between font-semibold">
                <span>{f.name}</span>
                <span className="text-emerald-400 tabular-nums">
                  {f.proteinG}g P • {f.energyKcal} kcal
                </span>
              </div>
              <p className="text-[11px] text-[var(--vf-text-muted)]">
                {f.servingDefinition} ({f.weightState === 'raw_uncooked' ? 'Uncooked/Dry' : 'Prepared/Ready'}) • C {f.carbsG}g • F {f.fatG}g • {f.source}
              </p>
            </div>
          ))}
        </div>
        <div className="space-y-1.5 pt-2 border-t border-[var(--vf-border)]">
          <p className="font-semibold text-[var(--vf-text-muted)]">Flexible Meal Ideas</p>
          {FLEXIBLE_MEAL_IDEAS.filter(
            (m) => dietFilter === 'all' || m.diet === dietFilter
          ).map((m) => (
            <div key={m.id} className="rounded-xl bg-[var(--vf-surface-elevated)] px-3 py-2">
              <p className="font-semibold">
                {m.title} ({m.prepMinutes}m • {m.budget} budget)
              </p>
              <p className="text-[11px] text-[var(--vf-text-muted)]">{m.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const RatingPicker: React.FC<{
  label: string;
  value: number;
  onChange: (n: number) => void;
}> = ({ label, value, onChange }) => (
  <div className="space-y-1">
    <span className="text-xs text-[var(--vf-text-muted)] block truncate">{label}</span>
    <div className="grid grid-cols-5 gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          className={`min-h-[40px] rounded-lg text-xs font-bold tabular-nums border ${
            value === n
              ? 'bg-emerald-500 text-black border-emerald-500'
              : 'bg-[var(--vf-surface-elevated)] border-[var(--vf-border)]'
          }`}
        >
          {n}
        </button>
      ))}
    </div>
  </div>
);
