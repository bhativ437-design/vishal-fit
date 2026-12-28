import { db, type VishalFitDB } from '../db/database';
import {
  AnalyticsEventNameSchema,
  ProductEventInputSchema,
} from '../schemas/analyticsSchema';
import type { SyncOutboxItem } from '../types/auth';
import type { FounderFeedback, ProductMetricEvent } from '../types/fitness';
import { getKolkataTodayStr } from './date';

export type AnalyticsEventName = typeof AnalyticsEventNameSchema._output;

export async function trackSafeEvent(
  eventName: AnalyticsEventName,
  metadata?: Record<string, string | number | boolean>,
  targetDb: VishalFitDB = db
): Promise<{ recorded: boolean; reason?: string }> {
  const settings = await targetDb.userSettings.toCollection().first();
  if (settings && settings.analyticsOptIn === false) {
    return { recorded: false, reason: 'Analytics opted out' };
  }

  const date = getKolkataTodayStr();
  const parsed = ProductEventInputSchema.safeParse({ eventName, date, metadata });
  if (!parsed.success) {
    return { recorded: false, reason: parsed.error.issues[0]?.message };
  }

  const now = new Date().toISOString();
  await targetDb.productMetricEvents.put({
    id: `evt-${eventName}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    eventName: parsed.data.eventName,
    date: parsed.data.date,
    metadata: parsed.data.metadata,
    createdAt: now,
    updatedAt: now,
  });

  return { recorded: true };
}

export interface AnalyticsDashboardSummary {
  sampleSizeEvents: number;
  reportingPeriodLabel: string;
  countsByEvent: Record<string, number>;
  activatedWithin7Days: boolean;
  repeatWorkoutsCount: number;
  retentionNote: string;
  health: {
    appErrors: number;
    failedSyncs: number;
    failedImports: number;
    integrityIssues: number;
    openFeedback: number;
  };
}

export function computeAnalyticsSummary(params: {
  events: ProductMetricEvent[];
  feedback: FounderFeedback[];
  syncOutbox: SyncOutboxItem[];
  integrityIssuesCount: number;
}): AnalyticsDashboardSummary {
  const countsByEvent: Record<string, number> = {};
  for (const ev of params.events) {
    countsByEvent[ev.eventName] = (countsByEvent[ev.eventName] ?? 0) + 1;
  }

  const regEvent = params.events.find((e) => e.eventName === 'registration_completed');
  const firstWorkout = params.events.find((e) => e.eventName === 'workout_completed');
  let activatedWithin7Days = false;
  if (firstWorkout) {
    if (!regEvent) {
      activatedWithin7Days = true;
    } else {
      const diffDays =
        (Date.parse(firstWorkout.date) - Date.parse(regEvent.date)) / (1000 * 60 * 60 * 24);
      activatedWithin7Days = diffDays >= 0 && diffDays <= 7;
    }
  }

  const dates = params.events.map((e) => e.date).sort();
  const reportingPeriodLabel =
    dates.length > 0 ? `${dates[0]} to ${dates[dates.length - 1]}` : 'No events logged yet';

  const completedWorkouts = countsByEvent['workout_completed'] ?? 0;

  return {
    sampleSizeEvents: params.events.length,
    reportingPeriodLabel,
    countsByEvent,
    activatedWithin7Days,
    repeatWorkoutsCount: Math.max(0, completedWorkouts - 1),
    retentionNote:
      params.events.length < 10
        ? 'Sample size too small for cohort D1/D7/D30 percentages; showing exact local counts only.'
        : 'Local cohort telemetry active (single-user / controlled beta sample).',
    health: {
      appErrors: countsByEvent['app_error'] ?? 0,
      failedSyncs: params.syncOutbox.filter((i) => i.status === 'failed').length,
      failedImports: countsByEvent['import_failed'] ?? 0,
      integrityIssues: params.integrityIssuesCount,
      openFeedback: params.feedback.filter((f) => f.status === 'open').length,
    },
  };
}
