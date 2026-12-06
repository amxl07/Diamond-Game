// The programme: missions, stages and how each Mission record is kept. Hand-written from the crosswalk's notes
// (G3 versioning, G6 timestamps, G7 links, the `note` on each M1 to M4 record) and the app rules; the field
// definitions themselves come from config/generated/records.js and are never edited here.
import { RECORDS as GENERATED } from './generated/records.js';
import { WORKSHEETS } from './generated/worksheets.js';
import { LABELS } from './copy.js';

export const MISSIONS = [
  { id: 'M1', no: 1, name: 'Mirror', step: 'P1 Anchor' }, { id: 'M2', no: 2, name: 'Anchor', step: 'P1 Anchor' },
  { id: 'M3', no: 3, name: 'Trace', step: 'P2 Flow', checkpoint: 1 }, { id: 'M4', no: 4, name: 'Prove', step: 'P2 Flow' },
  { id: 'M5', no: 5, name: 'Chair', step: 'P3 Authority' }, { id: 'M6', no: 6, name: 'Truth', step: 'P4 Number', checkpoint: 2 },
  { id: 'M7', no: 7, name: 'Freeze', step: 'P4 Number' }, { id: 'M8', no: 8, name: 'Cadence', step: 'P5 Rhythm' },
  { id: 'M9', no: 9, name: 'Climb', step: 'P6 Grow', checkpoint: 3 },
];
export const STAGES = ['Enquiry', 'Quotation', 'Approval', 'Delivery', 'Invoicing', 'Payment']; // DEC-1, A5

// Records kept elsewhere: the coach confirmation records (hk_coach_records, Phase 3) and the Checkpoint 1
// scorecard (hk_scorecards, Phase 4). Every other M1 to M4 record is an owner record in hk_records.
export const COACH_RECORDS = ['M1-F', 'M2-G', 'M3-H', 'M4-H'];
export const SCORECARD_RECORDS = ['M3-G'];

// One record per scan slot, scan or order (instance 1 to 3); the rest are one per owner (instance null).
const INSTANCE = {
  'M1-E': { kind: 'slot', count: 3, fields: { scan_no: n => n } },
  'M1-D1': { kind: 'scan', count: 3, fields: { scan_id: n => 'S' + n } },
  'M1-D2': { kind: 'scan', count: 3, fields: { scan_id: n => 'S' + n } },
  'M3-B': { kind: 'order', count: 3, fields: { order_no: n => n } },
  'M3-C': { kind: 'order', count: 3, fields: { order_no: n => n } },
  'M3-D': { kind: 'order', count: 3, fields: { order_no: n => n } },
};

// Row codes (L3): assigned by the app in the order rows are added, never typed and never reused (HK-11).
const pad2 = n => String(n).padStart(2, '0');
const CODES = {
  'M1-A': { fires: { field: 'fire_no', make: n => n } },
  'M1-C': { register: { field: 'person_ref', make: n => 'P' + n } },
  'M1-D2': { entries: { field: 'entry_code', make: (n, inst) => `S${inst}-${pad2(n)}` } },
  'M2-A': { contradictions: { field: 'contradiction_id', make: n => 'C' + n } },
  'M2-B': { issues: { field: 'issue_id', make: n => 'SI' + n } },
  'M2-C': { chain: { field: 'chain_id', make: n => 'CH' + n } },
  'M2-E': { whys: { field: 'rung_no', make: n => n } },
  'M3-D': { events: { field: 'event_id', make: (n, inst) => `O${inst}-E${n}` } },
  'M4-E': { test_log: { field: 'run_id', make: n => 'R' + n } },
};

// Fields the crosswalk lists on the record that belong to each row: confirmation per entry (DEC-4), the fire an
// event links to (DEF-4) and the time each run was saved (A3, G6).
// The app's derived values for each contradiction and chain link belong to the row too (M2-A, M2-C).
const ROW_FIELDS = {
  'M1-D2': { owner_confirmed: 'entries' }, 'M3-D': { linked_fire_no: 'events' }, 'M4-E': { entry_timestamp: 'test_log' },
  'M2-A': { person_ref_a: 'contradictions', person_ref_b: 'contradictions', seat_a: 'contradictions', seat_b: 'contradictions', test_result: 'contradictions' },
  'M2-C': { scan_id_a: 'chain', scan_id_b: 'chain', chain_complete: 'chain' },
};
// HK-26: M3-E's stray is a flag per event (GRANULARITY_DIFF). The app keeps it as the list of stray event codes.
const KINDS = { 'M3-E.stray': 'link_list' };

// Fields only the app writes. Read-only and Diamond-only fields (V6) are system fields too; anything the owner
// sends for them is ignored. Lock and freeze fields change only through versions.js.
const SYSTEM = {
  'M1-D2': ['owner_confirmed'], 'M2-F': ['version_no', 'lock_status', 'locked_declaration', 'lock_timestamp'],
  'M4-A': ['version_no'], 'M4-G': ['change_log'],
};

