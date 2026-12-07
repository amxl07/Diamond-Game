import * as util from '@diamond/core/lib/util.js';
export const { fmtRupees, parseRupees, fmtPct, fmtChange } = util;

const D = s => new Date(s.length === 10 ? s + 'T00:00:00Z' : s);
export const fmtDate = s => (s ? D(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: s.length === 10 ? 'UTC' : undefined }) : '');
export const fmtShort = s => (s ? D(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: s.length === 10 ? 'UTC' : undefined }) : '');
export const fmtDayMonth = s => (s ? D(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: s.length === 10 ? 'UTC' : undefined }) : ''); // "7 December"
// A date written out, with the year only when it is not this one: "7 September", "31 March 2025".
export const fmtSaid = s => (s ? fmtDayMonth(s) + (s.slice(0, 4) === String(new Date().getFullYear()) ? '' : ' ' + s.slice(0, 4)) : '');
// Raw dates inside a sentence the server wrote ("overdue since 2026-09-07"), written out.
export const sayDates = text => String(text).replace(/\b\d{4}-\d{2}-\d{2}\b/g, fmtSaid);
export const fmtWhen =s => (s ? new Date(s).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;
export const paiseToInput = p => (p == null ? '' : (p < 0 ? '-' : '') + Math.floor(Math.abs(p) / 100).toLocaleString('en-IN') + '.' + String(Math.abs(p) % 100).padStart(2, '0'));

// Status word → tone. gold: earned (seals, certified work). good: met or confirmed. bad: needs someone.
// wait: in someone's hands. gone: superseded.
export function tone(word) {
  const w = String(word || '');
  if (/^(Certified|Strong|Earned)$/.test(w) || /Seal$/.test(w)) return 'gold';
  if (/^(Meets standard|Baseline|Improved|Confirmed|Cleared|Completed|READY|Accepted|Witnessed)$/.test(w)) return 'good';
  if (/^(Not Yet|Not yet|Declined|Overdue|Late|Concern raised|Concern|Falsified|NOT_READY|Ended|Reset|Missed)/.test(w) || /overdue/i.test(w)) return 'bad';
  if (/^(Ready for review|Under review|Waiting|Running|Held|In progress|Witness pending)/.test(w)) return 'wait';
  if (/^(Superseded)$/.test(w)) return 'gone';
  return '';
}
export const readFile = file => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = () => rej(new Error('Could not read the file.')); r.readAsDataURL(file); });
export const b64ToBlob = (b64, type) => { const bin = atob(b64); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type }); };
