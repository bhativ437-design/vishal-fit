import { ProgrammeImportSchema } from '../schemas/programmeSchema';
import type { ShareAspectFormat, ShareCardSelection } from '../types/community';
import type {
  PersonalRecord,
  Programme,
  ProgrammeWeek,
  WorkoutSession,
  WorkoutTemplate,
} from '../types/fitness';

export interface ShareCardPreview {
  title: string;
  subtitle: string;
  lines: string[];
  excludedNotice: string;
}

export function buildWorkoutShareCard(params: {
  session?: WorkoutSession;
  exerciseNames: string[];
  prs: PersonalRecord[];
  completedWorkoutsCount: number;
  selection: ShareCardSelection;
}): ShareCardPreview {
  const lines: string[] = [];
  if (params.selection.includeWorkoutCompleted) {
    lines.push(
      params.session
        ? `Workout Completed: ${params.session.scheduledDate}`
        : `Completed Sessions: ${params.completedWorkoutsCount}`
    );
  }
  if (params.selection.includeDuration && params.session?.finishedAt) {
    const elapsedSec = Math.max(
      0,
      Math.round(
        (Date.parse(params.session.finishedAt) - Date.parse(params.session.startedAt)) / 1000 -
          (params.session.accumulatedPauseSec ?? 0)
      )
    );
    lines.push(`Duration: ${Math.max(1, Math.round(elapsedSec / 60))} min`);
  }
  if (params.selection.includeExercises && params.exerciseNames.length > 0) {
    lines.push(`Exercises: ${params.exerciseNames.slice(0, 5).join(', ')}`);
  }
  if (params.selection.includePersonalRecords && params.prs.length > 0) {
    lines.push(
      `PRs: ${params.prs
        .slice(0, 2)
        .map((p) => `${p.exerciseName} (${p.weightKg}kg × ${p.reps})`)
        .join(' • ')}`
    );
  }
  if (params.selection.includeAttendance) {
    lines.push(`Total Workouts Logged: ${params.completedWorkoutsCount}`);
  }
  if (params.selection.includeMilestones && params.completedWorkoutsCount >= 1) {
    lines.push('Milestone: Active Training Consistency');
  }

  return {
    title: 'Personall Fitness',
    subtitle: 'Your fitness. Your pace. Your progress.',
    lines,
    excludedNotice: 'Body weight, waist, and progress photos are never included by default.',
  };
}

export function renderShareCardToPngDataUrl(
  preview: ShareCardPreview,
  format: ShareAspectFormat
): string | null {
  if (typeof document === 'undefined') return null;
  const dims: Record<ShareAspectFormat, [number, number]> = {
    whatsapp: [800, 1000],
    ig_story: [1080, 1920],
    ig_post: [1080, 1080],
  };
  const [w, h] = dims[format];
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#0A0D0F';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#10B981';
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillText(preview.title, 64, 110);
  ctx.fillStyle = '#93A1B0';
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText(preview.subtitle, 64, 155);

  ctx.fillStyle = '#F5F7FA';
  ctx.font = '28px system-ui, sans-serif';
  preview.lines.forEach((line, idx) => {
    ctx.fillText(line.slice(0, 58), 64, 240 + idx * 54);
  });

  return canvas.toDataURL('image/png');
}

export function exportShareableProgrammeJson(params: {
  programme: Programme;
  weeks: ProgrammeWeek[];
  templates: WorkoutTemplate[];
  experienceLevelLabel: string;
}): string {
  const payload = {
    schemaVersion: 1,
    communityNotice: 'User-shared template (Not professionally verified)',
    programme: {
      name: params.programme.name,
      startDate: params.programme.startDate,
      durationWeeks: params.programme.durationWeeks,
      description: `${params.programme.description} [Shared template • Experience: ${params.experienceLevelLabel}]`,
    },
    weeks: params.weeks.map((w) => ({
      weekNumber: w.weekNumber,
      title: w.title,
      workingSetOverride: w.workingSetOverride,
      targetRirLabel: w.targetRirLabel,
      allowFailure: w.allowFailure,
      weeklyPostCardioTargetMin: w.weeklyPostCardioTargetMin,
      treadmillSpeedRangeKmh: w.treadmillSpeedRangeKmh,
      treadmillInclineRangePct: w.treadmillInclineRangePct,
      guidanceNotes: w.guidanceNotes,
    })),
    templates: params.templates.map((t) => ({
      dayOfWeek: t.dayOfWeek,
      dayLabel: t.dayLabel,
      title: t.title,
      focusMuscles: t.focusMuscles,
      estimatedDurationMin: t.estimatedDurationMin,
      warmupInstructions: t.warmupInstructions,
      exercises: t.exercises.map((e) => ({
        ...e,
        suggestedWeightKg: null,
        weightNote: 'Choose your own starting weight',
      })),
      cardio: t.cardio,
    })),
  };

  ProgrammeImportSchema.parse(payload);
  return JSON.stringify(payload, null, 2);
}