// Links, not copies (A4, G7, DEC-6). A link field holds the target's code (a row), its id (a record or a version)
// or a Failure Group code. `rule` is the rule a broken link cites; `confirmed` needs an owner-confirmed entry (P5);
// `contradiction` needs a contradiction whose test result is "Contradiction" (L4).
// Links the app fills in itself (derived) are set in records.js, never typed.
const LINKS = {
  'M1-E': { person_ref: { row: ['M1-C', 'register'], rule: 'E1' } },
  'M1-D1': { person_ref: { row: ['M1-C', 'register'] } },
  'M2-A': {
    'contradictions.entry_code_a': { row: ['M1-D2', 'entries'], confirmed: true, rule: 'P5' },
    'contradictions.entry_code_b': { row: ['M1-D2', 'entries'], confirmed: true, rule: 'P5' },
  },
  'M2-C': { 'chain.issue_id': { row: ['M2-B', 'issues'] }, 'chain.contradiction_id': { row: ['M2-A', 'contradictions'], contradiction: true } },
  'M3-D': { 'events.linked_fire_no': { row: ['M1-A', 'fires'] } },
  'M3-E': { 'pairs.event_id_a': { row: ['M3-D', 'events'] }, 'pairs.event_id_b': { row: ['M3-D', 'events'] }, 'pairs.group_id': { newGroup: true } },
  'M3-F': { anchor_issue_ref: { row: ['M2-B', 'issues'] }, group_id: { group: 'M3-E' } },
  'M4-D': { seat_holder_ref: { row: ['M1-C', 'register'] } },
  'M3-A': { anchor_version_ref: { version: 'M2-F', derived: true } },
  'M4-A': { bottleneck_ref: { record: 'M3-F', derived: true }, flow_ref: { record: 'M3-A', derived: true } },
  'M4-G': { change_log: { version: true, derived: true } },
};

export const VERSIONED = ['M2-F', 'M4-A']; // A2: every edit saves a new version
export const WORKFLOW = ['M4-A', 'M4-B', 'M4-C', 'M4-D']; // pinned when the test starts (L9), read-only once frozen (L12)

// Row limits come from the worksheet each table is filled from, except where the Mission's counts apply (DEF-2):
// M3-C up to six rows per order, one per stage; M3-D five or more events overall, so no limit per order.
const LIMITS = { 'M3-C.map': { max: 6 }, 'M3-D.events': { max: null } };
// Row minimums come from the worksheet's blocking rules too (P14), except where the Mission counts across records:
// three contradictions or a note to the coach (D4-3), and five events across the orders (DEF-2). complete.js
// checks those two for the whole mission.
const MINIMUMS = { 'M2-A.contradictions': 1, 'M3-D.events': 0 };

function build(r) {
  const moved = ROW_FIELDS[r.record] || {};
  const tableOf = f => moved[f.name] || f.table || null;
  const system = new Set(SYSTEM[r.record] || []);
  const inst = INSTANCE[r.record] || null;
  const fields = r.fields.map(f => ({ ...f, label: f.label || LABELS[`${r.record}.${f.name}`] || null, kind: KINDS[`${r.record}.${f.name}`] || f.kind, table: tableOf(f),
    system: !!(f.read_only || f.hidden || system.has(f.name) || inst?.fields[f.name]) })); // HK-35: no field without a label
  const tables = {};
  for (const f of fields) if (f.table) (tables[f.table] ||= { name: f.table, columns: [] }).columns.push(f);
  for (const t of Object.values(tables)) {
    const target = t.columns.flatMap(c => c.targets).find(x => x.includes('.'));
    const [ws, path] = target ? target.split(':') : [];
    const wsTable = ws && WORKSHEETS[ws]?.fields.find(x => x.name === path.split('.')[0]);
    const wsRule = ws && WORKSHEETS[ws]?.blocking_rules?.row_tables?.find(x => x.name === path.split('.')[0]);
    const limits = { ...(wsTable?.row_limits || {}), ...LIMITS[`${r.record}.${t.name}`] };
    t.label = wsTable?.label || r.title;
    t.itemLabel = limits.item_label || 'Row';
    t.max = limits.max ?? null;
    t.min = MINIMUMS[`${r.record}.${t.name}`] ?? wsRule?.min_complete_rows ?? 0;
    t.code = CODES[r.record]?.[t.name] || null;
  }
  return {
    ...r, fields, tables, instance: inst,
    top: fields.filter(f => !f.table),
    links: LINKS[r.record] || {},
    versioned: VERSIONED.includes(r.record),
    store: COACH_RECORDS.includes(r.record) ? 'coach' : SCORECARD_RECORDS.includes(r.record) ? 'scorecard' : 'records',
  };
}

// Missions in the app now (HK-6: Missions 5 to 9 wait for the client's Mission files). Each mission after the first
// opens when the one before it is Confirmed; the rule that says so is cited when it is still locked.
export const IN_SCOPE = ['M1', 'M2', 'M3', 'M4'];
export const OPENS = { M2: 'P3', M3: 'P7', M4: 'P9', M5: 'P12' }; // P13 for the rest; Mission 1 opens on enrolment (P1)

// F11: self-check answers. The coach sees them beside the notes; they carry no penalty.
export const SELF_CHECKS = ['M1-D1.why_question_used', 'M1-D1.solution_offered', 'M1-D1.written_up_within_hour', 'M1-D1.silence_used',
  'M1-D1.hardest_rule', 'M3-A.flow_chosen_by_urgency', 'M3-D.defensiveness_test'];

// The flagship worksheets whose answers come into the app as Day 1 inputs (HK-4), and the scorecard's stages with
// the mission each belongs to (Deliverable 3: baseline is Day 1, before any mission).
export const DAY1 = ['D1V1', 'D1V3', 'D1V4', 'D1V5', 'D2V1'];
export const SCORECARD_STAGES = { baseline: null, checkpoint_1: 'M3', checkpoint_2: 'M6', checkpoint_3: 'M9' };

export const RECORDS = Object.fromEntries(GENERATED.map(r => [r.record, build(r)]));
export const recordDef = id => RECORDS[id] || null;
export const missionRecords = missionId => Object.values(RECORDS).filter(r => r.mission === missionId);
