export type UserRole =
  | 'guest'
  | 'registered_user'
  | 'founder'
  | 'administrator'
  | 'future_trainer'
  | 'future_gym_manager';

export type RegistrationMode =
  | 'disabled'
  | 'founder_only'
  | 'invite_only'
  | 'closed_beta'
  | 'public';

export type AuthScreen =
  | 'welcome'
  | 'register'
  | 'login'
  | 'forgot_password'
  | 'reset_password'
  | 'verify_email'
  | 'logout'
  | 'session_expired'
  | 'account_settings'
  | 'delete_account';

export interface AuthUser {
  id: string;
  email: string | null;
  role: UserRole;
  emailVerified: boolean;
  isGuest: boolean;
  provider: 'guest' | 'email_local' | 'supabase_email' | 'supabase_google';
  createdAt: string;
  lastSignInAt: string;
}

export interface AuthSession {
  user: AuthUser;
  expiresAt: string;
  status: 'active' | 'expired' | 'signed_out';
}

export interface LocalAuthAccount {
  id: string;
  email: string;
  passwordHash: string;
  salt: string;
  role: UserRole;
  emailVerified: boolean;
  verificationToken?: string;
  resetToken?: string;
  failedAttempts: number;
  lockedUntil?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SyncOutboxItem {
  id: string;
  userId: string;
  entityType: string;
  entityId: string;
  operation: 'upsert' | 'delete';
  payloadJson: string;
  recordVersion: number;
  idempotencyKey: string;
  status: 'pending' | 'syncing' | 'synced' | 'failed' | 'conflict';
  retryCount: number;
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SyncConflict {
  id: string;
  userId: string;
  entityType: string;
  entityId: string;
  localVersion: number;
  remoteVersion: number;
  localPayloadJson: string;
  remotePayloadJson: string;
  resolved: boolean;
  resolution?: 'keep_local' | 'accept_remote';
  createdAt: string;
}

export interface PrivacyConsentRecord {
  id: string;
  userId: string;
  privacyPolicyVersion: string;
  termsVersion: string;
  privacyAcceptedAt: string;
  termsAcceptedAt: string;
  cloudSyncEnabled: boolean;
  analyticsOptIn: boolean;
  keepPhotosLocalOnly: boolean;
  updatedAt: string;
}

export interface FounderMigrationPreview {
  workoutSessions: number;
  setLogs: number;
  cardioLogs: number;
  programmes: number;
  bodyMeasurements: number;
  habitLogs: number;
  dailyCheckIns: number;
  personalRecords: number;
  progressPhotosLocalOnly: number;
  totalRecordsToQueue: number;
}

export interface FounderMigrationResult {
  backupExported: boolean;
  queuedCount: number;
  duplicatesSkipped: number;
  verifiedCount: number;
  photosKeptLocal: number;
  rollbackSnapshotJson: string;
  completedAt: string;
}
