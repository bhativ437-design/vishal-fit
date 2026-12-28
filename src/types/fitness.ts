export type WeightMethod =
  | 'dumbbell_per_hand'
  | 'barbell_total'
  | 'plate_added'
  | 'machine_stack'
  | 'bodyweight'
  | 'assistance_weight'
  | 'timed';

export type EquipmentStatus =
  | 'confirmed'
  | 'unconfirmed'
  | 'unavailable'
  | 'temporarily_occupied'
  | 'temporarily_out_of_service';

export type WorkoutMode = 'full' | 'compact' | 'express' | 'minimum';

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0=Sun .. 6=Sat

export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Quadriceps'
  | 'Hamstrings'
  | 'Glutes'
  | 'Calves'
  | 'Forearms'
  | 'Core'
  | 'Cardio'
  | 'Mobility'
  | 'Full Body';

export type MovementPattern =
  | 'horizontal_push'
  | 'vertical_push'
  | 'horizontal_pull'
  | 'vertical_pull'
  | 'knee_dominant'
  | 'hip_hinge'
  | 'elbow_flexion'
  | 'elbow_extension'
  | 'shoulder_isolation'
  | 'calf'
  | 'loaded_carry'
  | 'core'
  | 'cardio'
  | 'mobility';

export type EquipmentCategory =
  | 'machine'
  | 'dumbbell'
  | 'cable'
  | 'barbell'
  | 'bodyweight'
  | 'cardio';

export type ExercisePreferenceStatus =
  | 'favourite'
  | 'enjoy'
  | 'neutral'
  | 'dislike'
  | 'avoid'
  | 'temp_unavailable';

export type ReplacementReason =
  | 'Machine occupied'
  | 'Machine unavailable'
  | "Don't like this exercise"
  | 'Prefer a machine'
  | 'Prefer dumbbells'
  | 'Prefer cables'
  | 'Prefer a barbell'
  | 'Exercise too complicated'
  | 'Exercise too difficult'
  | 'Want more variety'
  | 'Uncomfortable movement'
  | 'Other';

export type ReplacementScope = 'today' | 'remainder' | 'permanent' | 'preferred_alt';

export type ExerciseDifficulty = 'easy' | 'moderate' | 'hard' | 'very_hard';
export type FormConfidence = 'solid' | 'learning' | 'unsure' | 'poor';

export type MissedReason =
  | 'Lack of motivation'
  | 'Work commitments'
  | 'Poor sleep'
  | 'Low energy'
  | 'Gym crowding'
  | 'Limited time'
  | 'Soreness'
  | 'Travel'
  | 'Personal commitments'
  | 'Other';

export interface BaseEntity {
  id: string;
  createdAt: string; // ISO-8601
  updatedAt: string; // ISO-8601
}

export interface UserProfile extends BaseEntity {
  name: string;
  gender: string;
  ageRange: string;
  exactAge: number | null;
  heightRange: string;
  exactHeightCm: number | null;
  currentWeightRange: string;
  exactCurrentWeightKg: number | null;
  exactWaistCm: number | null;
  targetWeightMinKg: number;
  targetWeightMaxKg: number;
  primaryGoal: string;
  secondaryGoals: string[];
  experience: string;
  gymName: string;
  device: string;
  timezone: string;
  gymDays: string[];
  restDays: string[];
  preferredDurationMin: string;
  preferredGymTime: string;
  gymClosingTime: string;
  diet: string;
  supplements: string;
  nutritionPreference: string;
  majorChallenge: string;
  additionalChallenges: string[];
  onboardingCompleted: boolean;
}

