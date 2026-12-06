// HK-38: refusals keep their rule IDs ("R2 The resubmission window closed…") for coaches, admins and the tests; the
// owner's screens show the words only. ruleIds splits the leading IDs from the message. It imports nothing, so the web
// app's main bundle can use it.
const RULE_IDS = /^((?:(?:SC-S\d+|HK-\d+|DEC-\d+|D\d-\d|[A-Z]{1,2}\d{1,2})\s+)+)/;
export function ruleIds(message) {
  const text = String(message ?? ''), m = text.match(RULE_IDS);
  return m ? { ids: m[1].trim().split(/\s+/), text: text.slice(m[1].length) } : { ids: [], text };
}
