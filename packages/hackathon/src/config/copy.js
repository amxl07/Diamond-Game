// Words the app shows that the engine needs. Each is the client's own wording where the spec has it (the source is
// named beside it); the rest is plain app copy. Copy rules: "Community", never "Hub" (U1); approved names exactly (U2).
import { SCAN_PLAN } from './generated/scan-plan.js';

export const COPY = {
  // L7, Mission 2 Block 7: shown when the owner locks the Anchor. It never blocks.
  lockNotice: 'Locking means that for this round you stop adding scans and stop looking for other Anchors.',
  // DEC-3: typed declarations, no signature. The owner types the sentence (HK-17).
  anchorDeclaration: 'I name this Anchor in my own words.',
  freezeDeclaration: 'This is now my official way of working.',
  // E9, Deliverable 3: shown when a person declines a Pain Scan.
  declined: SCAN_PLAN.behaviours.find(b => b.id === 'E9').text,
  // S6, Mission 3 Block 7: a standby week is never a penalty.
  standbyNotPenalty: 'Standby weeks are there for this.',
  // F9: the coach's system prompts, in the worksheets' words (B2L2 trace_method, B2L5 test log).
  memoryOnly: '“Memory only” is allowed but weaker: memory changes, records do not.',
  cleanLog: 'A log with no breaks should make you suspicious, not proud. Did you log every rescue, extra effort and workaround?',
  rescueAndEscalation: 'You answered Yes to both. Which was it? If your stated condition was met and used, that is the system working, not a rescue. If you stepped in because you had a feeling, that is a rescue. Answer one of them No.',
  // F11: self-check answers sit beside the notes and carry no penalty.
  selfCheck: 'A self-check answer carries no penalty. The notes decide.',
};
