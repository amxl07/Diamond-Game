// Codes (L3): Pain Scan entries S{scan}-{nn}, contradictions C{n}, structural issues SI{n}, chain links CH{n},
// events O{order}-E{n}, runs R{n}, people P{n}; fires and why-rungs by number. Failure groups are G{n}.
// A code is given once, in the order rows are added, and never reused: a withdrawn or split row keeps its code
// and the next row takes the next number (HK-11).
import { refuse } from '@diamond/core/lib/util.js';

// The next code for a table: one more than the highest sequence number ever used in it.
export function nextCode(table, rows, instance) {
  const n = rows.reduce((m, r) => Math.max(m, r.seq || 0), 0) + 1;
  return { seq: n, code: table.code.make(n, instance) };
}

export const GROUP = /^G([1-9]\d*)$/;
export const groupNo = v => Number(GROUP.exec(String(v ?? '').trim().toUpperCase())?.[1] || 0);

// A pair joins a Failure Group that already exists, or starts the next one: G1, then G2, in order.
export function checkGroup(value, highest) {
  const g = String(value).trim().toUpperCase(), n = groupNo(g);
  if (!n) refuse('input', `L3 Failure groups are named G1, G2 and so on. “${value}” is not one.`);
  if (n > highest + 1) refuse('input', `L3 Failure groups are numbered in order: the next new group is G${highest + 1}.`);
  return g;
}
