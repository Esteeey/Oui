import type { DateKey } from '@/core/dates';

export interface WorkDay {
  date: DateKey;
  /** 'total' : nombre d'heures saisi ; 'range' : calculé depuis début / fin. */
  mode: 'total' | 'range';
  /** Heures travaillées (pauses déjà déduites) en mode 'total'. */
  hours: number;
  start?: string; // « HH:MM »
  end?: string;
  /** Pause non rémunérée, en minutes (déduite en mode 'range'). */
  breakMin: number;
  /** Heures supplémentaires déclarées à la main pour ce jour (en plus des heures ci-dessus). */
  extraHours: number;
  comment: string;
  /** Jour non travaillé (repos, congé, maladie…) : 0 h et pas de rappel. */
  off?: boolean;
  updatedAt: number;
}

export interface WorkSettings {
  hourlyRate: number; // € brut / h
  weeklyThreshold: number; // seuil de déclenchement des heures sup (35)
  autoOvertime: boolean; // calcul auto des heures sup au-delà du seuil
  tier1Hours: number; // nombre d'heures sup au premier taux par semaine (8)
  tier1Rate: number; // % (25)
  tier2Rate: number; // % (50)
  chargesRate: number; // % de charges salariales pour l'estimation du net (22)
  usualStart: string;
  usualEnd: string;
  usualBreakMin: number;
  workDays: number[]; // 1 = lundi … 7 = dimanche
  reminderEnabled: boolean;
  reminderTime: string;
  followUpCount: number; // nombre de relances
  followUpEveryMin: number; // intervalle entre relances
}

export const defaultSettings: WorkSettings = {
  hourlyRate: 12,
  weeklyThreshold: 35,
  autoOvertime: true,
  tier1Hours: 8,
  tier1Rate: 25,
  tier2Rate: 50,
  chargesRate: 22,
  usualStart: '09:00',
  usualEnd: '17:00',
  usualBreakMin: 60,
  workDays: [1, 2, 3, 4, 5],
  reminderEnabled: true,
  reminderTime: '18:30',
  followUpCount: 2,
  followUpEveryMin: 60,
};
