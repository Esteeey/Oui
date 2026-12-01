import { describe, expect, it, vi } from 'vitest';
vi.mock('@/core/notifications', () => ({ replaceScheduled: vi.fn() }));
vi.mock('./store', () => ({ entriesStore: {}, settingsStore: {} }));
import { planReminders } from './reminders';
import { defaultSettings } from './types';

describe('rappels', () => {
  it('rappel + relances les jours travaillés non saisis, rien les jours saisis', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 1, 8, 0)); // mardi 1er décembre, 8 h
    const now = new Date();
    const p = planReminders({ '2026-12-02': { date: '2026-12-02' } as any }, defaultSettings, now);
    const days = new Set(p.map((x) => x.id.split(':')[1]));
    expect(days.has('2026-12-01')).toBe(true);
    expect(days.has('2026-12-02')).toBe(false); // déjà saisi
    expect(days.has('2026-12-05')).toBe(false); // samedi
    const today = p.filter((x) => x.id.includes('2026-12-01'));
    expect(today.map((x) => x.at.getHours() * 60 + x.at.getMinutes())).toEqual([18 * 60 + 30, 19 * 60 + 30, 20 * 60 + 30]);
    expect(planReminders({}, { ...defaultSettings, reminderEnabled: false }, now)).toEqual([]);
    vi.useRealTimers();
  });
});
