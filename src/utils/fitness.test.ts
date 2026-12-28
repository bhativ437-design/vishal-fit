import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { VishalFitDB } from '../db/database';
import { seedDatabaseIfEmpty } from '../db/seed';
import { SEED_PROGRAMME_WEEKS, SEED_TEMPLATES } from '../data/seedData';
import { ProgrammeImportSchema } from '../schemas/programmeSchema';
import type { SetLog } from '../types/fitness';
import { exportFullBackupJson, importBackupJson } from './backup';
import {
  computeProgrammeEndDate,
  getDayOfWeekFromStr,
  getProgrammeWeekNumber,
  getScheduledWorkoutDates,
  isWeekendStr,
} from './date';
import { evaluateDoubleProgression } from './progression';
import { buildWorkoutPlanForMode } from './workoutModes';

const baseSettings = {
  weightIncrementDumbbellKg: 2.5,
  weightIncrementBarbellKg: 2.5,
  weightIncrementMachineKg: 5,
};

function makeSet(overrides: Partial<SetLog>): SetLog {
  return {
    id: 's1',
    workoutSessionId: 'ws1',
    exerciseSessionId: 'es1',
    exerciseId: 'ex1',
    setNumber: 1,
    weightKg: 10,
    weightMethod: 'dumbbell_per_hand',
    reps: 10,
    rir: 2,
    completed: true,
    completedAt: '2026-12-28T14:00:00Z',
    createdAt: '2026-12-28T14:00:00Z',
    updatedAt: '2026-12-28T14:00:00Z',
    ...overrides,
  };
}

describe('Date & 4-Week Programme Scheduling', () => {
  it('computes 20 Mon-Fri workouts from 2026-12-28 to 2027-01-24 with no weekends', () => {
    expect(computeProgrammeEndDate('2026-12-28', 4)).toBe('2027-01-24');
    const slots = getScheduledWorkoutDates('2026-12-28', 4);
    expect(slots).toHaveLength(20);
    for (const s of slots) {
      expect(isWeekendStr(s.date)).toBe(false);
      expect(getDayOfWeekFromStr(s.date)).toBeGreaterThanOrEqual(1);
      expect(getDayOfWeekFromStr(s.date)).toBeLessThanOrEqual(5);
    }
    expect(getProgrammeWeekNumber('2026-12-28', '2026-12-28', 4)).toBe(1);
    expect(getProgrammeWeekNumber('2027-01-04', '2026-12-28', 4)).toBe(2);
    expect(getProgrammeWeekNumber('2027-01-24', '2026-12-28', 4)).toBe(4);
  });

  it('recalculates dynamically when start date changes', () => {
    expect(computeProgrammeEndDate('2027-02-01', 4)).toBe('2027-02-28');
    const slots = getScheduledWorkoutDates('2027-02-01', 4);
    expect(slots).toHaveLength(20);
  });
});

describe('Week 1 Overrides & Workout Modes', () => {
  it('applies 2-set Week 1 override while preserving calf raises and timed carries', () => {
    const wed = SEED_TEMPLATES.find((t) => t.dayOfWeek === 3)!;
    const fri = SEED_TEMPLATES.find((t) => t.dayOfWeek === 5)!;
    const wk1 = SEED_PROGRAMME_WEEKS[0]!;
    const wk2 = SEED_PROGRAMME_WEEKS[1]!;

    const wedWk1 = buildWorkoutPlanForMode(wed, wk1, 'full');
    expect(wedWk1.exercises.find((e) => e.exerciseId === 'ex-inclined-leg-press')?.targetSets).toBe(2);
    expect(wedWk1.exercises.find((e) => e.exerciseId === 'ex-standing-db-calf-raise')?.targetSets).toBe(3);

    const friWk1 = buildWorkoutPlanForMode(fri, wk1, 'full');
    expect(friWk1.exercises.find((e) => e.exerciseId === 'ex-farmers-carry')?.targetSets).toBe(3);

    const wedWk2 = buildWorkoutPlanForMode(wed, wk2, 'full');
    expect(wedWk2.exercises.find((e) => e.exerciseId === 'ex-inclined-leg-press')?.targetSets).toBe(3);
  });

  it('builds express and minimum modes without mutating original template', () => {
    const mon = SEED_TEMPLATES[0]!;
    const express = buildWorkoutPlanForMode(mon, SEED_PROGRAMME_WEEKS[1], 'express');
    const minimum = buildWorkoutPlanForMode(mon, SEED_PROGRAMME_WEEKS[1], 'minimum');
    expect(express.exercises).toHaveLength(3);
    expect(minimum.exercises).toHaveLength(2);
    expect(mon.exercises).toHaveLength(6);
  });
});

