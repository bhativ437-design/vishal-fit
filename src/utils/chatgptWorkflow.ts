import { WorkoutModificationSchema, type WorkoutModificationPayload } from '../schemas/programmeSchema';
import type {
  BodyMeasurement,
  CardioLog,
  DailyCheckIn,
  Equipment,
  Exercise,
  ExercisePreference,
  HabitLog,
  MissedWorkoutLog,
  Programme,
  SetLog,
  UserProfile,
  WorkoutSession,
  WorkoutTemplate,
} from '../types/fitness';
import { addDays } from './date';

export type ContextSectionKey =
  | 'profile'
  | 'goals'
  | 'programme'
  | 'todayWorkout'
  | 'weeklySchedule'
  | 'preferences'
  | 'equipment'
  | 'recentPerformance'
  | 'attendance'
  | 'missedReasons'
  | 'cardioHistory'
  | 'weightWaist'
  | 'habits'
  | 'checkIns';

export type ContextRangeKey = 'today' | '7d' | 'programme' | '30d' | '90d' | 'custom';

export interface ConsultationTemplate {
  key: string;
  label: string;
  defaultSections: ContextSectionKey[];
  questionTemplate: string;
  includeJsonInstruction: boolean;
}

export const CHATGPT_TEMPLATES: ConsultationTemplate[] = [
  {
    key: 'review_today',
    label: "Review today's workout",
    defaultSections: ['profile', 'todayWorkout', 'equipment', 'recentPerformance', 'checkIns'],
    questionTemplate: "Please review today's scheduled workout and suggest any adjustments for my energy and equipment.",
    includeJsonInstruction: true,
  },
  {
    key: 'optimise_split',
    label: 'Optimise my weekly split',
    defaultSections: ['profile', 'goals', 'weeklySchedule', 'attendance', 'missedReasons'],
    questionTemplate: 'Review my Monday–Friday weekly split and suggest if any recovery or ordering improvements would help.',
    includeJsonInstruction: false,
  },
  {
    key: 'suggest_alternatives',
    label: 'Suggest exercise alternatives',
    defaultSections: ['profile', 'todayWorkout', 'equipment', 'preferences'],
    questionTemplate: 'Suggest beginner-friendly alternatives using only my confirmed gym equipment.',
    includeJsonInstruction: true,
  },
  {
    key: 'analyse_strength',
    label: 'Analyse strength progression',
    defaultSections: ['programme', 'recentPerformance', 'preferences'],
    questionTemplate: 'Analyse my recent strength progression and tell me where to hold weight vs step up.',
    includeJsonInstruction: false,
  },
  {
    key: 'weight_plateau',
    label: 'Why I may not be losing weight',
    defaultSections: ['profile', 'goals', 'weightWaist', 'habits', 'cardioHistory', 'checkIns'],
    questionTemplate: 'Review my weight, waist, habits, sleep, and cardio trends to suggest practical, non-restrictive adjustments.',
    includeJsonInstruction: false,
  },
  {
    key: 'review_cardio',
    label: 'Review my cardio',
    defaultSections: ['profile', 'programme', 'cardioHistory'],
    questionTemplate: 'Review my cycling and treadmill progression and suggest safe next steps.',
    includeJsonInstruction: false,
  },
  {
    key: 'next_4_weeks',
    label: 'Prepare my next 4-week programme',
    defaultSections: ['profile', 'goals', 'weeklySchedule', 'equipment', 'preferences', 'recentPerformance', 'attendance'],
    questionTemplate: 'Design my next 4-week Mon–Fri programme (Sat–Sun rest) using my confirmed equipment and latest weights.',
    includeJsonInstruction: true,
  },
  {
    key: 'simplify_workout',
    label: 'Simplify my workout',
    defaultSections: ['todayWorkout', 'equipment', 'preferences'],
    questionTemplate: 'Simplify today’s workout for a crowded evening while keeping the main movement patterns.',
    includeJsonInstruction: true,
  },
  {
    key: 'improve_consistency',
    label: 'Improve gym consistency',
    defaultSections: ['profile', 'attendance', 'missedReasons', 'habits'],
    questionTemplate: 'Based on my missed-workout reasons and habits, give me 3 practical strategies to stay consistent.',
    includeJsonInstruction: false,
  },
  {
    key: 'pre_workout_food',
    label: 'Pre-workout food suggestions',
    defaultSections: ['profile', 'goals', 'habits'],
    questionTemplate: 'Suggest simple Indian vegetarian (optional eggs) evening pre-workout and post-workout meal ideas without strict calorie counting.',
    includeJsonInstruction: false,
  },
  {
    key: 'monthly_transformation',
    label: 'Analyse my monthly transformation',
    defaultSections: ['profile', 'goals', 'attendance', 'weightWaist', 'recentPerformance', 'cardioHistory', 'habits'],
    questionTemplate: 'Summarise my monthly progress honestly from the recorded measurements and workouts.',
    includeJsonInstruction: false,
  },
];

