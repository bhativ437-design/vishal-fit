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
  it('assigns revised weekly split: Mon=Pull, Tue=Legs, Wed=Push, Thu=Lower, Fri=Upper', () => {
    expect(SEED_TEMPLATES.find((t) => t.dayOfWeek === 1)?.title).toContain('Pull');
    expect(SEED_TEMPLATES.find((t) => t.dayOfWeek === 2)?.title).toContain('Legs');
    expect(SEED_TEMPLATES.find((t) => t.dayOfWeek === 3)?.title).toContain('Push');
    expect(SEED_TEMPLATES.find((t) => t.dayOfWeek === 4)?.title).toContain('Lower Body & Core');
    expect(SEED_TEMPLATES.find((t) => t.dayOfWeek === 5)?.title).toContain('Upper Body');
  });

  it('applies 2-set Week 1 override while preserving calf raises and timed carries', () => {
    const tueLegs = SEED_TEMPLATES.find((t) => t.dayOfWeek === 2)!;
    const thuLower = SEED_TEMPLATES.find((t) => t.dayOfWeek === 4)!;
    const wk1 = SEED_PROGRAMME_WEEKS[0]!;
    const wk2 = SEED_PROGRAMME_WEEKS[1]!;

    const legsWk1 = buildWorkoutPlanForMode(tueLegs, wk1, 'full');
    expect(legsWk1.exercises.find((e) => e.exerciseId === 'ex-inclined-leg-press')?.targetSets).toBe(2);
    expect(legsWk1.exercises.find((e) => e.exerciseId === 'ex-standing-db-calf-raise')?.targetSets).toBe(3);

    const lowerWk1 = buildWorkoutPlanForMode(thuLower, wk1, 'full');
    expect(lowerWk1.exercises.find((e) => e.exerciseId === 'ex-farmers-carry')?.targetSets).toBe(3);

    const legsWk2 = buildWorkoutPlanForMode(tueLegs, wk2, 'full');
    expect(legsWk2.exercises.find((e) => e.exerciseId === 'ex-inclined-leg-press')?.targetSets).toBe(3);
  });

  it('builds express and minimum modes without mutating original template', () => {
    const monPull = SEED_TEMPLATES.find((t) => t.dayOfWeek === 1)!;
    const express = buildWorkoutPlanForMode(monPull, SEED_PROGRAMME_WEEKS[1], 'express');
    const minimum = buildWorkoutPlanForMode(monPull, SEED_PROGRAMME_WEEKS[1], 'minimum');
    expect(express.exercises).toHaveLength(3);
    expect(minimum.exercises).toHaveLength(2);
    expect(monPull.exercises).toHaveLength(6);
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

  it('migrates v2 workoutTemplates to revised split without losing existing user data', async () => {
    const dbName = `MigTestDB_${Date.now()}`;
    const Dexie = (await import('dexie')).default;
    const legacy = new Dexie(dbName);
    legacy.version(2).stores({
      userProfiles: 'id, updatedAt',
      userSettings: 'id, activeProgrammeId',
      equipment: 'id, status, category',
      exercises: 'id, primaryMuscle, difficulty',
      exerciseAlternatives: 'id, exerciseId, alternativeExerciseId',
      programmes: 'id, status, startDate',
      programmeWeeks: 'id, programmeId, weekNumber',
      workoutTemplates: 'id, programmeId, dayOfWeek',
      workoutSessions: 'id, programmeId, templateId, scheduledDate, status, startedAt, [programmeId+scheduledDate]',
      exerciseSessions: 'id, workoutSessionId, exerciseId, order',
      setLogs: 'id, workoutSessionId, exerciseSessionId, exerciseId, completedAt',
      cardioLogs: 'id, workoutSessionId, modality, phase',
      bodyMeasurements: 'id, date',
      progressPhotos: 'id, date, pose',
      dailyHabits: 'id, order, active',
      habitLogs: 'id, date, habitId, [date+habitId]',
      dailyCheckIns: 'id, date',
      personalRecords: 'id, exerciseId, achievedDate, workoutSessionId',
      reminderSettings: 'id',
      programmeReports: 'id, programmeId, generatedAt',
      missedWorkoutLogs: 'id, programmeId, scheduledDate, templateId',
    });
    await legacy.open();
    await legacy.table('userProfiles').put({ id: 'profile-vishal', name: 'Vishal Bhati', onboardingCompleted: true });
    await legacy.table('workoutSessions').put({ id: 'ws-existing', programmeId: 'prog-month-01', templateId: 'tpl-mon-push', scheduledDate: '2026-12-28', status: 'completed', startedAt: '2026-12-28T14:00:00Z' });
    await legacy.table('workoutTemplates').bulkPut([
      { id: 'tpl-mon-push', programmeId: 'prog-month-01', dayOfWeek: 1, dayLabel: 'Monday', title: 'Push — Chest, Shoulders & Triceps', exercises: [] },
      { id: 'tpl-tue-pull', programmeId: 'prog-month-01', dayOfWeek: 2, dayLabel: 'Tuesday', title: 'Pull — Back, Biceps & Rear Shoulders', exercises: [] },
      { id: 'tpl-wed-legs', programmeId: 'prog-month-01', dayOfWeek: 3, dayLabel: 'Wednesday', title: 'Legs — Quads, Hamstrings, Glutes & Calves', exercises: [] },
      { id: 'tpl-thu-upper', programmeId: 'prog-month-01', dayOfWeek: 4, dayLabel: 'Thursday', title: 'Upper Body — Chest, Back, Shoulders & Arms', exercises: [] },
      { id: 'tpl-fri-lower', programmeId: 'prog-month-01', dayOfWeek: 5, dayLabel: 'Friday', title: 'Lower Body & Core', exercises: [{ exerciseId: 'ex-inclined-leg-press', weightNote: "Use Wednesday's comfortable weight" }] },
    ]);
    legacy.close();

    const upgraded = new VishalFitDB(dbName);
    await upgraded.open();

    expect((await upgraded.userProfiles.get('profile-vishal'))?.onboardingCompleted).toBe(true);
    expect((await upgraded.workoutSessions.get('ws-existing'))?.status).toBe('completed');

    const tpls = await upgraded.workoutTemplates.toArray();
    expect(tpls.find((t) => t.dayOfWeek === 1)?.id).toBe('tpl-tue-pull');
    expect(tpls.find((t) => t.dayOfWeek === 2)?.id).toBe('tpl-wed-legs');
    expect(tpls.find((t) => t.dayOfWeek === 3)?.id).toBe('tpl-mon-push');
    expect(tpls.find((t) => t.dayOfWeek === 4)?.id).toBe('tpl-fri-lower');
    expect(tpls.find((t) => t.dayOfWeek === 5)?.id).toBe('tpl-thu-upper');
    expect(tpls.find((t) => t.id === 'tpl-fri-lower')?.exercises[0]?.weightNote).toBe("Use Tuesday's comfortable weight");

    await upgraded.delete();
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

describe('VISHAL FIT 2.0 Engines (Replacement, Adaptation, Coach & ChatGPT)', () => {
  it('ranks movement-pattern replacements respecting equipment, preferences & conservative weight', async () => {
    const { SEED_EXERCISES, SEED_ALTERNATIVES } = await import('../data/exercises');
    const { SEED_EQUIPMENT } = await import('../data/seedData');
    const { rankReplacementCandidates } = await import('./replacementEngine');

    const flatDb = SEED_EXERCISES.find((e) => e.id === 'ex-flat-db-press')!;
    const res = rankReplacementCandidates({
      originalExercise: flatDb,
      reason: 'Prefer a machine',
      currentSessionExerciseIds: ['ex-flat-db-press'],
      allExercises: SEED_EXERCISES,
      equipmentList: SEED_EQUIPMENT,
      preferences: [
        {
          id: 'p1',
          exerciseId: 'ex-smith-flat-press',
          status: 'favourite',
          createdAt: '',
          updatedAt: '',
        },
      ],
      alternatives: SEED_ALTERNATIVES,
      historicalSets: [],
      originalTargetSets: 3,
      originalTargetRepsMin: 8,
      originalTargetRepsMax: 12,
    });

    expect(res.candidates.length).toBeGreaterThan(0);
    expect(res.candidates[0]!.exercise.id).toBe('ex-smith-flat-press');
    expect(res.candidates[0]!.conservativeStartWeightKg).toBe(0);
  });

  it('adapts workout for less time while preserving completed exercises', async () => {
    const { SEED_EXERCISES } = await import('../data/exercises');
    const { SEED_EQUIPMENT } = await import('../data/seedData');
    const { generateLiveAdaptation } = await import('./adaptationEngine');

    const sessions = [1, 2, 3, 4, 5].map((i) => ({
      id: `es-${i}`,
      workoutSessionId: 'ws-1',
      exerciseId: SEED_EXERCISES[i - 1]!.id,
      exerciseNameSnapshot: SEED_EXERCISES[i - 1]!.name,
      order: i,
      targetSets: 3,
      targetRepsMin: 8,
      targetRepsMax: 12,
      suggestedWeightKg: 10,
      weightMethod: 'dumbbell_per_hand' as const,
      skipped: false,
      createdAt: '',
      updatedAt: '',
    }));

    const prop = generateLiveAdaptation({
      goal: 'less_time',
      customMinutes: 30,
      currentExercises: sessions,
      completedSetLogs: [makeSet({ exerciseSessionId: 'es-1', completed: true })],
      allExercises: SEED_EXERCISES,
      equipmentList: SEED_EQUIPMENT,
      preferences: [],
    });

    const activeAfter = prop.proposedExercises.filter((e) => !e.skipped);
    expect(activeAfter).toHaveLength(3);
    expect(activeAfter[0]!.id).toBe('es-1');
  });

  it('handles Local Smart Coach intents and rejects malformed ChatGPT JSON imports', async () => {
    const { SEED_EXERCISES, SEED_ALTERNATIVES } = await import('../data/exercises');
    const { SEED_EQUIPMENT } = await import('../data/seedData');
    const { runLocalSmartCoach } = await import('./coachEngine');
    const { parseValidatedModificationJson } = await import('./chatgptWorkflow');

    const supported = runLocalSmartCoach('I have only 30 minutes', {
      todayTemplate: SEED_TEMPLATES[0],
      exercises: SEED_EXERCISES,
      equipment: SEED_EQUIPMENT,
      preferences: [],
      alternatives: SEED_ALTERNATIVES,
      sessions: [],
      setLogs: [],
      measurements: [],
      missedLogs: [],
      prs: [],
    });
    expect(supported.handoffRecommended).toBe(false);
    expect(supported.intent).toBe('shorter_workout');

    const unsupported = runLocalSmartCoach('Explain mitochondrial biogenesis in detail', {
      todayTemplate: SEED_TEMPLATES[0],
      exercises: SEED_EXERCISES,
      equipment: SEED_EQUIPMENT,
      preferences: [],
      alternatives: SEED_ALTERNATIVES,
      sessions: [],
      setLogs: [],
      measurements: [],
      missedLogs: [],
      prs: [],
    });
    expect(unsupported.handoffRecommended).toBe(true);

    const knownIds = new Set(SEED_EXERCISES.map((e) => e.id));
    const bad = parseValidatedModificationJson(
      JSON.stringify({
        schemaVersion: 1,
        actionType: 'replace_exercise',
        targetProgrammeId: 'prog-month-01',
        targetExerciseId: 'unknown-ex-999',
        proposedChanges: {},
        reason: 'test',
        effectiveDate: '2026-12-28',
        scope: 'today',
      }),
      knownIds
    );
    expect(bad.ok).toBe(false);
  });
});

describe('Personall Fitness Science, Warm-up, Plateau, Navigator & Metrics', () => {
  it('validates scientific evidence sources and claim mappings', async () => {
    const { EVIDENCE_SOURCES, SCIENTIFIC_CLAIMS } = await import('./science');
    expect(EVIDENCE_SOURCES.length).toBeGreaterThanOrEqual(5);
    const sourceIds = new Set(EVIDENCE_SOURCES.map((s) => s.id));
    for (const src of EVIDENCE_SOURCES) {
      expect(src.url).toMatch(/^https:\/\//);
      expect(src.reviewStatus).toBe('Source checked');
    }
    for (const claim of SCIENTIFIC_CLAIMS) {
      expect(claim.sourceIds.length).toBeGreaterThan(0);
      for (const sid of claim.sourceIds) {
        expect(sourceIds.has(sid)).toBe(true);
      }
    }
  });

  it('suggests conservative warm-up sets and detects plateaus only after >= 3 comparable sessions', async () => {
    const { suggestWarmupSets, detectPlateau } = await import('./plateauAndWarmup');
    const warm = suggestWarmupSets({
      workingWeightKg: 30,
      weightMethod: 'machine_stack',
      muscleAlreadyTrained: false,
      complexity: 1,
    });
    expect(warm.sets).toHaveLength(1);
    expect(warm.sets[0]!.weightKg).toBe(15);

    const alreadyWarm = suggestWarmupSets({
      workingWeightKg: 30,
      weightMethod: 'machine_stack',
      muscleAlreadyTrained: true,
      complexity: 1,
    });
    expect(alreadyWarm.sets).toHaveLength(0);

    const twoSessions = [
      makeSet({ id: 'p1', workoutSessionId: 'ws-1', exerciseId: 'ex-lat-pulldown', weightKg: 30, reps: 10, completedAt: '2026-12-28T14:00:00Z' }),
      makeSet({ id: 'p2', workoutSessionId: 'ws-2', exerciseId: 'ex-lat-pulldown', weightKg: 30, reps: 10, completedAt: '2027-01-04T14:00:00Z' }),
    ];
    expect(detectPlateau('ex-lat-pulldown', twoSessions).isPlateau).toBe(false);

    const threeFlat = [
      ...twoSessions,
      makeSet({ id: 'p3', workoutSessionId: 'ws-3', exerciseId: 'ex-lat-pulldown', weightKg: 30, reps: 10, completedAt: '2027-01-11T14:00:00Z' }),
    ];
    expect(detectPlateau('ex-lat-pulldown', threeFlat).isPlateau).toBe(true);
  });

  it('reorders free equipment first in Gym Navigator while preserving completed exercises', async () => {
    const { SEED_EXERCISES } = await import('../data/exercises');
    const { SEED_EQUIPMENT } = await import('../data/seedData');
    const { buildGymNavigatorPlan } = await import('./gymNavigator');

    const latEx = SEED_EXERCISES.find((e) => e.id === 'ex-lat-pulldown')!;
    const rowEx = SEED_EXERCISES.find((e) => e.id === 'ex-seated-cable-row')!;
    const curlEx = SEED_EXERCISES.find((e) => e.id === 'ex-db-biceps-curl')!;

    const plan = buildGymNavigatorPlan({
      occupiedEquipmentIds: ['eq-lat-pulldown'],
      currentExercises: [
        {
          id: 'es-done',
          workoutSessionId: 'ws-1',
          exerciseId: rowEx.id,
          exerciseNameSnapshot: rowEx.name,
          order: 1,
          targetSets: 3,
          targetRepsMin: 8,
          targetRepsMax: 12,
          suggestedWeightKg: 30,
          weightMethod: rowEx.weightMethod,
          skipped: false,
          createdAt: '2026-12-28T14:00:00Z',
          updatedAt: '2026-12-28T14:00:00Z',
        },
        {
          id: 'es-blocked',
          workoutSessionId: 'ws-1',
          exerciseId: latEx.id,
          exerciseNameSnapshot: latEx.name,
          order: 2,
          targetSets: 3,
          targetRepsMin: 8,
          targetRepsMax: 12,
          suggestedWeightKg: 30,
          weightMethod: latEx.weightMethod,
          skipped: false,
          createdAt: '2026-12-28T14:00:00Z',
          updatedAt: '2026-12-28T14:00:00Z',
        },
        {
          id: 'es-free',
          workoutSessionId: 'ws-1',
          exerciseId: curlEx.id,
          exerciseNameSnapshot: curlEx.name,
          order: 3,
          targetSets: 3,
          targetRepsMin: 8,
          targetRepsMax: 12,
          suggestedWeightKg: 5,
          weightMethod: curlEx.weightMethod,
          skipped: false,
          createdAt: '2026-12-28T14:00:00Z',
          updatedAt: '2026-12-28T14:00:00Z',
        },
      ],
      completedSetLogs: [makeSet({ exerciseSessionId: 'es-done', exerciseId: rowEx.id, completed: true })],
      allExercises: SEED_EXERCISES,
      equipmentList: SEED_EQUIPMENT,
      preferences: [],
    });

    expect(plan.proposedExercises[0]!.id).toBe('es-done');
    expect(plan.proposedExercises[1]!.id).toBe('es-free');
    expect(plan.reorderedCount).toBe(1);
  });

  it('computes attendance, waist-to-height ratio, rolling average, and integrity checks', async () => {
    const {
      calculateAttendancePct,
      calculateWaistToHeightRatio,
      calculateSevenDayRollingAverage,
      runDataIntegrityCheck,
    } = await import('./metrics');
    const { SEED_EXERCISES } = await import('../data/exercises');

    expect(calculateAttendancePct(16, 20)).toBe(80);
    expect(calculateWaistToHeightRatio(92, 184)).toBe(0.5);

    const rolling = calculateSevenDayRollingAverage([
      { id: 'm1', date: '2026-12-28', weightKg: 104, createdAt: '2026-12-28T08:00:00Z', updatedAt: '2026-12-28T08:00:00Z' },
      { id: 'm2', date: '2026-12-29', weightKg: 103, createdAt: '2026-12-29T08:00:00Z', updatedAt: '2026-12-29T08:00:00Z' },
    ]);
    expect(rolling[1]!.rollingAvgKg).toBe(103.5);

    const report = runDataIntegrityCheck({
      sessions: [],
      setLogs: [makeSet({ exerciseId: SEED_EXERCISES[0]!.id, weightKg: 20 })],
      exercises: SEED_EXERCISES,
    });
    expect(report.issues).toHaveLength(0);
  });

  it('initializes v5 Dexie schema cleanly and preserves seeded data', async () => {
    const db = new VishalFitDB();
    await db.delete();
    await db.open();
    await seedDatabaseIfEmpty(db);

    const settingsList = await db.userSettings.toArray();
    expect(settingsList.length).toBeGreaterThanOrEqual(1);
    expect(settingsList[0]?.theme).toBe('dark');
    expect(db.verno).toBe(7);
    await db.close();
  });
});

describe('Phase 1 — Authentication, Cross-User Isolation, Sync & Founder Migration', () => {
  it('enforces controlled registration modes, email verification, password reset, lockout & deletion', async () => {
    const {
      deleteUserAccount,
      loginAccount,
      registerAccount,
      requestPasswordReset,
      resetPasswordWithToken,
      setRegistrationMode,
      verifyEmailWithToken,
    } = await import('./authEngine');

    const db = new VishalFitDB();
    await db.delete();
    await db.open();

    // Default founder_only blocks non-founder registration
    setRegistrationMode('founder_only');
    const blocked = await registerAccount(
      {
        email: 'random@example.com',
        password: 'StrongPassword123',
        acceptedPrivacy: true,
        acceptedTerms: true,
      },
      db
    );
    expect(blocked.ok).toBe(false);

    // Invite-only allows valid invite code
    setRegistrationMode('invite_only');
    const reg = await registerAccount(
      {
        email: 'usera@example.com',
        password: 'StrongPassword123',
        inviteCode: 'PERSONALL-BETA',
        acceptedPrivacy: true,
        acceptedTerms: true,
      },
      db
    );
    expect(reg.ok).toBe(true);
    expect(reg.session?.user.emailVerified).toBe(false);

    // Verify email
    const vfy = await verifyEmailWithToken(
      reg.session!.user.id,
      reg.verificationTokenPreview!,
      db
    );
    expect(vfy.ok).toBe(true);
    expect(vfy.session?.user.emailVerified).toBe(true);

    // Duplicate registration returns enumeration-safe failure
    const dup = await registerAccount(
      {
        email: 'usera@example.com',
        password: 'StrongPassword123',
        inviteCode: 'PERSONALL-BETA',
        acceptedPrivacy: true,
        acceptedTerms: true,
      },
      db
    );
    expect(dup.ok).toBe(false);

    // Rate limiting after 5 failed attempts
    for (let i = 0; i < 5; i++) {
      const bad = await loginAccount({ email: 'usera@example.com', password: 'WrongPassword1' }, db);
      expect(bad.ok).toBe(false);
    }
    const locked = await loginAccount({ email: 'usera@example.com', password: 'StrongPassword123' }, db);
    expect(locked.ok).toBe(false);
    expect(locked.message).toContain('Too many failed attempts');

    // Password reset clears lockout and updates password
    const resetReq = await requestPasswordReset('usera@example.com', db);
    expect(resetReq.ok).toBe(true);
    const resetDone = await resetPasswordWithToken(
      'usera@example.com',
      resetReq.resetTokenPreview!,
      'NewStrongPass99',
      db
    );
    expect(resetDone.ok).toBe(true);

    const relogin = await loginAccount({ email: 'usera@example.com', password: 'NewStrongPass99' }, db);
    expect(relogin.ok).toBe(true);

    await deleteUserAccount(reg.session!.user.id, db);
    expect(await db.authAccounts.count()).toBe(0);
    await db.close();
  });

  it('enforces cross-user isolation and conflict-safe idempotent sync', async () => {
    const {
      assertRecordOwnership,
      enqueueSyncChange,
      flushSyncOutbox,
      resolveSyncConflict,
    } = await import('./syncEngine');

    expect(assertRecordOwnership('user-a', 'user-a', 'registered_user')).toBe(true);
    expect(assertRecordOwnership('user-a', 'user-b', 'registered_user')).toBe(false);
    expect(assertRecordOwnership('user-a', 'user-b', 'administrator')).toBe(false);

    const db = new VishalFitDB();
    await db.delete();
    await db.open();

    const first = await enqueueSyncChange(
      {
        userId: 'user-a',
        entityType: 'workout_session',
        entityId: 'ws-100',
        operation: 'upsert',
        payload: { id: 'ws-100', status: 'completed' },
        recordVersion: 1,
      },
      db
    );
    expect(first.queued).toBe(true);

    // Duplicate idempotencyKey skipped
    const dup = await enqueueSyncChange(
      {
        userId: 'user-a',
        entityType: 'workout_session',
        entityId: 'ws-100',
        operation: 'upsert',
        payload: { id: 'ws-100', status: 'completed' },
        recordVersion: 1,
      },
      db
    );
    expect(dup.duplicateSkipped).toBe(true);

    // Conflict detected without silent overwrite
    const flushRes = await flushSyncOutbox(
      'user-a',
      {
        async pushRecord() {
          return {
            ok: false,
            conflict: true,
            remoteVersion: 2,
            remotePayloadJson: JSON.stringify({ id: 'ws-100', status: 'remote' }),
          };
        },
      },
      db
    );
    expect(flushRes.conflicts).toBe(1);
    const conflicts = await db.syncConflicts.toArray();
    expect(conflicts).toHaveLength(1);

    await resolveSyncConflict(conflicts[0]!.id, 'keep_local', db);
    const outboxAfter = await db.syncOutbox.toArray();
    expect(outboxAfter[0]?.recordVersion).toBe(3);
    expect(outboxAfter[0]?.status).toBe('pending');
    await db.close();
  });

  it('executes founder migration with backup-first, duplicate skip, and rollback', async () => {
    const {
      executeFounderMigration,
      previewFounderMigration,
      rollbackFounderMigration,
    } = await import('./founderMigration');

    const db = new VishalFitDB();
    await db.delete();
    await db.open();
    await seedDatabaseIfEmpty(db);

    const preview = await previewFounderMigration(db);
    expect(preview.programmes).toBeGreaterThanOrEqual(1);

    await expect(executeFounderMigration('founder-1', false, db)).rejects.toThrow();

    const res = await executeFounderMigration('founder-1', true, db);
    expect(res.backupExported).toBe(true);
    expect(res.verifiedCount).toBe(res.queuedCount);

    const second = await executeFounderMigration('founder-1', true, db);
    expect(second.queuedCount).toBe(0);
    expect(second.duplicatesSkipped).toBe(res.verifiedCount);

    const rolledBack = await rollbackFounderMigration('founder-1', db);
    expect(rolledBack).toBe(res.verifiedCount);
    await db.close();
  });
});

describe('Phase 2 — Personalised Onboarding & Programme Recommender', () => {
  it('generates distinct conservative programmes for different goals, experience levels, and equipment without fabricating weights', async () => {
    const { generatePersonalisedProgramme } = await import('./programmeRecommender');
    const baseDraft = {
      currentStep: 6,
      primaryGoal: 'fat_loss' as const,
      secondaryGoals: ['consistency' as const],
      experienceLevel: 'complete_beginner' as const,
      ageRange: '25-30',
      environment: 'bodyweight' as const,
      availableEquipmentCategories: ['bodyweight' as const],
      preferredDays: [1, 3, 5] as Array<0 | 1 | 2 | 3 | 4 | 5 | 6>,
      preferredDurationMin: 30,
      preferredModalities: ['bodyweight' as const],
      cardioPreference: 'walking_only' as const,
      consistencyChallenge: 'Time',
      dietaryPreference: 'Vegetarian',
      limitations: ['none' as const],
      units: 'metric' as const,
      timezone: 'Asia/Kolkata',
      language: 'en-IN' as const,
      updatedAt: '2026-12-28T15:00:00Z',
    };

    const beginnerPlan = generatePersonalisedProgramme(baseDraft);
    expect(beginnerPlan.weeklySetsPerExercise).toBe(2);
    expect(beginnerPlan.templates).toHaveLength(3);
    for (const tpl of beginnerPlan.templates) {
      for (const ex of tpl.exercises) {
        expect(ex.suggestedWeightKg).toBeNull();
      }
    }

    const intermediateDbPlan = generatePersonalisedProgramme({
      ...baseDraft,
      primaryGoal: 'muscle_development',
      experienceLevel: 'intermediate',
      environment: 'dumbbells_only',
      availableEquipmentCategories: ['dumbbell'],
      preferredDays: [1, 2, 4, 5],
      preferredDurationMin: 60,
    });
    expect(intermediateDbPlan.weeklySetsPerExercise).toBe(3);
    expect(intermediateDbPlan.templates).toHaveLength(4);
    expect(intermediateDbPlan.programmeName).not.toBe(beginnerPlan.programmeName);
  });

  it('filters exercises for joint limitations, adds medical referral on concerning symptoms, and isolates new users from founder programme', async () => {
    const {
      generatePersonalisedProgramme,
      logActivationEvent,
      saveIsolatedUserProgramme,
    } = await import('./programmeRecommender');
    const { SEED_EXERCISES } = await import('../data/exercises');

    const cautiousPlan = generatePersonalisedProgramme({
      currentStep: 6,
      primaryGoal: 'general_fitness',
      secondaryGoals: [],
      experienceLevel: 'intermediate',
      ageRange: '30-35',
      environment: 'commercial_gym',
      availableEquipmentCategories: ['machine', 'dumbbell', 'cable'],
      preferredDays: [1, 3, 5],
      preferredDurationMin: 45,
      preferredModalities: ['machine'],
      cardioPreference: 'minimal',
      consistencyChallenge: 'Recovery',
      dietaryPreference: 'Mixed',
      limitations: ['knee_sensitivity', 'concerning_symptoms'],
      units: 'metric',
      timezone: 'Asia/Kolkata',
      language: 'en-IN',
      updatedAt: '2026-12-28T15:00:00Z',
    });

    expect(cautiousPlan.weeklySetsPerExercise).toBe(2);
    expect(cautiousPlan.safetyGuidance.some((s) => s.includes('physician'))).toBe(true);

    const exMap = new Map(SEED_EXERCISES.map((e) => [e.id, e]));
    for (const tpl of cautiousPlan.templates) {
      for (const item of tpl.exercises) {
        expect(exMap.get(item.exerciseId)?.movementPattern).not.toBe('knee_dominant');
      }
    }

    const db = new VishalFitDB();
    await db.delete();
    await db.open();
    await seedDatabaseIfEmpty(db);

    const newProgId = await saveIsolatedUserProgramme(
      { userId: 'newuser-99', plan: cautiousPlan },
      db
    );
    expect(newProgId).toContain('newuser-99');
    const settings = await db.userSettings.toCollection().first();
    expect(settings?.activeProgrammeId).toBe(newProgId);
    expect(settings?.activeProgrammeId).not.toBe('prog-month-01');

    await logActivationEvent('onboarding_completed', { goal: 'general_fitness' }, db);
    expect(await db.productMetricEvents.count()).toBe(1);
    await db.close();
  });
});

describe('Phase 4 — Adaptive Training Intelligence', () => {
  it('scores replacement candidates with experience, recovery, and remaining time context', async () => {
    const { SEED_EXERCISES, SEED_ALTERNATIVES } = await import('../data/exercises');
    const { SEED_EQUIPMENT } = await import('../data/seedData');
    const { rankReplacementCandidates } = await import('./replacementEngine');

    const orig = SEED_EXERCISES.find((e) => e.id === 'ex-lat-pulldown')!;
    const res = rankReplacementCandidates({
      originalExercise: orig,
      reason: 'Machine occupied',
      currentSessionExerciseIds: [orig.id],
      allExercises: SEED_EXERCISES,
      equipmentList: SEED_EQUIPMENT,
      preferences: [],
      alternatives: SEED_ALTERNATIVES,
      historicalSets: [],
      originalTargetSets: 3,
      originalTargetRepsMin: 8,
      originalTargetRepsMax: 12,
      experienceLevel: 'beginner',
      recoveryStatus: 'poor',
      remainingMinutes: 20,
    });

    expect(res.candidates.length).toBeGreaterThan(0);
    expect(
      res.candidates.some(
        (c) =>
          c.reasonForRecommendation.includes('beginner-friendly') ||
          c.reasonForRecommendation.includes('lower recovery') ||
          c.reasonForRecommendation.includes('remaining time')
      )
    ).toBe(true);
  });

  it('computes Gym Navigator revised duration, crowding sample uncertainty, conservative deload, and custom mode duration', async () => {
    const { SEED_EQUIPMENT } = await import('../data/seedData');
    const { analyzeCrowdingPatterns } = await import('./adaptationEngine');
    const { suggestConservativeDeload } = await import('./plateauAndWarmup');
    const { buildWorkoutPlanForMode } = await import('./workoutModes');

    const insights = analyzeCrowdingPatterns(
      [
        {
          id: 'c1',
          date: '2026-12-28',
          dayOfWeek: 1,
          arrivalTime: '19:30',
          crowdLevel: 5,
          occupiedEquipmentIds: ['eq-pec-deck'],
          waitMinutes: 8,
          replacedExerciseIds: [],
          createdAt: '2026-12-28T14:00:00Z',
          updatedAt: '2026-12-28T14:00:00Z',
        },
        {
          id: 'c2',
          date: '2026-12-29',
          dayOfWeek: 1,
          arrivalTime: '19:45',
          crowdLevel: 4,
          occupiedEquipmentIds: ['eq-pec-deck'],
          waitMinutes: 6,
          replacedExerciseIds: [],
          createdAt: '2026-12-29T14:00:00Z',
          updatedAt: '2026-12-29T14:00:00Z',
        },
        {
          id: 'c3',
          date: '2026-12-30',
          dayOfWeek: 3,
          arrivalTime: '20:00',
          crowdLevel: 3,
          occupiedEquipmentIds: [],
          waitMinutes: 5,
          replacedExerciseIds: [],
          createdAt: '2026-12-30T14:00:00Z',
          updatedAt: '2026-12-30T14:00:00Z',
        },
      ],
      SEED_EQUIPMENT
    );
    expect(insights.some((i) => i.includes('Sample size: 3'))).toBe(true);

    const deload = suggestConservativeDeload({
      recentReadiness: 2,
      recentSoreness: 4,
      sleepHours: 5.5,
      plateauCount: 1,
    });
    expect(deload.recommended).toBe(true);
    expect(deload.level).toBe('light_session');

    const custom = buildWorkoutPlanForMode(
      SEED_TEMPLATES[0]!,
      SEED_PROGRAMME_WEEKS[1],
      'full',
      { customMinutes: 25, historicalMinutesPerSet: 2.5 }
    );
    expect(custom.estimatedDurationMin).toBeLessThanOrEqual(30);
    expect(custom.exercises.length).toBeGreaterThanOrEqual(1);
  });
});

describe('Phase 5 — Local Coach Intents & Personall Fitness Passport', () => {
  it('handles adapt, cardio, weekly review, and next block intents locally', async () => {
    const { SEED_EXERCISES, SEED_ALTERNATIVES } = await import('../data/exercises');
    const { SEED_EQUIPMENT } = await import('../data/seedData');
    const { runLocalSmartCoach } = await import('./coachEngine');

    const ctx = {
      todayTemplate: SEED_TEMPLATES[0],
      exercises: SEED_EXERCISES,
      equipment: SEED_EQUIPMENT,
      preferences: [],
      alternatives: SEED_ALTERNATIVES,
      sessions: [],
      setLogs: [],
      measurements: [],
      missedLogs: [],
      prs: [],
    };

    expect(runLocalSmartCoach('Adapt today because I feel tired', ctx).intent).toBe('adapt_workout');
    expect(runLocalSmartCoach('Review my cardio plan', ctx).intent).toBe('cardio_review');
    expect(runLocalSmartCoach('Show my weekly review', ctx).intent).toBe('weekly_review');
    expect(runLocalSmartCoach('Generate my next block', ctx).intent).toBe('next_block');
  });

  it('builds Fitness Passport excluding sensitive identifiers by default', async () => {
    const { buildFitnessPassport, formatPassportAsText } = await import('./fitnessPassport');
    const db = new VishalFitDB();
    await db.delete();
    await db.open();
    await seedDatabaseIfEmpty(db);

    const passport = await buildFitnessPassport(['goals', 'profile', 'programme'], false, db);
    expect(passport.sensitiveFieldsExcludedByDefault).toBe(true);
    const prof = passport.sections.profile as Record<string, unknown>;
    expect(prof.name).toBeUndefined();

    const text = formatPassportAsText(passport);
    expect(text).toContain('PERSONALL FITNESS PASSPORT');
    expect(text).toContain('Sensitive fields excluded: Yes');
    await db.close();
  });
});

describe('Phase 6 — Indian Food Reference & Manual Health Import', () => {
  it('validates sourced Indian food reference entries distinguish raw vs prepared weights', async () => {
    const { INDIAN_FOOD_LIBRARY, FLEXIBLE_MEAL_IDEAS } = await import('../data/indianFoods');
    expect(INDIAN_FOOD_LIBRARY.length).toBeGreaterThanOrEqual(8);
    for (const food of INDIAN_FOOD_LIBRARY) {
      expect(food.source.length).toBeGreaterThan(3);
      expect(['raw_uncooked', 'prepared_ready']).toContain(food.weightState);
    }
    expect(FLEXIBLE_MEAL_IDEAS.some((m) => m.diet === 'vegetarian')).toBe(true);
    expect(FLEXIBLE_MEAL_IDEAS.some((m) => m.diet === 'vegan')).toBe(true);
  });

  it('imports manual Apple Health XML and CSV records locally into bodyMeasurements', async () => {
    const { importManualHealthData } = await import('./healthImport');
    const db = new VishalFitDB();
    await db.delete();
    await db.open();

    const xml = `<HealthData><Record type="HKQuantityTypeIdentifierBodyMass" startDate="2026-12-28 08:00:00 +0530" value="103.4"/><Record type="HKQuantityTypeIdentifierStepCount" startDate="2026-12-28 20:00:00 +0530" value="7200"/></HealthData>`;
    const xmlRes = await importManualHealthData(xml, db);
    expect(xmlRes.importedCount).toBe(1);
    const row = await db.bodyMeasurements.where('date').equals('2026-12-28').first();
    expect(row?.weightKg).toBe(103.4);
    expect(row?.steps).toBe(7200);

    const csvRes = await importManualHealthData('2026-12-29,103.1,8100', db);
    expect(csvRes.importedCount).toBe(1);
    await db.close();
  });
});

describe('Phase 7 — Shareable Cards, Programmes, Buddies, Referrals & Safety', () => {
  it('excludes sensitive measurements from share cards and strips weights from shared programmes', async () => {
    const { buildWorkoutShareCard, exportShareableProgrammeJson } = await import('./shareCards');
    const { SEED_PROGRAMME } = await import('../data/seedData');

    const card = buildWorkoutShareCard({
      exerciseNames: ['Lat Pulldown', 'Seated Cable Row'],
      prs: [],
      completedWorkoutsCount: 5,
      selection: {
        includeWorkoutCompleted: true,
        includeExercises: true,
        includePersonalRecords: false,
        includeDuration: false,
        includeMilestones: true,
        includeAttendance: true,
        explicitApproval: true,
      },
    });
    expect(card.excludedNotice).toContain('never included by default');
    expect(card.lines.join(' ')).not.toContain('104');

    const sharedJson = exportShareableProgrammeJson({
      programme: SEED_PROGRAMME,
      weeks: SEED_PROGRAMME_WEEKS,
      templates: SEED_TEMPLATES,
      experienceLevelLabel: 'Beginner',
    });
    const parsed = JSON.parse(sharedJson);
    expect(parsed.communityNotice).toContain('Not professionally verified');
    expect(parsed.templates[0].exercises[0].suggestedWeightKg).toBeNull();
  });

  it('enforces buddy consent, blocking, safety reporting, artifact revocation & duplicate/self-referral prevention', async () => {
    const {
      inviteBuddy,
      publishSharedArtifact,
      recordReferralAttribution,
      reportCommunityAbuse,
      revokeSharedArtifact,
      updateBuddyStatus,
    } = await import('./communityAndReferral');

    const db = new VishalFitDB();
    await db.delete();
    await db.open();

    const buddy = await inviteBuddy('user-1', 'friend-a', db);
    expect(buddy.shareLocationAndSchedule).toBe(false);
    await updateBuddyStatus(buddy.id, 'blocked', db);
    expect((await db.buddyConnections.get(buddy.id))?.status).toBe('blocked');

    await reportCommunityAbuse('user-1', 'spam-user', 'Spam invite', db);
    expect(await db.safetyReports.count()).toBe(1);

    const art = await publishSharedArtifact('user-1', 'workout_card', { ok: true }, true, db);
    expect(await revokeSharedArtifact(art.id, 'other-user', db)).toBe(false);
    expect(await revokeSharedArtifact(art.id, 'user-1', db)).toBe(true);
    expect((await db.sharedArtifacts.get(art.id))?.revoked).toBe(true);

    const selfRef = await recordReferralAttribution(
      { referrerUserId: 'user-1', referralCode: 'PF-USER1', invitedHandle: 'user-1', stage: 'invited' },
      db
    );
    expect(selfRef.ok).toBe(false);

    const okRef = await recordReferralAttribution(
      { referrerUserId: 'user-1', referralCode: 'PF-USER1', invitedHandle: 'friend@example.com', stage: 'invited' },
      db
    );
    expect(okRef.ok).toBe(true);

    const dupRef = await recordReferralAttribution(
      { referrerUserId: 'user-1', referralCode: 'PF-USER1', invitedHandle: 'friend@example.com', stage: 'invited' },
      db
    );
    expect(dupRef.ok).toBe(false);
    await db.close();
  });
});

describe('Phase 8 — Public Website, Educational Articles & Waitlist Attribution', () => {
  it('validates all 8 source-verified educational articles', async () => {
    const { EDUCATIONAL_ARTICLES } = await import('../data/educationalArticles');
    expect(EDUCATIONAL_ARTICLES).toHaveLength(8);
    for (const art of EDUCATIONAL_ARTICLES) {
      expect(art.sources.length).toBeGreaterThanOrEqual(1);
      expect(art.limitations.length).toBeGreaterThan(5);
    }
  });

  it('captures UTM/referral attribution and enforces waitlist consent & deletion', async () => {
    const {
      captureAttributionFromUrl,
      deleteWaitlistEntry,
      getWaitlistEntries,
      submitWaitlistEntry,
    } = await import('./waitlistAndAttribution');

    const attr = captureAttributionFromUrl(
      '?utm_source=reddit&utm_medium=organic&utm_campaign=beta&ref=PF-FOUNDER',
      'evidence'
    );
    expect(attr.utmSource).toBe('reddit');
    expect(attr.referralCode).toBe('PF-FOUNDER');
    expect(attr.landingVariant).toBe('evidence');

    const noConsent = submitWaitlistEntry({
      email: 'beta@example.com',
      goal: 'Strength',
      consentAccepted: false,
    });
    expect(noConsent.ok).toBe(false);

    const added = submitWaitlistEntry({
      email: 'beta@example.com',
      goal: 'Strength',
      consentAccepted: true,
    });
    expect(added.ok).toBe(true);
    expect(getWaitlistEntries().some((e) => e.email === 'beta@example.com')).toBe(true);

    const removed = deleteWaitlistEntry('beta@example.com');
    expect(removed).toBe(1);
  });
});

describe('Phase 9 — Privacy-Conscious Analytics & Retention Intelligence', () => {
  it('blocks private body measurements/photos in analytics and computes 7-day activation', async () => {
    const { computeAnalyticsSummary, trackSafeEvent } = await import('./analyticsEngine');
    const db = new VishalFitDB();
    await db.delete();
    await db.open();
    await seedDatabaseIfEmpty(db);

    const rejected = await trackSafeEvent(
      'set_logged',
      { weightKg: 104 } as unknown as Record<string, number>,
      db
    );
    expect(rejected.recorded).toBe(false);

    const ok = await trackSafeEvent('workout_completed', { mode: 'full' }, db);
    expect(ok.recorded).toBe(true);

    const summary = computeAnalyticsSummary({
      events: [
        {
          id: 'e1',
          eventName: 'registration_completed',
          date: '2026-12-28',
          createdAt: '2026-12-28T10:00:00Z',
          updatedAt: '2026-12-28T10:00:00Z',
        },
        {
          id: 'e2',
          eventName: 'workout_completed',
          date: '2026-12-30',
          createdAt: '2026-12-30T10:00:00Z',
          updatedAt: '2026-12-30T10:00:00Z',
        },
      ],
      feedback: [],
      syncOutbox: [],
      integrityIssuesCount: 0,
    });
    expect(summary.activatedWithin7Days).toBe(true);
    expect(summary.sampleSizeEvents).toBe(2);
    await db.close();
  });
});

describe('Phase 10 — Entitlements & Least-Privilege Admin Access', () => {
  it('enforces least-privilege role access and inactive trainer/billing gates', async () => {
    const { DEFAULT_FEATURE_FLAGS, isFeatureAccessible } = await import('./entitlements');
    const adminFlag = DEFAULT_FEATURE_FLAGS.find((f) => f.key === 'admin_panel')!;
    const trainerFlag = DEFAULT_FEATURE_FLAGS.find((f) => f.key === 'trainer_portal')!;
    const premiumFlag = DEFAULT_FEATURE_FLAGS.find((f) => f.key === 'adaptive_deload_and_plateau')!;

    expect(isFeatureAccessible(adminFlag, 'founder')).toBe(true);
    expect(isFeatureAccessible(adminFlag, 'administrator')).toBe(true);
    expect(isFeatureAccessible(adminFlag, 'registered_user')).toBe(false);
    expect(isFeatureAccessible(adminFlag, 'guest')).toBe(false);

    expect(isFeatureAccessible(trainerFlag, 'founder')).toBe(false);
    expect(isFeatureAccessible(premiumFlag, 'registered_user', false)).toBe(true);
    expect(isFeatureAccessible(premiumFlag, 'registered_user', true)).toBe(false);
  });
});

describe('Phase 11 — Security Hardening, Malicious Input Rejection & Disaster Recovery', () => {
  it('sanitizes XSS/javascript URLs and rejects malformed backup/health imports', async () => {
    const { sanitizeImportedText } = await import('./chatgptWorkflow');
    const { importManualHealthData } = await import('./healthImport');

    const cleaned = sanitizeImportedText('<script>alert(1)</script>javascript:evil() Bench');
    expect(cleaned).not.toContain('<script>');
    expect(cleaned.toLowerCase()).not.toContain('javascript:');

    const db = new VishalFitDB();
    await db.delete();
    await db.open();

    await expect(importBackupJson('{"bad": true}', 'merge', db)).rejects.toThrow();
    const xssXml = await importManualHealthData('<script>alert(1)</script>', db);
    expect(xssXml.importedCount).toBe(0);
    await db.close();
  });

  it('restores full backup cleanly after accidental database wipe', async () => {
    const db = new VishalFitDB();
    await db.delete();
    await db.open();
    await seedDatabaseIfEmpty(db);

    const backupJson = await exportFullBackupJson(db);
    await db.programmes.clear();
    await db.workoutTemplates.clear();
    expect(await db.programmes.count()).toBe(0);

    await importBackupJson(backupJson, 'replace', db);
    expect(await db.programmes.count()).toBeGreaterThanOrEqual(1);
    expect(await db.workoutTemplates.count()).toBe(5);
    await db.close();
  });
});
