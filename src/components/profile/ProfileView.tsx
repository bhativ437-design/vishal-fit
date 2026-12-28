import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bell,
  BookOpen,
  Calendar,
  Copy,
  Download,
  Dumbbell,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { db } from '../../db/database';
import { ProgrammeImportSchema } from '../../schemas/programmeSchema';
import type { EquipmentStatus, Exercise } from '../../types/fitness';
import {
  downloadTextFile,
  exportFullBackupJson,
  exportMeasurementsCsv,
  exportWorkoutsCsv,
  generateGymScheduleIcs,
  importBackupJson,
} from '../../utils/backup';
import { computeProgrammeEndDate } from '../../utils/date';
import { ExerciseDetailSheet } from '../workout/ExerciseDetailSheet';

type ProfileSection =
  | 'general'
  | 'library'
  | 'equipment'
  | 'programmes'
  | 'backup'
  | 'ios';

export const ProfileView: React.FC = () => {
  const [section, setSection] = useState<ProfileSection>('general');
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const profile = useLiveQuery(() => db.userProfiles.toCollection().first(), []);
  const settings = useLiveQuery(() => db.userSettings.toCollection().first(), []);
  const equipment = useLiveQuery(() => db.equipment.toArray(), []);
  const exercises = useLiveQuery(() => db.exercises.toArray(), []);
  const programmes = useLiveQuery(() => db.programmes.toArray(), []);
  const reminders = useLiveQuery(() => db.reminderSettings.toCollection().first(), []);

  const equipmentMap = new Map((equipment ?? []).map((e) => [e.id, e]));
  const activeProgramme =
    programmes?.find((p) => p.id === settings?.activeProgrammeId) ?? programmes?.[0];

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 4000);
  };

  const toggleTheme = async () => {
    if (!settings) return;
    const next = settings.theme === 'dark' ? 'light' : 'dark';
    await db.userSettings.update(settings.id, {
      theme: next,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleUpdateStartDate = async (newStart: string) => {
    if (!activeProgramme || !/^\d{4}-\d{2}-\d{2}$/.test(newStart)) return;
    const newEnd = computeProgrammeEndDate(newStart, activeProgramme.durationWeeks);
    await db.programmes.update(activeProgramme.id, {
      startDate: newStart,
      endDate: newEnd,
      updatedAt: new Date().toISOString(),
    });
    notify(`Updated programme dates: ${newStart} to ${newEnd}`);
  };

  const handleDuplicateProgramme = async () => {
    if (!activeProgramme) return;
    const now = new Date().toISOString();
    const newId = `prog-${Date.now()}`;
    const weeks = await db.programmeWeeks
      .where('programmeId')
      .equals(activeProgramme.id)
      .toArray();
    const templates = await db.workoutTemplates
      .where('programmeId')
      .equals(activeProgramme.id)
      .toArray();

    await db.transaction(
      'rw',
      [db.programmes, db.programmeWeeks, db.workoutTemplates],
      async () => {
        await db.programmes.put({
          ...activeProgramme,
          id: newId,
          name: `${activeProgramme.name} (Copy)`,
          status: 'archived',
          createdAt: now,
          updatedAt: now,
        });
        await db.programmeWeeks.bulkPut(
          weeks.map((w, i) => ({
            ...w,
            id: `pw-${newId}-${i + 1}`,
            programmeId: newId,
            createdAt: now,
            updatedAt: now,
          }))
        );
        await db.workoutTemplates.bulkPut(
          templates.map((t, i) => ({
            ...t,
            id: `tpl-${newId}-${i + 1}`,
            programmeId: newId,
            createdAt: now,
            updatedAt: now,
          }))
        );
      }
    );
    notify('Duplicated programme safely.');
  };

  const handleImportProgrammeJson = async () => {
    try {
      const parsed = ProgrammeImportSchema.parse(JSON.parse(importText));
      const now = new Date().toISOString();
      const progId = parsed.programme.id ?? `prog-${Date.now()}`;
      const endDate = computeProgrammeEndDate(
        parsed.programme.startDate,
        parsed.programme.durationWeeks
      );
      await db.transaction(
        'rw',
        [db.programmes, db.programmeWeeks, db.workoutTemplates, db.userSettings],
        async () => {
          await db.programmes.put({
            id: progId,
            name: parsed.programme.name,
            startDate: parsed.programme.startDate,
            endDate,
            durationWeeks: parsed.programme.durationWeeks,
            totalScheduledWorkouts: parsed.programme.durationWeeks * parsed.templates.length,
            status: 'active',
            description: parsed.programme.description,
            createdAt: now,
            updatedAt: now,
          });
          await db.programmeWeeks.bulkPut(
            parsed.weeks.map((w) => ({
              ...w,
              id: `pw-${progId}-${w.weekNumber}`,
              programmeId: progId,
              createdAt: now,
              updatedAt: now,
            }))
          );
          await db.workoutTemplates.bulkPut(
            parsed.templates.map((t) => ({
              ...t,
              id: `tpl-${progId}-${t.dayOfWeek}`,
              programmeId: progId,
              createdAt: now,
              updatedAt: now,
            }))
          );
          if (settings) {
            await db.userSettings.update(settings.id, {
              activeProgrammeId: progId,
              updatedAt: now,
            });
          }
        }
      );
      setImportText('');
      notify(`Imported & activated "${parsed.programme.name}"`);
    } catch (err) {
      notify(`Invalid programme JSON: ${(err as Error).message}`);
    }
  };

  const handleExportBackup = async () => {
    const json = await exportFullBackupJson();
    downloadTextFile(
      `vishal-fit-backup-${new Date().toISOString().slice(0, 10)}.json`,
      json,
      'application/json'
    );
    notify('Full JSON backup downloaded.');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const summary = await importBackupJson(text, 'merge');
      const count = Object.values(summary.restoredCounts).reduce((a, b) => a + b, 0);
      notify(
        `Restored ${count} records (${summary.skippedDuplicates} duplicates skipped).`
      );
    } catch (err) {
      notify(`Backup restore failed: ${(err as Error).message}`);
    }
    e.target.value = '';
  };

  const handleRequestNotifications = async () => {
    if (!reminders) return;
    if (!('Notification' in window)) {
      await db.reminderSettings.update(reminders.id, {
        notificationPermission: 'unsupported',
      });
      notify('Web Notifications not supported in this browser; use .ics Calendar export.');
      return;
    }
    if (Notification.permission === 'denied') {
      notify('Notifications were previously denied. Use Apple Calendar .ics export below.');
      return;
    }
    const perm = await Notification.requestPermission();
    await db.reminderSettings.update(reminders.id, {
      notificationPermission: perm,
      workoutRemindersEnabled: perm === 'granted',
    });
    notify(`Notification status: ${perm}`);
  };

  return (
    <div className="space-y-4 pb-nav-safe">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider font-semibold text-emerald-400">
            Settings, Library & Backups
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Profile</h1>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle dark or light mode"
          className="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface)] flex items-center justify-center"
        >
          {settings?.theme === 'dark' ? (
            <Sun className="w-5 h-5 text-amber-400" />
          ) : (
            <Moon className="w-5 h-5" />
          )}
        </button>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-300 font-medium">
          {statusMsg}
        </div>
      )}

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            ['general', 'Profile'],
            ['library', 'Exercises'],
            ['equipment', 'Gym Gear'],
            ['programmes', 'Programmes'],
            ['backup', 'Backup'],
            ['ios', 'iPhone PWA'],
          ] as Array<[ProfileSection, string]>
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setSection(k)}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold border shrink-0 ${
              section === k
                ? 'bg-emerald-500 text-black border-emerald-500'
                : 'bg-[var(--vf-surface)] border-[var(--vf-border)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {section === 'general' && profile && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
            <h2 className="text-base font-bold">Personal Details</h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-[var(--vf-text-muted)]">Name</span>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) =>
                    db.userProfiles.update(profile.id, { name: e.target.value })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[var(--vf-text-muted)]">Exact Age</span>
                <input
                  type="number"
                  value={profile.exactAge ?? ''}
                  onChange={(e) =>
                    db.userProfiles.update(profile.id, {
                      exactAge: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[var(--vf-text-muted)]">Height (cm)</span>
                <input
                  type="number"
                  value={profile.exactHeightCm ?? ''}
                  onChange={(e) =>
                    db.userProfiles.update(profile.id, {
                      exactHeightCm: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[var(--vf-text-muted)]">Target Weight (kg)</span>
                <input
                  type="number"
                  value={profile.targetWeightMaxKg}
                  onChange={(e) =>
                    db.userProfiles.update(profile.id, {
                      targetWeightMaxKg: Number(e.target.value) || 85,
                    })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 tabular-nums"
                />
              </label>
            </div>
            <p className="text-xs text-[var(--vf-text-muted)]">
              Gym: {profile.gymName} • Diet: {profile.diet} • Supplements: {profile.supplements}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-emerald-400" />
              <h2 className="text-base font-bold">Reminders & Accountability</h2>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="time"
                aria-label="Preferred gym time"
                value={reminders?.preferredGymTime ?? '19:30'}
                onChange={(e) =>
                  reminders &&
                  db.reminderSettings.update(reminders.id, {
                    preferredGymTime: e.target.value,
                  })
                }
                className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-sm"
              />
              <button
                type="button"
                onClick={handleRequestNotifications}
                className="flex-1 min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-xs font-semibold"
              >
                Enable Push Alerts
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const ics = generateGymScheduleIcs(
                  reminders?.preferredGymTime ?? '19:30',
                  activeProgramme?.startDate ?? '2026-12-28',
                  profile.gymName
                );
                downloadTextFile('vishal-fit-gym-schedule.ics', ics, 'text/calendar');
                notify('Apple Calendar (.ics) downloaded.');
              }}
              className="w-full min-h-[44px] rounded-xl bg-emerald-500/15 text-emerald-400 font-semibold text-xs flex items-center justify-center gap-2"
            >
              <Calendar className="w-4 h-4" />
              <span>Export Apple Calendar Reminders (.ics)</span>
            </button>
          </div>
        </div>
      )}

      {section === 'library' && (
        <div className="space-y-2">
          {(exercises ?? []).map((ex) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => setSelectedExercise(ex)}
              className="w-full min-h-[56px] rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] px-4 py-3 flex items-center justify-between text-left"
            >
              <div>
                <p className="text-sm font-bold">{ex.name}</p>
                <p className="text-xs text-[var(--vf-text-muted)]">
                  {ex.primaryMuscle} • {ex.weightMethod.replace(/_/g, ' ')}
                </p>
              </div>
              <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
            </button>
          ))}
        </div>
      )}

      {section === 'equipment' && (
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-2.5">
          <div className="flex items-center gap-2">
            <Dumbbell className="w-4 h-4 text-emerald-400" />
            <h2 className="text-base font-bold">Hype The Gym Equipment</h2>
          </div>
          <p className="text-xs text-[var(--vf-text-muted)]">
            Only Confirmed equipment is used for automatic exercise substitutions.
          </p>
          {(equipment ?? []).map((eq) => (
            <div
              key={eq.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 py-2"
            >
              <span className="text-xs font-medium">{eq.name}</span>
              <select
                aria-label={`Status for ${eq.name}`}
                value={eq.status}
                onChange={(e) =>
                  db.equipment.update(eq.id, {
                    status: e.target.value as EquipmentStatus,
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="min-h-[36px] rounded-lg border border-[var(--vf-border)] bg-[var(--vf-surface)] px-2 text-xs font-semibold"
              >
                <option value="confirmed">Confirmed</option>
                <option value="unconfirmed">Unconfirmed</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </div>
          ))}
        </div>
      )}

      {section === 'programmes' && (
        <div className="space-y-4">
          {activeProgramme && (
            <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
              <h2 className="text-base font-bold">{activeProgramme.name}</h2>
              <p className="text-xs text-[var(--vf-text-muted)]">
                {activeProgramme.startDate} → {activeProgramme.endDate} ({activeProgramme.totalScheduledWorkouts} scheduled workouts)
              </p>
              <label className="block space-y-1">
                <span className="text-xs text-[var(--vf-text-muted)]">
                  Edit Start Date (recalculates all future dates dynamically)
                </span>
                <input
                  type="date"
                  value={activeProgramme.startDate}
                  onChange={(e) => handleUpdateStartDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] px-3 text-sm"
                />
              </label>
              <button
                type="button"
                onClick={handleDuplicateProgramme}
                className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Copy className="w-4 h-4" />
                <span>Duplicate Programme</span>
              </button>
            </div>
          )}

          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
            <h3 className="text-sm font-bold">Import Programme JSON (Validated)</h3>
            <textarea
              rows={4}
              placeholder="Paste validated programme JSON here..."
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              className="w-full rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] p-3 text-xs font-mono"
            />
            <button
              type="button"
              onClick={handleImportProgrammeJson}
              className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-black font-bold text-xs"
            >
              Validate & Import Programme
            </button>
          </div>
        </div>
      )}

      {section === 'backup' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <h2 className="text-base font-bold">Local-First Backup & Export</h2>
            </div>
            <p className="text-xs text-[var(--vf-text-muted)]">
              iOS Safari may clear website storage if a site is unused for an extended period or device storage is critically low. Export a JSON backup periodically.
            </p>
            <button
              type="button"
              onClick={handleExportBackup}
              className="w-full min-h-[44px] rounded-xl bg-emerald-500 text-black font-bold text-xs flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Export Full JSON Backup (with Photos)</span>
            </button>

            <label className="w-full min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Restore from JSON Backup (Safe Merge)</span>
              <input
                type="file"
                accept="application/json"
                onChange={handleRestoreFile}
                className="hidden"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={async () => {
                  const csv = await exportWorkoutsCsv();
                  downloadTextFile('vishal-fit-workouts.csv', csv, 'text/csv');
                }}
                className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-xs font-semibold"
              >
                Export Workouts CSV
              </button>
              <button
                type="button"
                onClick={async () => {
                  const csv = await exportMeasurementsCsv();
                  downloadTextFile('vishal-fit-measurements.csv', csv, 'text/csv');
                }}
                className="min-h-[44px] rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] text-xs font-semibold"
              >
                Export Body CSV
              </button>
            </div>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full min-h-[44px] rounded-xl border border-red-500/30 text-red-400 text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                <span>Clear All Workout Logs</span>
              </button>
            ) : (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 space-y-2">
                <p className="text-xs text-red-300 font-semibold">
                  Confirm deleting all workout, cardio, measurement, and habit logs?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await db.transaction(
                        'rw',
                        [
                          db.workoutSessions,
                          db.exerciseSessions,
                          db.setLogs,
                          db.cardioLogs,
                          db.bodyMeasurements,
                          db.progressPhotos,
                          db.habitLogs,
                          db.dailyCheckIns,
                          db.personalRecords,
                          db.missedWorkoutLogs,
                        ],
                        async () => {
                          await db.workoutSessions.clear();
                          await db.exerciseSessions.clear();
                          await db.setLogs.clear();
                          await db.cardioLogs.clear();
                          await db.bodyMeasurements.clear();
                          await db.progressPhotos.clear();
                          await db.habitLogs.clear();
                          await db.dailyCheckIns.clear();
                          await db.personalRecords.clear();
                          await db.missedWorkoutLogs.clear();
                        }
                      );
                      setConfirmReset(false);
                      notify('Logs cleared safely.');
                    }}
                    className="flex-1 min-h-[40px] rounded-lg bg-red-500 text-white text-xs font-bold"
                  >
                    Yes, Delete Logs
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 min-h-[40px] rounded-lg border border-[var(--vf-border)] text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {section === 'ios' && (
        <div className="rounded-2xl border border-[var(--vf-border)] bg-[var(--vf-surface)] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold">Install VISHAL FIT on iPhone 15 Pro Max</h2>
          </div>
          <ol className="list-decimal list-inside space-y-2 text-xs leading-relaxed text-[var(--vf-text-muted)]">
            <li>Open the live HTTPS URL in <strong>Safari</strong> on your iPhone (not an in-app browser).</li>
            <li>Tap the <strong>Share</strong> button (square with upward arrow) in Safari&apos;s bottom toolbar.</li>
            <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
            <li>Confirm the name <strong>VISHAL FIT</strong> and tap <strong>Add</strong>.</li>
            <li>Launch from your Home Screen icon for full-screen standalone mode and offline workout logging.</li>
          </ol>
        </div>
      )}

      {selectedExercise && (
        <ExerciseDetailSheet
          exercise={selectedExercise}
          equipmentMap={equipmentMap}
          alternatives={[]}
          onClose={() => setSelectedExercise(null)}
        />
      )}
    </div>
  );
};
