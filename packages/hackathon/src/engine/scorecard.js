// The scorecard (Deliverable 3): Checkpoint 1, one per owner (SC-S3). Checkpoints 2 and 3 left the Hackathon on 12
// December 2026 and belong to the Diamond Game (HK-65); cards saved for them stay in the table, unread. Six rows,
// P1 to P6, each scored as a whole number 0 to 5 (SC-S1, SC-S2). The coach alone enters them (HK-55): one score per
// parameter, the result, with an optional written reason. With all six set the card is Agreed and read-only (SC-S7,
// L14). There is no baseline stage (D3-3, retired 9 December 2026), and owners do not see the card for now.
//
//   hk_scorecards: { ownerId, cohortId, stage, missionId, status (Draft, Agreed), rows, flagsOpen, history,
//     createdAt, updatedAt, agreedAt, coachId }
//   row: { code ('P1'), parameter, agreed_score, coach_reason }
//
// Cards written before HK-55 may also hold the owner's self scores, evidence links, next improvements and counts, a
// Submitted status, or the baseline stage. Nothing is deleted: they stay as they are, and only the coach's fields are
// read.
import { refuse } from '@diamond/core/lib/util.js';
import { SCORECARD } from '../config/generated/scorecard.js';
import { SCORECARD_STAGES } from '../config/programme.js';
import { normalise } from './fields.js';
import { scan } from './flags.js';
import { nowIso } from './access.js';
import { privateNames } from './records.js';
import * as M from './missions.js';

export const STAGES = Object.keys(SCORECARD_STAGES);
const PARAMS = SCORECARD.parameters.map(p => p.code);
const FIELD = Object.fromEntries([...SCORECARD.header_fields, ...SCORECARD.row_fields].map(f => [f.name, f]));
const ROW = ['agreed_score', 'coach_reason'];
const EARLIER = ['prior_cp1_score', 'prior_cp2_score'];
const NAME = { checkpoint_1: 'Checkpoint 1' };
const pname = code => FIELD.parameter.choices.find(c => c.startsWith(code + ' '));
const SCORE = { kind: 'number', min: 0, max: 5, integer: true };
const SCAN = { fields: [{ name: 'rows', kind: 'row_table', columns: [FIELD.coach_reason] }] };

/* ---------------- stage limits (L14) ---------------- */
// stageLimits(stage, rows) -> [limit]; limit = { rule, code, field, message }. Each one refuses the save.
export function stageLimits(stage, rows) {
  const out = [];
  const add = (r, field, message) => out.push({ rule: 'L14', code: r.code, field, message: `${NAME[stage]}: ${message}` });
  for (const r of rows) {
    const v = r.agreed_score;
    if (v == null) continue;
    const at = `${pname(r.code)}, score ${v}`;
    if (stage === 'checkpoint_1' && r.code === 'P2' && v > 2) add(r, 'agreed_score', `${at}. P2 is 2 at most: a 3 needs the workflow to have held across real orders (Mission 4).`);
  }
  return out;
}

/* ---------------- reading ---------------- */
const blank = (owner, stage) => ({
  id: null, ownerId: owner.id, cohortId: owner.cohortId, stage, missionId: SCORECARD_STAGES[stage], status: 'Draft',
  rows: PARAMS.map(code => ({ code, parameter: pname(code), agreed_score: null, coach_reason: null })),
  flagsOpen: [], history: [], createdAt: null, updatedAt: null, agreedAt: null, coachId: null,
});
function stageOf(stage) {
  if (!STAGES.includes(stage)) refuse('input', `SC-S3 Stage: ${STAGES.join(', ')}.`);
  return stage;
}
const load = async (ctx, owner, stage) => (await ctx.store.one('hk_scorecards', { ownerId: owner.id, stage })) || blank(owner, stage);
const total = rows => (rows.every(r => r.agreed_score != null) ? rows.reduce((n, r) => n + r.agreed_score, 0) : null); // SC-S6

