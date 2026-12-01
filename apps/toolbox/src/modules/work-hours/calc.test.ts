import { describe, expect, it } from 'vitest';
import { baseHours, monthSummary, weekBreakdown, weekSummary } from './calc';
import { defaultSettings, type WorkDay } from './types';

const s = { ...defaultSettings, hourlyRate: 10 };
const day = (date: string, hours: number, extra = 0): WorkDay => ({
  date, mode: 'total', hours, breakMin: 0, extraHours: extra, comment: '', updatedAt: 0,
});
const map = (...d: WorkDay[]) => Object.fromEntries(d.map((x) => [x.date, x]));

describe('heures', () => {
  it('début / fin moins la pause, y compris de nuit', () => {
    expect(baseHours({ mode: 'range', hours: 0, start: '09:00', end: '17:30', breakMin: 30 })).toBe(8);
    expect(baseHours({ mode: 'range', hours: 0, start: '22:00', end: '06:00', breakMin: 0 })).toBe(8);
    expect(baseHours({ mode: 'range', hours: 0, start: 'x', end: '06:00', breakMin: 0 })).toBe(0);
  });

  it('35 h : pas d’heure sup', () => {
    const e = map(...['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'].map((d) => day(d, 7)));
    const w = weekSummary(e, '2026-12-02', s);
    expect(w).toMatchObject({ total: 35, regular: 35, ot1: 0, ot2: 0, gross: 350 });
    expect(w.net).toBeCloseTo(273);
  });

  it('au-delà de 35 h : 8 h à 25 % puis 50 %', () => {
    const e = map(...['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'].map((d) => day(d, 9)));
    // 45 h : 35 normales, 8 à 25 %, 2 à 50 %
    const w = weekSummary(e, '2026-11-30', s);
    expect(w).toMatchObject({ regular: 35, ot1: 8, ot2: 2 });
    expect(w.gross).toBeCloseTo(350 + 8 * 12.5 + 2 * 15);
    // les heures sup tombent sur les derniers jours de la semaine
    const rows = weekBreakdown(e, '2026-11-30', s);
    expect(rows[3]).toMatchObject({ regular: 8, ot1: 1 });
    expect(rows[4]).toMatchObject({ regular: 0, ot1: 7, ot2: 2 });
  });

  it('heures sup déclarées sans calcul auto', () => {
    const e = map(day('2026-12-01', 7, 2));
    expect(weekSummary(e, '2026-12-01', { ...s, autoOvertime: false })).toMatchObject({ regular: 7, ot1: 2, total: 9 });
  });

  it('le mois ne compte que ses propres jours, avec la répartition de leur semaine', () => {
    // semaine du 30 nov : 4 jours de 10 h en décembre + 10 h le lundi 30 novembre = 50 h
    const e = map(...['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'].map((d) => day(d, 10)));
    const dec = monthSummary(e, '2026-12', s);
    const nov = monthSummary(e, '2026-11', s);
    expect(nov).toMatchObject({ total: 10, regular: 10 });
    expect(dec).toMatchObject({ total: 40, regular: 25, ot1: 8, ot2: 7 });
  });
});
