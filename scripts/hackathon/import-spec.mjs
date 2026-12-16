// Reads the client's JSON files in spec/hackathon/source (his rules, field dictionary and coach records for Missions
// 5 to 9 among them), the derived Bonus 3 to 6 worksheet specs and the missions' crosswalks in spec/hackathon/derived, and
// the approved Mission 5 draft's rules in spec/hackathon/drafts/M5, and writes the Hackathon's generated config to
// packages/hackathon/src/config/generated.
// Deterministic: the same sources always give the same files.
//
//   npm run hk:import
//
// build() returns the files without writing them, so a test can check the generated folder is current.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const SOURCE_DIR = ROOT + 'spec/hackathon/source/';
const DERIVED_DIR = ROOT + 'spec/hackathon/derived/';
export const OUT_DIR = ROOT + 'packages/hackathon/src/config/generated/';
const FILES = {
  worksheet: 'freedom_sequence_worksheet_spec.json',
  crosswalk: 'mission_worksheet_crosswalk_M1-M4.json',
  newRecords: 'new_record_specs_M1E_scorecard.json',
  coach: 'coach_confirmation_records_M1-M4.json',
  rules: 'app_rules_M1-M4.json',
  rulesM5M9: 'app_rules_M5-M9.json', // his rules for Missions 5 to 9 (HK-58): they rank above the Mission 5 draft's
  dictionary: 'mission_records_field_dictionary_M5-M9.json', // his records and fields for Missions 5 to 9 (HK-57, HK-71)
  coachM5M9: 'coach_confirmation_records_M5-M9.json', // his coach records for Missions 5 to 9 (HK-62)
};
// Each mission's crosswalk: his fields to the worksheet fields, words for fields no worksheet holds, and the app's own
// fields beside his (HK-71, HK-75; Missions 6 to 9 one per session, 10-method-missions-6-9.md). Not the client's files.
// Mission 5's is a flat map; Mission 6's on is in the shape of his Missions 1 to 4 crosswalk.
const CROSSWALKS = { M5: 'M5/crosswalk_M5.json', M6: 'M6/crosswalk_M6.json', M7: 'M7/crosswalk_M7.json', M8: 'M8/crosswalk_M8.json', M9: 'M9/crosswalk_M9.json' };
// percent: a figure his dictionary keeps private as money (V14) that is a percentage, so not rupees (Mission 7).
function crosswalkOf(x) { // { fields: {key: target}, labels, words (that win over the worksheet's), private, percent, app_fields }
  if (!x.records) return { fields: x.fields, labels: x.labels, words: {}, private: {}, percent: {}, app_fields: x.app_fields };
  const out = { fields: {}, labels: {}, words: {}, private: {}, percent: {}, app_fields: x.app_fields || [] };
  for (const r of x.records) for (const f of r.fields) {
    const key = `${r.record}.${f.mission_field}`;
    if (f.worksheet_targets[0]) out.fields[key] = f.worksheet_targets[0];
    if (f.label) out.words[key] = f.label;
    if (f.private) out.private[key] = true;
    if (f.percent || f.not_rupees) out.percent[key] = true; // private, but not rupees (a percentage, or M9-D's starting values)
  }
  return out;
}
// Not the client's files: read from his worksheets until he sends his own spec (spec/hackathon/derived/README.md).
// Their worksheets carry derived: true. They join WORKSHEETS by spec_id, so B3_D2V4 (exported as D2V4) stays
// apart from the flagship D2V4, and B4_D3V1, B5_D3V2 and B6_D3V3 from the flagship D3V1 to D3V3 (HK-61).
const DERIVED = { bonus3: 'bonus3_worksheet_spec.derived.json', bonus46: 'bonus4_6_worksheet_spec.derived.json' };
// Mission 5's approved draft of 5 December 2026 (spec/hackathon/drafts/M5/README.md). Since HK-71 only its rules are
// read, for DR1 to DR4; his field dictionary and coach records replace its crosswalk and coach record, which stay in
// the folder as history.
const DRAFTS_DIR = ROOT + 'spec/hackathon/drafts/M5/';
const DRAFTS = { rulesM5: 'app_rules_M5.draft.json' };
const APPROVED_DRAFT = '2026-12-05';

