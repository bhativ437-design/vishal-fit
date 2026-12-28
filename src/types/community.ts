export type ShareAspectFormat = 'whatsapp' | 'ig_story' | 'ig_post';

export interface ShareCardSelection {
  includeWorkoutCompleted: boolean;
  includeExercises: boolean;
  includePersonalRecords: boolean;
  includeDuration: boolean;
  includeMilestones: boolean;
  includeAttendance: boolean;
  explicitApproval: boolean;
}

export interface BuddyConnection {
  id: string;
  ownerUserId: string;
  buddyHandle: string;
  status: 'invited' | 'accepted' | 'declined' | 'blocked';
  shareLocationAndSchedule: boolean; // false by default
  mutualGoalWorkoutsPerWeek?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PrivateChallenge {
  id: string;
  userId: string;
  title: string;
  targetCount: number;
  currentCount: number;
  unit: 'workouts' | 'weeks' | 'checkins';
  joined: boolean;
  completed: boolean;
  updatedAt: string;
}

export interface ReferralRecord {
  id: string;
  referrerUserId: string;
  referralCode: string;
  invitedHandle: string;
  stage: 'invited' | 'accepted' | 'account_created' | 'first_workout_completed';
  createdAt: string;
  updatedAt: string;
}

export interface SharedArtifact {
  id: string;
  ownerUserId: string;
  kind: 'workout_card' | 'programme_template';
  publicFieldsJson: string;
  revoked: boolean;
  createdAt: string;
  revokedAt?: string;
}

export interface CommunitySafetyReport {
  id: string;
  reporterUserId: string;
  targetHandle: string;
  reason: string;
  status: 'queued_for_moderation' | 'resolved';
  createdAt: string;
}
