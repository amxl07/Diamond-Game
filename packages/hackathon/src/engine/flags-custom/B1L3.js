// B1L3 Pain Scan Record. Ported from the worksheet's custom_logic_source; messages word for word.
import { dataRows, filled } from '../fields.js';

const POLISH = /\b(unclear|inefficien\w*|stakeholders?|concerned|lack of|miscommunication|escalat\w*)\b/i;

export const flags = {
  entry: t => {
    const m = [];
    if (/[.!?]\s+\S/.test(t) || /,\s+and\s/i.test(t) || /;/.test(t)) m.push('This may hold more than one statement. If so, split it into separate entries.');
    if (POLISH.test(t)) m.push('This reads like management language. Write their exact words.');
    return m.join(' ');
  },
};

// Say, feel and do must each have an entry. Shared with B1_D2V2, whose text column is "verbatim".
export function layerCoverage(v, def, text) {
  const rows = dataRows(def, v, 'entries');
  const seen = { Say: 0, Feel: 0, Do: 0 };
  for (const { row } of rows) if (filled(row.layer) && filled(row[text])) seen[row.layer.split(' ')[0]] = 1;
  const miss = Object.keys(seen).filter(k => !seen[k]).map(k => k.toLowerCase());
  return rows.length && miss.length
    ? [{ field: 'entries', message: 'Add at least one entry for each layer. Missing: ' + miss.join(', ') + '.', rule: 'Entries: cover say, feel and do' }]
    : [];
}

export const extra = (v, def) => ({ missing: layerCoverage(v, def, 'verbatim_text'), notes: [] });
