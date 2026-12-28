import type {
  BodyMeasurement,
  Equipment,
  Exercise,
  ExerciseAlternative,
  ExercisePreference,
  MissedWorkoutLog,
  PersonalRecord,
  Programme,
  SetLog,
  UserSettings,
  WorkoutSession,
  WorkoutTemplate,
} from '../types/fitness';
import { getDayOfWeekFromStr, getKolkataTodayStr, isWeekendStr } from './date';
import { evaluateDoubleProgression } from './progression';
import { rankReplacementCandidates } from './replacementEngine';

export interface CoachResponse {
  intent: string;
  message: string;
  reasoning: string;
  handoffRecommended: boolean;
}

export interface CoachContextSnapshot {
  todayTemplate?: WorkoutTemplate;
  programme?: Programme;
  settings?: UserSettings;
  exercises: Exercise[];
  equipment: Equipment[];
  preferences: ExercisePreference[];
  alternatives: ExerciseAlternative[];
  sessions: WorkoutSession[];
  setLogs: SetLog[];
  measurements: BodyMeasurement[];
  missedLogs: MissedWorkoutLog[];
  prs: PersonalRecord[];
}

export function runLocalSmartCoach(
  rawQuery: string,
  ctx: CoachContextSnapshot
): CoachResponse {
  const q = rawQuery.trim().toLowerCase();
  const todayStr = getKolkataTodayStr();

  if (!q) {
    return {
      intent: 'empty',
      message: 'Ask me about today’s workout, weight progression, crowded machines, or missed days.',
      reasoning: 'Local rule-based coach ready.',
      handoffRecommended: false,
    };
  }

  // 1. 30-minute / shorter workout intent
  if (q.includes('30 min') || q.includes('shorter') || q.includes('less time') || q.includes('express')) {
    const tpl = ctx.todayTemplate;
    if (!tpl) {
      return {
        intent: 'shorter_workout',
        message: 'Today is a rest day. If you want an optional short session, pick any weekday template in Workout → Express Mode (~30 min).',
        reasoning: 'Checked Asia/Kolkata weekday schedule.',
        handoffRecommended: false,
      };
    }
    const top3 = tpl.exercises
      .slice()
      .sort((a, b) => a.order - b.order)
      .slice(0, 3)
      .map((item) => ctx.exercises.find((e) => e.id === item.exerciseId)?.name ?? item.exerciseId);
    return {
      intent: 'shorter_workout',
      message: `Switch to Express Mode (~30 min) in the Workout tab. It keeps your top 3 priority exercises for ${tpl.dayLabel}: ${top3.join(', ')} plus a 5-min cycling warm-up.`,
      reasoning: `Preserves primary compound movement patterns for ${tpl.title} while fitting your 30-minute window.`,
      handoffRecommended: false,
    };
  }

  // 2. Machine occupied / replace exercise / dumbbell or machine alternative
  if (
    q.includes('occupied') ||
    q.includes('replace') ||
    q.includes('alternative') ||
    q.includes('dumbbell') ||
    q.includes('machine') ||
    q.includes("don't like")
  ) {
    const tpl = ctx.todayTemplate;
    const firstExId = tpl?.exercises[0]?.exerciseId ?? 'ex-lat-pulldown';
    const mentionedEx =
      ctx.exercises.find((e) => q.includes(e.name.toLowerCase())) ??
      ctx.exercises.find((e) => e.id === firstExId);

    if (mentionedEx) {
      const reason = q.includes('dumbbell')
        ? 'Prefer dumbbells'
        : q.includes('machine')
          ? 'Prefer a machine'
          : q.includes('occupied')
            ? 'Machine occupied'
            : "Don't like this exercise";
      const { candidates } = rankReplacementCandidates({
        originalExercise: mentionedEx,
        reason,
        currentSessionExerciseIds: tpl?.exercises.map((e) => e.exerciseId) ?? [],
        allExercises: ctx.exercises,
        equipmentList: ctx.equipment,
        preferences: ctx.preferences,
        alternatives: ctx.alternatives,
        historicalSets: ctx.setLogs,
        originalTargetSets: 3,
        originalTargetRepsMin: 8,
        originalTargetRepsMax: 12,
      });

      if (candidates.length > 0) {
        const top = candidates[0]!;
        return {
          intent: 'replace_exercise',
          message: `For ${mentionedEx.name}, I recommend ${top.exercise.name} (${top.reasonForRecommendation}). Start conservatively around ${top.conservativeStartWeightKg ?? 10} kg.`,
          reasoning: `Ranked ${candidates.length} confirmed-equipment alternatives matching ${mentionedEx.movementPattern?.replace(/_/g, ' ') ?? mentionedEx.primaryMuscle}.`,
          handoffRecommended: false,
        };
      }
    }
  }

  // 3. Weight increase / too heavy / progression
  if (q.includes('increase') || q.includes('heavy') || q.includes('weight')) {
    const mentionedEx = ctx.exercises.find((e) => q.includes(e.name.toLowerCase()));
    const targetEx =
      mentionedEx ??
      (ctx.todayTemplate
        ? ctx.exercises.find((e) => e.id === ctx.todayTemplate!.exercises[0]?.exerciseId)
        : undefined);

    if (targetEx) {
      const exSets = ctx.setLogs
        .filter((s) => s.exerciseId === targetEx.id && s.completed && s.setType !== 'warmup')
        .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
      const latestSessionId = exSets[0]?.workoutSessionId;
      const latestSets = latestSessionId
        ? exSets.filter((s) => s.workoutSessionId === latestSessionId)
        : [];
      const prog = evaluateDoubleProgression({
        previousSets: latestSets,
        targetRepsMin: 8,
        targetRepsMax: 12,
        weightMethod: targetEx.weightMethod,
        settings: ctx.settings ?? {
          weightIncrementDumbbellKg: 2.5,
          weightIncrementBarbellKg: 2.5,
          weightIncrementMachineKg: 5,
        },
      });
      return {
        intent: 'progression_check',
        message: `${targetEx.name}: ${prog.headline}. ${prog.rationale}`,
        reasoning: `Evaluated ${latestSets.length} sets from your most recent logged session using double-progression rules.`,
        handoffRecommended: false,
      };
    }
  }

  // 4. Review today's workout
  if (q.includes('review today') || q.includes("today's workout")) {
    if (isWeekendStr(todayStr)) {
      return {
        intent: 'review_today',
        message: 'Today is a scheduled Weekend Rest Day (Sat/Sun). Focus on sleep, hydration, and optional light walking.',
        reasoning: 'Checked Asia/Kolkata calendar day.',
        handoffRecommended: false,
      };
    }
    const tpl = ctx.todayTemplate;
    if (tpl) {
      return {
        intent: 'review_today',
        message: `Today (${tpl.dayLabel}) is ${tpl.title} — ${tpl.exercises.length} exercises (~${tpl.estimatedDurationMin} min) plus ${tpl.cardio.preWeightsCyclingMin}m warm-up cycling and ${tpl.cardio.postWeightsCyclingMin + tpl.cardio.postWeightsTreadmillMin}m post-cardio.`,
        reasoning: 'Loaded directly from your active programme template.',
        handoffRecommended: false,
      };
    }
  }

  // 5. Missed yesterday / weakest attendance days
  if (q.includes('missed') || q.includes('attendance') || q.includes('weakest')) {
    const dayCounts = [0, 0, 0, 0, 0, 0, 0];
    for (const s of ctx.sessions) {
      if (s.status === 'completed' && !s.isRestDayActivity) {
        const dow = getDayOfWeekFromStr(s.scheduledDate);
        dayCounts[dow] = (dayCounts[dow] ?? 0) + 1;
      }
    }
    const weekdays = [
      ['Monday', dayCounts[1] ?? 0],
      ['Tuesday', dayCounts[2] ?? 0],
      ['Wednesday', dayCounts[3] ?? 0],
      ['Thursday', dayCounts[4] ?? 0],
      ['Friday', dayCounts[5] ?? 0],
    ] as Array<[string, number]>;
    weekdays.sort((a, b) => a[1] - b[1]);

    return {
      intent: 'attendance_review',
      message: `If you missed a workout, do not double up today's volume—simply resume today's scheduled workout. Your lowest-attendance weekday so far is ${weekdays[0]![0]} (${weekdays[0]![1]} completed sessions).`,
      reasoning: `Analyzed ${ctx.sessions.filter((s) => s.status === 'completed').length} completed sessions and ${ctx.missedLogs.length} missed-workout logs.`,
      handoffRecommended: false,
    };
  }

  // 6. Progress / which exercises improved
  if (q.includes('progress') || q.includes('improved')) {
    const completed = ctx.sessions.filter((s) => s.status === 'completed' && !s.isRestDayActivity).length;
    const prText =
      ctx.prs.length > 0
        ? `Personal Records: ${ctx.prs.slice(0, 3).map((p) => `${p.exerciseName} (${p.weightKg}kg × ${p.reps})`).join(', ')}.`
        : 'No PRs logged yet—complete sets in Workout to track improvements.';
    return {
      intent: 'progress_summary',
      message: `You have completed ${completed} workouts so far. ${prText}`,
      reasoning: 'Computed from saved WorkoutSession and PersonalRecord tables.',
      handoffRecommended: false,
    };
  }

  // 7. Adapt today's workout
  if (q.includes('adapt') || q.includes('tired') || q.includes('crowded')) {
    return {
      intent: 'adapt_workout',
      message:
        'Open Workout → Adapt Workout to choose a goal (Less Time, Gym Crowded, Tired, Easier Exercises, or Muscle Focus) and preview changes before applying—completed sets stay untouched.',
      reasoning: 'Uses local deterministic adaptationEngine rules without overwriting completed sets.',
      handoffRecommended: false,
    };
  }

  // 8. Review cardio
  if (q.includes('cardio') || q.includes('treadmill') || q.includes('cycling')) {
    const tpl = ctx.todayTemplate;
    const plannedMin = tpl
      ? tpl.cardio.preWeightsCyclingMin +
        tpl.cardio.postWeightsCyclingMin +
        tpl.cardio.postWeightsTreadmillMin
      : 0;
    return {
      intent: 'cardio_review',
      message: tpl
        ? `Today's template schedules ${tpl.cardio.preWeightsCyclingMin}m pre-weights cycling + ${tpl.cardio.postWeightsCyclingMin}m post-cycling + ${tpl.cardio.postWeightsTreadmillMin}m treadmill (${plannedMin}m total) at conversational intensity.`
        : 'Today is a rest day—optional light walking or mobility is supported without affecting weekday attendance.',
      reasoning: 'Loaded from active WorkoutTemplate cardio schedule.',
      handoffRecommended: false,
    };
  }

  // 9. Weekly review & next training block
  if (q.includes('weekly') || q.includes('next block') || q.includes('next month')) {
    const completed = ctx.sessions.filter((s) => s.status === 'completed' && !s.isRestDayActivity).length;
    return {
      intent: q.includes('next') ? 'next_block' : 'weekly_review',
      message:
        q.includes('next')
          ? `After completing your current 4-week block (${completed} sessions logged), open Coach → Weekly Review & Next Block to generate your next progressive 4-week block.`
          : `You have ${completed} completed resistance sessions and ${ctx.missedLogs.length} logged missed days. Open Coach → Weekly Review for your full 7-day breakdown.`,
      reasoning: 'Derived from local WorkoutSession and MissedWorkoutLog records.',
      handoffRecommended: false,
    };
  }

  // 10. Unsupported / complex query -> explicit Ask ChatGPT handoff
  return {
    intent: 'unsupported_handoff',
    message:
      'I am a deterministic local rule-based coach, so I cannot reliably answer open-ended or complex questions. Use the "Ask ChatGPT" tab right here to copy a privacy-reviewed prompt with your exact workout data and open ChatGPT for free.',
    reasoning: 'Query did not match a verified local rule-based intent.',
    handoffRecommended: true,
  };
}
