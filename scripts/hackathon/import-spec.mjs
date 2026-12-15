// Reads the client's JSON files in spec/hackathon/source (his rules for Missions 5 to 9 among them), the derived
// Bonus 3 worksheet spec in spec/hackathon/derived and the approved Mission 5 draft in spec/hackathon/drafts/M5, and
// writes the Hackathon's generated config to packages/hackathon/src/config/generated.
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
};
// Not the client's files: read from his worksheets until he sends his own spec (spec/hackathon/derived/README.md).
// Their worksheets carry derived: true. They join WORKSHEETS by spec_id, so B3_D2V4 (exported as D2V4) stays
// apart from the flagship D2V4, and B4_D3V1, B5_D3V2 and B6_D3V3 from the flagship D3V1 to D3V3 (HK-61).
const DERIVED = { bonus3: 'bonus3_worksheet_spec.derived.json', bonus46: 'bonus4_6_worksheet_spec.derived.json' };
// Mission 5: the approved draft of 5 December 2026 (spec/hackathon/drafts/M5/README.md), read beside the client's
// files until his own Mission 5 file arrives and replaces it (M5-Q1). Its records and rules carry approvedDraft.
const DRAFTS_DIR = ROOT + 'spec/hackathon/drafts/M5/';
const DRAFTS = { crosswalkM5: 'mission_worksheet_crosswalk_M5.draft.json', coachM5: 'coach_confirmation_record_M5.draft.json', rulesM5: 'app_rules_M5.draft.json' };
const APPROVED_DRAFT = '2026-12-05';

// HK-58: each draft rule, mapped to the client's rule with the same meaning (app_rules_M5-M9.json, or one of his
// Missions 1 to 4 rules), or kept as DR1, DR2 and on where his rules have no counterpart. The table, with the reasons,
// is at the end of docs/hackathon/MISSION-5-READINESS.md. A draft rule with his counterpart is not imported; a DR rule
// keeps the draft's text. The draft's crosswalk and coach record cite the draft's IDs in their notes and hints: they
// are read with his.
export const DRAFT_IDS = {
  P15: 'P18', P16: 'P17', P17: 'DR1', P18: 'P15',
  L18: 'L18', L19: 'L21', L20: 'L22', L21: 'L22', L22: 'L22', L23: 'L24', L24: 'DR2', L25: 'DR3',
  A8: 'L24', A9: 'A11', A10: 'A11', A11: 'A10', A12: 'A10', A13: 'S12', A14: 'DR4',
  S10: 'S10', S11: 'P17', F12: 'F12', F13: 'V14', F14: 'F14', V14: 'V17', U5: 'U6',
};
const DRAFT_ID = new RegExp(`(?<![\\w-])(${Object.keys(DRAFT_IDS).join('|')})(?![\\w-])`, 'g');
const hisIds = text => text.replace(DRAFT_ID, id => DRAFT_IDS[id]);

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
const DIRECT = { 'M1-E': 'D3', 'M3-G': 'D3', 'M1-F': 'D4', 'M2-G': 'D4', 'M3-H': 'D4', 'M4-H': 'D4', 'M5-I': 'D4' };

export function build() {
  const raw = {}, src = {};
  for (const [k, f] of Object.entries(FILES)) { raw[k] = lf(readFileSync(SOURCE_DIR + f, 'utf8')); src[k] = JSON.parse(raw[k]); }
  for (const [k, f] of Object.entries(DERIVED)) { raw[k] = lf(readFileSync(DERIVED_DIR + f, 'utf8')); src[k] = JSON.parse(raw[k]); }
  for (const [k, f] of Object.entries(DRAFTS)) { raw[k] = lf(readFileSync(DRAFTS_DIR + f, 'utf8')); src[k] = JSON.parse(k === 'rulesM5' ? raw[k] : hisIds(raw[k])); }
  const draft = x => ({ ...x, approvedDraft: APPROVED_DRAFT });
  const { worksheet: W, newRecords: D3 } = src;
  const X = { records: [...src.crosswalk.records, ...src.crosswalkM5.records.map(draft)] };
  const D4 = { ...src.coach, records: [...src.coach.records, ...src.coachM5.records.map(draft)] };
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

  const hashes = Object.fromEntries(Object.entries({ ...FILES, ...DERIVED, ...DRAFTS }).map(([k, f]) => [f, createHash('sha256').update(raw[k]).digest('hex')]));

  const js = (what, exports) => `// Generated by scripts/hackathon/import-spec.mjs from spec/hackathon/source (${what}). Do not edit: run npm run hk:import.\n` +
    Object.entries(exports).map(([k, v]) => `\nexport const ${k} = ${JSON.stringify(v, null, 2)};\n`).join('');

  const files = {
    'records.js': js('crosswalk, worksheets, Deliverables 3 and 4, and the approved Mission 5 draft', { RECORDS: records }),
    'worksheets.js': js('Deliverable 1 and spec/hackathon/derived (Bonus 3 to 6); custom_logic_source is in flags.js', { WORKSHEET_SPEC: meta, WORKSHEETS: sheets }),
    'flags.js': js('Deliverables 1 and 3, and spec/hackathon/derived (Bonus 3 to 6)', { SHARED_FLAGS: W.shared_flags, CUSTOM_FLAGS: customFlags, CUSTOM_LOGIC_SOURCE: logic }),
    'calcs.js': js('Deliverable 1 and spec/hackathon/derived (Bonus 3 to 6); metadata only, the functions are in engine/calcs.js', { CALCS: calcs }),
    'rules.js': js('Deliverable 5, the client\'s rules for Missions 5 to 9 and the approved Mission 5 draft\'s DR rules', { RULES: rules, MISSION_STATES: D5.mission_states, PREREQUISITES: D5.prerequisite_matrix, PRIVACY: D5.privacy_matrix,
      // His tables for Missions 5 to 9, as data for the mission phases (09-client-rules-m5-m9.md).
      PREREQUISITES_M5_M9: M59.prerequisite_matrix, MISSION_SUBSTATES: M59.mission_substates, MONEY_FIELDS: M59.money_fields, FLAG_WORDS: M59.flag_words }),
    'coach-records.js': js('Deliverable 4 and the approved Mission 5 draft', { COACH_RECORDS: D4.records, COACH_COMMON_FIELDS: D4.common_fields, COACH_STATUS_VALUES: D4.status_values,
      COACH_OUTCOME_LABELS: D4.outcome_labels, SUBMISSION_INTERFACE: D4.submission_interface, COACH_RULES: D4.rules }),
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
    rules: rules.length, coachRecords: D4.records.length, coachRules: D4.rules.length,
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
  missing worksheet targets: ${s.missing.length ? '\n    ' + s.missing.join('\n    ') : 'none'}
  fields with no client label (APP_DERIVED or GAP, the screens will need words): ${s.unlabelled.length}
  ${changed.length ? 'wrote ' + changed.join(', ') : 'no changes: the generated files are current'}`);
  if (s.missing.length) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