// HK-58: each draft rule, mapped to the client's rule with the same meaning (app_rules_M5-M9.json, or one of his
// Missions 1 to 4 rules), or kept as DR1, DR2 and on where his rules have no counterpart. The table, with the reasons,
// is at the end of docs/hackathon/MISSION-5-READINESS.md. A draft rule with his counterpart is not imported; a DR rule
// keeps the draft's text.
export const DRAFT_IDS = {
  P15: 'P18', P16: 'P17', P17: 'DR1', P18: 'P15',
  L18: 'L18', L19: 'L21', L20: 'L22', L21: 'L22', L22: 'L22', L23: 'L24', L24: 'DR2', L25: 'DR3',
  A8: 'L24', A9: 'A11', A10: 'A11', A11: 'A10', A12: 'A10', A13: 'S12', A14: 'DR4',
  S10: 'S10', S11: 'P17', F12: 'F12', F13: 'V14', F14: 'F14', V14: 'V17', U5: 'U6',
};

// Git may check the files out with CRLF on Windows; hash and compare them with LF so every machine agrees.
export const lf = s => s.replace(/\r\n/g, '\n');

// The app's data type comes from the Mission (the crosswalk's mission_type); the worksheet only supplies
// display details. 'auto' marks a value the app fills in.
function missionType(t) {
  const auto = /\bauto\b/.test(t), base = t.replace(/\bauto\b/, '').trim();
  const out = { auto, data_type: null, choices: null, min: null, max: null };
  const pf = base.match(/^pass \/ (fix|flag)/);
  if (pf) { out.data_type = 'enum'; out.choices = ['pass', pf[1]]; }
  else if (base.startsWith('integer')) {
    out.data_type = 'integer';
    const r = base.match(/(\d+)-(\d+)/); if (r) { out.min = +r[1]; out.max = +r[2]; }
  }
  else if (base.startsWith('text')) out.data_type = 'string';
  else if (base.startsWith('multi-enum')) out.data_type = 'multi_enum';
  else if (base.startsWith('enum')) out.data_type = 'enum';
  else if (base.startsWith('link')) out.data_type = 'link';
  else if (['boolean', 'date', 'datetime', 'list'].includes(base)) out.data_type = base;
  else throw new Error('Unknown mission_type ' + t);
  return out;
}

const KIND = { string: 'short_text', integer: 'number', boolean: 'checkbox', enum: 'select', multi_enum: 'multi_select',
  date: 'date', datetime: 'datetime', link: 'link', list: 'link_list' };
const FITS = { string: ['short_text', 'long_text'], integer: ['number'], boolean: ['checkbox'], enum: ['select'], list: ['link_list'] };
function kindFor(dataType, srcKind) {
  if (FITS[dataType]?.includes(srcKind)) return srcKind;
  if (dataType === 'boolean' && srcKind === 'select') return 'yes_no'; // the worksheet's Yes/No choice (G15)
  return KIND[dataType];
}

// DEF-3 (A6): a date picker everywhere; 'not proven' only where the Mission allows it. M6-D joins when Mission 6 arrives.
const NOT_PROVEN = ['M3-C.real_date'];

// Records specified in Deliverable 3 or 4 take their field details from there, not from a worksheet.
const DIRECT = { 'M1-E': 'D3', 'M3-G': 'D3', 'M1-F': 'D4', 'M2-G': 'D4', 'M3-H': 'D4', 'M4-H': 'D4' };

