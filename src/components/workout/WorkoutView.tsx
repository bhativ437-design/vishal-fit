import React, { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Clock,
  Compass,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  SkipForward,
  Sliders,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { db } from '../../db/database';
import type {
  Exercise,
  ExerciseDifficulty,
  ExerciseSession,
  FormConfidence,
  ReplacementReason,
  ReplacementScope,
  SetLog,
  WorkoutMode,
  WorkoutSession,
  WorkoutTemplate,
} from '../../types/fitness';
import type { AdaptationProposal } from '../../utils/adaptationEngine';
import type { GymNavigatorPlan } from '../../utils/gymNavigator';
import {
  getDayOfWeekFromStr,
  getKolkataTodayStr,
  getProgrammeWeekNumber,
  isWeekendStr,
} from '../../utils/date';
import {
  evaluateDoubleProgression,
  getSmallestIncrement,
} from '../../utils/progression';
import { buildPostWorkoutReview, type PostWorkoutReview } from '../../utils/reviews';
import {
  buildWorkoutPlanForMode,
  WORKOUT_MODE_META,
} from '../../utils/workoutModes';
import { AdaptWorkoutModal } from './AdaptWorkoutModal';
import { CardioCoach } from './CardioCoach';
import { ExerciseDetailSheet } from './ExerciseDetailSheet';
import { GymNavigatorModal } from './GymNavigatorModal';
import { ReplaceExerciseModal } from './ReplaceExerciseModal';
import { RestTimerBar } from './RestTimerBar';

const TIMER_STORAGE_KEY = 'vishal_fit_rest_timer_v1';

interface Props {
  selectedTemplateId?: string | null;
}

export const WorkoutView: React.FC<Props> = ({ selectedTemplateId }) => {
  const todayStr = getKolkataTodayStr();
  const todayDow = getDayOfWeekFromStr(todayStr);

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
  const weeks = useLiveQuery(
    () =>
      activeProgramme
        ? db.programmeWeeks.where('programmeId').equals(activeProgramme.id).toArray()
        : [],
    [activeProgramme?.id]
  );
  const exercises = useLiveQuery(() => db.exercises.toArray(), []);
  const equipmentList = useLiveQuery(() => db.equipment.toArray(), []);
  const alternatives = useLiveQuery(() => db.exerciseAlternatives.toArray(), []);
  const preferences = useLiveQuery(() => db.exercisePreferences.toArray(), []);

  const activeSession = useLiveQuery(
    () =>
      db.workoutSessions
        .filter((s) => s.status === 'in_progress' || s.status === 'paused')
        .first(),
    []
  );

  const [selectedMode, setSelectedMode] = useState<WorkoutMode>('full');
  const [overrideTemplateId, setOverrideTemplateId] = useState<string | null>(
    selectedTemplateId ?? null
  );
  const [detailExercise, setDetailExercise] = useState<Exercise | null>(null);
  const [swapTarget, setSwapTarget] = useState<ExerciseSession | null>(null);
  const [showAdaptModal, setShowAdaptModal] = useState(false);
  const [showGymNav, setShowGymNav] = useState(false);
  const [postReview, setPostReview] = useState<PostWorkoutReview | null>(null);
  const [sessionElapsedSec, setSessionElapsedSec] = useState(0);
  const [restActivityNote, setRestActivityNote] = useState('');
  const [restActivityDuration, setRestActivityDuration] = useState('25');
  const [restSavedMsg, setRestSavedMsg] = useState('');

  const [activeTimer, setActiveTimer] = useState<{
    exerciseName: string;
    durationSec: number;
    startedAtMs: number;
    pausedRemainingSec: number | null;
  } | null>(() => {
    try {
      const raw = localStorage.getItem(TIMER_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (activeTimer) {
        localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(activeTimer));
      } else {
        localStorage.removeItem(TIMER_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [activeTimer]);

  // Live session elapsed timer (timestamp-based for background accuracy)
  useEffect(() => {
    if (!activeSession) {
      setSessionElapsedSec(0);
      return;
    }
    const compute = () => {
      const startMs = new Date(activeSession.startedAt).getTime();
      const endMs = activeSession.pausedAt
        ? new Date(activeSession.pausedAt).getTime()
        : Date.now();
      return Math.max(
        0,
        Math.floor((endMs - startMs) / 1000) - activeSession.accumulatedPauseSec
      );
    };
    setSessionElapsedSec(compute());
    if (activeSession.status === 'paused') return;
    const id = window.setInterval(() => setSessionElapsedSec(compute()), 1000);
    return () => window.clearInterval(id);
  }, [activeSession]);

  // Screen Wake Lock during active workout where supported
  useEffect(() => {
    if (!activeSession || activeSession.status !== 'in_progress') return;
    let lock: WakeLockSentinel | null = null;
    if ('wakeLock' in navigator) {
      navigator.wakeLock
        .request('screen')
        .then((s) => {
          lock = s;
        })
        .catch(() => {});
    }
    return () => {
      lock?.release().catch(() => {});
    };
  }, [activeSession]);

  const exerciseMap = useMemo(
    () => new Map((exercises ?? []).map((e) => [e.id, e])),
    [exercises]
  );
  const equipmentMap = useMemo(
    () => new Map((equipmentList ?? []).map((e) => [e.id, e])),
    [equipmentList]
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

  const currentWeek = weeks?.find((w) => w.weekNumber === currentWeekNum);

  const targetTemplate: WorkoutTemplate | undefined = useMemo(() => {
    if (!templates || templates.length === 0) return undefined;
    if (overrideTemplateId) {
      return templates.find((t) => t.id === overrideTemplateId) ?? templates[0];
    }
    return templates.find((t) => t.dayOfWeek === todayDow) ?? templates[0];
  }, [templates, overrideTemplateId, todayDow]);

  const computedPlan = useMemo(() => {
    if (!targetTemplate) return null;
    return buildWorkoutPlanForMode(targetTemplate, currentWeek, selectedMode);
  }, [targetTemplate, currentWeek, selectedMode]);

  const sessionExerciseSessions = useLiveQuery(
    () =>
      activeSession
        ? db.exerciseSessions
            .where('workoutSessionId')
            .equals(activeSession.id)
            .sortBy('order')
        : [],
    [activeSession?.id]
  );

  const sessionSetLogs = useLiveQuery(
    () =>
      activeSession
        ? db.setLogs.where('workoutSessionId').equals(activeSession.id).toArray()
        : [],
    [activeSession?.id]
  );

  const sessionCardioLogs = useLiveQuery(
    () =>
      activeSession
        ? db.cardioLogs.where('workoutSessionId').equals(activeSession.id).toArray()
        : [],
    [activeSession?.id]
  );

  const allCompletedSets = useLiveQuery(
    () => db.setLogs.filter((s) => s.completed).toArray(),
    []
  );

  const getPreviousPerformance = (exerciseId: string): SetLog[] => {
    if (!allCompletedSets) return [];
    const matching = allCompletedSets.filter(
      (s) => s.exerciseId === exerciseId && s.workoutSessionId !== activeSession?.id
    );
    if (matching.length === 0) return [];
    matching.sort((a, b) => b.completedAt.localeCompare(a.completedAt));
    const latestSessionId = matching[0]!.workoutSessionId;
    return matching
      .filter((s) => s.workoutSessionId === latestSessionId)
      .sort((a, b) => a.setNumber - b.setNumber);
  };

  const getAvailableAlternatives = (exerciseId: string): Exercise[] => {
    const alts = (alternatives ?? []).filter((a) => a.exerciseId === exerciseId);
    const available: Exercise[] = [];
    for (const alt of alts) {
      const ex = exerciseMap.get(alt.alternativeExerciseId);
      if (!ex) continue;
      const allConfirmed = ex.requiredEquipmentIds.every(
        (eqId) => equipmentMap.get(eqId)?.status === 'confirmed'
      );
      if (allConfirmed) available.push(ex);
    }
    return available;
  };

  const startWorkout = async () => {
    if (!activeProgramme || !targetTemplate || !computedPlan) return;
    const now = new Date().toISOString();
    const sessionId = `ws-${Date.now()}`;
    const newSession: WorkoutSession = {
      id: sessionId,
      programmeId: activeProgramme.id,
      templateId: targetTemplate.id,
      scheduledDate: todayStr,
      startedAt: now,
      pausedAt: null,
      accumulatedPauseSec: 0,
      finishedAt: null,
      status: 'in_progress',
      mode: selectedMode,
      weekNumber: currentWeekNum,
      title: targetTemplate.title,
      createdAt: now,
      updatedAt: now,
    };

    const exSessions: ExerciseSession[] = computedPlan.exercises.map((item, idx) => {
      const ex = exerciseMap.get(item.exerciseId);
      const prev = getPreviousPerformance(item.exerciseId);
      const prefillWeight =
        prev[0]?.weightKg ?? item.suggestedWeightKg ?? 0;
      return {
        id: `es-${Date.now()}-${idx}`,
        workoutSessionId: sessionId,
        exerciseId: item.exerciseId,
        exerciseNameSnapshot: ex?.name ?? item.exerciseId,
        order: idx + 1,
        targetSets: item.targetSets,
        targetRepsMin: item.targetRepsMin,
        targetRepsMax: item.targetRepsMax,
        targetDurationSec: item.targetDurationSec,
        suggestedWeightKg: prefillWeight,
        weightMethod: item.weightMethod,
        skipped: false,
        createdAt: now,
        updatedAt: now,
      };
    });

    const initialSets: SetLog[] = [];
    for (const es of exSessions) {
      const prev = getPreviousPerformance(es.exerciseId);
      for (let s = 1; s <= es.targetSets; s++) {
        const prevSet = prev.find((p) => p.setNumber === s) ?? prev[0];
        initialSets.push({
          id: `sl-${es.id}-${s}`,
          workoutSessionId: sessionId,
          exerciseSessionId: es.id,
          exerciseId: es.exerciseId,
          setNumber: s,
          weightKg: prevSet?.weightKg ?? es.suggestedWeightKg ?? 0,
          weightMethod: es.weightMethod,
          reps: prevSet?.reps ?? es.targetRepsMin,
          durationSec: es.targetDurationSec,
          rir: currentWeekNum === 1 ? 3 : 2,
          completed: false,
          completedAt: '',
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    await db.transaction(
      'rw',
      [db.workoutSessions, db.exerciseSessions, db.setLogs],
      async () => {
        await db.workoutSessions.put(newSession);
        await db.exerciseSessions.bulkPut(exSessions);
        await db.setLogs.bulkPut(initialSets);
      }
    );
  };

  const togglePauseWorkout = async () => {
    if (!activeSession) return;
    const now = new Date().toISOString();
    if (activeSession.status === 'in_progress') {
      await db.workoutSessions.update(activeSession.id, {
        status: 'paused',
        pausedAt: now,
        updatedAt: now,
      });
    } else if (activeSession.status === 'paused' && activeSession.pausedAt) {
      const pausedSec = Math.max(
        0,
        Math.floor((Date.now() - new Date(activeSession.pausedAt).getTime()) / 1000)
      );
      await db.workoutSessions.update(activeSession.id, {
        status: 'in_progress',
        pausedAt: null,
        accumulatedPauseSec: activeSession.accumulatedPauseSec + pausedSec,
        updatedAt: now,
      });
    }
  };

  const finishWorkout = async () => {
    if (!activeSession) return;
    const now = new Date().toISOString();
    await db.workoutSessions.update(activeSession.id, {
      status: 'completed',
      finishedAt: now,
      updatedAt: now,
    });

    // Check and record Personal Records from completed working sets (exclude warm-ups)
    const completedSets = (sessionSetLogs ?? []).filter(
      (s) => s.completed && s.setType !== 'warmup'
    );
    const byExercise = new Map<string, SetLog[]>();
    for (const s of completedSets) {
      const arr = byExercise.get(s.exerciseId) ?? [];
      arr.push(s);
      byExercise.set(s.exerciseId, arr);
    }

    for (const [exerciseId, sets] of byExercise.entries()) {
      const existingPr = await db.personalRecords
        .where('exerciseId')
        .equals(exerciseId)
        .first();
      const bestSet = sets.reduce((best, cur) => {
        if (cur.weightMethod === 'timed') {
          return (cur.durationSec ?? 0) > (best.durationSec ?? 0) ? cur : best;
        }
        if (cur.weightMethod === 'assistance_weight') {
          if (cur.weightKg < best.weightKg) return cur;
          if (cur.weightKg === best.weightKg && cur.reps > best.reps) return cur;
          return best;
        }
        if (cur.weightKg > best.weightKg) return cur;
        if (cur.weightKg === best.weightKg && cur.reps > best.reps) return cur;
        return best;
      }, sets[0]!);

      const isBetter =
        !existingPr ||
        (bestSet.weightMethod === 'timed'
          ? (bestSet.durationSec ?? 0) > (existingPr.durationSec ?? 0)
          : bestSet.weightMethod === 'assistance_weight'
            ? bestSet.weightKg < existingPr.weightKg ||
              (bestSet.weightKg === existingPr.weightKg &&
                bestSet.reps > existingPr.reps)
            : bestSet.weightKg > existingPr.weightKg ||
              (bestSet.weightKg === existingPr.weightKg &&
                bestSet.reps > existingPr.reps));

      if (isBetter) {
        const ex = exerciseMap.get(exerciseId);
        await db.personalRecords.put({
          id: existingPr?.id ?? `pr-${exerciseId}`,
          exerciseId,
          exerciseName: ex?.name ?? exerciseId,
          recordType:
            bestSet.weightMethod === 'timed'
              ? 'max_duration'
              : bestSet.weightMethod === 'assistance_weight'
                ? 'assistance_reduction'
                : bestSet.weightKg > (existingPr?.weightKg ?? 0)
                  ? 'max_weight'
                  : 'max_reps_at_weight',
          weightKg: bestSet.weightKg,
          reps: bestSet.reps,
          durationSec: bestSet.durationSec,
          achievedDate: activeSession.scheduledDate,
          workoutSessionId: activeSession.id,
          createdAt: existingPr?.createdAt ?? now,
          updatedAt: now,
        });
      }
    }

    // Reset temporarily_occupied equipment back to confirmed on finish
    await db.equipment
      .filter((eq) => eq.status === 'temporarily_occupied')
      .modify({ status: 'confirmed', updatedAt: now });

    const updatedPrs = await db.personalRecords.toArray();
    const review = buildPostWorkoutReview({
      session: { ...activeSession, status: 'completed', finishedAt: now },
      exerciseSessions: sessionExerciseSessions ?? [],
      setLogs: sessionSetLogs ?? [],
      allHistoricalSets: allCompletedSets ?? [],
      cardioLogs: sessionCardioLogs ?? [],
      prs: updatedPrs,
    });
    setPostReview(review);
    setActiveTimer(null);
  };

  const updateSetField = async (
    setLog: SetLog,
    patch: Partial<SetLog>,
    triggerTimerOnComplete = false,
    exerciseName = '',
    defaultRestSec = 90
  ) => {
    const nowIso = new Date().toISOString();
    await db.setLogs.update(setLog.id, {
      ...patch,
      completedAt: patch.completed ? nowIso : setLog.completedAt,
      updatedAt: nowIso,
    });
    if (triggerTimerOnComplete && patch.completed) {
      setActiveTimer({
        exerciseName,
        durationSec: defaultRestSec,
        startedAtMs: new Date(nowIso).getTime(),
        pausedRemainingSec: null,
      });
    }
  };

  const addSetToExercise = async (es: ExerciseSession) => {
    if (!activeSession) return;
    const existing = (sessionSetLogs ?? []).filter(
      (s) => s.exerciseSessionId === es.id
    );
    const last = existing[existing.length - 1];
    const now = new Date().toISOString();
    await db.setLogs.put({
      id: `sl-${es.id}-${Date.now()}`,
      workoutSessionId: activeSession.id,
      exerciseSessionId: es.id,
      exerciseId: es.exerciseId,
      setNumber: existing.length + 1,
      weightKg: last?.weightKg ?? es.suggestedWeightKg ?? 0,
      weightMethod: es.weightMethod,
      reps: last?.reps ?? es.targetRepsMin,
      durationSec: es.targetDurationSec,
      rir: last?.rir ?? 2,
      completed: false,
      completedAt: '',
      createdAt: now,
      updatedAt: now,
    });
  };

  const reorderExercise = async (index: number, direction: -1 | 1) => {
    if (!sessionExerciseSessions) return;
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sessionExerciseSessions.length) return;
    const a = sessionExerciseSessions[index]!;
    const b = sessionExerciseSessions[targetIdx]!;
    const now = new Date().toISOString();
    await db.transaction('rw', db.exerciseSessions, async () => {
      await db.exerciseSessions.update(a.id, { order: b.order, updatedAt: now });
      await db.exerciseSessions.update(b.id, { order: a.order, updatedAt: now });
    });
  };

  const replaceExerciseInSession = async (params: {
    es: ExerciseSession;
    replacement: Exercise;
    conservativeWeightKg: number | null;
    reason: ReplacementReason;
    customReason?: string;
    scope: ReplacementScope;
  }) => {
    if (!activeSession || !activeProgramme) return;
    const { es, replacement, conservativeWeightKg, reason, customReason, scope } = params;
    const now = new Date().toISOString();

    await db.transaction(
      'rw',
      [db.exerciseSessions, db.setLogs, db.exerciseSubstitutions, db.exerciseAlternatives, db.workoutTemplates],
      async () => {
        await db.exerciseSubstitutions.put({
          id: `sub-${Date.now()}`,
          workoutSessionId: activeSession.id,
          programmeId: activeProgramme.id,
          templateId: activeSession.templateId,
          originalExerciseId: es.exerciseId,
          replacementExerciseId: replacement.id,
          scope,
          reason,
          customReason,
          createdAt: now,
          updatedAt: now,
        });

        if (scope === 'preferred_alt') {
          await db.exerciseAlternatives.put({
            id: `alt-user-${Date.now()}`,
            exerciseId: es.exerciseId,
            alternativeExerciseId: replacement.id,
            reason: customReason || reason,
            createdAt: now,
            updatedAt: now,
          });
        } else {
          await db.exerciseSessions.update(es.id, {
            exerciseId: replacement.id,
            exerciseNameSnapshot: replacement.name,
            weightMethod: replacement.weightMethod,
            replacedFromExerciseId: es.exerciseId,
            suggestedWeightKg: conservativeWeightKg,
            updatedAt: now,
          });
          await db.setLogs
            .where('exerciseSessionId')
            .equals(es.id)
            .modify((s) => {
              if (!s.completed) {
                s.exerciseId = replacement.id;
                s.weightMethod = replacement.weightMethod;
                if (conservativeWeightKg != null) {
                  s.weightKg = conservativeWeightKg;
                }
                s.updatedAt = now;
              }
            });

          if (scope === 'permanent' || scope === 'remainder') {
            const tpl = await db.workoutTemplates.get(activeSession.templateId);
            if (tpl) {
              await db.workoutTemplates.update(tpl.id, {
                exercises: tpl.exercises.map((item) =>
                  item.exerciseId === es.exerciseId
                    ? {
                        ...item,
                        exerciseId: replacement.id,
                        weightMethod: replacement.weightMethod,
                        suggestedWeightKg: conservativeWeightKg,
                      }
                    : item
                ),
                updatedAt: now,
              });
            }
          }
        }
      }
    );
    setSwapTarget(null);
  };

  const applyAdaptationProposal = async (proposal: AdaptationProposal) => {
    if (!activeSession || !sessionExerciseSessions) return;
    const now = new Date().toISOString();
    const snapshot = JSON.stringify(sessionExerciseSessions);
    await db.transaction('rw', [db.exerciseSessions, db.workoutRevisions], async () => {
      await db.workoutRevisions.put({
        id: `rev-${Date.now()}`,
        workoutSessionId: activeSession.id,
        templateId: activeSession.templateId,
        summary: proposal.title,
        previousSnapshotJson: snapshot,
        appliedAt: now,
        createdAt: now,
        updatedAt: now,
      });
      await db.exerciseSessions.bulkPut(
        proposal.proposedExercises.map((e) => ({ ...e, updatedAt: now }))
      );
    });
    setShowAdaptModal(false);
  };

  const applyRecommendedWeight = async (
    es: ExerciseSession,
    recommendedKg: number
  ) => {
    const now = new Date().toISOString();
    await db.setLogs
      .where('exerciseSessionId')
      .equals(es.id)
      .modify((s) => {
        if (!s.completed) {
          s.weightKg = recommendedKg;
          s.updatedAt = now;
        }
      });
  };

  const logRestDayActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProgramme) return;
    const now = new Date().toISOString();
    const sessionId = `ws-rest-${Date.now()}`;
    await db.transaction('rw', [db.workoutSessions, db.cardioLogs], async () => {
      await db.workoutSessions.put({
        id: sessionId,
        programmeId: activeProgramme.id,
        templateId: 'rest-day',
        scheduledDate: todayStr,
        startedAt: now,
        pausedAt: null,
        accumulatedPauseSec: 0,
        finishedAt: now,
        status: 'completed',
        mode: 'minimum',
        weekNumber: currentWeekNum,
        title: 'Rest Day Recovery Activity',
        isRestDayActivity: true,
        restDayActivityNote: restActivityNote || 'Light walking / stretching',
        createdAt: now,
        updatedAt: now,
      });
      await db.cardioLogs.put({
        id: `cl-rest-${Date.now()}`,
        workoutSessionId: sessionId,
        modality: 'treadmill',
        phase: 'rest_day',
        plannedDurationMin: Number(restActivityDuration) || 20,
        actualDurationMin: Number(restActivityDuration) || 20,
        perceivedExertion: 3,
        completed: true,
        createdAt: now,
        updatedAt: now,
      });
    });
    setRestSavedMsg('Logged optional recovery activity (attendance unaffected).');
    setRestActivityNote('');
    setTimeout(() => setRestSavedMsg(''), 3000);
  };

  // ACTIVE SESSION VIEW
  if (activeSession && sessionExerciseSessions) {
    const mins = Math.floor(sessionElapsedSec / 60);
    const secs = sessionElapsedSec % 60;
    const tpl = templates?.find((t) => t.id === activeSession.templateId);
    const sessionWeek = weeks?.find((w) => w.weekNumber === activeSession.weekNumber);
    const sessionPlan = tpl
      ? buildWorkoutPlanForMode(tpl, sessionWeek, activeSession.mode)
      : null;

    const completedCount = (sessionSetLogs ?? []).filter((s) => s.completed).length;
    const totalCount = (sessionSetLogs ?? []).length;

    return (
      <div className="space-y-4 pb-nav-safe">
        {/* Sticky Session Header */}
        <div className="sticky top-0 z-20 -mx-4 px-4 py-3 bg-[var(--vf-bg)]/95 backdrop-blur border-b border-[var(--vf-border)] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                Week {activeSession.weekNumber} • {activeSession.mode}
              </span>
              <span className="text-xs text-[var(--vf-text-muted)] tabular-nums">
                {completedCount}/{totalCount} sets
              </span>
            </div>
            <h1 className="text-base font-bold truncate mt-0.5">{activeSession.title}</h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="text-right">
              <p className="text-sm font-bold tabular-nums">
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </p>
              <p className="text-[10px] text-[var(--vf-text-muted)]">
                {activeSession.status === 'paused' ? 'PAUSED' : 'ELAPSED'}
              </p>
            </div>
            <button
              type="button"
              onClick={togglePauseWorkout}
              aria-label={activeSession.status === 'paused' ? 'Resume workout' : 'Pause workout'}
              className="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface)] flex items-center justify-center"
            >
              {activeSession.status === 'paused' ? (
                <Play className="w-4 h-4 text-emerald-400" />
              ) : (
                <Pause className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={finishWorkout}
              className="min-h-[44px] px-3.5 rounded-xl bg-emerald-500 text-black font-bold text-xs"
            >
              Finish
            </button>
          </div>
        </div>

        {/* Rest Timer */}
        <RestTimerBar
          activeTimer={activeTimer}
          soundEnabled={settings?.timerSoundEnabled ?? true}
          hapticsEnabled={settings?.timerHapticsEnabled ?? true}
          onUpdateTimer={setActiveTimer}
        />

        {/* Live Adapt & Gym Navigator Bar */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setShowAdaptModal(true)}
            className="min-h-[44px] rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 font-semibold text-xs flex items-center justify-center gap-1.5"
          >
            <Sliders className="w-4 h-4" />
            <span>Adapt Workout</span>
          </button>
          <button
            type="button"
            onClick={() => setShowGymNav(true)}
            className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface)] text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Compass className="w-4 h-4 text-emerald-400" />
            <span>Gym Navigator</span>
          </button>
        </div>

        {/* Exercises */}
        <div className="space-y-4">
          {sessionExerciseSessions.map((es, idx) => {
            const ex = exerciseMap.get(es.exerciseId);
            const sets = (sessionSetLogs ?? [])
              .filter((s) => s.exerciseSessionId === es.id)
              .sort((a, b) => a.setNumber - b.setNumber);
            const prevSets = getPreviousPerformance(es.exerciseId);
            const inc = settings
              ? getSmallestIncrement(es.weightMethod, settings)
              : 2.5;
            const prog = evaluateDoubleProgression({
              previousSets: prevSets,
              targetRepsMin: es.targetRepsMin,
              targetRepsMax: es.targetRepsMax,
              targetDurationSec: es.targetDurationSec,
              weightMethod: es.weightMethod,
              formConfidence: es.formConfidence,
              settings: settings ?? {
                weightIncrementDumbbellKg: 2.5,
                weightIncrementBarbellKg: 2.5,
                weightIncrementMachineKg: 5,
              },
            });

            return (
              <div
                key={es.id}
                className={`rounded-2xl border p-4 space-y-3 ${
                  es.skipped
                    ? 'border-[var(--vf-border)] bg-[var(--vf-surface)]/40 opacity-60'
                    : 'border-[var(--vf-border)] bg-[var(--vf-surface)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-emerald-400">
                        #{idx + 1}
                      </span>
                      <h2 className="text-base font-bold leading-snug">
                        {es.exerciseNameSnapshot}
                      </h2>
                    </div>
                    <p className="text-xs text-[var(--vf-text-muted)] mt-0.5">
                      Target: {es.targetSets} sets ×{' '}
                      {es.weightMethod === 'timed'
                        ? `${es.targetDurationSec ?? 30}s`
                        : `${es.targetRepsMin}–${es.targetRepsMax} reps`}{' '}
                      • {es.weightMethod.replace(/_/g, ' ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {ex && (
                      <button
                        type="button"
                        onClick={() => setDetailExercise(ex)}
                        aria-label={`Form guide for ${es.exerciseNameSnapshot}`}
                        className="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] flex items-center justify-center"
                      >
                        <BookOpen className="w-4 h-4 text-emerald-400" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => reorderExercise(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Move exercise up"
                      className="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] flex items-center justify-center disabled:opacity-30"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => reorderExercise(idx, 1)}
                      disabled={idx === sessionExerciseSessions.length - 1}
                      aria-label="Move exercise down"
                      className="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] flex items-center justify-center disabled:opacity-30"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Previous performance + Double Progression suggestion */}
                <div className="rounded-xl bg-[var(--vf-surface-elevated)] p-3 space-y-1.5 text-xs">
                  {prevSets.length > 0 ? (
                    <p className="text-[var(--vf-text-muted)]">
                      Prev:{' '}
                      <span className="text-[var(--vf-text)] font-medium tabular-nums">
                        {prevSets
                          .map((p) =>
                            p.weightMethod === 'timed'
                              ? `${p.weightKg}kg×${p.durationSec ?? 30}s`
                              : `${p.weightKg}×${p.reps}`
                          )
                          .join(', ')}
                      </span>
                    </p>
                  ) : (
                    <p className="text-[var(--vf-text-muted)]">
                      First logged session for this exercise
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>{prog.headline}</span>
                    </div>
                    {prog.requiresConfirmation && prog.recommendedWeightKg !== null && (
                      <button
                        type="button"
                        onClick={() =>
                          applyRecommendedWeight(es, prog.recommendedWeightKg!)
                        }
                        className="min-h-[36px] px-2.5 rounded-lg bg-emerald-500/20 text-emerald-300 font-semibold text-xs"
                      >
                        Apply {prog.recommendedWeightKg} kg
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--vf-text-muted)]">{prog.rationale}</p>
                </div>

                {!es.skipped && (
                  <>
                    {/* Sets Table */}
                    <div className="space-y-2">
                      {sets.map((s) => (
                        <div
                          key={s.id}
                          className={`rounded-xl border p-2.5 space-y-2 ${
                            s.completed
                              ? 'border-emerald-500/40 bg-emerald-500/10'
                              : 'border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold tabular-nums w-10">
                              Set {s.setNumber}
                            </span>

                            {/* Weight +/- */}
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateSetField(s, {
                                    weightKg: Math.max(0, Number((s.weightKg - (inc || 2.5)).toFixed(2))),
                                  })
                                }
                                aria-label="Decrease weight"
                                className="min-w-[36px] min-h-[44px] rounded-lg border border-[var(--vf-border)] bg-[var(--vf-surface)] flex items-center justify-center"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <input
                                type="number"
                                inputMode="decimal"
                                step="0.5"
                                value={s.weightKg}
                                onChange={(e) =>
                                  updateSetField(s, {
                                    weightKg: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                aria-label={`Set ${s.setNumber} weight kg`}
                                className="w-16 min-h-[44px] rounded-lg border border-[var(--vf-border)] bg-[var(--vf-surface)] text-center font-bold tabular-nums"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateSetField(s, {
                                    weightKg: Number((s.weightKg + (inc || 2.5)).toFixed(2)),
                                  })
                                }
                                aria-label="Increase weight"
                                className="min-w-[36px] min-h-[44px] rounded-lg border border-[var(--vf-border)] bg-[var(--vf-surface)] flex items-center justify-center"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Reps or Seconds +/- */}
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  es.weightMethod === 'timed'
                                    ? updateSetField(s, {
                                        durationSec: Math.max(5, (s.durationSec ?? 30) - 5),
                                      })
                                    : updateSetField(s, {
                                        reps: Math.max(1, s.reps - 1),
                                      })
                                }
                                aria-label="Decrease reps"
                                className="min-w-[36px] min-h-[44px] rounded-lg border border-[var(--vf-border)] bg-[var(--vf-surface)] flex items-center justify-center"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <input
                                type="number"
                                inputMode="numeric"
                                value={
                                  es.weightMethod === 'timed'
                                    ? (s.durationSec ?? 30)
                                    : s.reps
                                }
                                onChange={(e) =>
                                  es.weightMethod === 'timed'
                                    ? updateSetField(s, {
                                        durationSec: Math.max(5, Number(e.target.value) || 30),
                                      })
                                    : updateSetField(s, {
                                        reps: Math.max(0, Number(e.target.value) || 0),
                                      })
                                }
                                aria-label={`Set ${s.setNumber} ${es.weightMethod === 'timed' ? 'seconds' : 'reps'}`}
                                className="w-14 min-h-[44px] rounded-lg border border-[var(--vf-border)] bg-[var(--vf-surface)] text-center font-bold tabular-nums"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  es.weightMethod === 'timed'
                                    ? updateSetField(s, {
                                        durationSec: (s.durationSec ?? 30) + 5,
                                      })
                                    : updateSetField(s, { reps: s.reps + 1 })
                                }
                                aria-label="Increase reps"
                                className="min-w-[36px] min-h-[44px] rounded-lg border border-[var(--vf-border)] bg-[var(--vf-surface)] flex items-center justify-center"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                updateSetField(
                                  s,
                                  { completed: !s.completed },
                                  !s.completed,
                                  es.exerciseNameSnapshot,
                                  ex?.defaultRestSec ?? 90
                                )
                              }
                              aria-label={`Complete set ${s.setNumber}`}
                              className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center font-bold transition ${
                                s.completed
                                  ? 'bg-emerald-500 text-black'
                                  : 'border border-[var(--vf-border)] bg-[var(--vf-surface)]'
                              }`}
                            >
                              <Check className="w-5 h-5" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-[var(--vf-text-muted)] px-1 gap-2">
                            <select
                              aria-label={`Set ${s.setNumber} type`}
                              value={s.setType ?? 'working'}
                              onChange={(e) =>
                                updateSetField(s, {
                                  setType: e.target.value as 'warmup' | 'working' | 'drop',
                                })
                              }
                              className="rounded-lg border border-[var(--vf-border)] bg-[var(--vf-surface)] px-2 py-1 text-[11px]"
                            >
                              <option value="working">Working</option>
                              <option value="warmup">Warm-up</option>
                              <option value="drop">Drop Set</option>
                            </select>
                            <label className="flex items-center gap-1.5">
                              <span>RIR:</span>
                              <select
                                value={s.rir}
                                onChange={(e) =>
                                  updateSetField(s, { rir: Number(e.target.value) })
                                }
                                className="rounded-lg border border-[var(--vf-border)] bg-[var(--vf-surface)] px-2 py-1 text-xs"
                              >
                                {[4, 3, 2, 1, 0].map((r) => (
                                  <option key={r} value={r}>
                                    {r} RIR
                                  </option>
                                ))}
                              </select>
                            </label>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Exercise Footer Controls */}
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <select
                        aria-label="Exercise difficulty"
                        value={es.difficulty ?? 'moderate'}
                        onChange={(e) =>
                          db.exerciseSessions.update(es.id, {
                            difficulty: e.target.value as ExerciseDifficulty,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2.5 text-xs"
                      >
                        <option value="easy">Effort: Easy</option>
                        <option value="moderate">Effort: Moderate</option>
                        <option value="hard">Effort: Hard</option>
                        <option value="very_hard">Effort: Very Hard</option>
                      </select>

                      <select
                        aria-label="Form confidence"
                        value={es.formConfidence ?? 'solid'}
                        onChange={(e) =>
                          db.exerciseSessions.update(es.id, {
                            formConfidence: e.target.value as FormConfidence,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-2.5 text-xs"
                      >
                        <option value="solid">Form: Solid</option>
                        <option value="learning">Form: Learning</option>
                        <option value="unsure">Form: Unsure</option>
                        <option value="poor">Form: Poor</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => addSetToExercise(es)}
                        className="flex-1 min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-xs font-semibold"
                      >
                        + Add Set
                      </button>
                      <button
                        type="button"
                        onClick={() => setSwapTarget(es)}
                        className="flex-1 min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-xs font-semibold flex items-center justify-center gap-1"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Replace</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          db.exerciseSessions.update(es.id, {
                            skipped: true,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className="min-h-[44px] px-3 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-xs font-semibold flex items-center gap-1"
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                        <span>Skip</span>
                      </button>
                    </div>
                  </>
                )}

                {es.skipped && (
                  <button
                    type="button"
                    onClick={() =>
                      db.exerciseSessions.update(es.id, {
                        skipped: false,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="w-full min-h-[44px] rounded-xl border border-emerald-500/40 text-emerald-400 text-xs font-semibold"
                  >
                    Restore Exercise
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Cardio Coach */}
        {sessionPlan && (
          <CardioCoach
            workoutSessionId={activeSession.id}
            plan={sessionPlan.cardio}
            week={sessionWeek}
            existingLogs={sessionCardioLogs ?? []}
            onSaveCardioLog={async (log) => {
              const now = new Date().toISOString();
              await db.cardioLogs.put({
                ...log,
                id: `cl-${Date.now()}`,
                createdAt: now,
                updatedAt: now,
              });
            }}
          />
        )}

        {/* Finish CTA */}
        <button
          type="button"
          onClick={finishWorkout}
          className="w-full min-h-[52px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-base flex items-center justify-center gap-2"
        >
          <Trophy className="w-5 h-5" />
          <span>Finish & Save Workout</span>
        </button>

        {detailExercise && (
          <ExerciseDetailSheet
            exercise={detailExercise}
            equipmentMap={equipmentMap}
            alternatives={getAvailableAlternatives(detailExercise.id)}
            onClose={() => setDetailExercise(null)}
          />
        )}

        {swapTarget && exerciseMap.get(swapTarget.exerciseId) && (
          <ReplaceExerciseModal
            exerciseSession={swapTarget}
            originalExercise={exerciseMap.get(swapTarget.exerciseId)!}
            currentSessionExerciseIds={sessionExerciseSessions.map((e) => e.exerciseId)}
            allExercises={exercises ?? []}
            equipmentList={equipmentList ?? []}
            preferences={preferences ?? []}
            alternatives={alternatives ?? []}
            historicalSets={allCompletedSets ?? []}
            onConfirmReplace={(p) =>
              replaceExerciseInSession({ es: swapTarget, ...p })
            }
            onCancel={() => setSwapTarget(null)}
          />
        )}

        {showAdaptModal && (
          <AdaptWorkoutModal
            currentExercises={sessionExerciseSessions}
            completedSetLogs={sessionSetLogs ?? []}
            allExercises={exercises ?? []}
            equipmentList={equipmentList ?? []}
            preferences={preferences ?? []}
            onApply={applyAdaptationProposal}
            onCancel={() => setShowAdaptModal(false)}
          />
        )}

        {showGymNav && (
          <GymNavigatorModal
            currentExercises={sessionExerciseSessions}
            completedSetLogs={sessionSetLogs ?? []}
            allExercises={exercises ?? []}
            equipmentList={equipmentList ?? []}
            preferences={preferences ?? []}
            onApply={async (plan: GymNavigatorPlan, occupiedIds: string[]) => {
              const now = new Date().toISOString();
              await db.transaction('rw', [db.exerciseSessions, db.equipment], async () => {
                await db.exerciseSessions.bulkPut(
                  plan.proposedExercises.map((e) => ({ ...e, updatedAt: now }))
                );
                for (const id of occupiedIds) {
                  await db.equipment.update(id, {
                    status: 'temporarily_occupied',
                    updatedAt: now,
                  });
                }
              });
              setShowGymNav(false);
            }}
            onCancel={() => setShowGymNav(false)}
          />
        )}
      </div>
    );
  }

  // LAUNCHER VIEW (No active workout)
  const isWeekend = isWeekendStr(todayStr) && !overrideTemplateId;

  return (
    <div className="space-y-4 pb-nav-safe">
      {postReview && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold uppercase tracking-wider text-emerald-400">
              Workout Review • {postReview.completionPct}% Complete
            </span>
            <button
              type="button"
              onClick={() => setPostReview(null)}
              className="text-[var(--vf-text-muted)] font-semibold"
            >
              Dismiss
            </button>
          </div>
          <p className="text-sm font-bold">{postReview.title}</p>
          <p className="text-[var(--vf-text-muted)]">
            {postReview.durationMin} min • {postReview.workingSetsCompleted} working sets • {postReview.totalVolumeKg} kg volume • {postReview.cardioMinutes}m cardio
          </p>
          {postReview.improvedExercises.length > 0 && (
            <p className="text-emerald-300">
              Improved: {postReview.improvedExercises.join(', ')}
            </p>
          )}
          {postReview.reviewResistanceExercises.length > 0 && (
            <p className="text-amber-300">
              Review load/form: {postReview.reviewResistanceExercises.join(', ')}
            </p>
          )}
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(postReview.summaryText)}
            className="min-h-[36px] px-3 rounded-lg bg-emerald-500 text-black font-bold"
          >
            Copy Workout Summary
          </button>
        </div>
      )}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider font-semibold text-emerald-400">
            Week {currentWeekNum} • {currentWeek?.targetRirLabel ?? '3–4 RIR'}
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Workout</h1>
        </div>
        {templates && templates.length > 0 && (
          <select
            aria-label="Choose workout day"
            value={targetTemplate?.id ?? ''}
            onChange={(e) => setOverrideTemplateId(e.target.value)}
            className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface)] px-3 text-xs font-semibold"
          >
            {templates
              .slice()
              .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.dayLabel}
                </option>
              ))}
          </select>
        )}
      </div>

      {isWeekend && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-3">
          <h2 className="text-base font-bold text-emerald-400">Weekend Rest Day</h2>
          <p className="text-xs text-[var(--vf-text-muted)]">
            Saturday and Sunday are complete rest days. Log optional walking, stretching, or mobility below without affecting scheduled workout attendance.
          </p>
          <form onSubmit={logRestDayActivity} className="space-y-2.5">
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="e.g. Evening walk & stretch"
                value={restActivityNote}
                onChange={(e) => setRestActivityNote(e.target.value)}
                className="col-span-2 min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface)] px-3 text-sm"
              />
              <input
                type="number"
                inputMode="numeric"
                value={restActivityDuration}
                onChange={(e) => setRestActivityDuration(e.target.value)}
                aria-label="Minutes"
                className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface)] px-3 text-center tabular-nums text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-black font-bold text-sm"
            >
              Log Optional Recovery Activity
            </button>
          </form>
          {restSavedMsg && <p className="text-xs text-emerald-400">{restSavedMsg}</p>}
        </div>
      )}

      {targetTemplate && computedPlan && (
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-[var(--vf-text-muted)]">
                {targetTemplate.dayLabel}
              </span>
              <h2 className="text-xl font-bold">{targetTemplate.title}</h2>
              <p className="text-xs text-[var(--vf-text-muted)] mt-0.5">
                {targetTemplate.focusMuscles}
              </p>
            </div>
            <div className="flex items-center gap-1 text-xs font-semibold bg-[var(--vf-surface-elevated)] px-2.5 py-1.5 rounded-xl tabular-nums shrink-0">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>~{computedPlan.estimatedDurationMin} min</span>
            </div>
          </div>

          {/* 4 Workout Duration Modes */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[var(--vf-text-muted)]">
              Select Session Mode
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(['full', 'compact', 'express', 'minimum'] as WorkoutMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSelectedMode(m)}
                  className={`min-h-[48px] rounded-xl border px-3 py-2 text-left transition ${
                    selectedMode === m
                      ? 'border-emerald-500 bg-emerald-500/15'
                      : 'border-[var(--vf-border)] bg-[var(--vf-surface-elevated)]'
                  }`}
                >
                  <p className="text-xs font-bold">{WORKOUT_MODE_META[m].label}</p>
                  <p className="text-[11px] text-[var(--vf-text-muted)]">
                    {WORKOUT_MODE_META[m].targetLabel}
                  </p>
                </button>
              ))}
            </div>
            <p className="text-xs text-[var(--vf-text-muted)]">{computedPlan.modeNote}</p>
          </div>

          <div className="rounded-xl bg-[var(--vf-surface-elevated)] p-3 text-xs space-y-1">
            <p className="font-semibold text-emerald-400">Warm-Up</p>
            <p className="text-[var(--vf-text-muted)]">{targetTemplate.warmupInstructions}</p>
          </div>

          {/* Exercise Preview */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--vf-text-muted)]">
              Exercise Sequence ({computedPlan.exercises.length})
            </p>
            {computedPlan.exercises.map((item, i) => {
              const ex = exerciseMap.get(item.exerciseId);
              return (
                <div
                  key={`${item.exerciseId}-${i}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">
                      {i + 1}. {ex?.name ?? item.exerciseId}
                    </p>
                    <p className="text-xs text-[var(--vf-text-muted)]">
                      {item.targetSets} sets ×{' '}
                      {item.weightMethod === 'timed'
                        ? `${item.targetDurationSec ?? 30}s`
                        : `${item.targetRepsMin}–${item.targetRepsMax} reps`}
                      {item.weightNote ? ` • ${item.weightNote}` : ''}
                    </p>
                  </div>
                  {ex && (
                    <button
                      type="button"
                      onClick={() => setDetailExercise(ex)}
                      aria-label={`Inspect ${ex.name}`}
                      className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-emerald-400"
                    >
                      <BookOpen className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={startWorkout}
            className="w-full min-h-[52px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] transition text-black font-bold text-base"
          >
            Start {WORKOUT_MODE_META[selectedMode].label}
          </button>
        </div>
      )}

      {detailExercise && (
        <ExerciseDetailSheet
          exercise={detailExercise}
          equipmentMap={equipmentMap}
          alternatives={getAvailableAlternatives(detailExercise.id)}
          onClose={() => setDetailExercise(null)}
        />
      )}
    </div>
  );
};
