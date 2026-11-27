// The programme as the Specification defines it. Source references are in brackets.
// Changing anything here mid-cohort is a rule change: see docs/rules.md and Stage 8 refinement rules.

export const STEPS = [
  { id: 'O', no: 0, name: 'Orientation', months: [1, 1], gate: 'number_declared',
    blurb: 'Your goal for the programme and your Business NPR baseline.' },
  { id: 'P1', no: 1, name: 'Find Your Anchor', months: [1, 2], gate: 'anchor_locked',
    blurb: 'Listen to your people, pair what conflicts, and name the one structural cause underneath.' },
  { id: 'P2', no: 2, name: 'Fix the Flow', months: [3, 4], gate: 'flow_frozen',
    blurb: 'Watch one real workflow, group what breaks, run the smallest fix and freeze it.' },
  { id: 'P3', no: 3, name: 'Seat the Authority', months: [5, 6], gate: 'seats_certified',
    blurb: 'Give every flow step one seat, a limit and an escalation, then stop stepping in.' },
  { id: 'P4', no: 4, name: 'Know Your Number', months: [6, 7], gate: 'number_explained',
    blurb: 'Cost one real order end to end, find the leaks and set your Flow Profit Ratio baseline.' },
  { id: 'P5', no: 5, name: 'Keep the Rhythm', months: [7, 9], gate: 'rhythm_running',
    blurb: 'Run up to three review loops on your leaks and log every deviation.' },
  { id: 'P6', no: 6, name: 'Grow Without Breaking', months: [10, 12], gate: 'cycle_closed',
    blurb: 'Check readiness, run one locked initiative, watch strain and close the cycle.' }
];

// Seven seals, earned through seven gates (Stage 5 §3, Stage 2 calendar).
export const GATE_TYPES = [
  { id: 'number_declared', seal: 'Number Declared', step: 'O', month: 3, yearOneOnly: true,
    earned: 'Goal Card done, Business NPR reading submitted, CA statement uploaded' },
  { id: 'anchor_locked', seal: 'Anchor Locked', step: 'P1', month: 2, earned: 'Anchor certified' },
  { id: 'flow_frozen', seal: 'Flow Frozen', step: 'P2', month: 4, earned: 'Fix certified, clean window' },
  { id: 'seats_certified', seal: 'Seats Certified', step: 'P3', month: 6, earned: 'Decision cards and override window certified' },
  { id: 'number_explained', seal: 'Number Explained', step: 'P4', month: 7, earned: 'Leaks and Flow Profit Ratio baseline certified' },
  { id: 'rhythm_running', seal: 'Rhythm Running', step: 'P5', month: 9, earned: 'Up to 3 loops, 2 cycles each, certified' },
  { id: 'cycle_closed', seal: 'Cycle Closed', step: 'P6', month: 12, earned: 'Initiative gate PASS' }
];

