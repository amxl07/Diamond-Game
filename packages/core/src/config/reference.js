// Reference lists. Items marked PLACEHOLDER are not defined in the supplied documents and must be
// replaced by the Hub before the pilot (Admin → Reference lists). Everything else is from the spec.

// PLACEHOLDER: the six structural absences live in the P1 manual (Stage 8 open item 4), which was not supplied.
// Each has a default NPR direction so the system can suggest one (Stage 3, Contradictions and issues).
export const DEFAULT_ABSENCES = [
  { id: 'abs1', name: 'No single owner for the step', direction: 'Pushes cost up', keywords: ['nobody', 'no one', 'whose job', 'owner', 'everyone'] },
  { id: 'abs2', name: 'No agreed standard', direction: 'Pushes cost up', keywords: ['standard', 'rework', 'redo', 'quality', 'wrong'] },
  { id: 'abs3', name: 'No clear handoff', direction: 'Pulls revenue down', keywords: ['handoff', 'hand over', 'waiting', 'waited', 'passed', 'reached'] },
  { id: 'abs4', name: 'No decision limit', direction: 'Pushes cost up', keywords: ['approve', 'approval', 'decide', 'permission', 'ask me', 'discount'] },
  { id: 'abs5', name: 'No feedback signal', direction: 'Pulls revenue down', keywords: ['found out', 'nobody told', 'complaint', 'late', 'missed'] },
  { id: 'abs6', name: 'No reliable record', direction: 'Both', keywords: ['record', 'register', 'count', 'report', 'stock', 'book'] }
];
export const NPR_DIRECTIONS = ['Pulls revenue down', 'Pushes cost up', 'Both'];

export const FUNCTIONS = ['Founder', 'Sales', 'Operations', 'Production', 'Purchase', 'Stores', 'Delivery', 'Accounts', 'Customer service', 'HR and admin', 'Other'];

// Stage 4 §2 rule 2: only these one-offs may be excluded. "Other, explain" from Component 3.
export const ONE_OFF_CATEGORIES = ['Asset sale gain or loss', 'Grant', 'Legal settlement unrelated to operations', 'Prior-period correction', 'Insurance claim', 'Other, explain'];

// Word checks (Stage 3).
export const ANCHOR_BANNED = ['improve', 'better', 'implement', 'train', 'communication', 'leadership', 'culture'];
export const DECISION_BANNED = ['as required', 'if unsure'];

// Stage 4 §3 sensitivity: take the higher of the two measures.
export const SENSITIVITY = [
  { level: 'LOW', recurrence: '1–2 times', duration: 'Under 10%' },
  { level: 'MODERATE', recurrence: '3–4 times', duration: '10–25%' },
  { level: 'HIGH', recurrence: '5–7 times', duration: '25–50%' },
  { level: 'CRITICAL', recurrence: '8 or more, or any leak that delayed the invoice with 25%+ duration', duration: 'Over 50%' }
];
export const DISTORTION = ['LOW', 'MEDIUM', 'HIGH'];

export const DEVIATION_KINDS = ['Signal outside the line', 'Review missed', 'Correction late'];
export const STRAIN_LEVELS = ['None', 'Minor', 'Major'];
export const BUFFER_STATES = ['OK', 'LOW', 'NO_BUFFER'];
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
