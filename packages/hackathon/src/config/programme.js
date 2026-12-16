// The programme: missions, stages and how each Mission record is kept. Hand-written from the crosswalk's notes
// (G3 versioning, G6 timestamps, G7 links, the `note` on each M1 to M4 record) and the app rules; the field
// definitions themselves come from config/generated/records.js and are never edited here.
import { RECORDS as GENERATED } from './generated/records.js';
import { WORKSHEETS } from './generated/worksheets.js';
import { LABELS } from './copy.js';

export const MISSIONS = [
  { id: 'M1', no: 1, name: 'Mirror', step: 'P1 Anchor' }, { id: 'M2', no: 2, name: 'Anchor', step: 'P1 Anchor' },
  { id: 'M3', no: 3, name: 'Trace', step: 'P2 Flow', checkpoint: 1 }, { id: 'M4', no: 4, name: 'Prove', step: 'P2 Flow' },
  { id: 'M5', no: 5, name: 'Chair', step: 'P3 Authority' }, { id: 'M6', no: 6, name: 'Truth', step: 'P4 Number' },
  { id: 'M7', no: 7, name: 'Freeze', step: 'P4 Number' }, { id: 'M8', no: 8, name: 'Cadence', step: 'P5 Rhythm' },
  { id: 'M9', no: 9, name: 'Climb', step: 'P6 Grow' },
]; // HK-65: Checkpoint 1 only. Checkpoints 2 and 3 belong to the Diamond Game (the client, 12 and 14 December 2026).
export const STAGES = ['Enquiry', 'Quotation', 'Approval', 'Delivery', 'Invoicing', 'Payment']; // DEC-1, A5

// Records kept elsewhere: the coach confirmation records (hk_coach_records, Phase 3) and the Checkpoint 1
// scorecard (hk_scorecards, Phase 4). Every other record is an owner record in hk_records.
export const COACH_RECORDS = ['M1-F', 'M2-G', 'M3-H', 'M4-H', 'M5-I', 'M6-J', 'M7-J', 'M8-H', 'M9-N'];
export const SCORECARD_RECORDS = ['M3-G'];