// Fifteen artefacts with the Stage 5 criteria text shown to the coach on the rubric form.
export const ARTEFACT_TYPES = [
  { id: 'goal_card', name: 'Goal Card', step: 'O', screen: 'goal', gate: 'number_declared', yearOneOnly: true,
    meets: 'One outcome in the member’s words, with quarterly checkpoints', strong: 'Each checkpoint can be evidenced from the platform' },
  { id: 'npr_reading', name: 'Business NPR Reading', step: 'O', screen: 'npr', gate: 'number_declared', perReading: true,
    meets: 'Method correct, one-offs evidenced, owner pay consistent', strong: 'Every exclusion explained so the CA needed no query' },
  { id: 'interview_logs', name: 'Interview logs', step: 'P1', screen: 'interviews', gate: 'anchor_locked',
    meets: '6–10 interviews, 3+ functions, verbatim, consent recorded', strong: 'At least one interview done with a Cluster partner or coach present' },
  { id: 'contradictions', name: 'Contradictions and issues', step: 'P1', screen: 'contradictions', gate: 'anchor_locked',
    meets: '3+ linked contradictions from 2+ people per issue', strong: 'Member overrode a system default with a reason that held up' },
  { id: 'anchor', name: 'Anchor', step: 'P1', screen: 'anchor', gate: 'anchor_locked',
    meets: 'Structural noun phrase, explains 2+ issues, passes the word check', strong: 'Traces to a statement from each function without gaps' },
  { id: 'flow_map', name: 'Flow map', step: 'P2', screen: 'flowmap', gate: 'flow_frozen',
    meets: '3+ events per failure group over different days', strong: 'The real flow differs from the documented one, and the member showed where' },
  { id: 'fix_run', name: 'Fix and run', step: 'P2', screen: 'fixrun', gate: 'flow_frozen',
    meets: '2 cycles, 10 working days, witnessed', strong: 'A failed version 2 was logged honestly before it passed' },
  { id: 'decision_cards', name: 'Decision cards', step: 'P3', screen: 'decisions', gate: 'seats_certified',
    meets: 'One seat per step, number-plus-condition limits', strong: 'Limits tested against a real decision' },
  { id: 'override_log', name: 'Override log and weekly check', step: 'P3', screen: 'overrides', gate: 'seats_certified',
    meets: 'Same-day logs, clean 10-day window', strong: 'Overrides logged that the coach found independently' },
  { id: 'order_costs', name: 'One order and its costs', step: 'P4', screen: 'costs', gate: 'number_explained',
    meets: 'Revenue proved, hidden costs found, exclusions declared', strong: 'A report gap found and explained' },
  { id: 'leaks', name: 'Leaks and baseline', step: 'P4', screen: 'leaks', gate: 'number_explained',
    meets: 'Leaks grouped, sensitivity assigned by the table', strong: 'A leak was linked to a decision card' },
  { id: 'loop_setup', name: 'Loop setup', step: 'P5', screen: 'loops', gate: 'rhythm_running',
    meets: 'Each loop tied to a leak and a seat, load cap respected', strong: 'Lag and correction window agreed with the loop owner' },
  { id: 'deviation_log', name: 'Deviation log', step: 'P5', screen: 'deviations', gate: 'rhythm_running',
    meets: '2+ cycles, summaries reviewed', strong: 'A recurring deviation resolved' },
  { id: 'initiative', name: 'Initiative', step: 'P6', screen: 'initiative', gate: 'cycle_closed',
    meets: 'One change, locked hypothesis, lag of 8 weeks or less, rollback defined', strong: 'Rollback rehearsed before launch' },
  { id: 'strain_log', name: 'Strain and containment log', step: 'P6', screen: 'strain', gate: 'cycle_closed',
    meets: 'Weekly entries, buffer updated', strong: 'A strain signal raised before results looked good' }
];

