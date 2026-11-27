// Small, dependency-free helpers shared by the engine, the server and the web app.

export class Refusal extends Error {
  constructor(code, message, details) { super(message); this.code = code; this.details = details; }
}
export const refuse = (code, message, details) => { throw new Refusal(code, message, details); };

/* ---------- money and ratios ---------- */
// Money is always whole paise (Number.isSafeInteger). Ratios are hundredths of a percent, truncated toward zero.
export function ratioHundredths(numeratorPaise, revenuePaise) {
  if (!Number.isSafeInteger(numeratorPaise) || !Number.isSafeInteger(revenuePaise) || revenuePaise <= 0) return null;
  return Number((BigInt(numeratorPaise) * 10000n) / BigInt(revenuePaise)); // BigInt division truncates toward zero
}
export function fmtPct(h) {
  if (h == null) return '–';
  const a = Math.abs(h);
  return (h < 0 ? '-' : '') + Math.floor(a / 100) + '.' + String(a % 100).padStart(2, '0');
}
export const fmtChange = h => (h == null ? '–' : (h > 0 ? '+' : '') + fmtPct(h));
export function parseRupees(input) {
  const t = String(input ?? '').replace(/[₹,\s]/g, '').replace(/^rs\.?/i, '').replace(/−/g, '-');
  if (!/^-?\d+(\.\d{1,2})?$/.test(t)) return null;
  const neg = t.startsWith('-');
  const [i, d = ''] = t.replace('-', '').split('.');
  const v = Number(i) * 100 + Number(d.padEnd(2, '0'));
  if (!Number.isSafeInteger(v)) return null;
  return neg ? -v : v;
}
export function fmtRupees(p) {
  if (p == null) return '–';
  const a = Math.abs(p);
  return (p < 0 ? '−' : '') + '₹' + Math.floor(a / 100).toLocaleString('en-IN') + '.' + String(a % 100).padStart(2, '0');
}

/* ---------- dates (Asia/Kolkata calendar dates as YYYY-MM-DD) ---------- */
const IST = 330 * 60000;
export const istDate = ms => new Date(ms + IST).toISOString().slice(0, 10);
const parse = d => { const [y, m, dd] = d.split('-').map(Number); return Date.UTC(y, m - 1, dd); };
const out = ms => new Date(ms).toISOString().slice(0, 10);
export const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parse(s));
export const addDays = (d, n) => out(parse(d) + n * 86400000);
export const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 86400000); // b - a
export function addMonths(d, n) {
  const [y, m, dd] = d.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(dd, last));
  return out(t.getTime());
}
// "Gate earliest dates fall at the end of the stated programme month" (Change Log §8).
export const endOfProgrammeMonth = (start, month) => addDays(addMonths(start, month), -1);
export const programmeMonth = (start, today) => { let m = 1; while (m < 60 && endOfProgrammeMonth(start, m) < today) m++; return m; };
export const weekday = d => new Date(parse(d)).getUTCDay(); // 0 Sunday
export const mondayOf = d => addDays(d, -((weekday(d) + 6) % 7));
export const isWorkingDay = d => { const w = weekday(d); return w >= 1 && w <= 5; }; // Mon–Fri; public holidays not modelled
export function workingDaysBetween(a, b) { // inclusive
  if (!a || !b || b < a) return 0;
  let n = 0; for (let d = a; d <= b; d = addDays(d, 1)) if (isWorkingDay(d)) n++;
  return n;
}
// The date n working days before d (so a 10-working-day window ending on d starts at backWorkingDays(d, 9)).
export function backWorkingDays(d, n) { let c = d, k = 0; while (k < n) { c = addDays(c, -1); if (isWorkingDay(c)) k++; } return c; }

/* ---------- Indian financial year (April to March) ---------- */
export const fyOf = d => { const [y, m] = d.split('-').map(Number); const s = m >= 4 ? y : y - 1; return `${s}-${String((s + 1) % 100).padStart(2, '0')}`; };
export const fyStartYear = fy => parseInt(fy.slice(0, 4), 10);
export const nextFy = fy => { const s = fyStartYear(fy) + 1; return `${s}-${String((s + 1) % 100).padStart(2, '0')}`; };
export const prevFy = fy => { const s = fyStartYear(fy) - 1; return `${s}-${String((s + 1) % 100).padStart(2, '0')}`; };
export const lastCompletedFy = d => prevFy(fyOf(d));
export const fyEndDate = fy => `${fyStartYear(fy) + 1}-03-31`;
export const fyReadingDue = fy => `${fyStartYear(fy) + 1}-09-30`; // NPR reading due by the end of September
export const isFy = fy => /^\d{4}-\d{2}$/.test(fy || '') && (fyStartYear(fy) + 1) % 100 === parseInt(fy.slice(5), 10);

/* ---------- text checks ---------- */
export function bannedHits(text, words) {
  const t = String(text || '').toLowerCase();
  return words.filter(w => new RegExp('(^|[^a-z])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(s|d|ed|ing|ment|ments)?($|[^a-z])', 'i').test(t));
}
export const hasNumber = t => /\d/.test(String(t || ''));

/* ---------- ids and randomness ---------- */
export function randomCode(len = 8, alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789') {
  const rnd = new Uint32Array(len);
  globalThis.crypto.getRandomValues(rnd);
  let s = ''; for (let i = 0; i < len; i++) s += alphabet[rnd[i] % alphabet.length];
  return s;
}
export function seededPick(seed, arr, n) { // deterministic pick for spot-checks
  let h = 2166136261; for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const a = arr.slice(); const outArr = [];
  while (a.length && outArr.length < n) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; outArr.push(a.splice(h % a.length, 1)[0]); }
  return outArr;
}
export const clone = o => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
