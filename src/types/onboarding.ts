import type { DayOfWeek, EquipmentCategory, WorkoutTemplate } from './fitness';

export type FitnessGoal =
  | 'fat_loss'
  | 'muscle_development'
  | 'strength'
  | 'general_fitness'
  | 'cardiovascular_endurance'
  | 'improved_mobility'
  | 'consistency'
  | 'sports_conditioning'
  | 'maintenance';

export type ExperienceLevel =
  | 'complete_beginner'
  | 'beginner'
  | 'intermediate'
  | 'advanced';

export type TrainingEnvironment =
  | 'commercial_gym'
  | 'home_gym'
  | 'dumbbells_only'
  | 'bodyweight'
  | 'limited_equipment'
  | 'multiple_locations';

export type LimitationArea =
  | 'none'
  | 'knee_sensitivity'
  | 'lower_back_sensitivity'
  | 'shoulder_sensitivity'
  | 'concerning_symptoms';

export interface OnboardingDraft {
  currentStep: number;
  primaryGoal: FitnessGoal;
  secondaryGoals: FitnessGoal[];
  experienceLevel: ExperienceLevel;
  ageRange: string;
  exactAge?: number | null;
  exactHeightCm?: number | null;
  exactCurrentWeightKg?: number | null;
  exactWaistCm?: number | null;
  environment: TrainingEnvironment;
  availableEquipmentCategories: EquipmentCategory[];
  preferredDays: DayOfWeek[];
  preferredDurationMin: number;
  preferredModalities: EquipmentCategory[];
  cardioPreference: 'cycling_and_treadmill' | 'walking_only' | 'cycling_only' | 'minimal';
  consistencyChallenge: string;
  dietaryPreference: string;
  sleepHoursTypical?: number;
  limitations: LimitationArea[];
  limitationNotes?: string;
  units: 'metric';
  timezone: string;
  language: 'en-IN' | 'en-US' | 'en-GB';
  updatedAt: string;
}

export interface RecommendedProgrammePlan {
  programmeName: string;
  splitSummary: string;
  rationale: string;
  safetyGuidance: string[];
  startingWeightPolicy: string;
  weeklySetsPerExercise: number;
  templates: WorkoutTemplate[];
}