export interface UserSettings extends BaseEntity {
  theme: 'dark' | 'light' | 'system';
  reducedMotion?: boolean;
  fontScale?: 'normal' | 'large';
  dashboardDensity?: 'comfortable' | 'compact';
  dashboardWidgets?: string[];
  analyticsOptIn?: boolean;
  recoveryTrackingEnabled?: boolean;
  weightIncrementDumbbellKg: number;
  weightIncrementBarbellKg: number;
  weightIncrementMachineKg: number;
  defaultRestCompoundSec: number;
  defaultRestIsolationSec: number;
  timerSoundEnabled: boolean;
  timerHapticsEnabled: boolean;
  stepTarget: number;
  activeProgrammeId: string;
  activeEquipmentProfileId?: string;
  preferredChatGptUrl?: string;
}

export interface EquipmentProfile extends BaseEntity {
  name: string;
  location: string;
  isDefault: boolean;
}

export interface Equipment extends BaseEntity {
  profileId?: string;
  name: string;
  category: 'machine' | 'free_weight' | 'cable' | 'bench' | 'cardio';
  status: EquipmentStatus;
  weightIncrementKg?: number;
  seatNotes?: string;
  photoDataUrl?: string;
  notes?: string;
}

export interface Exercise extends BaseEntity {
  name: string;
  alternativeNames?: string[];
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  movementPattern?: MovementPattern;
  equipmentCategory?: EquipmentCategory;
  complexity?: 1 | 2 | 3;
  difficulty: 'Beginner' | 'Intermediate';
  requiredEquipmentIds: string[];
  weightMethod: WeightMethod;
  defaultRestSec: number;
  isTimed?: boolean;
  suggestedRepRange?: string;
  startingPosition: string;
  machineAdjustment: string;
  gripAndPosture: string;
  executionSteps: string[];
  breathing: string;
  tempo: string;
  commonMistakes: string[];
  safetyConsiderations: string[];
  videoUrl: string;
  videoTitle: string;
  videoAuthor: string;
  diagramKey:
    | 'press'
    | 'incline_press'
    | 'fly'
    | 'shoulder_press'
    | 'lateral_raise'
    | 'pushdown'
    | 'pulldown'
    | 'row'
    | 'curl'
    | 'leg_press'
    | 'leg_extension'
    | 'leg_curl'
    | 'glute_bridge'
    | 'calf_raise'
    | 'carry';
}

export interface ExerciseAlternative extends BaseEntity {
  exerciseId: string;
  alternativeExerciseId: string;
  reason: string;
}

export interface ExercisePreference extends BaseEntity {
  exerciseId: string;
  status: ExercisePreferenceStatus;
  reason?: string;
  locked?: boolean;
  preferredForMuscle?: MuscleGroup;
}

export interface ExerciseSubstitution extends BaseEntity {
  workoutSessionId?: string;
  programmeId: string;
  templateId?: string;
  originalExerciseId: string;
  replacementExerciseId: string;
  scope: ReplacementScope;
  reason: ReplacementReason;
  customReason?: string;
  undone?: boolean;
}

export interface GymCrowdingObservation extends BaseEntity {
  date: string; // YYYY-MM-DD
  dayOfWeek: DayOfWeek;
  arrivalTime: string; // HH:mm
  crowdLevel: 1 | 2 | 3 | 4 | 5;
  occupiedEquipmentIds: string[];
  waitMinutes: number;
  replacedExerciseIds: string[];
  notes?: string;
}

export interface TemplateExerciseTarget {
  exerciseId: string;
  order: number;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  targetDurationSec?: number;
  suggestedWeightKg: number | null;
  weightNote?: string;
  weightMethod: WeightMethod;
  preserveWeek1Sets?: boolean;
  restSecOverride?: number;
}

export interface CardioPlan {
  preWeightsCyclingMin: number;
  postWeightsCyclingMin: number;
  postWeightsTreadmillMin: number;
}

export interface WorkoutTemplate extends BaseEntity {
  programmeId: string;
  dayOfWeek: DayOfWeek; // 1=Mon .. 5=Fri
  dayLabel: string;
  title: string;
  focusMuscles: string;
  estimatedDurationMin: number;
  warmupInstructions: string;
  exercises: TemplateExerciseTarget[];
  cardio: CardioPlan;
  isFavourite?: boolean;
}

