// Stage 6: the habit loop. Items marked DRAFT were left open in the spec ("Decisions", Stage 6) or are the
// question bank still to be written (Stage 8 open item 6). Replace before the pilot.

export const HABIT = { pauseWeeksPerYear: 3, retrievalPerWeek: 2, spacedDays: [7, 30, 91], missedWeeksAlert: 2 };

// DRAFT: the spec says "3 quick questions" without wording.
export const BANDWIDTH_QUESTIONS = [
  { k: 'hours', q: 'How much time can you give the programme this week?', opts: ['Two hours or more', 'About an hour', 'Less than an hour'] },
  { k: 'urgent', q: 'Is something urgent taking over the week?', opts: ['No', 'A little', 'Yes, it is taking over'] },
  { k: 'load', q: 'How full does the week feel?', opts: ['Light', 'Normal', 'Overloaded'] }
];
// The last option of any question reads as overloaded.
export const bandwidthResult = a => {
  const reds = BANDWIDTH_QUESTIONS.filter(q => a && a[q.k] === q.opts[2]).length;
  const ambers = BANDWIDTH_QUESTIONS.filter(q => a && a[q.k] === q.opts[1]).length;
  return reds ? 'Overloaded' : ambers >= 2 ? 'Stretched' : 'Clear';
};

// Milkman barrier templates (Stage 6 §3).
export const BARRIERS = [
  { id: 'forgetting', name: 'Forgetting', template: 'If [existing routine], then I [tiny action].' },
  { id: 'overload', name: 'Overload', template: 'If I’m short of time, then I do only [one-minute version].' },
  { id: 'avoiding', name: 'Avoiding something uncomfortable', template: 'If I notice I’m putting off [task], then I do the first step for 2 minutes.' },
  { id: 'interruption', name: 'Interruption', template: 'If [interruption] happens, then I write one line and return to [task].' }
];
export const PILLAR_PLANS = {
  O: 'If I open the books this week, then I note revenue excluding GST before anything else.',
  P1: 'If a staff member finishes talking, then I write their exact sentence before I respond.',
  P2: 'If an order stalls, then I log the event before I step in.',
  P3: 'If someone brings me a decision, then I ask “whose seat is this?” before answering.',
  P4: 'If an invoice is raised, then I note which step allowed it.',
  P5: 'If it’s review day, then I check my loops before email.',
  P6: 'If I want to start a second change, then I write it in the backlog and wait for the gate.'
};

// Weekly themes by programme month (Stage 6 §5).
export const MONTH_THEMES = {
  1: ['My goal', 'NPR inputs', 'Find a CA', 'Pick people to interview'],
  2: ['Listen (interviews 1–4)', 'Listen (5–8)', 'Contradictions', 'Lock the Anchor'],
  3: ['Choose the workflow', 'Watch real runs', 'Group repeats', 'Design the smallest fix'],
  4: ['Run', 'Run', 'Witness and log', 'Freeze'],
  5: ['Decisions that return to me', 'Write the cards', 'Brief the team', 'Test'],
  6: ['Observe decisions', 'Log overrides', 'Check and certify', 'Pick one order'],
  7: ['Prove the sale', 'Real costs', 'Hidden costs and report gaps', 'Leaks and baseline'],
  8: ['Choose up to 3 signals', 'Link to leaks', 'Set loops', 'First review cycle'],
  9: ['Review cycle', 'Review cycle', 'Review cycle', 'Certify'],
  10: ['Readiness check', 'Choose the one change', 'Lock hypothesis and rollback', 'Launch'],
  11: ['Run', 'Log progress', 'Log strain', 'Mid-run review'],
  12: ['Run to the gate', 'Gate', 'NPR reading prep', 'Renewal']
};
// Which step a programme month belongs to, for the "current pillar" retrieval question.
export const MONTH_STEP = { 1: 'P1', 2: 'P1', 3: 'P2', 4: 'P2', 5: 'P3', 6: 'P3', 7: 'P4', 8: 'P5', 9: 'P5', 10: 'P6', 11: 'P6', 12: 'P6' };

