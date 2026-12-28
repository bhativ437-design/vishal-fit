import { z } from 'zod';

const WeightMethodSchema = z.enum([
  'dumbbell_per_hand',
  'barbell_total',
  'plate_added',
  'machine_stack',
  'bodyweight',
  'assistance_weight',
  'timed',
]);

export const TemplateExerciseTargetSchema = z.object({
  exerciseId: z.string().min(1),
  order: z.number().int().min(1),
  targetSets: z.number().int().min(1).max(10),
  targetRepsMin: z.number().int().min(1).max(100),
  targetRepsMax: z.number().int().min(1).max(100),
  targetDurationSec: z.number().int().min(5).max(3600).optional(),
  suggestedWeightKg: z.number().min(0).max(500).nullable(),
  weightNote: z.string().max(200).optional(),
  weightMethod: WeightMethodSchema,
  preserveWeek1Sets: z.boolean().optional(),
  restSecOverride: z.number().int().min(15).max(600).optional(),
});

export const ProgrammeImportSchema = z.object({
  schemaVersion: z.literal(1),
  programme: z.object({
    id: z.string().min(1).optional(),
    name: z.string().min(2).max(120),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    durationWeeks: z.number().int().min(1).max(52),
    description: z.string().max(500).default(''),
  }),
  weeks: z
    .array(
      z.object({
        weekNumber: z.number().int().min(1),
        title: z.string().min(1).max(120),
        workingSetOverride: z.number().int().min(1).max(10).nullable(),
        targetRirLabel: z.string().min(1).max(60),
        allowFailure: z.boolean(),
        weeklyPostCardioTargetMin: z.number().int().min(0).max(1000),
        treadmillSpeedRangeKmh: z.tuple([z.number().min(1), z.number().max(25)]),
        treadmillInclineRangePct: z.tuple([z.number().min(0), z.number().max(30)]),
        guidanceNotes: z.string().max(500),
      })
    )
    .min(1),
  templates: z
    .array(
      z.object({
        dayOfWeek: z.union([
          z.literal(1),
          z.literal(2),
          z.literal(3),
          z.literal(4),
          z.literal(5),
        ]),
        dayLabel: z.string().min(1).max(20),
        title: z.string().min(1).max(120),
        focusMuscles: z.string().min(1).max(200),
        estimatedDurationMin: z.number().int().min(10).max(180),
        warmupInstructions: z.string().max(500),
        exercises: z.array(TemplateExerciseTargetSchema).min(1),
        cardio: z.object({
          preWeightsCyclingMin: z.number().min(0).max(60),
          postWeightsCyclingMin: z.number().min(0).max(120),
          postWeightsTreadmillMin: z.number().min(0).max(120),
        }),
      })
    )
    .min(1),
});

export type ProgrammeImportPayload = z.infer<typeof ProgrammeImportSchema>;

export const ModificationActionTypeSchema = z.enum([
  'replace_exercise',
  'reorder_exercise',
  'add_exercise',
  'remove_exercise',
  'adjust_weight',
  'change_reps',
  'change_sets',
  'change_rest',
  'change_cardio',
  'reschedule_workout',
  'update_weekly_split',
  'create_new_programme',
]);

export const WorkoutModificationSchema = z.object({
  schemaVersion: z.literal(1),
  actionType: ModificationActionTypeSchema,
  targetProgrammeId: z.string().min(1).max(100),
  targetWorkoutId: z.string().max(100).optional(),
  targetExerciseId: z.string().max(100).optional(),
  proposedChanges: z.record(z.string(), z.unknown()),
  reason: z.string().min(1).max(400),
  effectiveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  scope: z.enum(['today', 'remainder', 'permanent']),
});

export type WorkoutModificationPayload = z.infer<typeof WorkoutModificationSchema>;

export const BackupBundleSchema = z.object({
  app: z.literal('VISHAL_FIT'),
  backupVersion: z.number().int().min(1),
  exportedAt: z.string(),
  tables: z.object({
    userProfiles: z.array(z.record(z.string(), z.unknown())).optional(),
    userSettings: z.array(z.record(z.string(), z.unknown())).optional(),
    equipmentProfiles: z.array(z.record(z.string(), z.unknown())).optional(),
    equipment: z.array(z.record(z.string(), z.unknown())).optional(),
    exercises: z.array(z.record(z.string(), z.unknown())).optional(),
    exerciseAlternatives: z.array(z.record(z.string(), z.unknown())).optional(),
    exercisePreferences: z.array(z.record(z.string(), z.unknown())).optional(),
    exerciseSubstitutions: z.array(z.record(z.string(), z.unknown())).optional(),
    gymCrowdingObservations: z.array(z.record(z.string(), z.unknown())).optional(),
    programmes: z.array(z.record(z.string(), z.unknown())).optional(),
    programmeWeeks: z.array(z.record(z.string(), z.unknown())).optional(),
    workoutTemplates: z.array(z.record(z.string(), z.unknown())).optional(),
    workoutRevisions: z.array(z.record(z.string(), z.unknown())).optional(),
    workoutSessions: z.array(z.record(z.string(), z.unknown())).optional(),
    exerciseSessions: z.array(z.record(z.string(), z.unknown())).optional(),
    setLogs: z.array(z.record(z.string(), z.unknown())).optional(),
    cardioLogs: z.array(z.record(z.string(), z.unknown())).optional(),
    bodyMeasurements: z.array(z.record(z.string(), z.unknown())).optional(),
    progressPhotos: z.array(z.record(z.string(), z.unknown())).optional(),
    dailyHabits: z.array(z.record(z.string(), z.unknown())).optional(),
    habitLogs: z.array(z.record(z.string(), z.unknown())).optional(),
    dailyCheckIns: z.array(z.record(z.string(), z.unknown())).optional(),
    personalRecords: z.array(z.record(z.string(), z.unknown())).optional(),
    reminderSettings: z.array(z.record(z.string(), z.unknown())).optional(),
    programmeReports: z.array(z.record(z.string(), z.unknown())).optional(),
    weeklyReports: z.array(z.record(z.string(), z.unknown())).optional(),
    missedWorkoutLogs: z.array(z.record(z.string(), z.unknown())).optional(),
    coachConversations: z.array(z.record(z.string(), z.unknown())).optional(),
    chatGptConsultations: z.array(z.record(z.string(), z.unknown())).optional(),
    importedProposals: z.array(z.record(z.string(), z.unknown())).optional(),
  }),
});
