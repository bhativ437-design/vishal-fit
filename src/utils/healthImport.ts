import { db, type VishalFitDB } from '../db/database';
import type { BodyMeasurement } from '../types/fitness';

export interface ParsedHealthImport {
  recordsParsed: number;
  importedCount: number;
}

/**
 * Parses manual Apple Health export.xml snippets or CSV (date,weightKg,steps)
 * locally in the browser—zero external uploads or paid APIs.
 */
export async function importManualHealthData(
  rawText: string,
  targetDb: VishalFitDB = db
): Promise<ParsedHealthImport> {
  const byDate = new Map<string, { weightKg?: number; steps?: number }>();
  const trimmed = rawText.trim();

  if (trimmed.startsWith('<')) {
    const weightRegex =
      /type="HKQuantityTypeIdentifierBodyMass"[^>]*startDate="(\d{4}-\d{2}-\d{2})[^"]*"[^>]*value="([\d.]+)"/g;
    let m: RegExpExecArray | null;
    while ((m = weightRegex.exec(trimmed)) !== null) {
      const date = m[1]!;
      const val = Number(m[2]);
      if (Number.isFinite(val) && val > 20 && val < 350) {
        byDate.set(date, { ...(byDate.get(date) ?? {}), weightKg: val });
      }
    }
    const stepRegex =
      /type="HKQuantityTypeIdentifierStepCount"[^>]*startDate="(\d{4}-\d{2}-\d{2})[^"]*"[^>]*value="([\d.]+)"/g;
    while ((m = stepRegex.exec(trimmed)) !== null) {
      const date = m[1]!;
      const val = Math.round(Number(m[2]));
      if (Number.isFinite(val) && val > 0) {
        const cur = byDate.get(date) ?? {};
        byDate.set(date, { ...cur, steps: (cur.steps ?? 0) + val });
      }
    }
  } else {
    for (const line of trimmed.split(/\r?\n/)) {
      const parts = line.split(',').map((p) => p.trim());
      if (!/^\d{4}-\d{2}-\d{2}$/.test(parts[0] ?? '')) continue;
      const date = parts[0]!;
      const w = parts[1] ? Number(parts[1]) : undefined;
      const st = parts[2] ? Number(parts[2]) : undefined;
      byDate.set(date, {
        weightKg: w && Number.isFinite(w) ? w : undefined,
        steps: st && Number.isFinite(st) ? Math.round(st) : undefined,
      });
    }
  }

  const now = new Date().toISOString();
  let importedCount = 0;

  for (const [date, vals] of byDate.entries()) {
    const existing = await targetDb.bodyMeasurements.where('date').equals(date).first();
    const record: BodyMeasurement = {
      id: existing?.id ?? `bm-imp-${date}`,
      date,
      weightKg: vals.weightKg ?? existing?.weightKg,
      steps: vals.steps ?? existing?.steps,
      waistCm: existing?.waistCm,
      notes: existing?.notes ?? 'Imported manually from Health export',
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await targetDb.bodyMeasurements.put(record);
    importedCount++;
  }

  return { recordsParsed: byDate.size, importedCount };
}

export async function shareTextViaNativeSheet(title: string, text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    await navigator.share({ title, text });
    return true;
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(text);
  }
  return false;
}
