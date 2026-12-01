/** « 7,5 », « 7.5 », « 7:30 », « 7h30 », « 7h » → heures décimales ; null si illisible. */
export function parseHours(input: string): number | null {
  const t = input.trim().toLowerCase().replace(/\s/g, '');
  if (!t) return 0;
  const hm = /^(\d{1,2})[h:](\d{0,2})$/.exec(t);
  if (hm) {
    const m = hm[2] ? Number(hm[2]) : 0;
    return m < 60 ? Number(hm[1]) + m / 60 : null;
  }
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 && n <= 24 ? n : null;
}
export const parseNum = (input: string): number | null => {
  const n = Number(input.trim().replace(',', '.'));
  return input.trim() !== '' && Number.isFinite(n) && n >= 0 ? n : null;
};
export const numText = (n: number) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100).replace('.', ','));