// One record per scan slot, scan or order (instance 1 to 3); the rest are one per owner (instance null).
const INSTANCE = {
  'M1-E': { kind: 'slot', count: 3, fields: { scan_no: n => n } },
  'M1-D1': { kind: 'scan', count: 3, fields: { scan_id: n => 'S' + n } },
  'M1-D2': { kind: 'scan', count: 3, fields: { scan_id: n => 'S' + n } },
  'M3-B': { kind: 'order', count: 3, fields: { order_no: n => n } },
  'M3-C': { kind: 'order', count: 3, fields: { order_no: n => n } },
  'M3-D': { kind: 'order', count: 3, fields: { order_no: n => n } },
  // Mission 6: the Revenue Timeline's instances. One is needed here; a second is optional, and Mission 7 needs both (P20).
  'M6-C': { kind: 'instance', count: 2, fields: { instance_no: n => n } },
  'M6-D': { kind: 'instance', count: 2, fields: { instance_no: n => n } },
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
  // DR4 (M5-Q10, HK-71): decisions 1 to 10 (his decision_no is a whole number), Seat Cards SC1 to SC3, overrides O1,
  // observed decisions OD1.
  'M5-A': { decisions: { field: 'decision_no', make: n => n } },
  'M5-C': { seat_cards: { field: 'card_id', make: n => 'SC' + n } },
  'M5-F': { override_log: { field: 'override_id', make: n => 'O' + n } },
  'M5-G': { observed_decisions: { field: 'obs_id', make: n => 'OD' + n } },
  // Mission 6: candidates 1 to 3, hidden costs H1, activities 1 to 3, commercial decisions CD1 (his dictionary).
  'M6-A': { candidates: { field: 'candidate_no', make: n => n } },
  'M6-F': { hidden_costs: { field: 'cost_id', make: n => 'H' + n } },
  'M6-G': { energy_audit: { field: 'activity_no', make: n => n } },
  'M6-H': { commercial_decisions: { field: 'decision_id', make: n => 'CD' + n } },
  // Mission 7: the baseline set's instances 1 to 5, distortions VD1, leaks LP1 (his dictionary).
  'M7-A': { instances: { field: 'instance_no', make: n => n } },
  'M7-B': { distortions: { field: 'vd_id', make: n => 'VD' + n } },
  'M7-C': { leaks: { field: 'leak_id', make: n => 'LP' + n } },
  // Mission 8: activities 1 to 10, loops L1 to L3, deviations DV1, touchpoints T1 (his dictionary).
  'M8-A': { activities: { field: 'activity_no', make: n => n } },
  'M8-B': { loops: { field: 'loop_id', make: n => 'L' + n } },
  'M8-E': { deviation_log: { field: 'deviation_id', make: n => 'DV' + n } },
  'M8-G': { touchpoints: { field: 'touchpoint_id', make: n => 'T' + n } },
  // Mission 9: Progress Log entries PL1, Strain Log entries SL1 (his "auto").
  'M9-G': { progress_log: { field: 'entry_id', make: n => 'PL' + n } },
  'M9-H': { strain_log: { field: 'entry_id', make: n => 'SL' + n } },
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
// Mission 7 (HK-77): a leak's dates are B4L4's text, separated by commas; the correction notes are dated notes (L34).
// Mission 8 (HK-78): his lists of steps, evidence and statements are the worksheets' lines, one per line.
const KINDS = { 'M3-E.stray': 'link_list', 'M7-C.dates': 'short_text', 'M7-H.correction_notes': 'note_list',
  'M8-B.correction_steps': 'long_text', 'M8-B.evidence_items': 'long_text', 'M8-E.evidence_refs': 'long_text', 'M8-F.summary_statements': 'long_text',
  'M8-E.time_taken': 'number',
  // Mission 9 (A14, L46): the first review is a day of the window; the sheet's dated notes are notes, not links.
  'M9-D.first_review': 'number', 'M9-D.dated_notes': 'note_list' };

// Fields only the app writes. Read-only and Diamond-only fields (V6) are system fields too; anything the owner
// sends for them is ignored. Lock and freeze fields change only through versions.js.
const SYSTEM = {
  'M1-D2': ['owner_confirmed'], 'M2-F': ['version_no', 'lock_status', 'locked_declaration', 'lock_timestamp'],
  'M4-A': ['version_no'], 'M4-G': ['change_log'],
  // Mission 5: Official and its declaration come only from makeCardOfficial (L22); the Adjusted card's new version is
  // read from M5-C (L22).
  'M5-C': ['version_no', 'change_log'], 'M5-H': ['official_declaration', 'adjusted_version_no'],
  // Mission 7: the NPR's version (A9); the freeze, the correction notes and the reissue come only from their own steps
  // (L33, L34).
  'M8-B': ['version_no', 'revision_reason'], // A9, L39: the version, and the dated reason a revision writes
  'M9-D': ['lock_declaration', 'dated_notes'], // L45, L46: written by the lock and by a dated note
  'M7-A': ['m6_instance_ref'], 'M7-E': ['version_no'], 'M7-H': ['freeze_declaration', 'correction_notes', 'coach_directed_reissue'],
};

// The earlier records a Mission 7 distortion or leak may come from (his linked_ids: M3-D, M4-E, M5-F, M6-F or M6-H).
const EARLIER = [['M3-D', 'events'], ['M4-E', 'test_log'], ['M5-F', 'override_log'], ['M6-F', 'hidden_costs'], ['M6-H', 'commercial_decisions']];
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
  // Mission 5 (A11, L18, P15), on his fields (HK-71). `rows` lists more than one place a link may point to; `chosen`
  // needs one of the three decisions chosen in M5-A (L18). Every card link names a Seat Card.
  'M5-A': { 'decisions.linked_event_id': { rows: [['M3-D', 'events'], ['M4-E', 'test_log']] } },
  'M5-B': { workflow_version_ref: { version: 'M4-A', derived: true } },
  'M5-C': { 'seat_cards.decision_ref': { row: ['M5-A', 'decisions'], chosen: true, rule: 'L18' }, change_log: { version: true, derived: true } },
  'M5-D': { 'holders.card_id': { row: ['M5-C', 'seat_cards'], rule: 'A11' }, 'holders.person_ref': { row: ['M1-C', 'register'], rule: 'A11' } },
  'M5-E': { handover_card_id: { row: ['M5-C', 'seat_cards'], rule: 'L18' } },
  'M5-F': { 'override_log.card_id': { row: ['M5-C', 'seat_cards'], rule: 'A11' } },
  'M5-G': { 'observed_decisions.card_id': { row: ['M5-C', 'seat_cards'], rule: 'A11' }, 'observed_decisions.linked_override_id': { row: ['M5-F', 'override_log'], rule: 'A11' } },
  // Mission 6 (A11): the candidate that is the Mission 4 flow links to its Flow Choice; the timeline to the candidate
  // kept; hidden costs to the Mission 3 event, Mission 4 run or Mission 5 override they came from; a commercial decision
  // to its Seat Card.
  'M6-A': { 'candidates.m4_flow_ref': { record: 'M3-A', derived: true } },
  'M6-C': { flow_ref: { row: ['M6-A', 'candidates'], derived: true } },
  'M6-F': { 'hidden_costs.linked_event_id': { row: ['M3-D', 'events'], rule: 'A11' }, 'hidden_costs.linked_run_id': { row: ['M4-E', 'test_log'], rule: 'A11' },
    'hidden_costs.linked_override_id': { row: ['M5-F', 'override_log'], rule: 'A11' } },
  'M6-H': { 'commercial_decisions.seat_card_ref': { row: ['M5-C', 'seat_cards'], rule: 'A11' } },
  // Mission 7 (A11, HK-77): an instance of the set links to the Mission 6 instance with its order code; a distortion
  // and a leak to the earlier records they came from, a leak also to the set's instances it appeared in; a pattern's
  // Impact Trace to its leak; the three figures to the distortions that explain the gap; the stack to its six records.
  'M7-A': { 'instances.m6_instance_ref': { record: 'M6-C', derived: true } },
  'M7-B': { 'distortions.linked_ids': { rows: EARLIER, rule: 'A11' } },
  'M7-C': { 'leaks.linked_ids': { rows: [['M7-A', 'instances'], ...EARLIER], rule: 'A11' } },
  'M7-D': { 'patterns.leak_id': { row: ['M7-C', 'leaks'], rule: 'A11' } },
  'M7-F': { visible_reasons: { row: ['M7-B', 'distortions'], rule: 'A11' } },
  'M7-G': { 'stack_review.record_links': { record: true, derived: true } },
  // Mission 8 (A11): a presentation and a deviation to their loop; a loop and a touchpoint to a Seat Card; a deviation to
  // its override; a touchpoint to the earlier records it matches; the improvement to the touchpoints and records behind it.
  'M8-B': { 'loops.seat_card_ref': { row: ['M5-C', 'seat_cards'], rule: 'A11' } },
  'M8-C': { 'presentations.loop_id': { row: ['M8-B', 'loops'], rule: 'A11' } },
  'M8-E': { 'deviation_log.loop_id': { row: ['M8-B', 'loops'], rule: 'A11' }, 'deviation_log.linked_override_id': { row: ['M5-F', 'override_log'], rule: 'A11' } },
  'M8-G': { 'touchpoints.seat_card_ref': { row: ['M5-C', 'seat_cards'], rule: 'A11' },
    'touchpoints.linked_ids': { rows: [['M3-D', 'events'], ['M5-F', 'override_log'], ['M8-E', 'deviation_log']], rule: 'A11' },
    evidence_links: { rows: [['M8-G', 'touchpoints'], ['M3-D', 'events'], ['M5-F', 'override_log'], ['M8-E', 'deviation_log']], rule: 'A11' } },
  // Mission 9 (A11, L48): the sheet's foundation lines link to the statement, the locked Anchor, the flow kept, a Seat
  // Card and the frozen baseline, which is cited, never recalculated; a pace review to the log entries behind it.
  'M9-D': { seat_ref: { row: ['M5-C', 'seat_cards'], rule: 'A11' }, initiative_ref: { record: 'M9-B', derived: true }, anchor_ref: { version: 'M2-F', derived: true },
    flow_ref: { row: ['M6-A', 'candidates'], derived: true }, baseline_ref: { record: 'M7-H', derived: true } },
  'M9-I': { 'reviews.evidence_refs': { rows: [['M9-G', 'progress_log'], ['M9-H', 'strain_log']], rule: 'A11' } },
};

