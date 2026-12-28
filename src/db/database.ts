import Dexie, { type Table } from 'dexie';
import { SEED_ALTERNATIVES, SEED_EXERCISES } from '../data/exercises';
import type {
  LocalAuthAccount,
  PrivacyConsentRecord,
  SyncConflict,
  SyncOutboxItem,
} from '../types/auth';
import type {
  BuddyConnection,
  CommunitySafetyReport,
  PrivateChallenge,
  ReferralRecord,
  SharedArtifact,
} from '../types/community';
import type {
  AuditEvent,
  BodyMeasurement,
  CardioLog,
  ChatGPTConsultation,
  CoachConversation,
  DailyCheckIn,
  DailyHabit,
  Equipment,
  EquipmentProfile,
  Exercise,
  ExerciseAlternative,
  ExercisePreference,
  ExerciseSession,
  ExerciseSetupNote,
  ExerciseSubstitution,
  FounderFeedback,
  GymCrowdingObservation,
  HabitLog,
  ImportedProposal,
  MilestoneGoal,
  MissedWorkoutLog,
  PersonalRecord,
  ProductMetricEvent,
  Programme,
  ProgrammeReport,
  ProgrammeWeek,
  ProgressPhoto,
  ReminderSettings,
  SetLog,
  UserProfile,
  UserSettings,
  WeeklyReport,
  WorkoutRevision,
  WorkoutSession,
  WorkoutTemplate,
} from '../types/fitness';

export class VishalFitDB extends Dexie {
  userProfiles!: Table<UserProfile, string>;
  userSettings!: Table<UserSettings, string>;
  equipmentProfiles!: Table<EquipmentProfile, string>;
  equipment!: Table<Equipment, string>;
  exercises!: Table<Exercise, string>;
  exerciseAlternatives!: Table<ExerciseAlternative, string>;
  exercisePreferences!: Table<ExercisePreference, string>;
  exerciseSubstitutions!: Table<ExerciseSubstitution, string>;
  gymCrowdingObservations!: Table<GymCrowdingObservation, string>;
  authAccounts!: Table<LocalAuthAccount, string>;
  syncOutbox!: Table<SyncOutboxItem, string>;
  syncConflicts!: Table<SyncConflict, string>;
  privacyConsents!: Table<PrivacyConsentRecord, string>;
  buddyConnections!: Table<BuddyConnection, string>;
  privateChallenges!: Table<PrivateChallenge, string>;
  referralEvents!: Table<ReferralRecord, string>;
  sharedArtifacts!: Table<SharedArtifact, string>;
  safetyReports!: Table<CommunitySafetyReport, string>;
  programmes!: Table<Programme, string>;
  programmeWeeks!: Table<ProgrammeWeek, string>;
  workoutTemplates!: Table<WorkoutTemplate, string>;
  workoutRevisions!: Table<WorkoutRevision, string>;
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
  weeklyReports!: Table<WeeklyReport, string>;
  missedWorkoutLogs!: Table<MissedWorkoutLog, string>;
  coachConversations!: Table<CoachConversation, string>;
  chatGptConsultations!: Table<ChatGPTConsultation, string>;
  importedProposals!: Table<ImportedProposal, string>;
  exerciseSetupNotes!: Table<ExerciseSetupNote, string>;
  milestoneGoals!: Table<MilestoneGoal, string>;
  founderFeedback!: Table<FounderFeedback, string>;
  productMetricEvents!: Table<ProductMetricEvent, string>;
  auditEvents!: Table<AuditEvent, string>;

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

