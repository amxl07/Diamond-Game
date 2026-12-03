// B1L1 Fires as Facts. Ported from the worksheet's custom_logic_source; messages word for word.
// Each module in this folder holds one worksheet's custom flags (flags: key -> text -> message, '' for none)
// and, where the worksheet has one, its custom completeness rule (extra: values -> { missing, notes }).
const INTERP = /\b(communicat\w*|poor|bad|issues?|attitude|ownership|commitment|careless\w*|lazy|doesn['’]?t care|don['’]?t care)\b/i;

export const flags = {
  fact: t => INTERP.test(t) ? 'This sounds like an interpretation. Write what actually happened, on which date, at which seat.' : '',
  datefact: t => (t && !/\d/.test(t) && !/not\s+proven/i.test(t)) ? 'Write a real date from your notes, or “not proven”. Words like “usually” or “last week” are not dates.' : '',
};