export const VERSIONED = ['M2-F', 'M4-A', 'M5-C', 'M7-E', 'M8-B', 'M9-B', 'M9-D']; // M9-B until the gate, M9-D until the lock (A9) // A2, A9: every edit saves a new version (the NPR until the freeze, L31)
export const WORKFLOW = ['M4-A', 'M4-B', 'M4-C', 'M4-D']; // pinned when the test starts (L9), read-only once frozen (L12)
export const HANDOVER = ['M5-C', 'M5-E']; // pinned when the handover test starts (L21)

// Row limits come from the worksheet each table is filled from, except where the Mission's counts apply (DEF-2):
// M3-C up to six rows per order, one per stage; M3-D five or more events overall, so no limit per order.
// M5-B: each of the six stages once (DEC-1, M5-Q6), so six at most. M5-D: one seat holder per Seat Card, so three at
// most (his "1 to 3 rows").
// Mission 7: each table's rows in his words; the Impact Trace is a row per pattern (its worksheet columns sit on B4L4's
// leaks), and each stack row is named by its record.
const LIMITS = { 'M3-C.map': { max: 6 }, 'M3-D.events': { max: null }, 'M5-B.step_owners': { max: 6 }, 'M5-D.holders': { max: 3, item_label: 'Seat holder' },
  'M7-A.instances': { item_label: 'Instance' }, 'M7-B.distortions': { item_label: 'Distortion' }, 'M7-C.leaks': { item_label: 'Leak' },
  'M7-D.patterns': { item_label: 'Pattern', label: 'Impact Trace: one row for each pattern', name_field: 'leak_id' }, 'M7-G.stack_review': { item_label: '', name_field: 'record_type' },
  'M8-A.activities': { item_label: 'Activity' }, 'M8-B.loops': { item_label: 'Loop' }, 'M8-C.presentations': { item_label: 'Loop', name_field: 'loop_id', label: 'A presentation row for each loop' },
  'M8-E.deviation_log': { item_label: 'Deviation' }, 'M8-G.touchpoints': { item_label: 'Touchpoint' }, 'M8-G.seat_loads': { item_label: 'Seat', name_field: 'seat' },
  'M9-D.numbers': { item_label: '', name_field: 'kind', max: 3, label: 'My three numbers' }, 'M9-G.progress_log': { item_label: 'Entry' }, 'M9-H.strain_log': { item_label: 'Entry' },
  'M9-I.reviews': { item_label: 'Review' }, 'M9-J.results': { item_label: '', name_field: 'kind', max: 3, label: 'My three numbers, locked against observed' } };