/* ---------------- Missions 5 to 9: his field dictionary and coach records ---------------- */
// HK-69: what his answers of 12 December took out of the Hackathon (the sealed figure, HK-59; Checkpoints 2 and 3,
// HK-65), dropped here and never edited in his files. The import report lists each.
export const HK69 = {
  decision: 'HK-69',
  records: ['M6-B'],                                  // the sealed expected figure
  fields: ['M7-F.unsealed_timestamp'],
  typed: ['M7-F.expected_npr'],                       // typed by the owner from paper, not calculated
  checks: ['M6-J.expected_figure_sealed', 'M6-J.scorecard_confirmed', 'M9-N.scorecard_confirmed'],
  coachRules: ['K12', 'K14'],
  reviews: /^SCORECARD/,                              // the scorecard entries in the coach records' review lists
  notes: {                                            // sentences about Checkpoints 2 and 3 or score limits
    'M5-I': ['Checkpoint 2 is at the end of Mission 6.'],
    'M6-J': ['P4 note: no P4 score above 2 is possible yet.'],
    'M8-H': ['No scorecard is taken in Mission 8. Checkpoint 3 is at the end of Mission 9.', 'P5 note: a 5 is not possible in this programme window.'],
  },
};
// Where his fields sit: a row table by record (by part where a record has several), or the record itself. A record of
// one is all on the record. Missions 6 to 9 are provisional until each mission's session (HK-57).
const TABLE_OF = {
  'M5-A': 'decisions', 'M5-B': 'step_owners', 'M5-C': 'seat_cards', 'M5-D': 'holders', 'M5-F': 'override_log', 'M5-G': 'observed_decisions',
  'M6-A': 'candidates', 'M6-D': 'points', 'M6-F': 'hidden_costs', 'M6-G': 'energy_audit', 'M6-H': 'commercial_decisions',
  'M7-A': { row: 'instances' }, 'M7-B': 'distortions', 'M7-C': 'leaks', 'M7-D': 'patterns', 'M7-G': 'stack_review',
  'M8-A': 'activities', 'M8-B': 'loops', 'M8-C': 'presentations', 'M8-E': 'deviation_log', 'M8-G': { touchpoint: 'touchpoints', overload: 'seat_loads' },
  'M9-D': { number_row: 'numbers' }, 'M9-G': 'progress_log', 'M9-H': 'strain_log', 'M9-I': 'reviews',
};
const ON_RECORD = ['M5-B.workflow_version_ref', 'M5-C.version_no', 'M7-G.all_pass', 'M8-B.version_no']; // a row record's field that belongs to the record
const tableOf = (record, f) => {
  const t = TABLE_OF[record];
  if (!t || ON_RECORD.includes(`${record}.${f.name}`)) return null;
  return typeof t === 'string' ? t : t[f.part] ?? null;
};
// His required_when phrases as conditions on the field they name, by the phrase or by record.field where the same
// words mean different fields. A condition reads the row a column is on, or the record. Phrases left pending here
// (the report lists them) need their mission's own logic and wait for its session.
const yes = field => ({ field, is: 'yes' }), no = field => ({ field, is: 'no' });
export const WHEN_M59 = {
  'If selected': yes('selected'),
  'If selected and high_stakes': { all: [yes('selected'), yes('high_stakes')] },
  'If escalated': yes('escalated'),
  'If adjusted': { field: 'card_status', starts: 'Adjusted' },
  'M5-E.announced_date': yes('announced_out_loud'),
  'M5-F.told_date': yes('told_seat_holder'),
  'M6-A.stabilised_basis': yes('stabilised'),
  'If cut': no('kept'),
  'If proven': yes('date_proven'),
  'If alert': yes('fatigue_alert'),
  'If excluded': no('included'),
  'If included': yes('included'),
  'set level': { always: true },
  'If version above 1': { field: 'version_no', gt: 1 },
  'M8-C.presented_date': yes('presented'),
  'If involved': yes('owner_involved'),
  'If operational': { field: 'work_class', in: ['Operational'] },
  'If partly or yes': { field: 'q4_emotional_push', in: ['Partly', 'Yes'] },
  'If not yet': { field: 'decision', in: ['Not yet'] },
  'If locked': { never: true }, // the lock writes it (as M2-F)
  'If triggered': yes('rollback_triggered'),
  'If interim': { field: 'outcome', starts: 'Interim' },
  'M6-A.stabilised_evidence_note': { field: 'stabilised_basis', in: ['Other evidence'] },
  'One of two': { never: true }, // M6-F hours or rupees: at least one, checked as a pair (complete.js)
  // Mission 7 (HK-77). The link to a Mission 6 instance is the app's; fewer than five instances is checked on the set.
  'If traced': { never: true },
  'If under 5': { never: true }, // M7-A set_size_reason: complete.js counts the set's rows
  'If it differs from frequency': { differs: ['threat_rank', 'frequency_rank'] },
  'If any fail': { any: [no('complete'), no('dated'), no('consistent_with_others')] },
  // Mission 8 (HK-70, HK-78). The version a team's changes made is optional; within the agreed time is always worked
  // out; the six parts are asked of a step-in outside the condition or a late correction (F14); the quiet check of a
  // quiet loop (S13).
  'If changed': { never: true },
  'auto or Y': { never: true },
  'If involved or late': { any: [{ all: [yes('owner_involved'), { field: 'owner_reason', notIn: ['Condition met'] }] }, no('within_agreed_time')] },
  'If quiet': { filled: 'quiet_loop_loops' },
};
// His auto fields the owner answers instead (HK-77): a hidden cost is not tied to an instance of the set, so the app
// cannot tell how far the hidden costs reach; the owner answers, as in B4L5.
const TYPED = { 'M7-E.hidden_cost_coverage': 'HK-77' };
const DKIND = { string: 'short_text', integer: 'number', decimal: 'number', boolean: 'yes_no', enum: 'select', multi_enum: 'multi_select',
  date: 'date', datetime: 'datetime', list: 'link_list', ordered_list: 'link_list' };