export interface WorkoutRevision extends BaseEntity {
  workoutSessionId?: string;
  templateId?: string;
  summary: string;
  previousSnapshotJson: string;
  appliedAt: string;
  undone?: boolean;
}

export interface ProgrammeWeek extends BaseEntity {
  programmeId: string;
  weekNumber: number;
  title: string;
  workingSetOverride: number | null;
  targetRirLabel: string;
  allowFailure: boolean;
  weeklyPostCardioTargetMin: number;
  treadmillSpeedRangeKmh: [number, number];
  treadmillInclineRangePct: [number, number];
  guidanceNotes: string;
}

export interface Programme extends BaseEntity {
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  durationWeeks: number;
  totalScheduledWorkouts: number;
  status: 'active' | 'archived' | 'completed';
  description: string;
}

export interface WorkoutSession extends BaseEntity {
  programmeId: string;
  templateId: string;
  scheduledDate: string; // YYYY-MM-DD
  startedAt: string; // ISO-8601
  pausedAt: string | null;
  accumulatedPauseSec: number;
  finishedAt: string | null;
  status: 'in_progress' | 'paused' | 'completed' | 'abandoned';
  mode: WorkoutMode;
  weekNumber: number;
  title: string;
  isRestDayActivity?: boolean;
  restDayActivityNote?: string;
  rescheduledFromDate?: string;
  notes?: string;
}

export interface ExerciseSession extends BaseEntity {
  workoutSessionId: string;
  exerciseId: string;
  exerciseNameSnapshot: string;
  order: number;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  targetDurationSec?: number;
  suggestedWeightKg: number | null;
  weightMethod: WeightMethod;
  restSecOverride?: number;
  skipped: boolean;
  replacedFromExerciseId?: string;
  difficulty?: ExerciseDifficulty;
  formConfidence?: FormConfidence;
  notes?: string;
}

export interface SetLog extends BaseEntity {
  workoutSessionId: string;
  exerciseSessionId: string;
  exerciseId: string;
  setNumber: number;
  setType?: 'warmup' | 'working' | 'drop';
  weightKg: number;
  weightMethod: WeightMethod;
  reps: number;
  durationSec?: number;
  rir: number; // 0..5
  completed: boolean;
  completedAt: string;
}

export interface CardioLog extends BaseEntity {
  workoutSessionId: string;
  modality: 'treadmill' | 'cycling';
  phase: 'pre_weights' | 'post_weights' | 'rest_day';
  plannedDurationMin: number;
  actualDurationMin: number;
  speedKmh?: number;
  inclinePct?: number;
  distanceKm?: number;
  resistanceLevel?: number;
  perceivedExertion: number; // 1..10
  heartRateBpm?: number;
  notes?: string;
  completed: boolean;
}

export interface BodyMeasurement extends BaseEntity {
  date: string; // YYYY-MM-DD
  weightKg?: number;
  waistCm?: number;
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
  restingHrBpm?: number;
  sleepHours?: number;
  steps?: number;
  energyLevel?: number; // 1..5
  notes?: string;
}

export interface ProgressPhoto extends BaseEntity {
  date: string; // YYYY-MM-DD
  pose: 'front' | 'side' | 'back';
  dataUrl: string; // compressed JPEG data URL stored locally
  notes?: string;
}

export interface DailyHabit extends BaseEntity {
  title: string;
  category: 'training' | 'nutrition' | 'recovery' | 'activity';
  order: number;
  active: boolean;
}

export interface HabitLog extends BaseEntity {
  date: string; // YYYY-MM-DD
  habitId: string;
  completed: boolean;
}

export interface DailyCheckIn extends BaseEntity {
  date: string; // YYYY-MM-DD
  sleepHours: number;
  sleepQuality: number; // 1..5
  energy: number; // 1..5
  motivation: number; // 1..5
  stress: number; // 1..5
  soreness: number; // 1..5
  readiness: number; // 1..5
  concerningSymptoms: boolean;
  notes?: string;
}