// Only the coach's fields are shown. SC-S4's earlier scores have nothing to show: Checkpoint 1 is the first and only one.
export async function view(ctx, owner, stage) {
  const card = await load(ctx, owner, stageOf(stage));
  return {
    id: card.id, ownerId: owner.id, stage, stageName: NAME[stage], missionId: SCORECARD_STAGES[stage],
    status: card.status === 'Agreed' ? 'Agreed' : 'Draft', agreedAt: card.agreedAt ?? null, updatedAt: card.updatedAt ?? null,
    flagsOpen: (card.flagsOpen || []).filter(f => f.field === 'coach_reason'),
    rows: card.rows.map(r => ({ code: r.code, parameter: r.parameter, agreed_score: r.agreed_score ?? null, coach_reason: r.coach_reason ?? null })),
    total: total(card.rows),
  };
}

/* ---------------- writing ---------------- */
// A checkpoint belongs to its mission: it can be scored once the owner reaches that mission.
async function guard(ctx, owner, stage) {
  const missionId = SCORECARD_STAGES[stage], no = M.missionOf(missionId).no;
  if ((await M.missionRow(ctx, owner, missionId)).state === 'Locked') refuse('rule', `${NAME[stage]} is scored in Mission ${no}. The owner has not reached it yet.`);
}

function value(row, k, raw) {
  const r = normalise(k === 'agreed_score' ? SCORE : { kind: 'long_text' }, raw);
  if (!r.ok) refuse('input', `${k === 'agreed_score' ? 'SC-S2 ' : ''}${pname(row.code)}, ${k === 'agreed_score' ? 'Score' : FIELD[k].label}: ${r.error}`);
  return r.value;
}

function setRows(card, rows) {
  if (!Array.isArray(rows)) refuse('input', 'Send the rows as a list.');
  for (const input of rows) {
    const row = card.rows.find(r => r.code === input?.parameter) || refuse('input', `SC-S1 Parameter: one of ${PARAMS.join(', ')}.`);
    for (const [k, v] of Object.entries(input)) {
      if (k === 'parameter') continue;
      if (EARLIER.includes(k)) refuse('rule', `SC-S4 ${FIELD[k].label}: earlier scores are shown here and cannot be changed.`);
      if (!ROW.includes(k)) refuse('input', `HK-55 The scorecard takes a score and a written reason for each parameter. It has no field “${k}”.`);
      row[k] = value(row, k, v);
    }
  }
}

// The coach's scores (SC-S5, HK-55): only the assigned coach (the function reaches the owner).
export async function score(ctx, owner, a) {
  const stage = stageOf(a.stage);
  await guard(ctx, owner, stage);
  const card = await load(ctx, owner, stage);
  if (card.status === 'Agreed') refuse('rule', `L14 The ${NAME[stage]} scorecard is agreed. It is read-only now.`);
  setRows(card, a.rows);
  const limits = stageLimits(stage, card.rows);
  if (limits.length) refuse('rule', 'L14 ' + limits.map(b => b.message).join(' '), { limits });
  const flags = scan(SCAN, { rows: card.rows }, { privateNames: await privateNames(ctx, owner.id) }).map(({ row, ...f }) => ({ ...f, code: card.rows[row].code }));
  const at = nowIso(ctx), agreed = card.rows.every(r => r.agreed_score != null); // SC-S7: the six scores are the result
  const next = { ...card, coachId: ctx.user.id, status: agreed ? 'Agreed' : 'Draft', ...(agreed ? { agreedAt: at } : {}), flagsOpen: flags, updatedAt: at };
  if (card.id) {
    next.history = [...(card.history || []), { rows: (await ctx.store.get('hk_scorecards', card.id)).rows, at, by: ctx.user.id }];
    await ctx.store.update('hk_scorecards', card.id, next);
  } else { const { id, ...row } = { ...next, createdAt: at }; await ctx.store.insert('hk_scorecards', row); }
  return view(ctx, owner, stage);
}