    // Version 4 migration: VISHAL FIT 2.0 tables, expanded library, equipment profiles & preferences (zero data loss)
    this.version(4)
      .stores({
        equipmentProfiles: 'id, isDefault',
        equipment: 'id, profileId, status, category',
        exercisePreferences: 'id, exerciseId, status',
        exerciseSubstitutions: 'id, workoutSessionId, programmeId, originalExerciseId, createdAt',
        gymCrowdingObservations: 'id, date, dayOfWeek',
        workoutRevisions: 'id, workoutSessionId, templateId, appliedAt',
        weeklyReports: 'id, programmeId, weekStartDate',
        coachConversations: 'id, createdAt',
        chatGptConsultations: 'id, templateKey, createdAt',
        importedProposals: 'id, status, createdAt',
      })
      .upgrade(async (tx) => {
        const now = new Date().toISOString();
        const defaultProfileId = 'eq-prof-hype-45';
        await tx.table('equipmentProfiles').put({
          id: defaultProfileId,
          name: 'Hype The Gym, Sector 45',
          location: 'Sector 45, Gurugram, India',
          isDefault: true,
          createdAt: now,
          updatedAt: now,
        });

        await tx
          .table('equipment')
          .toCollection()
          .modify((eq: Equipment) => {
            if (!eq.profileId) eq.profileId = defaultProfileId;
          });

        await tx
          .table('userSettings')
          .toCollection()
          .modify((s: UserSettings) => {
            if (!s.activeEquipmentProfileId) s.activeEquipmentProfileId = defaultProfileId;
          });

        // Upsert expanded exercise library & alternatives without deleting user custom exercises
        for (const ex of SEED_EXERCISES) {
          await tx.table('exercises').put(ex);
        }
        for (const alt of SEED_ALTERNATIVES) {
          await tx.table('exerciseAlternatives').put(alt);
        }
      });

    // Version 5 migration: Personall Fitness tables (setup notes, milestones, beta feedback, local metrics, audit log)
    this.version(5)
      .stores({
        exerciseSetupNotes: 'id, exerciseId, equipmentId',
        milestoneGoals: 'id, category, achieved',
        founderFeedback: 'id, status, createdAt',
        productMetricEvents: 'id, eventName, date',
        auditEvents: 'id, entityType, createdAt',
      })
      .upgrade(async (tx) => {
        const now = new Date().toISOString();
        await tx
          .table('userSettings')
          .toCollection()
          .modify((s: UserSettings) => {
            if (s.analyticsOptIn === undefined) s.analyticsOptIn = true;
            if (s.recoveryTrackingEnabled === undefined) s.recoveryTrackingEnabled = true;
            if (!s.dashboardWidgets) {
              s.dashboardWidgets = [
                'today_workout',
                'metrics_grid',
                'previous_upcoming',
                'milestones',
              ];
            }
          });

        const existingMilestones = await tx.table('milestoneGoals').count();
        if (existingMilestones === 0) {
          await tx.table('milestoneGoals').bulkPut([
            {
              id: 'ms-20-workouts',
              title: 'Complete first 20 scheduled workouts',
              category: 'attendance',
              targetValue: 20,
              unit: 'workouts',
              achieved: false,
              createdAt: now,
              updatedAt: now,
            },
            {
              id: 'ms-4-weeks',
              title: 'Maintain 4 weeks of Mon–Fri consistency',
              category: 'habit',
              targetValue: 4,
              unit: 'weeks',
              achieved: false,
              createdAt: now,
              updatedAt: now,
            },
          ]);
        }
      });

    // Version 6 migration: Phase 1 Auth, Sync Outbox, Conflict Resolution & Privacy Consents
    this.version(6).stores({
      authAccounts: 'id, &email, role',
      syncOutbox: 'id, userId, entityType, entityId, status, idempotencyKey, createdAt',
      syncConflicts: 'id, userId, entityType, entityId, resolved, createdAt',
      privacyConsents: 'id, userId',
    });

    // Version 7 migration: Phase 7 Community, Accountability, Challenges & Referrals
    this.version(7).stores({
      buddyConnections: 'id, ownerUserId, status',
      privateChallenges: 'id, userId, joined',
      referralEvents: 'id, referrerUserId, invitedHandle, stage',
      sharedArtifacts: 'id, ownerUserId, kind, revoked',
      safetyReports: 'id, reporterUserId, status',
    });
  }
}

export const db = new VishalFitDB();