const TICKS = ['M5-E.five_points_covered', 'M6-C.real_instance', 'M6-H.judged_note_check', 'M7-F.no_judgement', 'M9-M.contact_consent']; // a statement to tick, as the worksheets' declarations
function dictKind(record, f, src) {
  if (f.data_type === 'boolean') return src ? (src.kind === 'checkbox' ? 'checkbox' : 'yes_no') : TICKS.includes(`${record}.${f.name}`) ? 'checkbox' : 'yes_no';
  if (f.data_type === 'string' && ['short_text', 'long_text'].includes(src?.kind)) return src.kind;
  return DKIND[f.data_type] || (() => { throw new Error(`No kind for ${record}.${f.name} (${f.data_type})`); })();
}
// The sentences HK-69 drops from a coach record's notes.
const dropSentences = (list, drop = []) => list.map(n => drop.reduce((t, d) => t.replace(d, ''), n).trim()).filter(Boolean);

export function build() {
  const raw = {}, src = {};
  for (const [k, f] of Object.entries(FILES)) { raw[k] = lf(readFileSync(SOURCE_DIR + f, 'utf8')); src[k] = JSON.parse(raw[k]); }
  for (const [k, f] of Object.entries(DERIVED)) { raw[k] = lf(readFileSync(DERIVED_DIR + f, 'utf8')); src[k] = JSON.parse(raw[k]); }
  for (const [k, f] of Object.entries(DRAFTS)) { raw[k] = lf(readFileSync(DRAFTS_DIR + f, 'utf8')); src[k] = JSON.parse(raw[k]); }
  for (const [m, f] of Object.entries(CROSSWALKS)) { raw['crosswalk' + m] = lf(readFileSync(DERIVED_DIR + f, 'utf8')); src['crosswalk' + m] = crosswalkOf(JSON.parse(raw['crosswalk' + m])); }
  const draft = x => ({ ...x, approvedDraft: APPROVED_DRAFT });
  const { worksheet: W, newRecords: D3 } = src;
  const X = { records: src.crosswalk.records };
  const D4 = src.coach;
  // His rules for Missions 5 to 9, then the draft rules his have no counterpart for, as DR1 and on (HK-58).
  const kept = src.rulesM5.rules.filter(r => DRAFT_IDS[r.id].startsWith('DR')).map(r => ({ ...draft(r), id: DRAFT_IDS[r.id], draftId: r.id }));
  const D5 = { ...src.rules, rules: [...src.rules.rules, ...src.rulesM5M9.rules, ...kept] };
  const M59 = src.rulesM5M9;
  const all = [...W.worksheets, ...Object.keys(DERIVED).flatMap(k => src[k].worksheets.map(w => ({ ...w, derived: true })))];
  const worksheets = Object.fromEntries(all.map(w => [w.spec_id, w]));
  if (Object.keys(worksheets).length !== all.length) throw new Error('Two worksheets share a spec_id');
  const missing = [], unlabelled = [];

  // 'B1L1:fires.fire_no' -> the row-table column; 'B1L2:exclusions' -> the field.
  const target = t => {
    const [id, path] = t.split(':'), [name, col] = path.split('.');
    const f = worksheets[id]?.fields.find(x => x.name === name);
    if (!f || !col) return f ? { field: f, table: null } : null;
    const c = (f.columns || []).find(x => x.name === col);
    return c ? { field: c, table: name } : null;
  };

  const scanPlan = D3.records.find(r => r.record === 'M1-E');
  const scorecard = D3.records.find(r => r.record === 'SCORECARD');
  const direct = (record, name) => {
    if (DIRECT[record] === 'D4') {
      const fields = D4.records.find(r => r.record === record).fields;
      if (name === 'four_question_test_q1_to_q4') return fields.filter(f => /^four_question_test_q\d$/.test(f.name));
      return fields.filter(f => f.name === name);
    }
    if (record === 'M1-E') return scanPlan.fields.filter(f => f.mission_field === name);
    if (record === 'M3-G') return [...scorecard.header_fields, ...scorecard.row_fields].filter(f => f.mission_fields?.M3G === name);
    return [];
  };

  const records = X.records.map(r => {
    const from = DIRECT[r.record] || 'worksheet', fields = [];
    for (const xf of r.fields) {
      if (xf.status === 'DROPPED') continue; // removed by a client decision (DEC-3)
      const mt = missionType(xf.mission_type);
      const targets = xf.worksheet_targets || [];
      for (const t of targets) if (!target(t)) missing.push(`${r.record}.${xf.mission_field} -> ${t}`);
      let sources = from === 'worksheet' ? [] : direct(r.record, xf.mission_field);
      if (from !== 'worksheet' && !sources.length && !targets.length) missing.push(`${r.record}.${xf.mission_field} -> no Deliverable ${from.slice(1)} field`);
      let table = null;
      // An APP_DERIVED field's targets are its inputs, not the field itself, so they give no display details.
      if (!sources.length && targets.length && xf.status !== 'APP_DERIVED') {
        const hit = target(targets[0]);
        if (hit) { sources = [hit.field]; table = hit.table; }
      }
      if (xf.table_proposed) table = xf.table_proposed; // a draft field kept in another row table (M5-Q2)
      if (!sources.length) sources = [null];
      for (const s of sources) {
        const name = s && sources.length > 1 ? s.name : xf.mission_field;
        // Deliverables 3 and 4 were written for the app, so their own type and kind stand.
        const own = s && from !== 'worksheet';
        const dataType = own ? s.data_type : mt.data_type, kind = own ? s.kind : kindFor(dataType, s?.kind);
        let choices = s?.choices || mt.choices;
        if (choices) choices = choices.filter(c => c !== 'Other step'); // DEC-1: six stages only
        if (dataType === 'multi_enum') choices = choices.filter(c => c !== 'More than one of these'); // DEC-5: stakes is multi-select
        if (!['select', 'multi_select', 'yes_no'].includes(kind)) choices = null; // a number keeps its range, not the worksheet's 1 to 10 list
        const req = xf.mission_required;
        // required: always needed. required_when: needed only under the stated condition.
        const when = s?.required_when ?? (/^(Y|N|-|auto|system)$/.test(req) ? null : req);
        const f = {
          name,
          label: s?.label ?? xf.label_proposed ?? null,
          kind,
          data_type: dataType,
          required: !when && (own ? !!s.required : req === 'Y'),
          required_when: when,
          choices: choices || null,
          choices_from: s?.choices_from ?? null,
          min: s?.min ?? mt.min,
          max: s?.max ?? mt.max,
          read_only: mt.auto || req === 'auto' || req === 'system' || !!s?.read_only,
          private: !!(s?.private || s?.names_source),
          scan_for_flags: !!s?.scan_for_flags,
          skip_verdict: !!s?.skip_verdict,
          flags: s?.flags || [],
          rule_text: s?.rule_text ?? null,
          role: s?.role ?? null,
          status: xf.status,
          decision_ref: xf.decision_ref || null,
          table,
          targets,
          not_proven: NOT_PROVEN.includes(`${r.record}.${name}`),
          hidden: xf.status === 'DIAMOND_ONLY', // Diamond only: stored empty and never shown in Silver (V6)
          note: xf.note || null,
        };
        if (!f.label && !f.hidden) unlabelled.push(`${r.record}.${f.name}`);
        fields.push(f);
      }
    }
    return { record: r.record, mission: r.mission, title: r.title, cardinality: r.cardinality, worksheets: r.worksheets, source: from, note: r.note || null,
      ...(r.approvedDraft ? { approvedDraft: r.approvedDraft } : {}), fields };
  });

  // His field dictionary (Missions 5 to 9), with each built mission's crosswalk for words, rule text and flags (HK-71).
  const XL = Object.keys(CROSSWALKS).map(m => src['crosswalk' + m]).reduce((a, x) => ({ fields: { ...a.fields, ...x.fields }, labels: { ...a.labels, ...x.labels },
    words: { ...a.words, ...x.words }, private: { ...a.private, ...x.private }, percent: { ...a.percent, ...x.percent }, app_fields: [...a.app_fields, ...x.app_fields] }));
  const hk69 = [], pending = [];
  for (const r of src.dictionary.records) {
    if (HK69.records.includes(r.record)) { hk69.push(`record ${r.record} ${r.title}`); continue; }
    const fields = [];
    for (const df of r.fields) {
      const key = `${r.record}.${df.name}`;
      if (df.status === 'dropped') continue; // his own drops (DEC-3 extended: no signature fields)
      if (HK69.fields.includes(key)) { hk69.push(`field ${key}`); continue; }
      const t = XL.fields[key] || null, hit = t ? target(t) : null;
      if (t && !hit) missing.push(`${key} -> ${t}`);
      const s = hit?.field || null, typed = HK69.typed.includes(key) || key in TYPED;
      if (HK69.typed.includes(key)) hk69.push(`field ${key} typed by the owner, not calculated`);
      const when = df.required_when ? WHEN_M59[key] ?? WHEN_M59[df.required_when] ?? null : null;
      if (df.required_when && !when) pending.push(`${key}: "${df.required_when}"`);
      const kind = dictKind(r.record, df, s), auto = df.auto && !typed;
      const range = /(\d+) to (\d+)/.exec(df.mission_type || '');
      const f = {
        name: df.name,
        label: XL.words[key] ?? s?.label ?? XL.labels[key] ?? null,
        kind,
        data_type: df.data_type,
        required: (!!df.required || typed) && !auto && !df.required_when, // a typed one is asked for, as its worksheet does
        required_when: df.required_when || null,
        when,
        choices: kind === 'yes_no' ? ['Yes', 'No'] : df.choices || (['select', 'multi_select'].includes(kind) ? s?.choices?.filter(c => c !== 'Other step') || null : null),
        choices_from: null,
        min: s?.min ?? (range ? +range[1] : null),
        max: s?.max ?? (range ? +range[2] : null),
        read_only: auto,
        private: !!(df.private_money || df.private_names || s?.private || XL.private[key]),
        money: !!df.private_money && !XL.percent[key], // V14: rupees, kept as whole paise
        ...(XL.percent[key] ? { percent: true } : {}),
        names_source: !!df.private_names,
        scan_for_flags: !!s?.scan_for_flags,
        skip_verdict: !!s?.skip_verdict,
        flags: s?.flags || [],
        flag_rule: df.flag_rule || null, // his flag words (F12), for each mission's session
        rule_text: (XL.words[key] ? df.rule_text || s?.rule_text : s?.rule_text || df.rule_text) || null, // his, where the worksheet's words do not fit
        role: null,
        status: 'DICTIONARY',
        decision_ref: null,
        table: tableOf(r.record, df),
        targets: t ? [t] : [],
        not_proven: false,
        hidden: false,
        note: null,
        ...(df.mission_file_name ? { alias: df.mission_file_name } : {}),
      };
      if (!f.label) unlabelled.push(key);
      fields.push(f);
    }
    for (const a of XL.app_fields.filter(a => a.record === r.record)) // the app's own fields beside his (HK-75, HK-76)
      fields.push({ name: a.name, label: a.label, kind: a.kind, data_type: a.data_type, required: false, required_when: null, when: null, choices: null,
        choices_from: null, min: a.kind === 'number' && a.read_only === false ? 0 : null, max: null, read_only: a.read_only !== false, private: !!a.private, money: false, names_source: false, scan_for_flags: false, skip_verdict: false,
        flags: [], flag_rule: null, rule_text: a.reason, role: null, status: 'APP', decision_ref: a.rule, table: a.table === 'row' ? TABLE_OF[r.record] : a.table || null, // a table of the app's own (M9-J results)
        targets: [], not_proven: false, hidden: false, note: null });
    const worksheets = [...new Set(fields.flatMap(f => f.targets.map(t => t.split(':')[0])))];
    records.push({ record: r.record, mission: r.mission, title: r.title, cardinality: r.cardinality, worksheets, source: 'dictionary', note: r.note || null, fields });
  }
  // His coach records (Missions 5 to 9), less what HK-69 takes out; K15: an inactive check is kept but never shown.
  const coachM59 = src.coachM5M9.records.map(c => {
    const drop = ch => HK69.checks.includes(`${c.record}.${ch.name}`);
    for (const ch of c.checks.filter(drop)) hk69.push(`coach check ${c.record}.${ch.name}`);
    for (const v of c.reviews.filter(x => HK69.reviews.test(x))) hk69.push(`review entry "${v}" in ${c.record}`);
    for (const n of HK69.notes[c.record] || []) hk69.push(`note "${n}" in ${c.record}`);
    const checks = c.checks.filter(ch => !drop(ch)), names = new Set(c.checks.filter(drop).map(ch => ch.name));
    return { ...c, reviews: c.reviews.filter(x => !HK69.reviews.test(x)), checks, notes: dropSentences(c.notes, HK69.notes[c.record]),
      fields: c.fields.filter(f => !names.has(f.name)), active_checks: checks.filter(ch => ch.active !== false).length };
  });
  for (const c of coachM59) records.push({ record: c.record, mission: c.mission, title: c.title, cardinality: c.cardinality, worksheets: [], source: 'coach', note: null,
    fields: c.fields.map(f => ({ name: f.name, label: f.label, kind: f.kind, data_type: f.data_type, required: !!f.required, required_when: f.required_when || null, when: null,
      choices: f.choices || null, choices_from: null, min: f.min ?? null, max: f.max ?? null, read_only: !!f.read_only || !!f.auto_fill, private: false, money: false, names_source: false,
      scan_for_flags: !!f.scan_for_flags, skip_verdict: false, flags: f.flags || [], flag_rule: null, rule_text: f.rule_text || null, role: f.role || null,
      status: 'COACH', decision_ref: null, table: null, targets: [], not_proven: false, hidden: false, note: null, ...(f.active === false ? { active: false } : {}) })) });
  for (const k of HK69.coachRules) hk69.push(`coach rule ${k}`);
  const coachRecords = [...D4.records, ...coachM59];
  const coachRules = [...D4.rules, ...src.coachM5M9.rules.filter(x => /^K\d+$/.test(x.id) && !HK69.coachRules.includes(x.id))];
  // Every evidence field of every kept check resolves to an imported field (the scorecard aside, HK-55).
  const fieldSet = new Set(records.flatMap(r => r.fields.map(f => `${r.record}.${f.name}`)));
  for (const c of coachRecords) for (const ch of c.checks) for (const e of ch.evidence || [])
    if (!e.startsWith('SCORECARD.') && !fieldSet.has(e)) missing.push(`${c.record}.${ch.name} evidence -> ${e}`);

  const customFlags = {};
  for (const w of all) if (w.custom_flags.length) customFlags[w.spec_id] = w.custom_flags.map(({ key, categories, messages, attached_to }) => ({ key, categories, messages, attached_to }));
  customFlags['M1-E'] = scanPlan.custom_flags.map(f => ({ key: f.key, categories: [f.category], messages: [f.message], attached_to: ['person_ref'] }));
  const logic = {};
  for (const w of all) if (w.custom_logic_source) logic[w.spec_id] = w.custom_logic_source;

  const calcs = all.flatMap(w => w.calculations.map(({ spec_id, id, inputs, outputs, formula, trigger, guards, stale_check, note }) =>
    ({ spec_id, id, inputs, outputs, formula, trigger, guards, stale_check, note })));

  const rules = D5.rules.map(({ id, area, mission, rule, enforcement, status, source, decision_ref, approvedDraft, draftId }) =>
    ({ id, area, mission, rule, enforcement, status, source, decision_ref: decision_ref || null, ...(approvedDraft ? { approvedDraft, draftId } : {}) }));
  if (new Set(rules.map(r => r.id)).size !== rules.length) throw new Error('Two rules share an ID');

  const sheets = Object.fromEntries(all.map(({ custom_logic_source, ...w }) => [w.spec_id, w]));
  const meta = { spec_version: W.spec_version, generated_at: W.generated_at, scope: W.scope, terms: W.terms, behaviour: W.behaviour, privacy: W.privacy, open_issues: W.open_issues };

  const crosswalks = Object.fromEntries(Object.entries(CROSSWALKS).map(([m, f]) => ['crosswalk' + m, f]));
  const hashes = Object.fromEntries(Object.entries({ ...FILES, ...DERIVED, ...DRAFTS, ...crosswalks }).map(([k, f]) => [f, createHash('sha256').update(raw[k]).digest('hex')]));

  const js = (what, exports) => `// Generated by scripts/hackathon/import-spec.mjs from spec/hackathon/source (${what}). Do not edit: run npm run hk:import.\n` +
    Object.entries(exports).map(([k, v]) => `\nexport const ${k} = ${JSON.stringify(v, null, 2)};\n`).join('');

  const files = {
    'records.js': js('crosswalk, worksheets, Deliverables 3 and 4, and his field dictionary and coach records for Missions 5 to 9', { RECORDS: records }),
    'worksheets.js': js('Deliverable 1 and spec/hackathon/derived (Bonus 3 to 6); custom_logic_source is in flags.js', { WORKSHEET_SPEC: meta, WORKSHEETS: sheets }),
    'flags.js': js('Deliverables 1 and 3, and spec/hackathon/derived (Bonus 3 to 6)', { SHARED_FLAGS: W.shared_flags, CUSTOM_FLAGS: customFlags, CUSTOM_LOGIC_SOURCE: logic }),
    'calcs.js': js('Deliverable 1 and spec/hackathon/derived (Bonus 3 to 6); metadata only, the functions are in engine/calcs.js', { CALCS: calcs }),
    'rules.js': js('Deliverable 5, the client\'s rules for Missions 5 to 9 and the approved Mission 5 draft\'s DR rules', { RULES: rules, MISSION_STATES: D5.mission_states, PREREQUISITES: D5.prerequisite_matrix, PRIVACY: D5.privacy_matrix,
      // His tables for Missions 5 to 9, as data for the mission phases (09-client-rules-m5-m9.md).
      PREREQUISITES_M5_M9: M59.prerequisite_matrix, MISSION_SUBSTATES: M59.mission_substates, MONEY_FIELDS: M59.money_fields, FLAG_WORDS: M59.flag_words }),
    'coach-records.js': js('Deliverable 4 and his coach records for Missions 5 to 9, less HK-69', { COACH_RECORDS: coachRecords, COACH_COMMON_FIELDS: D4.common_fields, COACH_STATUS_VALUES: D4.status_values,
      COACH_OUTCOME_LABELS: D4.outcome_labels, SUBMISSION_INTERFACE: D4.submission_interface, COACH_RULES: coachRules }),
    'scan-plan.js': js('Deliverable 3, M1-E', { SCAN_PLAN: scanPlan }),
    'scorecard.js': js('Deliverable 3, reusable scorecard', { SCORECARD: scorecard }),
    'spec-hash.js': js('SHA-256 of each source, derived and draft file, line endings as LF', { SPEC_HASH: hashes }),
  };

  const fieldCount = records.reduce((n, r) => n + r.fields.length, 0);
  const summary = {
    records: records.length, fields: fieldCount, hidden: records.reduce((n, r) => n + r.fields.filter(f => f.hidden).length, 0),
    dropped: X.records.reduce((n, r) => n + r.fields.filter(f => f.status === 'DROPPED').length, 0),
    worksheets: all.length, derived: all.filter(w => w.derived).length, calcs: calcs.length, sharedFlags: W.shared_flags.length,
    customFlags: Object.values(customFlags).reduce((n, l) => n + l.length, 0),
    rules: rules.length, coachRecords: coachRecords.length, coachRules: coachRules.length, hk69, pending,
    scanPlanRules: scanPlan.behaviours.length, scorecardRules: scorecard.behaviours.length,
    missing, unlabelled,
  };
  return { files, summary };
}