// HK-52: the Person Register's eight is Mission 1's count. Once Mission 1 is Confirmed, later missions add people
// (M5-Q11: "Add a person" beside the seat holder), so the maximum no longer applies.
export const GROWS = { 'M1-C.register': 'M1' };
// Row minimums come from the worksheet's blocking rules too (P14), except where the Mission counts across records:
// three contradictions or a note to the coach (D4-3), and five events across the orders (DEF-2). complete.js
// checks those two for the whole mission.
// M5-F: the override log may be empty (an empty log is a prompt for the coach, F14); M5-D: at least the handover card's
// seat holder.
// M7-D: a row per pattern, and there may be none (complete.js checks one per pattern).
// M8-C: a row per loop (complete.js); M8-E: a quiet window logs nothing, and is checked, never invented (S13).
// M9: three numbers and three results; a Strain Log may stay empty (each category watched); a pace review at the end.
const MINIMUMS = { 'M2-A.contradictions': 1, 'M3-D.events': 0, 'M5-F.override_log': 0, 'M5-D.holders': 1, 'M7-D.patterns': 0, 'M8-C.presentations': 0, 'M8-E.deviation_log': 0,
  'M9-D.numbers': 3, 'M9-J.results': 3, 'M9-H.strain_log': 0, 'M9-I.reviews': 1 };
