import { PersistedStore } from '@/core/store';
import type { DateKey } from '@/core/dates';
import { defaultSettings, type WorkDay, type WorkSettings } from './types';

export const entriesStore = new PersistedStore<Record<DateKey, WorkDay>>('work-hours:entries', {}, (r) => r ?? {}, 'map');
export const settingsStore = new PersistedStore<WorkSettings>('work-hours:settings', defaultSettings, (raw) => ({
  ...defaultSettings,
  ...raw,
}));

export function saveDay(day: WorkDay) {
  entriesStore.set((all) => ({ ...all, [day.date]: { ...day, updatedAt: Date.now() } }));
}
export function deleteDay(date: DateKey) {
  entriesStore.set((all) => {
    const { [date]: _, ...rest } = all;
    return rest;
  });
}
