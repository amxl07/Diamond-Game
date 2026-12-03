// B2L1 Flow Choice. Ported from the worksheet's custom_logic_source; messages word for word.
const SOL = /\b(improve|fix|communication|training|leadership|discipline|culture|should|we need|need to)\b/i;
const WHOLE = /\b(whole|entire|everything|all (of )?(my|our)|every)\b/i;

export const flags = {
  anchor: t => {
    const m = [];
    if (SOL.test(t)) m.push('This sounds like a solution or a recommendation. Say what is missing, not what to do.');
    if (/[.!?]\s+\S/.test(t)) m.push('An Anchor is one sentence.');
    return m.join(' ');
  },
  nosol: t => SOL.test(t) ? 'Say where your Anchor shows up in the work, not what you would fix.' : '',
  flowname: t => WHOLE.test(t) ? 'One workflow, not the whole business. Name a single flow with a start and an end.' : '',
};