// DRAFT retrieval bank: every answer is taken from the Specification, so it can be checked. A wrong answer is
// information, never a gate (Stage 6 §4). Replace with the Hub's bank.
export const RETRIEVAL = [
  { id: 'o1', step: 'O', q: 'What change in Business NPR counts as Improved?', a: 'At least +1.00 percentage point on the previous reading. 8.00% needs 9.00% or more. No rounding up.' },
  { id: 'o2', step: 'O', q: 'Which one-off items may be excluded from adjusted profit?', a: 'Asset sale gains and losses, grants, legal settlements unrelated to operations, prior-period corrections and insurance claims.' },
  { id: 'o3', step: 'O', q: 'Which readings need a signed CA statement?', a: 'The baseline, any reset baseline, and the reading that completes the chain.' },
  { id: 'p1a', step: 'P1', q: 'How many interviews does the log need, across how many functions?', a: '6 to 10 interviews, founder plus staff, across at least 3 functions.' },
  { id: 'p1b', step: 'P1', q: 'Which words fail the Anchor word check?', a: 'Improve, better, implement, train, communication, leadership and culture.' },
  { id: 'p1c', step: 'P1', q: 'What does each issue need before the Anchor can lock?', a: 'At least 3 linked contradictions from at least 2 people. At most 6 issues.' },
  { id: 'p1d', step: 'P1', q: 'Name the six structural absences.', a: 'See the P1 manual glossary.' },
  { id: 'p2a', step: 'P2', q: 'How long must a fix run before the flow can freeze?', a: 'At least 2 full cycles and 10 working days, each run witnessed.' },
  { id: 'p2b', step: 'P2', q: 'What makes a freeze window clean?', a: 'No failures across the window (for example 10 working days), events per transaction down, and no unwitnessed founder rescue.' },
  { id: 'p2c', step: 'P2', q: 'Does a failed version 2 cost you credit?', a: 'No. A failed version 2 earns the same credit as a first-try pass.' },
  { id: 'p3a', step: 'P3', q: 'What two parts make a decision limit?', a: 'A number plus a condition.' },
  { id: 'p3b', step: 'P3', q: 'When must a founder step-in be logged?', a: 'The same day, with evidence.' },
  { id: 'p3c', step: 'P3', q: 'Which phrases fail the decision card word check?', a: '“As required” and “if unsure”.' },
  { id: 'p4a', step: 'P4', q: 'Does the Flow Profit Ratio count toward the award?', a: 'No. It explains the Business NPR and never counts toward the award.' },
  { id: 'p4b', step: 'P4', q: 'When is a leak CRITICAL?', a: '8 or more recurrences, over 50% of the execution period, or any leak that delayed the invoice with 25%+ duration.' },
  { id: 'p4c', step: 'P4', q: 'What must every exclusion from the order have?', a: 'A reason and evidence.' },
  { id: 'p5a', step: 'P5', q: 'What is the load cap for loops?', a: 'At most 3 loops, at most 3 reviews a week, 30 minutes each, and 1 escalation.' },
  { id: 'p5b', step: 'P5', q: 'What makes a deviation a deviation?', a: 'The loop’s signal moved outside its line, or the review or correction did not happen in its window.' },
  { id: 'p5c', step: 'P5', q: 'How many cycles does each loop need before Rhythm Running?', a: 'At least 2 cycles per loop, with summaries reviewed.' },
  { id: 'p6a', step: 'P6', q: 'What must be true before an initiative starts?', a: 'One change, one profit driver (a leak), one leading indicator with a lag of 8 weeks or less, and a rollback plan, all locked.' },
  { id: 'p6b', step: 'P6', q: 'What triggers a rollback?', a: 'Major strain.' },
  { id: 'p6c', step: 'P6', q: 'What does the Cycle Closed gate need?', a: 'Duration longer than the lag, baseline intact, rhythm intact, evidence complete and no open containment.' }
];