export interface PersonalRecord extends BaseEntity {
  exerciseId: string;
  exerciseName: string;
  recordType:
    | 'max_weight'
    | 'max_reps_at_weight'
    | 'max_duration'
    | 'volume_pr'
    | 'assistance_reduction'
    | 'technique_pr';
  weightKg: number;
  reps: number;
  durationSec?: number;
  achievedDate: string; // YYYY-MM-DD
  workoutSessionId: string;
}

export interface ReminderSettings extends BaseEntity {
  preferredGymTime: string; // HH:mm
  workoutRemindersEnabled: boolean;
  dailyCheckInReminderEnabled: boolean;
  weeklyWeightReminderEnabled: boolean;
  weeklyReviewReminderEnabled: boolean;
  backupReminderEnabled?: boolean;
  notificationPermission: 'default' | 'granted' | 'denied' | 'unsupported';
}

export interface ProgrammeReport extends BaseEntity {
  programmeId: string;
  generatedAt: string;
  completedWorkouts: number;
  totalScheduledWorkouts: number;
  attendancePct: number;
  totalResistanceSessions: number;
  totalCardioMinutes: number;
  totalWorkoutMinutes: number;
  weightChangeKg: number | null;
  waistChangeCm: number | null;
}

export interface WeeklyReport extends BaseEntity {
  programmeId: string;
  weekStartDate: string;
  weekEndDate: string;
  plannedSessions: number;
  completedSessions: number;
  attendancePct: number;
  totalWorkingSets: number;
  totalCardioMinutes: number;
  summaryText: string;
}

export interface MissedWorkoutLog extends BaseEntity {
  programmeId: string;
  scheduledDate: string; // YYYY-MM-DD
  templateId: string;
  reason: MissedReason;
  notes?: string;
  rescheduledToDate?: string; // YYYY-MM-DD
}

export interface CoachConversation extends BaseEntity {
  role: 'user' | 'coach';
  intent?: string;
  message: string;
  reasoning?: string;
  handoffRecommended?: boolean;
}

export interface ChatGPTConsultation extends BaseEntity {
  templateKey: string;
  question: string;
  sharedSections: string[];
  dateRangeLabel: string;
  promptText: string;
  chatGptUrl?: string;
  importedProposalId?: string;
}

export interface ImportedProposal extends BaseEntity {
  schemaVersion: number;
  actionType: string;
  summary: string;
  rawJson: string;
  status: 'pending' | 'applied' | 'undone' | 'rejected';
  undoSnapshotJson?: string;
}

export interface ExerciseSetupNote extends BaseEntity {
  exerciseId: string;
  equipmentId?: string;
  machineLabel: string;
  seatHeight?: string;
  backrestPosition?: string;
  handlePosition?: string;
  gripPreference?: string;
  footPlacement?: string;
  benchAngle?: string;
  cues?: string;
  photoDataUrl?: string;
}

export interface MilestoneGoal extends BaseEntity {
  title: string;
  category: 'weight' | 'waist' | 'strength' | 'attendance' | 'cardio' | 'habit';
  targetValue?: number;
  unit?: string;
  achieved: boolean;
  achievedDate?: string;
  notes?: string;
}

export interface FounderFeedback extends BaseEntity {
  screen: string;
  severity: 'low' | 'medium' | 'high';
  category: 'bug' | 'ux' | 'suggestion' | 'content' | 'performance';
  description: string;
  status: 'open' | 'resolved';
  appVersion: string;
}

export interface ProductMetricEvent extends BaseEntity {
  eventName: string;
  date: string;
  metadata?: Record<string, unknown>;
}

export interface AuditEvent extends BaseEntity {
  entityType: string;
  entityId: string;
  action: string;
  summary: string;
}