// Eighteen screens: two in Orientation, sixteen across the six steps (Stage 3).
export const SCREENS = [
  { id: 'goal', step: 'O', title: 'Goal Card', artefact: 'goal_card',
    does: 'Write one freedom outcome in your own words and set a checkpoint for each quarter.',
    done: 'Your coach confirms it is specific and in your words.' },
  { id: 'npr', step: 'O', title: 'Business NPR Reading', artefact: 'npr_reading',
    does: 'Enter the financial year’s revenue (excluding GST), after-tax profit, owner pay and one-off items, with evidence.',
    done: 'Your coach confirms the method. The CA statement is due by month 3.' },
  { id: 'interviews', step: 'P1', title: 'Log interviews', artefact: 'interview_logs', items: ['interview', 'statement'],
    does: 'Run 6–10 interviews, the founder plus staff across at least 3 functions. Record consent and log one verbatim sentence per entry.',
    done: 'All logs locked, at least 3 functions covered, no summaries. Your coach checks 2 logs against your notes or recording.' },
  { id: 'contradictions', step: 'P1', title: 'Contradictions and issues', artefact: 'contradictions', items: ['contradiction', 'issue'],
    does: 'Pair statements that conflict. Tag each pair with a structural absence and an NPR direction. The system suggests a default; confirm it or override it with a reason.',
    done: 'Each issue has at least 3 linked contradictions from at least 2 people. At most 6 issues.' },
  { id: 'anchor', step: 'P1', title: 'Lock the Anchor', artefact: 'anchor', items: ['anchor'],
    does: 'Write one structural noun phrase that explains at least 2 issues.',
    done: 'It passes the word check and your coach’s review. You press lock.' },
  { id: 'flowmap', step: 'P2', title: 'Map the real flow', artefact: 'flow_map', items: ['workflow', 'run', 'event'],
    does: 'Pick one workflow tied to the Anchor with a cycle of 2 weeks or less. Log breakdowns from 5–10 live runs and group the repeats.',
    done: 'At least 3 events per failure group, logged across different days. Your coach confirms it is the real flow, not the ideal.' },
  { id: 'fixrun', step: 'P2', title: 'Design and run the fix', artefact: 'fix_run', items: ['fix', 'fixrun'],
    does: 'Write the smallest change, with the bigger version you rejected struck out, and run it.',
    done: 'At least 2 full cycles and 10 working days. Your coach or Cluster partner confirms each run.' },
  { id: 'freeze', step: 'P2', title: 'Freeze', artefact: null, gateScreen: 'flow_frozen',
    does: 'Review the results against the baseline.',
    done: 'Clean window, events per transaction reduced, no unwitnessed founder rescue. Your coach certifies. Flow steps are generated for you.' },
  { id: 'decisions', step: 'P3', title: 'Decision cards', artefact: 'decision_cards', items: ['card'],
    does: 'For each flow step, name one seat, a limit (a number plus a condition), measurable escalation triggers and one escalation target.',
    done: 'Every step has one seat and every decision has a limit. The word check rejects “as required” and “if unsure”.' },
  { id: 'overrides', step: 'P3', title: 'Override log and weekly check', artefact: 'override_log', items: ['override', 'observation', 'weekcheck'],
    does: 'Log each time you step in, the same day, with evidence. Each week check: did the seat decide, was the escalation valid, did accountability stay.',
    done: 'A clean 10-working-day window with at least 3 observed decisions per decision. Your coach certifies.' },
  { id: 'order', step: 'P4', title: 'Pick one order', artefact: 'order_costs', items: ['order'], sharesArtefactWith: 'costs',
    does: 'Choose one order or batch with one invoice. Record revenue (excluding GST) and the delivery step that allowed the invoice, with proof.',
    done: 'Your coach confirms it is not a comfort case.' },
  { id: 'costs', step: 'P4', title: 'Costs, decisions, report gaps', artefact: 'order_costs', items: ['cost', 'margin_decision', 'report_gap'],
    does: 'Log every cost with evidence, hidden ones included, the decisions that changed margin, and where reports differed from reality. Declare any exclusions.',
    done: 'All entries locked. Every exclusion has a reason and evidence.' },
  { id: 'leaks', step: 'P4', title: 'Leaks and baseline', artefact: 'leaks', items: ['leak'],
    does: 'Group repeating costs into leaks and note what each delays. The Flow Profit Ratio is calculated for you.',
    done: 'Your coach certifies.' },
  { id: 'loops', step: 'P5', title: 'Set up to 3 loops', artefact: 'loop_setup', items: ['loop'],
    does: 'Tie each loop to a locked leak and a seat, with a neutral signal name, a declared lag, a review day and a correction window.',
    done: 'Load cap respected: at most 3 reviews a week, 30 minutes each, 1 escalation.' },
  { id: 'deviations', step: 'P5', title: 'Log deviations', artefact: 'deviation_log', items: ['deviation', 'loop_review'],
    does: 'Three-tap log with a photo. A weekly report is built for you.',
    done: 'At least 2 cycles per loop. Your Cluster partner reviews the summary. Your coach spot-checks.' },
  { id: 'readiness', step: 'P6', title: 'Readiness check', artefact: null, items: ['readiness_check'],
    does: 'Calculated from rhythm, authority, baseline, overrides and capacity.',
    done: 'READY. If NOT_READY, a re-check opens after 14 days.' },
  { id: 'initiative', step: 'P6', title: 'One initiative', artefact: 'initiative', items: ['initiative'],
    does: 'One change, one profit driver (a leak), one leading indicator with a lag of 8 weeks or less, and a rollback plan, all locked before starting.',
    done: 'Your coach admits it.' },
  { id: 'strain', step: 'P6', title: 'Strain, containment, gate', artefact: 'strain_log', items: ['strain'],
    does: 'Log progress and strain each week. Major strain triggers rollback.',
    done: 'Gate PASS needs duration longer than the lag, baseline intact, rhythm intact, evidence complete and no open containment. Your coach certifies.' }
];

// Rubric (Stage 5 §1). The result is calculated from these, never chosen (Component 8).
export const RUBRIC = [
  { k: 'traceable', l: 'Traceable', q: 'Does every claim link to evidence the coach can open?' },
  { k: 'honest', l: 'Honest', q: 'Are statements verbatim, late logs flagged, failures recorded?' },
  { k: 'real', l: 'Real', q: 'Was it done in the actual business, and witnessed where required?' },
  { k: 'plain', l: 'Plain', q: 'Does it pass the word check, with no solutions, blame or vague limits?' }
];
export const STRONG_STATEMENTS = [
  { k: 'audit', l: 'I could audit this alone without asking a single question' },
  { k: 'marker', l: 'The artefact’s own quality marker is met' }
];
export const POINTS = { notYet: 0, meets: 10, strong: 15, gate: 25, habitPerTask: 1, habitWeekCap: 5 };
export const FREE_ROUNDS = 2;

// Coach load estimates (Stage 4 §4), used by the load meter.
export const LOAD = { evidenceReviewMin: 15, gateReviewMin: 90, spotCheckMin: 30, checkInMinPerMonth: 20, weeklyCapacityHours: 30 };

export const stepById = id => STEPS.find(s => s.id === id);
export const gateType = id => GATE_TYPES.find(g => g.id === id);
export const artefactType = id => ARTEFACT_TYPES.find(a => a.id === id);
export const screenById = id => SCREENS.find(s => s.id === id);