// HK-60 (M5-Q4): a limit needs its amount, so limit fields skip the money flag. The amount stays private (V4, V14).
const NO_MONEY_FLAG = ['M5-C.limit_text'];
// HK-56 (client, 11 December 2026): each Pain Scan entry answers one of eight questions, in place of the Say, Feel and
// Do layers. The column keeps its stored name, layer; entries saved with a layer keep it.
export const QUESTIONS = [
  'What do you actually do in a typical week?', 'Walk me through the last time you did this.',
  'What triggers your work, and what marks it as done?', 'Where do you usually get stuck?', 'When blocked, what do you actually do?',
  'Does this move only after the Owner intervenes?', 'What do you think leadership believes that doesn’t match reality?',
  'Where is disproportionate effort going?',
];
// F13: M6-C's real instance must be true, a block of its own with its own words (complete.js), not a missing field.
// Mission 7: the worksheet's words where they do not fit the Hackathon (its "Lesson 1" is Mission 6 here; a field he
// requires is not optional; the owner chooses incident or pattern), and his flag words on a parked fix (F12).
const FIELD_OVERRIDES = { 'M1-D2.layer': { label: 'Question', choices: QUESTIONS }, 'M6-C.real_instance': { required: false },
  'M7-F.expected_npr': { label: 'The expected figure I wrote on paper in Mission 6 (%)',
    rule_text: 'Type it exactly as you wrote it. A number, which can be negative. Once saved it cannot be changed: a guess only teaches you something if you never edit it.' },
  'M7-I.questions_asked': { label: 'The questions they asked' },
  'M7-C.incident_or_pattern': { label: 'Incident or pattern' },
  'M7-C.fix_parked_note': { flags: ['money_figure', 'private_name', 'custom:parked'] },
  // Mission 8. HK-64: his presentation fields are asked when the loop was presented, the note when it was not. HK-70:
  // within the agreed time is always worked out. The runs per loop are the owner's count (P23).
  ...Object.fromEntries(['audience_seats', 'facts_only_process_before_person', 'team_corrections', 'loop_owner_understood']
    .map(n => [`M8-C.${n}`, { required: false, required_when: 'If presented', when: { field: 'presented', is: 'yes' } }])),
  'M8-C.not_presented_note': { required_when: 'If not presented', when: { field: 'presented', is: 'no' } },
  'M8-E.within_agreed_time': { read_only: true, system: true, required_when: null, when: null },
  ...Object.fromEntries([1, 2, 3].map(n => [`M8-F.runs_loop_${n}`, { required: true }])),
  // Mission 9: the question that stopped the gate is 1 to 5; the result rows are worked out from the three result rows,
  // whose observed value the owner types (any number).
  'M9-C.stopped_by_question': { min: 1, max: 5 },
  'M9-J.per_number_rows': { read_only: true, system: true, required: false },
  'M9-J.observed_value': { required: true, min: null },
};

