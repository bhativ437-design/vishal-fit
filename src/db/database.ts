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
  }
}

export const db = new VishalFitDB();
