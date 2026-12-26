export const DEMO_DATE = '2026-12-26';
const ms = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
export const daysFrom = (iso: string, from: string = DEMO_DATE) => Math.round((ms(iso) - ms(from)) / 86400000);
export const addDays = (iso: string, n: number) => new Date(ms(iso) + n * 86400000).toISOString().slice(0, 10);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
/** Parses "31 March 2027" or "31 Mar 2027". Returns null when it is not a date. */
export const parseDate = (s: string): string | null => {
  const m = s.match(/(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})/);
  if (!m) return null;
  const month = MONTHS.findIndex((x) => m[2].toLowerCase().startsWith(x.toLowerCase()));
  return month < 0 ? null : `${m[3]}-${String(month + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
};
