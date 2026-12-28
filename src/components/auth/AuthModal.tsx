import React, { useState } from 'react';
import { CheckCircle2, Lock, LogOut, Mail, ShieldAlert, Trash2, UserCheck, X } from 'lucide-react';
import type { AuthScreen, AuthSession, RegistrationMode } from '../../types/auth';
import {
  deleteUserAccount,
  enterGuestMode,
  getRegistrationMode,
  isGoogleSignInConfigured,
  loginAccount,
  logoutSession,
  registerAccount,
  requestPasswordReset,
  resetPasswordWithToken,
  setRegistrationMode,
  verifyEmailWithToken,
} from '../../utils/authEngine';

interface Props {
  open: boolean;
  initialScreen?: AuthScreen;
  session: AuthSession | null;
  onSessionChange: (next: AuthSession | null) => void;
  onClose: () => void;
  onOpenPrivacy: () => void;
}

export const AuthModal: React.FC<Props> = ({
  open,
  initialScreen = 'welcome',
  session,
  onSessionChange,
  onClose,
  onOpenPrivacy,
}) => {
  const [screen, setScreen] = useState<AuthScreen>(initialScreen);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [regMode, setRegMode] = useState<RegistrationMode>(() => getRegistrationMode());
  const [feedback, setFeedback] = useState<string | null>(null);
  const [tokenHint, setTokenHint] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState('');

  if (!open) return null;

  const googleConfigured = isGoogleSignInConfigured();

  const handleRegister = async (e: React.FormEvent, asFounder = false) => {
    e.preventDefault();
    const res = await registerAccount({
      email,
      password,
      inviteCode,
      acceptedPrivacy,
      acceptedTerms,
      roleOverride: asFounder ? 'founder' : undefined,
    });
    setFeedback(res.message);
    if (res.ok && res.session) {
      onSessionChange(res.session);
      setTokenHint(res.verificationTokenPreview ?? null);
      setScreen('verify_email');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await loginAccount({ email, password });
    setFeedback(res.message);
    if (res.ok && res.session) {
      onSessionChange(res.session);
      setScreen('account_settings');
    }
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    const res = await verifyEmailWithToken(session.user.id, tokenInput);
    setFeedback(res.message);
    if (res.ok && res.session) {
      onSessionChange(res.session);
      setScreen('account_settings');
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await requestPasswordReset(email);
    setFeedback(res.message);
    setTokenHint(res.resetTokenPreview ?? null);
    setScreen('reset_password');
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await resetPasswordWithToken(email, tokenInput, newPassword);
    setFeedback(res.message);
    if (res.ok) setScreen('login');
  };

  const handleGuest = () => {
    const guest = enterGuestMode();
    onSessionChange(guest);
    onClose();
  };

  const handleLogout = () => {
    const next = logoutSession();
    onSessionChange(next);
    setScreen('welcome');
    setFeedback('Signed out cleanly. Local workout history remains safely on this device.');
  };

  const handleDelete = async () => {
    if (!session || session.user.isGuest || deleteConfirm !== 'DELETE') return;
    await deleteUserAccount(session.user.id);
    onSessionChange(null);
    setFeedback('Account credentials and sync queue deleted.');
    setScreen('welcome');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Personall Account & Authentication"
      className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-3"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold">Personall Account</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-[var(--vf-border)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-semibold">
            Registration Mode: {regMode}
          </span>
          {session?.user && (
            <span className="px-2 py-0.5 rounded-full bg-[var(--vf-surface-elevated)] border border-[var(--vf-border)]">
              Role: {session.user.role}
            </span>
          )}
        </div>

        {feedback && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            {feedback}
          </div>
        )}

        {screen === 'welcome' && (
          <div className="space-y-3">
            <p className="text-xs text-[var(--vf-text-muted)]">
              Sign in or continue in offline-first Guest Mode. Your workout logs remain stored locally in IndexedDB even without internet access.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setScreen('login')}
                className="min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => setScreen('register')}
                className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] font-semibold text-sm"
              >
                Create Account
              </button>
            </div>
            {googleConfigured && (
              <button
                type="button"
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] text-xs font-semibold"
              >
                Continue with Google
              </button>
            )}
            <button
              type="button"
              onClick={handleGuest}
              className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] text-xs font-semibold text-[var(--vf-text-muted)]"
            >
              Continue in Offline Guest Mode
            </button>
          </div>
        )}

        {screen === 'register' && (
          <form onSubmit={(e) => handleRegister(e, regMode === 'founder_only')} className="space-y-3 text-xs">
            <input
              type="email"
              required
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-base"
            />
            <input
              type="password"
              required
              placeholder="Password (10+ chars, upper, lower, number)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-base"
            />
            {(regMode === 'invite_only' || regMode === 'closed_beta') && (
              <input
                type="text"
                placeholder="Beta Invite Code"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-base"
              />
            )}
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={acceptedPrivacy}
                onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                className="mt-1"
              />
              <span>
                I accept the{' '}
                <button type="button" onClick={onOpenPrivacy} className="text-emerald-400 underline">
                  Draft Privacy Policy
                </button>
              </span>
            </label>
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-1"
              />
              <span>I accept the Draft Terms of Use</span>
            </label>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm"
            >
              {regMode === 'founder_only' ? 'Create Founder Account' : 'Create Account'}
            </button>
            <button type="button" onClick={() => setScreen('welcome')} className="w-full py-2 text-[var(--vf-text-muted)]">
              Back
            </button>
          </form>
        )}

        {screen === 'login' && (
          <form onSubmit={handleLogin} className="space-y-3 text-xs">
            <input
              type="email"
              required
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-base"
            />
            <input
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-base"
            />
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm"
            >
              Sign In
            </button>
            <div className="flex justify-between">
              <button type="button" onClick={() => setScreen('forgot_password')} className="text-emerald-400">
                Forgot password?
              </button>
              <button type="button" onClick={() => setScreen('welcome')} className="text-[var(--vf-text-muted)]">
                Back
              </button>
            </div>
          </form>
        )}

        {screen === 'forgot_password' && (
          <form onSubmit={handleForgot} className="space-y-3 text-xs">
            <input
              type="email"
              required
              placeholder="Account email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-base"
            />
            <button type="submit" className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm">
              Request Password Reset
            </button>
            <button type="button" onClick={() => setScreen('login')} className="w-full py-2 text-[var(--vf-text-muted)]">
              Back to Login
            </button>
          </form>
        )}

        {screen === 'reset_password' && (
          <form onSubmit={handleReset} className="space-y-3 text-xs">
            {tokenHint && (
              <p className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-2 text-amber-200">
                Local offline reset token: <code>{tokenHint}</code>
              </p>
            )}
            <input
              type="text"
              required
              placeholder="Reset token"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-base"
            />
            <input
              type="password"
              required
              placeholder="New password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-base"
            />
            <button type="submit" className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm">
              Reset Password
            </button>
          </form>
        )}

        {screen === 'verify_email' && (
          <form onSubmit={handleVerifyEmail} className="space-y-3 text-xs">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold">
              <Mail className="w-4 h-4" /> Verify Email
            </div>
            {tokenHint && (
              <p className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-2">
                Local verification token: <code>{tokenHint}</code>
              </p>
            )}
            <input
              type="text"
              required
              placeholder="Enter verification token"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-base"
            />
            <button type="submit" className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm">
              Confirm Email Verification
            </button>
          </form>
        )}

        {screen === 'session_expired' && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-2 text-amber-400 font-semibold">
              <ShieldAlert className="w-4 h-4" /> Session Expired
            </div>
            <p className="text-[var(--vf-text-muted)]">
              Your session expired. Offline workout data on this device remains intact. Sign in again to resume cloud sync.
            </p>
            <button
              type="button"
              onClick={() => setScreen('login')}
              className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm"
            >
              Sign In Again
            </button>
          </div>
        )}

        {screen === 'account_settings' && session && (
          <div className="space-y-3 text-xs">
            <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] p-3 space-y-1">
              <div className="flex items-center gap-2 font-semibold">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <span>{session.user.email || 'Offline Guest Mode'}</span>
              </div>
              <p className="text-[var(--vf-text-muted)]">
                Role: {session.user.role} • Email Verified:{' '}
                {session.user.emailVerified ? (
                  <span className="text-emerald-400 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Yes
                  </span>
                ) : (
                  'Pending'
                )}
              </p>
            </div>

            {session.user.role === 'founder' && (
              <div className="space-y-1">
                <label className="font-semibold block">Controlled Registration Mode</label>
                <select
                  aria-label="Controlled Registration Mode"
                  value={regMode}
                  onChange={(e) => {
                    const next = e.target.value as RegistrationMode;
                    setRegistrationMode(next);
                    setRegMode(next);
                  }}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3"
                >
                  <option value="founder_only">Founder Only (Default)</option>
                  <option value="invite_only">Invite Only</option>
                  <option value="closed_beta">Closed Beta</option>
                  <option value="disabled">Disabled</option>
                  <option value="public" disabled>Public Registration (Locked in Phase 1)</option>
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setScreen('logout')}
                className="min-h-[44px] rounded-xl border border-[var(--vf-border)] flex items-center justify-center gap-1.5 font-semibold"
              >
                <LogOut className="w-4 h-4" /> Logout
              </button>
              {!session.user.isGuest && (
                <button
                  type="button"
                  onClick={() => setScreen('delete_account')}
                  className="min-h-[44px] rounded-xl border border-rose-500/40 text-rose-300 flex items-center justify-center gap-1.5 font-semibold"
                >
                  <Trash2 className="w-4 h-4" /> Delete Account
                </button>
              )}
            </div>
          </div>
        )}

        {screen === 'logout' && (
          <div className="space-y-3 text-xs">
            <p>Confirm sign out? Your local IndexedDB workouts remain preserved on this device.</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setScreen('account_settings')} className="min-h-[44px] rounded-xl border border-[var(--vf-border)]">
                Cancel
              </button>
              <button type="button" onClick={handleLogout} className="min-h-[44px] rounded-xl bg-amber-500 text-slate-950 font-semibold">
                Confirm Logout
              </button>
            </div>
          </div>
        )}

        {screen === 'delete_account' && (
          <div className="space-y-3 text-xs">
            <p className="text-rose-300 font-semibold">
              Permanent Account Deletion: type DELETE to remove your account credentials and pending sync queue.
            </p>
            <input
              type="text"
              placeholder="Type DELETE"
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-rose-500/40 bg-[var(--vf-surface-elevated)] px-3 text-base"
            />
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setScreen('account_settings')} className="min-h-[44px] rounded-xl border border-[var(--vf-border)]">
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteConfirm !== 'DELETE'}
                onClick={handleDelete}
                className="min-h-[44px] rounded-xl bg-rose-500 text-white font-semibold disabled:opacity-40"
              >
                Delete Account
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
