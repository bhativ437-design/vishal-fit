import { db, type VishalFitDB } from '../db/database';
import type {
  BuddyConnection,
  CommunitySafetyReport,
  PrivateChallenge,
  ReferralRecord,
  SharedArtifact,
} from '../types/community';

export const DEFAULT_PRIVATE_CHALLENGES: Omit<PrivateChallenge, 'userId' | 'updatedAt'>[] = [
  {
    id: 'ch-12-in-4w',
    title: 'Complete 12 workouts in 4 weeks',
    targetCount: 12,
    currentCount: 0,
    unit: 'workouts',
    joined: false,
    completed: false,
  },
  {
    id: 'ch-first-block',
    title: 'Complete your first 4-week training block',
    targetCount: 20,
    currentCount: 0,
    unit: 'workouts',
    joined: false,
    completed: false,
  },
  {
    id: 'ch-regular-log',
    title: 'Maintain 4 weeks of consistent check-ins',
    targetCount: 20,
    currentCount: 0,
    unit: 'checkins',
    joined: false,
    completed: false,
  },
];

export function generateReferralCode(userId: string): string {
  const clean = userId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-6) || 'FOUNDER';
  return `PF-${clean}`;
}

export async function recordReferralAttribution(
  params: {
    referrerUserId: string;
    referralCode: string;
    invitedHandle: string;
    stage: ReferralRecord['stage'];
  },
  targetDb: VishalFitDB = db
): Promise<{ ok: boolean; message: string }> {
  const handle = params.invitedHandle.trim().toLowerCase();
  if (!handle || handle === params.referrerUserId.toLowerCase()) {
    return { ok: false, message: 'Self-referral or empty handle is not permitted.' };
  }

  const existing = await targetDb.referralEvents
    .where('invitedHandle')
    .equals(handle)
    .first();

  const now = new Date().toISOString();
  if (existing) {
    if (existing.stage === params.stage) {
      return { ok: false, message: 'Duplicate referral attribution ignored.' };
    }
    await targetDb.referralEvents.update(existing.id, {
      stage: params.stage,
      updatedAt: now,
    });
    return { ok: true, message: `Referral updated to ${params.stage}.` };
  }

  await targetDb.referralEvents.put({
    id: `ref-${Date.now()}`,
    referrerUserId: params.referrerUserId,
    referralCode: params.referralCode,
    invitedHandle: handle,
    stage: params.stage,
    createdAt: now,
    updatedAt: now,
  });
  return { ok: true, message: 'Referral recorded.' };
}

export async function inviteBuddy(
  ownerUserId: string,
  buddyHandle: string,
  targetDb: VishalFitDB = db
): Promise<BuddyConnection> {
  const now = new Date().toISOString();
  const conn: BuddyConnection = {
    id: `buddy-${Date.now()}`,
    ownerUserId,
    buddyHandle: buddyHandle.trim(),
    status: 'invited',
    shareLocationAndSchedule: false, // Private by default
    createdAt: now,
    updatedAt: now,
  };
  await targetDb.buddyConnections.put(conn);
  return conn;
}

export async function updateBuddyStatus(
  buddyId: string,
  status: BuddyConnection['status'],
  targetDb: VishalFitDB = db
): Promise<void> {
  await targetDb.buddyConnections.update(buddyId, {
    status,
    updatedAt: new Date().toISOString(),
  });
}

export async function reportCommunityAbuse(
  reporterUserId: string,
  targetHandle: string,
  reason: string,
  targetDb: VishalFitDB = db
): Promise<CommunitySafetyReport> {
  const report: CommunitySafetyReport = {
    id: `rep-${Date.now()}`,
    reporterUserId,
    targetHandle: targetHandle.trim(),
    reason: reason.trim(),
    status: 'queued_for_moderation',
    createdAt: new Date().toISOString(),
  };
  await targetDb.safetyReports.put(report);
  return report;
}

export async function publishSharedArtifact(
  ownerUserId: string,
  kind: SharedArtifact['kind'],
  publicFields: unknown,
  explicitApproval: boolean,
  targetDb: VishalFitDB = db
): Promise<SharedArtifact> {
  if (!explicitApproval) {
    throw new Error('Explicit sharing approval is required.');
  }
  const artifact: SharedArtifact = {
    id: `shr-${Date.now()}`,
    ownerUserId,
    kind,
    publicFieldsJson: JSON.stringify(publicFields),
    revoked: false,
    createdAt: new Date().toISOString(),
  };
  await targetDb.sharedArtifacts.put(artifact);
  return artifact;
}

export async function revokeSharedArtifact(
  artifactId: string,
  ownerUserId: string,
  targetDb: VishalFitDB = db
): Promise<boolean> {
  const item = await targetDb.sharedArtifacts.get(artifactId);
  if (!item || item.ownerUserId !== ownerUserId) return false;
  await targetDb.sharedArtifacts.update(artifactId, {
    revoked: true,
    revokedAt: new Date().toISOString(),
  });
  return true;
}
