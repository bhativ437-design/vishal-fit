import React, { useEffect, useState } from 'react';
import { CheckCircle2, Database, Download, RotateCcw, ShieldCheck, X } from 'lucide-react';
import type { FounderMigrationPreview, FounderMigrationResult } from '../../types/auth';
import {
  executeFounderMigration,
  previewFounderMigration,
  rollbackFounderMigration,
} from '../../utils/founderMigration';

interface Props {
  open: boolean;
  founderUserId: string;
  onClose: () => void;
}

export const FounderMigrationModal: React.FC<Props> = ({ open, founderUserId, onClose }) => {
  const [preview, setPreview] = useState<FounderMigrationPreview | null>(null);
  const [approved, setApproved] = useState(false);
  const [result, setResult] = useState<FounderMigrationResult | null>(null);
  const [rolledBackCount, setRolledBackCount] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    previewFounderMigration().then((p) => {
      if (active) setPreview(p);
    });
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  const handleMigrate = async () => {
    const res = await executeFounderMigration(founderUserId, approved);
    setResult(res);
    const blob = new Blob([res.rollbackSnapshotJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `personall-founder-pre-migration-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRollback = async () => {
    const removed = await rollbackFounderMigration(founderUserId);
    setRolledBackCount(removed);
    setResult(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Founder Account Migration"
      className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-3"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-5 space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold">Founder Data Migration</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close founder migration modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-[var(--vf-border)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[var(--vf-text-muted)]">
          Safely queue your existing local IndexedDB records for your Founder account. A full JSON backup is exported automatically first, and progress photos remain local-only.
        </p>

        {preview && (
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] p-3 space-y-1">
            <p className="font-semibold text-sm">Local Records Preview</p>
            <p>Workout sessions: {preview.workoutSessions} • Sets: {preview.setLogs}</p>
            <p>Cardio logs: {preview.cardioLogs} • Programmes: {preview.programmes}</p>
            <p>Measurements: {preview.bodyMeasurements} • Habit logs: {preview.habitLogs}</p>
            <p>Check-ins: {preview.dailyCheckIns} • PRs: {preview.personalRecords}</p>
            <p className="text-emerald-400 font-semibold pt-1">
              Total records to queue: {preview.totalRecordsToQueue} (Photos kept local-only: {preview.progressPhotosLocalOnly})
            </p>
          </div>
        )}

        {!result ? (
          <>
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={approved}
                onChange={(e) => setApproved(e.target.checked)}
                className="mt-1"
              />
              <span>
                I approve exporting a full backup first and queueing these records to my Founder sync outbox (keeping photos local).
              </span>
            </label>
            <button
              type="button"
              disabled={!approved}
              onClick={handleMigrate}
              className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <Download className="w-4 h-4" /> Export Backup & Queue Migration
            </button>
          </>
        ) : (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-2">
            <div className="flex items-center gap-2 text-emerald-300 font-semibold">
              <CheckCircle2 className="w-4 h-4" /> Migration Queued & Verified
            </div>
            <p>
              Queued: {result.queuedCount} • Duplicates skipped: {result.duplicatesSkipped} • Verified in outbox: {result.verifiedCount}
            </p>
            <p className="text-[var(--vf-text-muted)]">
              Progress photos kept local-only: {result.photosKeptLocal}
            </p>
            <button
              type="button"
              onClick={handleRollback}
              className="w-full min-h-[44px] rounded-xl border border-amber-500/40 text-amber-300 font-semibold flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" /> Rollback Queued Migration
            </button>
          </div>
        )}

        {rolledBackCount !== null && (
          <div className="rounded-xl border border-[var(--vf-border)] p-3 flex items-center gap-2 text-emerald-300">
            <ShieldCheck className="w-4 h-4" /> Rolled back {rolledBackCount} queued records. Local data untouched.
          </div>
        )}
      </div>
    </div>
  );
};
