/** Dates manipulées en chaîne locale « AAAA-MM-JJ » : pas de décalage de fuseau. */
export type DateKey = string;

const pad = (n: number) => String(n).padStart(2, '0');

export function toKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function fromKey(k: DateKey): Date {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export const todayKey = () => toKey(new Date());

export function addDays(k: DateKey, n: number): DateKey {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return toKey(d);
}
/** Lundi de la semaine (ISO) contenant la date. */
export function weekStart(k: DateKey): DateKey {
  const d = fromKey(k);
  const dow = (d.getDay() + 6) % 7; // 0 = lundi
  return addDays(k, -dow);
}
/** Jour de semaine ISO : 1 = lundi … 7 = dimanche. */
export const isoDay = (k: DateKey) => ((fromKey(k).getDay() + 6) % 7) + 1;
export const monthKey = (k: DateKey) => k.slice(0, 7);

export function monthDays(month: string): DateKey[] {
  const [y, m] = month.split('-').map(Number);
  const n = new Date(y, m, 0).getDate();
  return Array.from({ length: n }, (_, i) => `${month}-${pad(i + 1)}`);
}
export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

/** « HH:MM » → minutes depuis minuit, ou null si invalide. */
export function parseTime(t: string): number | null {
  const m = /^(\d{1,2})[:hH](\d{2})$/.exec(t.trim());
  if (!m) return null;
  const h = Number(m[1]), min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}
export const formatTime = (min: number) => `${pad(Math.floor(min / 60) % 24)}:${pad(min % 60)}`;

/** Heures décimales → « 7 h 30 ». */
export function fmtHours(h: number): string {
  const total = Math.round(h * 60);
  const sign = total < 0 ? '-' : '';
  const a = Math.abs(total);
  const hh = Math.floor(a / 60), mm = a % 60;
  return mm ? `${sign}${hh} h ${pad(mm)}` : `${sign}${hh} h`;
}
export const fmtMoney = (v: number) =>
  v.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 });

const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const dayName = (k: DateKey) => DAYS[isoDay(k) - 1];
export const shortDayNames = DAYS.map((d) => d.slice(0, 3));
export function fmtDateLong(k: DateKey): string {
  const d = fromKey(k);
  const s = `${dayName(k)} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return s[0].toUpperCase() + s.slice(1);
}
export function fmtMonth(month: string): string {
  const [y, m] = month.split('-').map(Number);
  const s = `${MONTHS[m - 1]} ${y}`;
  return s[0].toUpperCase() + s.slice(1);
}