describe('Double Progression Engine', () => {
  it('recommends increment only when all sets hit top reps with >= 2 RIR', () => {
    const res = evaluateDoubleProgression({
      previousSets: [
        makeSet({ setNumber: 1, weightKg: 10, reps: 12, rir: 2 }),
        makeSet({ setNumber: 2, weightKg: 10, reps: 12, rir: 2 }),
      ],
      targetRepsMin: 8,
      targetRepsMax: 12,
      weightMethod: 'dumbbell_per_hand',
      formConfidence: 'solid',
      settings: baseSettings,
    });
    expect(res.action).toBe('increase_weight');
    expect(res.recommendedWeightKg).toBe(12.5);
    expect(res.requiresConfirmation).toBe(true);
  });

  it('holds weight when form is poor or reps are mid-range', () => {
    const poorForm = evaluateDoubleProgression({
      previousSets: [makeSet({ weightKg: 10, reps: 12, rir: 3 })],
      targetRepsMin: 8,
      targetRepsMax: 12,
      weightMethod: 'dumbbell_per_hand',
      formConfidence: 'poor',
      settings: baseSettings,
    });
    expect(poorForm.action).toBe('hold_form');

    const midRange = evaluateDoubleProgression({
      previousSets: [makeSet({ weightKg: 10, reps: 9, rir: 2 })],
      targetRepsMin: 8,
      targetRepsMax: 12,
      weightMethod: 'dumbbell_per_hand',
      formConfidence: 'solid',
      settings: baseSettings,
    });
    expect(midRange.action).toBe('maintain_build_reps');
  });

  it('handles assisted exercises inversely (less assistance = progression)', () => {
    const res = evaluateDoubleProgression({
      previousSets: [
        makeSet({ weightKg: 35, reps: 12, rir: 2, weightMethod: 'assistance_weight' }),
      ],
      targetRepsMin: 8,
      targetRepsMax: 12,
      weightMethod: 'assistance_weight',
      formConfidence: 'solid',
      settings: baseSettings,
    });
    expect(res.action).toBe('increase_weight');
    expect(res.recommendedWeightKg).toBe(30);
  });
});

describe('Dexie Seeding, Backup & Restore, and Programme Validation', () => {
  it('seeds database, exports backup JSON, and safely merges without duplicates', async () => {
    const testDb = new VishalFitDB(`TestDB_${Date.now()}`);
    await seedDatabaseIfEmpty(testDb);
    expect(await testDb.userProfiles.count()).toBe(1);
    expect(await testDb.workoutTemplates.count()).toBe(5);
    expect(await testDb.exercises.count()).toBeGreaterThanOrEqual(18);

    const backup = await exportFullBackupJson(testDb);
    const summary = await importBackupJson(backup, 'merge', testDb);
    expect(summary.skippedDuplicates).toBeGreaterThan(0);
    await testDb.delete();
  });

  it('validates programme JSON schema', () => {
    const valid = ProgrammeImportSchema.safeParse({
      schemaVersion: 1,
      programme: {
        name: 'Month 02 — Progression',
        startDate: '2027-01-25',
        durationWeeks: 4,
        description: 'Next block',
      },
      weeks: [
        {
          weekNumber: 1,
          title: 'Week 1',
          workingSetOverride: null,
          targetRirLabel: '2-3 RIR',
          allowFailure: false,
          weeklyPostCardioTargetMin: 150,
          treadmillSpeedRangeKmh: [4, 5],
          treadmillInclineRangePct: [2, 5],
          guidanceNotes: 'Steady progress',
        },
      ],
      templates: [
        {
          dayOfWeek: 1,
          dayLabel: 'Monday',
          title: 'Push',
          focusMuscles: 'Chest',
          estimatedDurationMin: 60,
          warmupInstructions: '5 min cycling',
          exercises: [
            {
              exerciseId: 'ex-flat-db-press',
              order: 1,
              targetSets: 3,
              targetRepsMin: 8,
              targetRepsMax: 12,
              suggestedWeightKg: 12.5,
              weightMethod: 'dumbbell_per_hand',
            },
          ],
          cardio: {
            preWeightsCyclingMin: 5,
            postWeightsCyclingMin: 10,
            postWeightsTreadmillMin: 10,
          },
        },
      ],
    });
    expect(valid.success).toBe(true);
  });
});
