import { db, type VishalFitDB } from '../db/database';
import {
  LoginInputSchema,
  RegisterInputSchema,
  RegistrationModeSchema,
  ResetPasswordInputSchema,
} from '../schemas/authSchema';
import type {
  AuthSession,
  AuthUser,
  LocalAuthAccount,
  RegistrationMode,
  UserRole,
} from '../types/auth';

const SESSION_STORAGE_KEY = 'personall_auth_session_v1';
const REG_MODE_STORAGE_KEY = 'personall_registration_mode_v1';
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function getRegistrationMode(): RegistrationMode {
  const stored =
    typeof localStorage !== 'undefined'
      ? localStorage.getItem(REG_MODE_STORAGE_KEY)
      : null;
  const envMode = import.meta.env.VITE_REGISTRATION_MODE as string | undefined;
  const parsed = RegistrationModeSchema.safeParse(stored || envMode || 'founder_only');
  return parsed.success ? parsed.data : 'founder_only';
}

export function setRegistrationMode(mode: RegistrationMode): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(REG_MODE_STORAGE_KEY, mode);
  }
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
  );
}

export function isGoogleSignInConfigured(): boolean {
  return (
    isSupabaseConfigured() &&
    import.meta.env.VITE_GOOGLE_AUTH_ENABLED === 'true'
  );
}