function main() {
  const { files, summary: s } = build();
  mkdirSync(OUT_DIR, { recursive: true });
  const changed = [];
  for (const [name, text] of Object.entries(files)) {
    let cur = null; try { cur = lf(readFileSync(OUT_DIR + name, 'utf8')); } catch {}
    if (cur !== text) { writeFileSync(OUT_DIR + name, text); changed.push(name); }
  }
  console.log(`Hackathon spec import
  records      ${s.records} (${s.fields} fields; ${s.dropped} dropped, ${s.hidden} hidden as Diamond only)
  worksheets   ${s.worksheets} (${s.derived} derived), calculations ${s.calcs}
  flags        ${s.sharedFlags} shared, ${s.customFlags} custom
  rules        ${s.rules} app rules, ${s.coachRules} coach (K), ${s.scanPlanRules} Scan Plan (E), ${s.scorecardRules} scorecard (S)
  coach        ${s.coachRecords} coach confirmation records
  missing targets (worksheet fields and coach evidence): ${s.missing.length ? '\n    ' + s.missing.join('\n    ') : 'none'}
  ${HK69.decision}, left out of his files: ${s.hk69.length}${s.hk69.length ? '\n    ' + s.hk69.join('\n    ') : ''}
  his required_when phrases left to each mission's session: ${s.pending.length}${s.pending.length ? '\n    ' + s.pending.join('\n    ') : ''}
  fields with no client label (APP_DERIVED or GAP, the screens will need words): ${s.unlabelled.length}
  ${changed.length ? 'wrote ' + changed.join(', ') : 'no changes: the generated files are current'}`);
  if (s.missing.length) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
