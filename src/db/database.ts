import Dexie, { type Table } from 'dexie';
import type {
  BodyMeasurement,
  CardioLog,
  DailyCheckIn,
  DailyHabit,
  Equipment,
  Exercise,
  ExerciseAlternative,
  ExerciseSession,
  HabitLog,
  MissedWorkoutLog,
  PersonalRecord,
  Programme,
  ProgrammeReport,
  ProgrammeWeek,
  ProgressPhoto,
  ReminderSettings,
  SetLog,
  UserProfile,
  UserSettings,
  WorkoutSession,
  WorkoutTemplate,
} from '../types/fitness';

export class VishalFitDB extends Dexie {
  userProfiles!: Table<UserProfile, string>;
  userSettings!: Table<UserSettings, string>;
  equipment!: Table<Equipment, string>;
  exercises!: Table<Exercise, string>;
  exerciseAlternatives!: Table<ExerciseAlternative, string>;
  programmes!: Table<Programme, string>;
  programmeWeeks!: Table<ProgrammeWeek, string>;
  workoutTemplates!: Table<WorkoutTemplate, string>;
  workoutSessions!: Table<WorkoutSession, string>;
  exerciseSessions!: Table<ExerciseSession, string>;
  setLogs!: Table<SetLog, string>;
  cardioLogs!: Table<CardioLog, string>;
  bodyMeasurements!: Table<BodyMeasurement, string>;
  progressPhotos!: Table<ProgressPhoto, string>;
  dailyHabits!: Table<DailyHabit, string>;
  habitLogs!: Table<HabitLog, string>;
  dailyCheckIns!: Table<DailyCheckIn, string>;
  personalRecords!: Table<PersonalRecord, string>;
  reminderSettings!: Table<ReminderSettings, string>;
  programmeReports!: Table<ProgrammeReport, string>;
  missedWorkoutLogs!: Table<MissedWorkoutLog, string>;

  constructor(name = 'VishalFitDB') {
    super(name);

    this.version(1).stores({
      userProfiles: 'id, updatedAt',
      userSettings: 'id, activeProgrammeId',
      equipment: 'id, status, category',
      exercises: 'id, primaryMuscle, difficulty',
      exerciseAlternatives: 'id, exerciseId, alternativeExerciseId',
      programmes: 'id, status, startDate',
      programmeWeeks: 'id, programmeId, weekNumber',
      workoutTemplates: 'id, programmeId, dayOfWeek',
      workoutSessions: 'id, programmeId, templateId, scheduledDate, status, startedAt',
      exerciseSessions: 'id, workoutSessionId, exerciseId, order',
      setLogs: 'id, workoutSessionId, exerciseSessionId, exerciseId, completedAt',
      cardioLogs: 'id, workoutSessionId, modality, phase',
      bodyMeasurements: 'id, date',
      progressPhotos: 'id, date, pose',
      dailyHabits: 'id, order, active',
      habitLogs: 'id, date, habitId, [date+habitId]',
      dailyCheckIns: 'id, date',
      personalRecords: 'id, exerciseId, achievedDate, workoutSessionId',
      reminderSettings: 'id',
      programmeReports: 'id, programmeId, generatedAt',
      missedWorkoutLogs: 'id, programmeId, scheduledDate, templateId',
    });

    this.version(2)
      .stores({
        workoutSessions:
          'id, programmeId, templateId, scheduledDate, status, startedAt, [programmeId+scheduledDate]',
      })
      .upgrade(async (tx) => {
        await tx
          .table('userSettings')
          .toCollection()
          .modify((s: UserSettings) => {
            if (!s.stepTarget) s.stepTarget = 8000;
          });
      });

    // Version 3 migration: update Month 01 weekly split in-place without resetting user data
    this.version(3)
      .stores({})
      .upgrade(async (tx) => {
        const now = new Date().toISOString();
        const splitMap: Record<string, { dayOfWeek: 1 | 2 | 3 | 4 | 5; dayLabel: string }> = {
          'tpl-tue-pull': { dayOfWeek: 1, dayLabel: 'Monday' },
          'tpl-wed-legs': { dayOfWeek: 2, dayLabel: 'Tuesday' },
          'tpl-mon-push': { dayOfWeek: 3, dayLabel: 'Wednesday' },
          'tpl-fri-lower': { dayOfWeek: 4, dayLabel: 'Thursday' },
          'tpl-thu-upper': { dayOfWeek: 5, dayLabel: 'Friday' },
        };

        await tx
          .table('workoutTemplates')
          .toCollection()
          .modify((tpl: WorkoutTemplate) => {
            const next = splitMap[tpl.id];
            if (!next) return;
            tpl.dayOfWeek = next.dayOfWeek;
            tpl.dayLabel = next.dayLabel;
            tpl.updatedAt = now;
            if (tpl.id === 'tpl-fri-lower') {
              tpl.exercises = tpl.exercises.map((ex) =>
                ex.exerciseId === 'ex-inclined-leg-press'
                  ? { ...ex, weightNote: "Use Tuesday's comfortable weight" }
                  : ex
              );
            }
          });
      });
  }
}

export const db = new VishalFitDB();
