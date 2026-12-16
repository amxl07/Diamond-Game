// Flags warn and never block (F1). A field is scanned only if it is marked scan_for_flags (F2), and only for
// the flags its own `flags` list names: the shared verdict_word, money_figure and private_name, and the
// worksheet's custom:<key> flags. verdict_word never runs on a skip_verdict field (F3). A worksheet may also have
// hints: what its code shows beside a row or a field from several answers at once (Bonus 3). They warn like flags.
// A custom flag gets the text and, for the few that compare it with another answer (B6_D3V3's three numbers, B6L2's
// quick No), the worksheet's values.
//
//   scan(def, values, { privateNames }) -> [{ field, key, message, table?, row? }]
//
// The word lists are English. Text in another language is accepted and simply not matched (V12).
import { SHARED_FLAGS } from '../config/generated/flags.js';
import { CUSTOM } from './flags-custom/index.js';

const SHARED = Object.fromEntries(SHARED_FLAGS.map(f => [f.key, f]));
const VERDICT = new RegExp(SHARED.verdict_word.regex, SHARED.verdict_word.flags);
const MONEY = new RegExp(SHARED.money_figure.regex, SHARED.money_figure.flags);
const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// F8: the private names, split on commas, semicolons and new lines. Each full entry and each word of 3 or more
// letters is matched as a whole word, ignoring case. Entries shorter than 3 characters are ignored.
export function nameMatchers(...sources) {
  const tokens = new Set();
  for (const s of sources.flat()) {
    if (typeof s !== 'string') continue;
    for (const raw of s.split(/[,;\n]/)) {
      const entry = raw.trim();
      if (entry.length < 3) continue;
      tokens.add(entry);
      for (const w of entry.split(/\s+/)) if (w.length >= 3) tokens.add(w);
    }
  }
  return [...tokens].map(t => new RegExp(`(?<![\\p{L}\\p{N}_])${escape(t)}(?![\\p{L}\\p{N}_])`, 'iu'));
}

// Names the owner gave in this worksheet: private_staff_names and any names_source column (B1L2 name_private).
function namesIn(def, values) {
  const out = [values.private_staff_names];
  for (const f of def.fields) {
    if (f.names_source) out.push(values[f.name]);
    if (f.kind === 'row_table') for (const c of f.columns) if (c.names_source) for (const r of values[f.name] || []) out.push(r?.[c.name]);
  }
  return out;
}

export function scan(def, values, { privateNames = [], withHints = true } = {}) {
  const custom = CUSTOM[def.spec_id]?.flags || {}, hints = CUSTOM[def.spec_id]?.hints;
  const names = nameMatchers(privateNames, namesIn(def, values));
  const out = [];
  const test = (f, text, at) => {
    if (!f.scan_for_flags || typeof text !== 'string' || !text.trim()) return;
    for (const key of f.flags || []) {
      let message = '';
      if (key === 'verdict_word') { if (!f.skip_verdict && VERDICT.test(text)) message = SHARED.verdict_word.message; }
      else if (key === 'money_figure') { if (MONEY.test(text)) message = SHARED.money_figure.message; }
      else if (key === 'private_name') { if (names.some(re => re.test(text))) message = SHARED.private_name.message; }
      else if (key.startsWith('custom:')) {
        const fn = custom[key.slice(7)];
        if (!fn) throw new Error(`No custom flag ${key} for ${def.spec_id}`);
        message = fn(text, values);
      } else throw new Error('Unknown flag ' + key);
      if (message) out.push({ ...at, key, message });
    }
  };
  for (const f of def.fields) {
    if (f.kind === 'row_table') (values[f.name] || []).forEach((row, i) => { for (const c of f.columns) test(c, row?.[c.name], { field: c.name, table: f.name, row: i }); });
    else test(f, values[f.name], { field: f.name });
  }
  if (hints && withHints) out.push(...hints(values, def));
  return out;
}
