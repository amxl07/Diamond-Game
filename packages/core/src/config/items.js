// Item types: everything a member logs. Each saved item writes one Evidence Ledger row (Component 4).
// tier: financial (member + coach), private (member + coach, non-financial), summary (+ Cluster partner, no staff
// names or numbers), raw (member + coach, + Cluster partner only if they co-interviewed).
// lateHours: logged more than this many hours after the event date's end is flagged Late (never failed).
// Field types: text, textarea, date, number, money, select, yesno, check, ref, refs, lines.
import { FUNCTIONS, NPR_DIRECTIONS, ONE_OFF_CATEGORIES, DISTORTION, DEVIATION_KINDS, STRAIN_LEVELS, BUFFER_STATES, WEEKDAYS } from './reference.js';

const f = (k, l, t, o = {}) => Object.assign({ k, l, t }, o);

export const ITEM_TYPES = {
  goal: { screen: 'goal', label: 'Goal Card', tier: 'private', single: true,
    fields: [
      f('outcome', 'One freedom outcome, in your own words', 'textarea', { req: true, help: 'What will be true for you, as the owner, when this programme has worked?' }),
      f('q1', 'Checkpoint for quarter 1', 'text', { req: true }), f('q1Where', 'Where this will show on the platform', 'text', { strong: true }),
      f('q2', 'Checkpoint for quarter 2', 'text', { req: true }), f('q2Where', 'Where this will show on the platform', 'text', { strong: true }),
      f('q3', 'Checkpoint for quarter 3', 'text', { req: true }), f('q3Where', 'Where this will show on the platform', 'text', { strong: true }),
      f('q4', 'Checkpoint for quarter 4', 'text', { req: true }), f('q4Where', 'Where this will show on the platform', 'text', { strong: true })
    ], summary: d => d.outcome },

  oneoff: { screen: 'npr', label: 'One-off item', tier: 'financial', evidence: 'required',
    fields: [
      f('kind', 'Gain or loss', 'select', { req: true, opts: ['Gain', 'Loss'] }),
      f('amount', 'Amount', 'money', { req: true, positive: true }),
      f('category', 'Category', 'select', { req: true, opts: ONE_OFF_CATEGORIES }),
      f('reason', 'Reason', 'textarea', { req: true })
    ], summary: d => `${d.category}: ${d.kind}` },

  interview: { screen: 'interviews', label: 'Interview', plural: 'Interviews', tier: 'raw', consent: true, lockable: true, evidence: 'optional',
    fields: [
      f('date', 'Date of the interview', 'date', { req: true, event: true }),
      f('fn', 'Function', 'select', { req: true, opts: FUNCTIONS }),
      f('role', 'Their seat', 'text', { req: true, help: 'A role, for example Godown in-charge.' }),
      f('person', 'Their name', 'text', { staffName: true, help: 'Seen only by you, your coach, and a Cluster partner who co-interviewed.' }),
      f('consent', 'Consent recorded', 'check', { req: true }),
      f('consentHow', 'How consent was recorded', 'text', { req: true }),
      f('coInterviewer', 'Co-interviewer', 'select', { opts: ['None', 'Coach', 'Cluster partner'], dflt: 'None' }),
      f('notesRef', 'Where the notes or recording are kept', 'text', { req: true })
    ], summary: d => `${d.role} (${d.fn})` },

  statement: { screen: 'interviews', label: 'Verbatim sentence', plural: 'Verbatim sentences', tier: 'raw', parent: 'interview',
    fields: [
      f('interview', 'Interview', 'ref', { req: true, ref: 'interview' }),
      f('sentence', 'The exact sentence, word for word', 'textarea', { req: true, help: 'One sentence per entry. Do not summarise.' })
    ], summary: d => d.sentence },

  contradiction: { screen: 'contradictions', label: 'Contradiction', plural: 'Contradictions', tier: 'raw',
    fields: [
      f('a', 'Statement A', 'ref', { req: true, ref: 'statement' }),
      f('b', 'Statement B', 'ref', { req: true, ref: 'statement' }),
      f('conflict', 'What conflicts, in plain words', 'textarea', { req: true }),
      f('absence', 'Structural absence', 'select', { req: true, list: 'absences' }),
      f('direction', 'NPR direction', 'select', { req: true, opts: NPR_DIRECTIONS }),
      f('overrideReason', 'Why you are overriding the suggested default', 'textarea', { help: 'Needed only if you change the suggestion.' })
    ], summary: d => d.conflict },

  issue: { screen: 'contradictions', label: 'Issue', plural: 'Issues', tier: 'summary', max: 6,
    fields: [
      f('title', 'The issue, as a plain statement', 'text', { req: true }),
      f('contradictions', 'Linked contradictions', 'refs', { req: true, ref: 'contradiction', min: 3 })
    ], summary: d => d.title },

  anchor: { screen: 'anchor', label: 'Anchor', tier: 'summary', single: true, lockable: true,
    fields: [
      f('phrase', 'Your Anchor: one structural noun phrase', 'textarea', { req: true, wordCheck: 'anchor', help: 'A thing, not an action. No improve, better, implement, train, communication, leadership or culture.' }),
      f('issues', 'Issues it explains', 'refs', { req: true, ref: 'issue', min: 2 }),
      f('trace', 'How it traces to a statement from each function', 'textarea', { strong: true })
    ], summary: d => d.phrase },

  workflow: { screen: 'flowmap', label: 'Workflow', tier: 'summary', single: true,
    fields: [
      f('name', 'The workflow', 'text', { req: true, help: 'One workflow, for example “retail order to dispatch”.' }),
      f('anchorLink', 'How it ties to your Anchor', 'textarea', { req: true }),
      f('cycleDays', 'One cycle takes how many days?', 'number', { req: true, max: 14, help: '2 weeks or less.' }),
      f('documented', 'The documented steps, in order', 'lines', { req: true }),
      f('real', 'The real steps you watched, in order', 'lines', { req: true, help: 'These become your flow steps when the flow is frozen.' })
    ], summary: d => d.name },

  run: { screen: 'flowmap', label: 'Live run', plural: 'Live runs', tier: 'summary', max: 10,
    fields: [
      f('date', 'Date of the run', 'date', { req: true, event: true }),
      f('ref', 'Order or job reference', 'text', { req: true }),
      f('note', 'Note', 'textarea')
    ], summary: d => d.ref },

  event: { screen: 'flowmap', label: 'Breakdown event', plural: 'Breakdown events', tier: 'summary',
    fields: [
      f('date', 'Date it happened', 'date', { req: true, event: true }),
      f('run', 'Live run', 'ref', { req: true, ref: 'run' }),
      f('step', 'Which step', 'text', { req: true }),
      f('what', 'What broke, as a fact', 'textarea', { req: true }),
      f('group', 'Failure group', 'text', { req: true, suggest: 'group', help: 'Repeats share one group name.' })
    ], summary: d => `${d.group}: ${d.what}` },

  fix: { screen: 'fixrun', label: 'Fix version', plural: 'Fix versions', tier: 'summary',
    fields: [
      f('version', 'Version', 'number', { req: true, min: 1 }),
      f('change', 'The smallest change', 'textarea', { req: true }),
      f('rejected', 'The bigger version you rejected', 'textarea', { req: true, strike: true }),
      f('outcome', 'Outcome', 'select', { req: true, opts: ['Running', 'Passed', 'Failed'], dflt: 'Running' })
    ], summary: d => `Version ${d.version}: ${d.change}` },

  fixrun: { screen: 'fixrun', label: 'Fix run', plural: 'Fix runs', tier: 'summary', witness: 'coach_or_partner',
    fields: [
      f('date', 'Date of the run', 'date', { req: true, event: true }),
      f('fixVersion', 'Fix version', 'number', { req: true, min: 1 }),
      f('cycle', 'Cycle number', 'number', { req: true, min: 1 }),
      f('transactions', 'Transactions in this run', 'number', { req: true, min: 1 }),
      f('events', 'Breakdown events in this run', 'number', { req: true, min: 0 }),
      f('rescue', 'Did the founder step in?', 'yesno', { req: true }),
      f('rescueWitnessed', 'If yes, was it witnessed?', 'yesno'),
      f('note', 'Note', 'textarea')
    ], summary: d => `Cycle ${d.cycle}, ${d.events} event${d.events == 1 ? '' : 's'} in ${d.transactions}` },

  card: { screen: 'decisions', label: 'Decision card', plural: 'Decision cards', tier: 'summary',
    fields: [
      f('step', 'Flow step', 'select', { req: true, list: 'flowSteps' }),
      f('seat', 'The one seat that decides', 'text', { req: true }),
      f('limitNumber', 'Limit: the number', 'text', { req: true, number: true, help: 'For example ₹25,000 or 2 days.' }),
      f('limitCondition', 'Limit: the condition', 'text', { req: true, wordCheck: 'decision' }),
      f('triggers', 'Escalation triggers you can measure', 'textarea', { req: true, wordCheck: 'decision' }),
      f('target', 'Escalation target: one seat', 'text', { req: true }),
      f('tested', 'Limit tested against a real decision', 'check', { strong: true }),
      f('testedNote', 'The real decision it was tested on', 'text', { strong: true })
    ], summary: d => `${d.step}: ${d.seat}` },

  override: { screen: 'overrides', label: 'Override', plural: 'Overrides', tier: 'summary', lateHours: 0, evidence: 'required',
    fields: [
      f('date', 'Date you stepped in', 'date', { req: true, event: true }),
      f('card', 'Decision card', 'ref', { req: true, ref: 'card' }),
      f('what', 'What you stepped in on', 'textarea', { req: true })
    ], summary: d => d.what },

  observation: { screen: 'overrides', label: 'Observed decision', plural: 'Observed decisions', tier: 'summary',
    fields: [
      f('date', 'Date', 'date', { req: true, event: true }),
      f('card', 'Decision card', 'ref', { req: true, ref: 'card' }),
      f('seatDecided', 'Did the seat decide?', 'yesno', { req: true }),
      f('withinLimit', 'Within the limit?', 'yesno', { req: true }),
      f('note', 'Note', 'text')
    ], summary: d => `Seat decided: ${d.seatDecided}` },

  weekcheck: { screen: 'overrides', label: 'Weekly check', plural: 'Weekly checks', tier: 'summary',
    fields: [
      f('date', 'Week ending', 'date', { req: true, event: true }),
      f('seatDecided', 'Did the seat decide?', 'yesno', { req: true }),
      f('escalationValid', 'Was escalation valid?', 'yesno', { req: true }),
      f('accountabilityStayed', 'Did accountability stay?', 'yesno', { req: true }),
      f('note', 'Note', 'textarea')
    ], summary: d => `Seat ${d.seatDecided}, escalation ${d.escalationValid}, accountability ${d.accountabilityStayed}` },

  order: { screen: 'order', label: 'Order', tier: 'financial', single: true, evidence: 'required',
    fields: [
      f('ref', 'Order or batch', 'text', { req: true }),
      f('invoiceNo', 'Invoice number', 'text', { req: true }),
      f('invoiceDate', 'Invoice date', 'date', { req: true, event: true }),
      f('revenue', 'Revenue excluding GST', 'money', { req: true, positive: true }),
      f('step', 'The delivery step that allowed the invoice', 'text', { req: true })
    ], summary: d => `${d.ref}, invoice ${d.invoiceNo}` },

  cost: { screen: 'costs', label: 'Cost', plural: 'Costs', tier: 'financial', evidence: 'required', lockable: true,
    fields: [
      f('date', 'Date', 'date', { req: true, event: true }),
      f('what', 'What it was', 'text', { req: true }),
      f('amount', 'Amount', 'money', { req: true, positive: true }),
      f('hidden', 'Hidden cost (not on the job card)?', 'yesno', { req: true }),
      f('exclude', 'Exclude it from the order?', 'yesno', { dflt: 'No' }),
      f('excludeReason', 'Why it is excluded', 'textarea', { help: 'Needed for every exclusion, with evidence.' })
    ], summary: d => d.what },

  margin_decision: { screen: 'costs', label: 'Margin decision', plural: 'Margin decisions', tier: 'financial', lockable: true,
    fields: [
      f('date', 'Date', 'date', { req: true, event: true }),
      f('decision', 'The decision', 'textarea', { req: true }),
      f('effect', 'How it changed the margin', 'text', { req: true })
    ], summary: d => d.decision },

  report_gap: { screen: 'costs', label: 'Report gap', plural: 'Report gaps', tier: 'financial', lockable: true, evidence: 'optional',
    fields: [
      f('report', 'What the report said', 'textarea', { req: true }),
      f('reality', 'What actually happened', 'textarea', { req: true }),
      f('explained', 'Why they differ', 'textarea', { strong: true })
    ], summary: d => d.report },

  leak: { screen: 'leaks', label: 'Leak', plural: 'Leaks', tier: 'financial', lockable: true,
    fields: [
      f('name', 'The leak', 'text', { req: true }),
      f('costs', 'Repeating costs in it', 'refs', { ref: 'cost' }),
      f('recurrence', 'Times it recurs in the flow', 'number', { req: true, min: 0 }),
      f('share', 'Share of the execution period affected (%)', 'number', { req: true, min: 0, max: 100 }),
      f('delayedInvoice', 'Did it delay the invoice?', 'yesno', { req: true }),
      f('delays', 'What it delays', 'text', { req: true }),
      f('distortion', 'Distortion severity', 'select', { req: true, opts: DISTORTION, help: 'How far visibility is compromised, not rupee size. HIGH needs strong evidence.' }),
      f('card', 'Linked decision card', 'ref', { ref: 'card', strong: true })
    ], summary: d => d.name },

  loop: { screen: 'loops', label: 'Loop', plural: 'Loops', tier: 'summary', max: 3,
    fields: [
      f('signal', 'Neutral signal name', 'text', { req: true }),
      f('leak', 'Locked leak it watches', 'ref', { req: true, ref: 'leak', lockedOnly: true }),
      f('seat', 'Seat that owns it', 'text', { req: true }),
      f('lagDays', 'Declared lag (days)', 'number', { req: true, min: 0 }),
      f('reviewDay', 'Review day', 'select', { req: true, opts: WEEKDAYS }),
      f('windowDays', 'Correction window (days)', 'number', { req: true, min: 0 }),
      f('reviewsPerWeek', 'Reviews a week', 'number', { req: true, min: 1, max: 3 }),
      f('minutesPerReview', 'Minutes per review', 'number', { req: true, min: 1, max: 30 }),
      f('escalationsPerWeek', 'Escalations a week', 'number', { req: true, min: 0, max: 1 }),
      f('agreed', 'Lag and correction window agreed with the loop owner', 'check', { strong: true })
    ], summary: d => d.signal },

  deviation: { screen: 'deviations', label: 'Deviation', plural: 'Deviations', tier: 'summary', evidence: 'required', quick: true,
    fields: [
      f('loop', 'Loop', 'ref', { req: true, ref: 'loop' }),
      f('kind', 'What happened', 'select', { req: true, opts: DEVIATION_KINDS }),
      f('date', 'Date', 'date', { req: true, event: true }),
      f('note', 'Note', 'text')
    ], summary: d => d.kind },

  loop_review: { screen: 'deviations', label: 'Loop review', plural: 'Loop reviews', tier: 'summary', witness: 'partner_review',
    fields: [
      f('date', 'Review date', 'date', { req: true, event: true }),
      f('loop', 'Loop', 'ref', { req: true, ref: 'loop' }),
      f('found', 'What the deviations show', 'textarea', { req: true }),
      f('correction', 'Correction made', 'textarea'),
      f('escalated', 'Escalated?', 'yesno', { dflt: 'No' }),
      f('resolved', 'A recurring deviation is resolved', 'check', { strong: true })
    ], summary: d => d.found },

  readiness_check: { screen: 'readiness', label: 'Readiness check', plural: 'Readiness checks', tier: 'private', system: true,
    fields: [], summary: d => d.result },

  initiative: { screen: 'initiative', label: 'Initiative', tier: 'private', single: true, lockable: true,
    fields: [
      f('change', 'The one change', 'textarea', { req: true }),
      f('driver', 'Profit driver (one leak)', 'ref', { req: true, ref: 'leak' }),
      f('indicator', 'Leading indicator', 'text', { req: true }),
      f('lagWeeks', 'Lag (weeks)', 'number', { req: true, min: 1, max: 8 }),
      f('hypothesis', 'Hypothesis', 'textarea', { req: true }),
      f('rollback', 'Rollback plan', 'textarea', { req: true }),
      f('launch', 'Launch date', 'date', { req: true }),
      f('rehearsed', 'Rollback rehearsed before launch', 'check', { strong: true }),
      f('rehearsedOn', 'Rehearsed on', 'date', { strong: true })
    ], summary: d => d.change },

  strain: { screen: 'strain', label: 'Weekly strain entry', plural: 'Weekly strain entries', tier: 'private',
    fields: [
      f('date', 'Week ending', 'date', { req: true, event: true }),
      f('progress', 'Progress this week', 'textarea', { req: true }),
      f('level', 'Strain', 'select', { req: true, opts: STRAIN_LEVELS }),
      f('buffer', 'Buffer', 'select', { req: true, opts: BUFFER_STATES }),
      f('containment', 'Containment', 'select', { opts: ['None', 'Opened', 'Closed'], dflt: 'None' }),
      f('rollback', 'Rollback triggered?', 'yesno', { dflt: 'No' }),
      f('early', 'Strain raised before results looked good', 'check', { strong: true })
    ], summary: d => `Strain ${d.level}, buffer ${d.buffer}` }
};

export const itemTypesForScreen = screen => Object.entries(ITEM_TYPES).filter(([, t]) => t.screen === screen).map(([id]) => id);
