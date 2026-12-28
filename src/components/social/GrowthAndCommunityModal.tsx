import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Award, Copy, Download, Flag, Share2, ShieldCheck, Users, X } from 'lucide-react';
import { db } from '../../db/database';
import type { ShareAspectFormat, ShareCardSelection } from '../../types/community';
import { downloadTextFile } from '../../utils/backup';
import {
  DEFAULT_PRIVATE_CHALLENGES,
  generateReferralCode,
  inviteBuddy,
  publishSharedArtifact,
  recordReferralAttribution,
  reportCommunityAbuse,
  revokeSharedArtifact,
  updateBuddyStatus,
} from '../../utils/communityAndReferral';
import { shareTextViaNativeSheet } from '../../utils/healthImport';
import {
  buildWorkoutShareCard,
  exportShareableProgrammeJson,
  renderShareCardToPngDataUrl,
} from '../../utils/shareCards';

interface Props {
  open: boolean;
  userId: string;
  onClose: () => void;
}

export const GrowthAndCommunityModal: React.FC<Props> = ({ open, userId, onClose }) => {
  const [tab, setTab] = useState<'cards' | 'buddies' | 'challenges' | 'referrals'>('cards');
  const [format, setFormat] = useState<ShareAspectFormat>('whatsapp');
  const [selection, setSelection] = useState<ShareCardSelection>({
    includeWorkoutCompleted: true,
    includeExercises: true,
    includePersonalRecords: true,
    includeDuration: true,
    includeMilestones: true,
    includeAttendance: true,
    explicitApproval: false,
  });
  const [buddyHandle, setBuddyHandle] = useState('');
  const [reportTarget, setReportTarget] = useState('');
  const [reportReason, setReportReason] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const sessions = useLiveQuery(() => db.workoutSessions.toArray(), []);
  const prs = useLiveQuery(() => db.personalRecords.toArray(), []);
  const activeProg = useLiveQuery(() => db.programmes.filter((p) => p.status === 'active').first(), []);
  const weeks = useLiveQuery(() => db.programmeWeeks.toArray(), []);
  const templates = useLiveQuery(() => db.workoutTemplates.toArray(), []);
  const buddies = useLiveQuery(() => db.buddyConnections.toArray(), []);
  const shared = useLiveQuery(() => db.sharedArtifacts.toArray(), []);
  const referrals = useLiveQuery(() => db.referralEvents.toArray(), []);
  const challenges = useLiveQuery(() => db.privateChallenges.toArray(), []);

  const completedSessions = useMemo(
    () => (sessions ?? []).filter((s) => s.status === 'completed' && !s.isRestDayActivity),
    [sessions]
  );

  const preview = useMemo(
    () =>
      buildWorkoutShareCard({
        session: completedSessions[completedSessions.length - 1],
        exerciseNames: (prs ?? []).map((p) => p.exerciseName),
        prs: prs ?? [],
        completedWorkoutsCount: completedSessions.length,
        selection,
      }),
    [completedSessions, prs, selection]
  );

  if (!open) return null;

  const referralCode = generateReferralCode(userId);
  const referralUrl = `https://bhativ437-design.github.io/vishal-fit/?ref=${referralCode}`;

  const handleExportCard = async () => {
    if (!selection.explicitApproval) {
      setStatusMsg('Please check explicit sharing approval first.');
      return;
    }
    await publishSharedArtifact(userId, 'workout_card', preview, true);
    const png = renderShareCardToPngDataUrl(preview, format);
    if (png) {
      const a = document.createElement('a');
      a.href = png;
      a.download = `personall-share-${format}.png`;
      a.click();
    }
    await shareTextViaNativeSheet(preview.title, `${preview.title}\n${preview.lines.join('\n')}`);
    setStatusMsg('Share card exported & logged with revocation support.');
  };

  const handleShareProgramme = () => {
    if (!activeProg || !weeks || !templates) return;
    const json = exportShareableProgrammeJson({
      programme: activeProg,
      weeks: weeks.filter((w) => w.programmeId === activeProg.id),
      templates: templates.filter((t) => t.programmeId === activeProg.id),
      experienceLevelLabel: 'Self-reported',
    });
    downloadTextFile('personall-shared-programme.json', json, 'application/json');
    setStatusMsg('Exported sanitized shareable programme (personal weights stripped).');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Community, Sharing and Referrals"
      className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-3"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-5 space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold">Accountability & Sharing</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close community modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-[var(--vf-border)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              ['cards', 'Cards'],
              ['buddies', 'Buddies'],
              ['challenges', 'Challenges'],
              ['referrals', 'Referrals'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`min-h-[38px] rounded-xl border font-semibold ${
                tab === k
                  ? 'bg-emerald-500 text-slate-950 border-emerald-500'
                  : 'border-[var(--vf-border)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {statusMsg && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-emerald-200">
            {statusMsg}
          </div>
        )}

        {tab === 'cards' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-[var(--vf-border)] bg-[#0A0D0F] text-white p-4 space-y-1">
              <p className="font-bold text-emerald-400">{preview.title}</p>
              <p className="text-[11px] text-slate-400">{preview.subtitle}</p>
              {preview.lines.map((l, i) => (
                <p key={i} className="text-xs">{l}</p>
              ))}
              <p className="text-[10px] text-slate-400 pt-1">{preview.excludedNotice}</p>
            </div>

            <select
              aria-label="Share aspect format"
              value={format}
              onChange={(e) => setFormat(e.target.value as ShareAspectFormat)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3"
            >
              <option value="whatsapp">WhatsApp (4:5)</option>
              <option value="ig_story">Instagram Story (9:16)</option>
              <option value="ig_post">Instagram Post (1:1)</option>
            </select>

            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={selection.explicitApproval}
                onChange={(e) =>
                  setSelection((s) => ({ ...s, explicitApproval: e.target.checked }))
                }
                className="mt-1"
              />
              <span>I explicitly approve sharing these selected non-sensitive fields.</span>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExportCard}
                className="min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-bold flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-4 h-4" /> Export PNG & Share
              </button>
              <button
                type="button"
                onClick={handleShareProgramme}
                className="min-h-[44px] rounded-xl border border-[var(--vf-border)] font-bold flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4" /> Share Programme
              </button>
            </div>

            {(shared ?? []).filter((s) => !s.revoked).map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-xl bg-[var(--vf-surface-elevated)] px-3 py-2">
                <span>Shared {s.kind} ({s.createdAt.slice(0, 10)})</span>
                <button
                  type="button"
                  onClick={() => revokeSharedArtifact(s.id, userId)}
                  className="text-rose-300 font-semibold"
                >
                  Revoke
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 'buddies' && (
          <div className="space-y-3">
            <p className="text-[var(--vf-text-muted)]">
              Private by default: mutual consent required; gym location & training schedules are never shared without explicit consent.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Friend handle or email..."
                value={buddyHandle}
                onChange={(e) => setBuddyHandle(e.target.value)}
                className="flex-1 min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-base"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!buddyHandle.trim()) return;
                  await inviteBuddy(userId, buddyHandle);
                  setBuddyHandle('');
                  setStatusMsg('Buddy invitation recorded (private by default).');
                }}
                className="min-h-[44px] px-3 rounded-xl bg-emerald-500 text-slate-950 font-bold"
              >
                Invite
              </button>
            </div>
            {(buddies ?? []).map((b) => (
              <div key={b.id} className="flex items-center justify-between rounded-xl bg-[var(--vf-surface-elevated)] px-3 py-2">
                <span>
                  {b.buddyHandle} • <strong>{b.status}</strong>
                </span>
                <div className="flex gap-2">
                  {b.status === 'invited' && (
                    <button
                      type="button"
                      onClick={() => updateBuddyStatus(b.id, 'accepted')}
                      className="text-emerald-400 font-semibold"
                    >
                      Accept
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => updateBuddyStatus(b.id, 'blocked')}
                    className="text-rose-300 font-semibold"
                  >
                    Block
                  </button>
                </div>
              </div>
            ))}
            <div className="pt-2 border-t border-[var(--vf-border)] space-y-2">
              <p className="font-semibold flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5 text-amber-400" /> Community Safety Report
              </p>
              <input
                type="text"
                placeholder="Handle to report..."
                value={reportTarget}
                onChange={(e) => setReportTarget(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3"
              />
              <input
                type="text"
                placeholder="Reason..."
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!reportTarget.trim() || !reportReason.trim()) return;
                  await reportCommunityAbuse(userId, reportTarget, reportReason);
                  setReportTarget('');
                  setReportReason('');
                  setStatusMsg('Safety report queued for moderation.');
                }}
                className="w-full min-h-[40px] rounded-xl border border-amber-500/40 text-amber-300 font-semibold"
              >
                Submit Safety Report
              </button>
            </div>
          </div>
        )}

        {tab === 'challenges' && (
          <div className="space-y-2.5">
            <p className="text-[var(--vf-text-muted)]">
              Private consistency challenges only—no weight-loss leaderboards or unsafe volume rewards.
            </p>
            {DEFAULT_PRIVATE_CHALLENGES.map((ch) => {
              const saved = (challenges ?? []).find((c) => c.id === ch.id);
              const joined = saved?.joined ?? false;
              return (
                <div key={ch.id} className="rounded-xl bg-[var(--vf-surface-elevated)] p-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-emerald-400" /> {ch.title}
                    </p>
                    <p className="text-[11px] text-[var(--vf-text-muted)]">
                      Progress: {completedSessions.length} / {ch.targetCount} {ch.unit}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      db.privateChallenges.put({
                        ...ch,
                        userId,
                        joined: !joined,
                        currentCount: completedSessions.length,
                        completed: completedSessions.length >= ch.targetCount,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className={`min-h-[38px] px-3 rounded-xl font-semibold ${
                      joined
                        ? 'bg-emerald-500 text-slate-950'
                        : 'border border-[var(--vf-border)]'
                    }`}
                  >
                    {joined ? 'Joined' : 'Join'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'referrals' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] p-3 space-y-1.5">
              <p className="font-semibold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" /> Transparent Referral Code
              </p>
              <p className="text-sm font-bold text-emerald-400">{referralCode}</p>
              <p className="text-[11px] text-[var(--vf-text-muted)] break-all">{referralUrl}</p>
              <p className="text-[10px] text-[var(--vf-text-muted)]">
                No financial rewards or unapproved future reward promises are issued. Duplicate/self-referrals are blocked.
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard?.writeText(referralUrl);
                setStatusMsg('Copied referral link to clipboard.');
              }}
              className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-bold flex items-center justify-center gap-1.5"
            >
              <Copy className="w-4 h-4" /> Copy Referral Link
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await recordReferralAttribution({
                  referrerUserId: userId,
                  referralCode,
                  invitedHandle: 'demo-friend@example.com',
                  stage: 'invited',
                });
                setStatusMsg(res.message);
              }}
              className="w-full min-h-[40px] rounded-xl border border-[var(--vf-border)] font-semibold"
            >
              Log Invite Attribution ({(referrals ?? []).length} recorded)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
