import { dayName, fmtHours, type DateKey } from '@/core/dates';
import type { AppModule } from '../types';
import { baseHours, monthSummary, weekBreakdown } from './calc';
import { WorkHoursCard } from './HomeCard';
import { rescheduleReminders } from './reminders';
import { entriesStore, settingsStore } from './store';

const r2 = (n: number) => Math.round(n * 100) / 100;

export const workHoursModule: AppModule = {
  id: 'work-hours',
  title: 'Heures de travail',
  icon: 'time-outline',
  status: 'ready',
  description: 'Saisie quotidienne, heures sup, salaire estimé',
  href: '/work-hours',
  Card: WorkHoursCard,
  init() {
    rescheduleReminders();
    entriesStore.subscribe(rescheduleReminders);
    settingsStore.subscribe(rescheduleReminders);
  },
  exportTables() {
    const entries = entriesStore.get();
    const s = settingsStore.get();
    const dates = Object.keys(entries).sort();
    const split = new Map<DateKey, ReturnType<typeof weekBreakdown>[number]>();
    for (const d of dates) if (!split.has(d)) weekBreakdown(entries, d, s).forEach((b) => split.set(b.date, b));
    const days = dates.map((d) => {
      const e = entries[d];
      const b = split.get(d)!;
      return {
        Date: d,
        Jour: dayName(d),
        'Non travaillé': e.off ? 'oui' : '',
        Début: e.mode === 'range' ? e.start ?? '' : '',
        Fin: e.mode === 'range' ? e.end ?? '' : '',
        'Pause (min)': e.breakMin || 0,
        'Heures de base': r2(baseHours(e)),
        'Heures sup déclarées': r2(e.extraHours || 0),
        'Total (h)': r2(b.total),
        'Total': fmtHours(b.total),
        'Normales (h)': r2(b.regular),
        [`Sup ${s.tier1Rate} % (h)`]: r2(b.ot1),
        [`Sup ${s.tier2Rate} % (h)`]: r2(b.ot2),
        Commentaire: e.comment,
      };
    });
    const months = [...new Set(dates.map((d) => d.slice(0, 7)))].map((m) => {
      const x = monthSummary(entries, m, s);
      return {
        Mois: m,
        'Jours travaillés': x.days,
        'Total (h)': r2(x.total),
        'Normales (h)': r2(x.regular),
        [`Sup ${s.tier1Rate} % (h)`]: r2(x.ot1),
        [`Sup ${s.tier2Rate} % (h)`]: r2(x.ot2),
        'Brut estimé (€)': r2(x.gross),
        'Net estimé (€)': r2(x.net),
      };
    });
    return [{ name: 'jours', rows: days }, { name: 'mois', rows: months }];
  },
};
