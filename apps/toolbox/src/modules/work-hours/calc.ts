import { addDays, monthDays, monthKey, parseTime, weekStart, type DateKey } from '@/core/dates';
import type { WorkDay, WorkSettings } from './types';

/** Heures de base d'une journée (hors heures sup déclarées). */
export function baseHours(d: Pick<WorkDay, 'mode' | 'hours' | 'start' | 'end' | 'breakMin' | 'off'>): number {
  if (d.off) return 0;
  if (d.mode === 'range') {
    const s = parseTime(d.start ?? ''), e = parseTime(d.end ?? '');
    if (s == null || e == null) return 0;
    let span = e - s;
    if (span < 0) span += 24 * 60; // poste de nuit qui passe minuit
    return Math.max(0, span - (d.breakMin || 0)) / 60;
  }
  return Math.max(0, d.hours || 0);
}
export const dayTotal = (d: WorkDay) => (d.off ? 0 : baseHours(d) + Math.max(0, d.extraHours || 0));

export interface DayBreakdown {
  date: DateKey;
  total: number;
  regular: number;
  ot1: number; // heures sup au 1er taux (25 %)
  ot2: number; // heures sup au 2e taux (50 %)
}

/**
 * Répartit les heures d'une semaine (lundi → dimanche) en normales / sup 25 % / sup 50 %.
 * - Les heures déclarées en « heures sup » sont toujours des heures sup.
 * - Si le calcul auto est actif, toute heure au-delà du seuil hebdo (35 h) devient aussi heure sup.
 * - Les `tier1Hours` premières heures sup de la semaine sont au 1er taux, les suivantes au 2e.
 */
export function weekBreakdown(entries: Record<DateKey, WorkDay>, anyDayInWeek: DateKey, s: WorkSettings): DayBreakdown[] {
  const mon = weekStart(anyDayInWeek);
  let cumulative = 0;
  let otSoFar = 0;
  const out: DayBreakdown[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(mon, i);
    const e = entries[date];
    if (!e || e.off) {
      out.push({ date, total: 0, regular: 0, ot1: 0, ot2: 0 });
      continue;
    }
    const base = baseHours(e);
    const extra = Math.max(0, e.extraHours || 0);
    let regular = base;
    let ot = extra;
    if (s.autoOvertime) {
      const room = Math.max(0, s.weeklyThreshold - cumulative);
      regular = Math.min(base, room);
      ot += base - regular;
    }
    cumulative += base + extra;
    const ot1 = Math.max(0, Math.min(ot, s.tier1Hours - otSoFar));
    const ot2 = ot - ot1;
    otSoFar += ot;
    out.push({ date, total: base + extra, regular, ot1, ot2 });
  }
  return out;
}

export interface Summary {
  days: number; // jours travaillés
  total: number;
  regular: number;
  ot1: number;
  ot2: number;
  gross: number;
  net: number;
}

export function pay(b: { regular: number; ot1: number; ot2: number }, s: WorkSettings) {
  const r = s.hourlyRate;
  const gross = b.regular * r + b.ot1 * r * (1 + s.tier1Rate / 100) + b.ot2 * r * (1 + s.tier2Rate / 100);
  return { gross, net: gross * (1 - s.chargesRate / 100) };
}

function summarize(rows: DayBreakdown[], s: WorkSettings): Summary {
  const sum = rows.reduce(
    (a, d) => ({
      days: a.days + (d.total > 0 ? 1 : 0),
      total: a.total + d.total,
      regular: a.regular + d.regular,
      ot1: a.ot1 + d.ot1,
      ot2: a.ot2 + d.ot2,
    }),
    { days: 0, total: 0, regular: 0, ot1: 0, ot2: 0 },
  );
  return { ...sum, ...pay(sum, s) };
}

export const weekSummary = (entries: Record<DateKey, WorkDay>, day: DateKey, s: WorkSettings) =>
  summarize(weekBreakdown(entries, day, s), s);

/** Mois : chaque jour garde la répartition calculée sur sa semaine (même si la semaine est à cheval sur deux mois). */
export function monthBreakdown(entries: Record<DateKey, WorkDay>, month: string, s: WorkSettings): DayBreakdown[] {
  const days = monthDays(month);
  const weeks = new Map<DateKey, DayBreakdown[]>();
  for (const d of days) {
    const w = weekStart(d);
    if (!weeks.has(w)) weeks.set(w, weekBreakdown(entries, w, s));
  }
  return [...weeks.values()].flat().filter((d) => monthKey(d.date) === month);
}
export const monthSummary = (entries: Record<DateKey, WorkDay>, month: string, s: WorkSettings) =>
  summarize(monthBreakdown(entries, month, s), s);