export function isAppleSignInConfigured(): boolean {
  // Requires paid $99/yr Apple Developer Program; disabled under $0 policy
  return false;
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const bytes = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fallback-${(h >>> 0).toString(16)}`;
}

function makeToken(prefix: string): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function saveSession(session: AuthSession): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  }
}

export function getActiveSession(): AuthSession | null {
  if (typeof localStorage === 'undefined') return null;
  const raw = localStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as AuthSession;
    if (
      parsed.status === 'active' &&
      !parsed.user.isGuest &&
      Date.parse(parsed.expiresAt) <= Date.now()
    ) {
      const expired: AuthSession = { ...parsed, status: 'expired' };
      saveSession(expired);
      return expired;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function enterGuestMode(): AuthSession {
  const now = new Date().toISOString();
  const session: AuthSession = {
    user: {
      id: 'guest-local',
      email: null,
      role: 'guest',
      emailVerified: false,
      isGuest: true,
      provider: 'guest',
      createdAt: now,
      lastSignInAt: now,
    },
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'active',
  };
  saveSession(session);
  return session;
}

export function logoutSession(): AuthSession | null {
  const current = getActiveSession();
  if (!current) return null;
  const signedOut: AuthSession = { ...current, status: 'signed_out' };
  saveSession(signedOut);
  return signedOut;
}

export interface AuthActionResult {
  ok: boolean;
  message: string;
  session?: AuthSession;
  verificationTokenPreview?: string;
  resetTokenPreview?: string;
}

export async function registerAccount(
  input: {
    email: string;
    password: string;
    inviteCode?: string;
    acceptedPrivacy: boolean;
    acceptedTerms: boolean;
    roleOverride?: UserRole;
  },
  targetDb: VishalFitDB = db
): Promise<AuthActionResult> {
  const mode = getRegistrationMode();
  if (mode === 'disabled') {
    return { ok: false, message: 'New account registrations are currently disabled.' };
  }
  if (mode === 'founder_only' && input.roleOverride !== 'founder') {
    return {
      ok: false,
      message: 'Registration is currently restricted to Founder Only mode.',
    };
  }
  if (mode === 'invite_only' || mode === 'closed_beta') {
    const validCode = (import.meta.env.VITE_BETA_INVITE_CODE as string | undefined) || 'PERSONALL-BETA';
    if (!input.inviteCode || input.inviteCode.trim() !== validCode) {
      return { ok: false, message: 'A valid beta invite code is required.' };
    }
  }

  const parsed = RegisterInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message || 'Invalid registration input.' };
  }

  const existing = await targetDb.authAccounts.where('email').equals(parsed.data.email).first();
  if (existing) {
    return {
      ok: false,
      message: 'Unable to complete registration with these details. Try logging in or resetting your password.',
    };
  }

  const now = new Date().toISOString();
  const salt = makeToken('salt');
  const passwordHash = await hashPassword(parsed.data.password, salt);
  const verificationToken = makeToken('vfy');
  const userId = makeToken('usr');
  const role: UserRole = input.roleOverride === 'founder' ? 'founder' : 'registered_user';

  const account: LocalAuthAccount = {
    id: userId,
    email: parsed.data.email,
    passwordHash,
    salt,
    role,
    emailVerified: false,
    verificationToken,
    failedAttempts: 0,
    createdAt: now,
    updatedAt: now,
  };

  await targetDb.authAccounts.put(account);
  await targetDb.privacyConsents.put({
    id: `consent-${userId}`,
    userId,
    privacyPolicyVersion: '0.1-draft',
    termsVersion: '0.1-draft',
    privacyAcceptedAt: now,
    termsAcceptedAt: now,
    cloudSyncEnabled: isSupabaseConfigured(),
    analyticsOptIn: false,
    keepPhotosLocalOnly: true,
    updatedAt: now,
  });

  const user: AuthUser = {
    id: userId,
    email: account.email,
    role,
    emailVerified: false,
    isGuest: false,
    provider: 'email_local',
    createdAt: now,
    lastSignInAt: now,
  };
  const session: AuthSession = {
    user,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
    status: 'active',
  };
  saveSession(session);

  return {
    ok: true,
    message: 'Account created. Verify your email using the verification token.',
    session,
    verificationTokenPreview: verificationToken,
  };
}

export async function loginAccount(
  input: { email: string; password: string },
  targetDb: VishalFitDB = db
): Promise<AuthActionResult> {
  const parsed = LoginInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: 'Invalid email or password.' };
  }

  const account = await targetDb.authAccounts.where('email').equals(parsed.data.email).first();
  if (!account) {
    return { ok: false, message: 'Invalid email or password.' };
  }

  if (account.lockedUntil && Date.parse(account.lockedUntil) > Date.now()) {
    return {
      ok: false,
      message: 'Too many failed attempts. Please wait 15 minutes before trying again.',
    };
  }

  const candidateHash = await hashPassword(parsed.data.password, account.salt);
  if (candidateHash !== account.passwordHash) {
    const nextAttempts = account.failedAttempts + 1;
    const lockedUntil =
      nextAttempts >= MAX_FAILED_ATTEMPTS
        ? new Date(Date.now() + LOCKOUT_MS).toISOString()
        : undefined;
    await targetDb.authAccounts.update(account.id, {
      failedAttempts: nextAttempts,
      lockedUntil,
      updatedAt: new Date().toISOString(),
    });
    return {
      ok: false,
      message:
        lockedUntil != null
          ? 'Too many failed attempts. Account temporarily locked for 15 minutes.'
          : 'Invalid email or password.',
    };
  }

  const now = new Date().toISOString();
  await targetDb.authAccounts.update(account.id, {
    failedAttempts: 0,
    lockedUntil: undefined,
    updatedAt: now,
  });

  const session: AuthSession = {
    user: {
      id: account.id,
      email: account.email,
      role: account.role,
      emailVerified: account.emailVerified,
      isGuest: false,
      provider: 'email_local',
      createdAt: account.createdAt,
      lastSignInAt: now,
    },
    expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
    status: 'active',
  };
  saveSession(session);

  return { ok: true, message: 'Signed in.', session };
}

export async function verifyEmailWithToken(
  userId: string,
  token: string,
  targetDb: VishalFitDB = db
): Promise<AuthActionResult> {
  const account = await targetDb.authAccounts.get(userId);
  if (!account || !account.verificationToken || account.verificationToken !== token.trim()) {
    return { ok: false, message: 'Invalid or expired verification token.' };
  }
  const now = new Date().toISOString();
  await targetDb.authAccounts.update(userId, {
    emailVerified: true,
    verificationToken: undefined,
    updatedAt: now,
  });
  const current = getActiveSession();
  if (current && current.user.id === userId) {
    const updated: AuthSession = {
      ...current,
      user: { ...current.user, emailVerified: true },
    };
    saveSession(updated);
    return { ok: true, message: 'Email verified.', session: updated };
  }
  return { ok: true, message: 'Email verified.' };
}

export async function requestPasswordReset(
  email: string,
  targetDb: VishalFitDB = db
): Promise<AuthActionResult> {
  const normalized = email.trim().toLowerCase();
  const account = await targetDb.authAccounts.where('email').equals(normalized).first();
  if (!account) {
    return {
      ok: true,
      message: 'If an account matches that email, a reset token has been prepared.',
    };
  }
  const resetToken = makeToken('rst');
  await targetDb.authAccounts.update(account.id, {
    resetToken,
    updatedAt: new Date().toISOString(),
  });
  return {
    ok: true,
    message: 'If an account matches that email, a reset token has been prepared.',
    resetTokenPreview: resetToken,
  };
}

export async function resetPasswordWithToken(
  email: string,
  token: string,
  newPassword: string,
  targetDb: VishalFitDB = db
): Promise<AuthActionResult> {
  const parsed = ResetPasswordInputSchema.safeParse({ token, newPassword });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message || 'Invalid reset input.' };
  }
  const account = await targetDb.authAccounts
    .where('email')
    .equals(email.trim().toLowerCase())
    .first();
  if (!account || !account.resetToken || account.resetToken !== parsed.data.token) {
    return { ok: false, message: 'Invalid or expired reset token.' };
  }
  const salt = makeToken('salt');
  const passwordHash = await hashPassword(parsed.data.newPassword, salt);
  await targetDb.authAccounts.update(account.id, {
    passwordHash,
    salt,
    resetToken: undefined,
    failedAttempts: 0,
    lockedUntil: undefined,
    updatedAt: new Date().toISOString(),
  });
  return { ok: true, message: 'Password updated. Please sign in.' };
}

export async function deleteUserAccount(
  userId: string,
  targetDb: VishalFitDB = db
): Promise<void> {
  await targetDb.transaction(
    'rw',
    [targetDb.authAccounts, targetDb.syncOutbox, targetDb.syncConflicts, targetDb.privacyConsents],
    async () => {
      await targetDb.authAccounts.delete(userId);
      await targetDb.syncOutbox.where('userId').equals(userId).delete();
      await targetDb.syncConflicts.where('userId').equals(userId).delete();
      await targetDb.privacyConsents.where('userId').equals(userId).delete();
    }
  );
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }
}