/** Strips HTML tags and unsafe URLs from untrusted imported text. */
export function sanitizeImportedText(input: string): string {
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/javascript:/gi, '')
    .trim();
}

export function generatePersonalFitnessPrompt(params: {
  question: string;
  selectedSections: ContextSectionKey[];
  range: ContextRangeKey;
  todayStr: string;
  includeJsonInstruction: boolean;
  profile?: UserProfile;
  programme?: Programme;
  todayTemplate?: WorkoutTemplate;
  templates: WorkoutTemplate[];
  equipment: Equipment[];
  exercises: Exercise[];
  preferences: ExercisePreference[];
  sessions: WorkoutSession[];
  setLogs: SetLog[];
  cardioLogs: CardioLog[];
  measurements: BodyMeasurement[];
  missedLogs: MissedWorkoutLog[];
  habitLogs: HabitLog[];
  checkIns: DailyCheckIn[];
}): string {
  const { selectedSections, range, todayStr } = params;
  const daysBack = range === 'today' ? 0 : range === '7d' ? 7 : range === '90d' ? 90 : 30;
  const minDate = addDays(todayStr, -daysBack);
  const lines: string[] = [
    `# VISHAL FIT — Personal Fitness Context (${todayStr}, Asia/Kolkata)`,
    `Question: ${sanitizeImportedText(params.question)}`,
    '',
  ];

  const has = (k: ContextSectionKey) => selectedSections.includes(k);

  if (has('profile') && params.profile) {
    lines.push(
      `## User Profile`,
      `- Name: ${params.profile.name} | Gender: ${params.profile.gender} | Experience: ${params.profile.experience}`,
      `- Gym: ${params.profile.gymName} (closes ${params.profile.gymClosingTime})`,
      `- Diet: ${params.profile.diet} | Supplements: ${params.profile.supplements}`
    );
  }
  if (has('goals') && params.profile) {
    lines.push(
      `## Goals`,
      `- Primary: ${params.profile.primaryGoal}`,
      `- Target weight: ${params.profile.targetWeightMinKg}–${params.profile.targetWeightMaxKg} kg`
    );
  }
  if (has('programme') && params.programme) {
    lines.push(
      `## Current Programme`,
      `- ${params.programme.name} (${params.programme.startDate} to ${params.programme.endDate})`
    );
  }
  if (has('todayWorkout') && params.todayTemplate) {
    const exNames = params.todayTemplate.exercises
      .map((e) => {
        const name = params.exercises.find((x) => x.id === e.exerciseId)?.name ?? e.exerciseId;
        return `${name} (${e.targetSets}×${e.targetRepsMin}-${e.targetRepsMax})`;
      })
      .join('; ');
    lines.push(`## Today's Workout (${params.todayTemplate.dayLabel})`, `- ${params.todayTemplate.title}: ${exNames}`);
  }
  if (has('weeklySchedule')) {
    lines.push(
      `## Weekly Split`,
      ...params.templates
        .slice()
        .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
        .map((t) => `- ${t.dayLabel}: ${t.title}`)
    );
  }
  if (has('equipment')) {
    const confirmed = params.equipment.filter((e) => e.status === 'confirmed').map((e) => e.name);
    lines.push(`## Confirmed Gym Equipment`, `- ${confirmed.join(', ')}`);
  }
  if (has('preferences') && params.preferences.length > 0) {
    const prefSummary = params.preferences
      .map((p) => {
        const name = params.exercises.find((e) => e.id === p.exerciseId)?.name ?? p.exerciseId;
        return `${name}: ${p.status}`;
      })
      .join(', ');
    lines.push(`## Exercise Preferences`, `- ${prefSummary}`);
  }
  if (has('recentPerformance')) {
    const recentSets = params.setLogs
      .filter((s) => s.completed && s.completedAt.slice(0, 10) >= minDate)
      .slice(-15);
    if (recentSets.length > 0) {
      lines.push(
        `## Recent Logged Sets (${recentSets.length})`,
        ...recentSets.map((s) => {
          const name = params.exercises.find((e) => e.id === s.exerciseId)?.name ?? s.exerciseId;
          return `- ${s.completedAt.slice(0, 10)}: ${name} ${s.weightKg}kg × ${s.reps} (RIR ${s.rir})`;
        })
      );
    }
  }
  if (has('attendance')) {
    const done = params.sessions.filter(
      (s) => s.status === 'completed' && !s.isRestDayActivity && s.scheduledDate >= minDate
    ).length;
    lines.push(`## Attendance`, `- Completed workouts since ${minDate}: ${done}`);
  }
  if (has('missedReasons') && params.missedLogs.length > 0) {
    lines.push(
      `## Missed-Workout Reasons`,
      `- ${params.missedLogs.map((m) => `${m.scheduledDate}: ${m.reason}`).join('; ')}`
    );
  }
  if (has('cardioHistory')) {
    const mins = params.cardioLogs
      .filter((c) => c.createdAt.slice(0, 10) >= minDate)
      .reduce((a, c) => a + c.actualDurationMin, 0);
    lines.push(`## Cardio`, `- Total logged cardio since ${minDate}: ${mins} min`);
  }
  if (has('weightWaist')) {
    const recent = params.measurements.filter((m) => m.date >= minDate).slice(-5);
    if (recent.length > 0) {
      lines.push(
        `## Weight & Waist`,
        ...recent.map((m) => `- ${m.date}: weight ${m.weightKg ?? '—'} kg, waist ${m.waistCm ?? '—'} cm`)
      );
    }
  }
  if (has('habits')) {
    const done = params.habitLogs.filter((h) => h.completed && h.date >= minDate).length;
    lines.push(`## Habits`, `- Habit checkoffs since ${minDate}: ${done}`);
  }
  if (has('checkIns')) {
    const latest = params.checkIns.slice(-1)[0];
    if (latest) {
      lines.push(
        `## Latest Recovery Check-In (${latest.date})`,
        `- Sleep: ${latest.sleepHours}h (quality ${latest.sleepQuality}/5), Energy: ${latest.energy}/5, Readiness: ${latest.readiness}/5`
      );
    }
  }

  if (params.includeJsonInstruction) {
    lines.push(
      '',
      '## Optional Structured JSON Output Format (if proposing a workout change)',
      'If proposing a concrete workout modification, include a JSON block matching:',
      JSON.stringify(
        {
          schemaVersion: 1,
          actionType: 'replace_exercise | reorder_exercise | add_exercise | remove_exercise | adjust_weight | change_reps | change_sets | change_rest | change_cardio | reschedule_workout | update_weekly_split | create_new_programme',
          targetProgrammeId: params.programme?.id ?? 'prog-month-01',
          targetWorkoutId: params.todayTemplate?.id ?? 'tpl-tue-pull',
          targetExerciseId: 'ex-lat-pulldown',
          proposedChanges: { replacementExerciseId: 'ex-assisted-pullup' },
          reason: 'Brief explanation',
          effectiveDate: todayStr,
          scope: 'today | remainder | permanent',
        },
        null,
        2
      )
    );
  }

  return lines.join('\n');
}

export function parseValidatedModificationJson(
  rawInput: string,
  knownExerciseIds: Set<string>
): { ok: true; payload: WorkoutModificationPayload } | { ok: false; error: string } {
  try {
    // Extract JSON block if user pasted markdown ```json ... ```
    const fenced = rawInput.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const jsonStr = fenced ? fenced[1]! : rawInput;
    const raw = JSON.parse(jsonStr);
    const parsed = WorkoutModificationSchema.parse(raw);

    if (parsed.targetExerciseId && !knownExerciseIds.has(parsed.targetExerciseId)) {
      return { ok: false, error: `Unknown targetExerciseId: ${parsed.targetExerciseId}` };
    }
    const repId = parsed.proposedChanges.replacementExerciseId;
    if (typeof repId === 'string' && !knownExerciseIds.has(repId)) {
      return { ok: false, error: `Unknown replacementExerciseId: ${repId}` };
    }

    return {
      ok: true,
      payload: {
        ...parsed,
        reason: sanitizeImportedText(parsed.reason),
      },
    };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}
