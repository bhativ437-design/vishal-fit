import type { DayOfWeek } from '../types/fitness';

export const KOLKATA_TZ = 'Asia/Kolkata';

/** Returns YYYY-MM-DD in Asia/Kolkata timezone. */
export function getKolkataTodayStr(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: KOLKATA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '12';
  const day = parts.find((p) => p.type === 'day')?.value ?? '28';
  return `${year}-${month}-${day}`;
}

/** Returns HH:mm in Asia/Kolkata timezone. */
export function getKolkataTimeStr(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: KOLKATA_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);
}

/** Returns greeting appropriate for Asia/Kolkata time of day. */
export function getKolkataGreeting(now: Date = new Date()): string {
  const hourStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: KOLKATA_TZ,
    hour: '2-digit',
    hour12: false,
  }).format(now);
  const hour = Number(hourStr);
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/** Parses YYYY-MM-DD into a UTC noon Date to avoid DST/offset shifts. */
export function parseDateStr(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1, 12, 0, 0));
}

export function formatDateStr(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr: string, days: number): string {
  const dt = parseDateStr(dateStr);
  dt.setUTCDate(dt.getUTCDate() + days);
  return formatDateStr(dt);
}

export function getDayOfWeekFromStr(dateStr: string): DayOfWeek {
  return parseDateStr(dateStr).getUTCDay() as DayOfWeek;
}

export function isWeekendStr(dateStr: string): boolean {
  const dow = getDayOfWeekFromStr(dateStr);
  return dow === 0 || dow === 6;
}

export function formatHumanDate(dateStr: string): string {
  const dt = parseDateStr(dateStr);
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export function diffDays(fromStr: string, toStr: string): number {
  const a = parseDateStr(fromStr).getTime();
  const b = parseDateStr(toStr).getTime();
  return Math.round((b - a) / 86_400_000);
}

export function computeProgrammeEndDate(startDate: string, durationWeeks: number): string {
  return addDays(startDate, durationWeeks * 7 - 1);
}

export function getProgrammeWeekNumber(
  dateStr: string,
  startDate: string,
  durationWeeks: number
): number | null {
  const delta = diffDays(startDate, dateStr);
  if (delta < 0) return null;
  const week = Math.floor(delta / 7) + 1;
  if (week > durationWeeks) return null;
  return week;
}

export function getScheduledWorkoutDates(
  startDate: string,
  durationWeeks: number
): Array<{ date: string; weekNumber: number; dayOfWeek: DayOfWeek }> {
  const totalDays = durationWeeks * 7;
  const results: Array<{ date: string; weekNumber: number; dayOfWeek: DayOfWeek }> = [];
  for (let i = 0; i < totalDays; i++) {
    const date = addDays(startDate, i);
    const dow = getDayOfWeekFromStr(date);
    if (dow >= 1 && dow <= 5) {
      results.push({
        date,
        weekNumber: Math.floor(i / 7) + 1,
        dayOfWeek: dow,
      });
    }
  }
  return results;
}