function build(r) {
  const moved = ROW_FIELDS[r.record] || {};
  const tableOf = f => moved[f.name] || f.table || null;
  const system = new Set(SYSTEM[r.record] || []);
  const inst = INSTANCE[r.record] || null;
  const fields = r.fields.map(f => ({ ...f, label: f.label || LABELS[`${r.record}.${f.name}`] || null, kind: KINDS[`${r.record}.${f.name}`] || f.kind, table: tableOf(f),
    flags: NO_MONEY_FLAG.includes(`${r.record}.${f.name}`) ? f.flags.filter(k => k !== 'money_figure') : f.flags,
    system: !!(f.read_only || f.hidden || system.has(f.name) || inst?.fields[f.name]), ...FIELD_OVERRIDES[`${r.record}.${f.name}`] })); // HK-35: no field without a label
  const tables = {};
  for (const f of fields) if (f.table) (tables[f.table] ||= { name: f.table, columns: [] }).columns.push(f);
  for (const t of Object.values(tables)) {
    const target = t.columns.flatMap(c => c.targets).find(x => x.includes('.'));
    const [ws, path] = target ? target.split(':') : [];
    const wsTable = ws && WORKSHEETS[ws]?.fields.find(x => x.name === path.split('.')[0]);
    const wsRule = ws && WORKSHEETS[ws]?.blocking_rules?.row_tables?.find(x => x.name === path.split('.')[0]);
    const limits = { ...(wsTable?.row_limits || {}), ...LIMITS[`${r.record}.${t.name}`] };
    t.label = limits.label || wsTable?.label || r.title;
    t.itemLabel = limits.item_label ?? 'Row';
    t.nameField = limits.name_field || null; // a row with no code is named by this field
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

// Missions in the app now (HK-6). Mission 5 follows the client's records (HK-71); Missions 6 to 9 are built from his
// files, one per session (HK-57): Missions 6 to 9 in Phase 9. Each mission after the first opens when the one before it is Confirmed; the rule that says so is cited
// when it is still locked: his rules from Mission 5 on (HK-58).
export const IN_SCOPE = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9'];
export const OPENS = { M2: 'P3', M3: 'P7', M4: 'P9', M5: 'P15', M6: 'P18', M7: 'P20', M8: 'P22', M9: 'P24' }; // Mission 1 opens on enrolment (P1)

// F11, F17: self-check answers. The coach sees them beside the evidence; they carry no penalty. Mission 5's are the
// honest answers his fields ask for and no rule requires a particular answer to (the crossed-out name is a blocking
// rule, DR1, so it is not here).
export const SELF_CHECKS = ['M1-D1.why_question_used', 'M1-D1.solution_offered', 'M1-D1.written_up_within_hour', 'M1-D1.silence_used',
  'M1-D1.hardest_rule', 'M3-A.flow_chosen_by_urgency', 'M3-D.defensiveness_test',
  'M5-A.stranger_test', 'M5-B.decides_same_as_owner', 'M5-B.owner_name_hovering', 'M5-C.read_aloud_done', 'M5-C.two_people_test',
  'M6-C.prove_it_asked', 'M6-G.trusted_person_challenge',
  // Mission 7: B4L5's honest answers "with no penalty" (did I find every cost; did they ask how I know), and the
  // owner's word that a leak is a count, not a feeling.
  'M7-A.cost_complete', 'M7-C.feeling_check', 'M7-I.asked_how_do_you_know',
  'M8-C.loop_owner_understood', // B5L4: whether the loop owner said back what they understood, an honest answer
  'M9-G.neutral_language_test', 'M9-G.early_movement_not_proof']; // B6L4: honest answers about each entry

// The flagship worksheets whose answers come into the app as Day 1 inputs (HK-4; the screens call them Foundation),
// and the scorecard's stages with the mission each belongs to (Deliverable 3; no baseline since HK-55, and Checkpoint 1
// alone since HK-65: cards saved for Checkpoints 2 and 3 stay in hk_scorecards, unread).
export const DAY1 = ['D1V1', 'D1V3', 'D1V4', 'D1V5', 'D2V1'];
export const SCORECARD_STAGES = { checkpoint_1: 'M3' };

export const RECORDS = Object.fromEntries(GENERATED.map(r => [r.record, build(r)]));
export const recordDef = id => RECORDS[id] || null;
export const missionRecords = missionId => Object.values(RECORDS).filter(r => r.mission === missionId);
