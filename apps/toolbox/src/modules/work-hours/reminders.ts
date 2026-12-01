import { addDays, fromKey, isoDay, parseTime, todayKey, type DateKey } from '@/core/dates';
import { replaceScheduled, type Planned } from '@/core/notifications';
import { entriesStore, settingsStore } from './store';
import type { WorkDay, WorkSettings } from './types';

export const PREFIX = 'work-hours:';
const HORIZON_DAYS = 21;

/**
 * Rappels à venir : chaque jour travaillé sans saisie, à l'heure du rappel, puis les relances.
 * Dès que la journée est saisie, ses rappels restants disparaissent (reprogrammation à chaque modification).
 */
export function planReminders(entries: Record<DateKey, WorkDay>, s: WorkSettings, now = new Date()): Planned[] {
  if (!s.reminderEnabled) return [];
  const t = parseTime(s.reminderTime);
  if (t == null) return [];
  const out: Planned[] = [];
  const today = todayKey();
  for (let i = 0; i < HORIZON_DAYS; i++) {
    const date = addDays(today, i);
    if (!s.workDays.includes(isoDay(date)) || entries[date]) continue;
    for (let k = 0; k <= s.followUpCount; k++) {
      const at = fromKey(date);
      at.setMinutes(t + k * s.followUpEveryMin);
      if (at <= now || at.getDate() !== fromKey(date).getDate()) continue;
      out.push({
        id: `${PREFIX}${date}:${k}`,
        at,
        title: k === 0 ? 'Ta journée de travail' : 'Petit rappel',
        body: k === 0 ? "Combien d'heures as-tu travaillé aujourd'hui ?" : "Tu n'as pas encore saisi tes heures d'aujourd'hui.",
        url: `/work-hours/entry?date=${date}`,
      });
    }
  }
  return out;
}

let timer: ReturnType<typeof setTimeout> | undefined;
export function rescheduleReminders() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    replaceScheduled(PREFIX, planReminders(entriesStore.get(), settingsStore.get())).catch((e) =>
      console.warn('Rappels non programmés', e),
    );
  }, 300);
}
