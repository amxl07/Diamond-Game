// The reusable scorecard (Deliverable 3): the baseline (Day 1) and Checkpoints 1, 2 and 3, one per owner per stage,
// in that order (SC-S3). Six rows, P1 to P6, scored in whole numbers 0 to 5 (SC-S1, SC-S2). The owner self-rates, the
// coach confirms, and the evidence decides; the agreed score is the result (SC-S7).
//
//   hk_scorecards: { ownerId, cohortId, stage, missionId, status (Draft, Submitted, Agreed), rows,
//     owner_only_fires_this_week, owner_overrides_this_week, flagsOpen, history, createdAt, updatedAt, submittedAt,
//     agreedAt, coachId }
//   row: { code ('P1'), parameter, self_score, evidence_links [hk_records id], next_improvement,
//          coach_score, agreed_score, coach_reason }
//
// HK-27: a stage opens once the stage before it is submitted. The owner's part is read-only once submitted (L14),
// except a checkpoint the coach marked in a resubmission (R7). The coach scores a submitted checkpoint; with all six
// agreed scores set it is Agreed and read-only. The baseline is the owner's alone (D3-3).
import { refuse } from '@diamond/core/lib/util.js';
import { SCORECARD } from '../config/generated/scorecard.js';
import { RECORDS, SCORECARD_STAGES, IN_SCOPE, MISSIONS } from '../config/programme.js';
import { setting } from '../config/settings.js';
import { normalise, filled } from './fields.js';
import { scan } from './flags.js';
import { nowIso } from './access.js';
import { privateNames } from './records.js';
import { latestDay1 } from './day1.js';
import * as M from './missions.js';

export const STAGES = Object.keys(SCORECARD_STAGES);
const PARAMS = SCORECARD.parameters.map(p => p.code);
const FIELD = Object.fromEntries([...SCORECARD.header_fields, ...SCORECARD.row_fields].map(f => [f.name, f]));
const OWNER_ROW = ['self_score', 'evidence_links', 'next_improvement'], COACH_ROW = ['coach_score', 'agreed_score', 'coach_reason'];
const EARLIER = ['prior_baseline_score', 'prior_cp1_score', 'prior_cp2_score'];
const COUNTS = ['owner_only_fires_this_week', 'owner_overrides_this_week'];
const TARGETS = Object.fromEntries(SCORECARD.evidence_targets.map(t => [t.parameter, t.targets]));
const NAME = { baseline: 'baseline', checkpoint_1: 'Checkpoint 1', checkpoint_2: 'Checkpoint 2', checkpoint_3: 'Checkpoint 3' };
const pname = code => FIELD.parameter.choices.find(c => c.startsWith(code + ' '));
const label = n => FIELD[n].label;
const SCORE = { kind: 'number', min: 0, max: 5, integer: true };
const SCAN = { fields: [{ name: 'rows', kind: 'row_table', columns: [FIELD.next_improvement, FIELD.coach_reason] }] };

/* ---------------- stage limits (L14: the owner's score and the agreed score) ---------------- */
// stageLimits(stage, rows, baseline { P1: score }) -> { block: [limit], warn: [limit] }; limit = { rule, code, field, message }
export function stageLimits(stage, rows, baseline = {}) {
  const block = [], warn = [];
  const add = (list, r, field, message) => list.push({ rule: 'L14', code: r.code, field, message: `${NAME[stage]}: ${message}` });
  for (const r of rows) for (const field of ['self_score', 'agreed_score']) {
    const v = r[field], base = baseline[r.code];
    if (v == null) continue;
    const at = `${pname(r.code)}, ${label(field).toLowerCase()} ${v}`;
    if (stage === 'checkpoint_1') {
      if (r.code === 'P2' && v > 2) add(block, r, field, `${at}. P2 is 2 at most: a 3 needs the workflow to have held across real orders (Mission 4).`);
      if (['P3', 'P4', 'P5', 'P6'].includes(r.code) && base != null && v > base)
        add(setting('scorecard.cp1AboveBaseline') === 'block' ? block : warn, r, field, `${at}, is above your baseline of ${base}. Not done yet: it may stay at baseline.`); // D3-4
    }
    if (stage === 'checkpoint_2') {
      if (r.code === 'P4' && v > 2) add(block, r, field, `${at}. P4 is 2 at most: revenue moment evidenced but baseline not frozen.`);
      if (['P5', 'P6'].includes(r.code) && base != null && v > base) add(block, r, field, `${at}. ${r.code} stays at your baseline of ${base}: not started yet.`);
    }
    if (stage === 'checkpoint_3' && v === 5) add(block, r, field, `${at}. A 5 is blocked: the score is capped at 4.`);
  }
  const fourOn = setting('scorecard.cp3FourNeedsReasonOn') === 'agreed' ? 'agreed_score' : 'self_score'; // D3-2
  if (stage === 'checkpoint_3') for (const r of rows) if (r[fourOn] === 4 && !filled(r.coach_reason))
    add(block, r, 'coach_reason', `${pname(r.code)}: a 4 needs a written coach reason.`);
  return { block, warn };
}

// A self score of 3 or more needs at least one evidence link: a block at checkpoints, a warning at baseline (D3-3).
const unproven = rows => rows.filter(r => r.self_score >= 3 && !r.evidence_links.length)
  .map(r => ({ rule: 'L14', code: r.code, field: 'evidence_links', message: `${pname(r.code)}: a self score of 3 or more needs at least one evidence link.` }));

/* ---------------- reading ---------------- */
const blank = (owner, stage) => ({
  id: null, ownerId: owner.id, cohortId: owner.cohortId, stage, missionId: SCORECARD_STAGES[stage], status: 'Draft',
  rows: PARAMS.map(code => ({ code, parameter: pname(code), self_score: null, evidence_links: [], next_improvement: null, coach_score: null, agreed_score: null, coach_reason: null })),
  owner_only_fires_this_week: null, owner_overrides_this_week: null, flagsOpen: [], history: [], createdAt: null, updatedAt: null, submittedAt: null, agreedAt: null,
});
function stageOf(stage) {
  if (!STAGES.includes(stage)) refuse('input', `SC-S3 Stage: ${STAGES.join(', ')}.`);
  return stage;
}
const load = async (ctx, owner, stage) => (await ctx.store.one('hk_scorecards', { ownerId: owner.id, stage })) || blank(owner, stage);
const scoresOf = card => Object.fromEntries((card?.rows || []).map(r => [r.code, r.agreed_score ?? r.self_score]));
const total = (rows, k) => (rows.every(r => r[k] != null) ? rows.reduce((n, r) => n + r[k], 0) : null); // SC-S6

// SC-S4, SC-S8: earlier scores and counts sit beside this card, read-only. Day 1 counts come from D1V3.
export async function view(ctx, owner, stage) {
  const card = await load(ctx, owner, stageOf(stage)), i = STAGES.indexOf(stage);
  const earlier = await Promise.all(STAGES.slice(0, i).map(s => ctx.store.one('hk_scorecards', { ownerId: owner.id, stage: s })));
  const [base, cp1, cp2] = earlier.map(scoresOf);
  const d1 = (await latestDay1(ctx, owner.id, 'D1V3'))?.data || {};
  const links = await Promise.all(card.rows.flatMap(r => r.evidence_links).map(id => ctx.store.get('hk_records', id)));
  const mine = (await ctx.store.find('hk_records', { ownerId: owner.id })).sort((a, b) => a.recordId.localeCompare(b.recordId) || (a.instance ?? 0) - (b.instance ?? 0));
  const linked = Object.fromEntries(links.filter(Boolean).map(r => [r.id, { id: r.id, recordId: r.recordId, instance: r.instance, title: RECORDS[r.recordId].title }]));
  const counts = stage === 'baseline' && card.status === 'Draft' ? { owner_only_fires_this_week: d1.owner_only_fires ?? null, owner_overrides_this_week: d1.owner_overrides_total ?? null } : {};
  return {
    ...card, ...counts, stageName: NAME[stage],
    day1_fires: d1.owner_only_fires ?? null, day1_overrides: d1.owner_overrides_total ?? null,
    prior_outcomes: earlier.slice(1).filter(Boolean).map(c => ({ stage: c.stage, stageName: NAME[c.stage], fires: c.owner_only_fires_this_week, overrides: c.owner_overrides_this_week })),
    rows: card.rows.map(r => ({ ...r, evidence: r.evidence_links.map(id => linked[id]).filter(Boolean),
      ...(i >= 1 ? { prior_baseline_score: base?.[r.code] ?? null } : {}), ...(i >= 2 ? { prior_cp1_score: cp1?.[r.code] ?? null } : {}),
      ...(i >= 3 ? { prior_cp2_score: cp2?.[r.code] ?? null } : {}) })),
    total_self: total(card.rows, 'self_score'), total_coach: total(card.rows, 'coach_score'), total_agreed: total(card.rows, 'agreed_score'),
    evidenceTargets: Object.fromEntries(PARAMS.map(p => [p, TARGETS[p].filter(id => RECORDS[id]).map(id => ({ recordId: id, title: RECORDS[id].title }))])),
    // The owner's own records each parameter may link to, for the picker.
    evidenceOptions: Object.fromEntries(PARAMS.map(p => [p, mine.filter(r => TARGETS[p].includes(r.recordId))
      .map(r => ({ id: r.id, recordId: r.recordId, instance: r.instance, title: RECORDS[r.recordId].title + (r.instance ? ` ${r.instance}` : '') }))])),
  };
}

/* ---------------- writing ---------------- */
// SC-S3: a stage opens once the one before it is submitted. A checkpoint is written inside its mission (M3-G is
// Mission 3's), so the mission's own guard applies too (P7, L15, R7); Checkpoints 2 and 3 wait for Missions 6 and 9.
async function guard(ctx, owner, stage) {
  const i = STAGES.indexOf(stage), prev = i > 0 ? await ctx.store.one('hk_scorecards', { ownerId: owner.id, stage: STAGES[i - 1] }) : null;
  if (i > 0 && !['Submitted', 'Agreed'].includes(prev?.status))
    refuse('rule', `SC-S3 Submit your ${NAME[STAGES[i - 1]]} scorecard first. The order is baseline, then Checkpoints 1, 2 and 3.`);
  const missionId = SCORECARD_STAGES[stage];
  if (!missionId) return null;
  if (!IN_SCOPE.includes(missionId)) refuse('rule', `${NAME[stage]} is part of Mission ${MISSIONS.find(m => m.id === missionId).no}, which is not in the app yet.`);
  return (await M.guardWrite(ctx, owner, RECORDS['M3-G'])).m;
}

async function value(ctx, owner, row, k, raw) {
  if (k === 'evidence_links') {
    const r = normalise({ kind: 'link_list' }, raw);
    if (!r.ok) refuse('input', `${label(k)}: ${r.error}`);
    const ids = r.value || [], allowed = TARGETS[row.code].filter(id => RECORDS[id]);
    for (const id of ids) {
      const rec = await ctx.store.get('hk_records', id);
      if (!rec || rec.ownerId !== owner.id || !allowed.includes(rec.recordId))
        refuse('input', `${pname(row.code)}, ${label(k)}: link one of your ${allowed.map(x => RECORDS[x].title).join(', ') || 'records from a later mission'}.`);
    }
    return ids;
  }
  const r = normalise(k.endsWith('_score') ? SCORE : { kind: 'long_text' }, raw);
  if (!r.ok) refuse('input', `${k.endsWith('_score') ? 'SC-S2 ' : ''}${pname(row.code)}, ${label(k)}: ${r.error}`);
  return r.value;
}

async function setRows(ctx, owner, card, rows, mine, theirs, theirsRule) {
  if (rows != null && !Array.isArray(rows)) refuse('input', 'Send the six rows as a list.');
  for (const input of rows || []) {
    const row = card.rows.find(r => r.code === input?.parameter) || refuse('input', `SC-S1 Parameter: one of ${PARAMS.join(', ')}.`);
    for (const [k, v] of Object.entries(input)) {
      if (k === 'parameter') continue;
      if (EARLIER.includes(k)) refuse('rule', `SC-S4 ${label(k)}: earlier scores are shown here and cannot be changed.`);
      if (theirs.includes(k)) refuse('rule', `SC-S5 ${label(k)} is ${theirsRule}.`);
      if (!mine.includes(k)) refuse('input', `The scorecard has no field “${k}”.`);
      row[k] = await value(ctx, owner, row, k, v);
    }
  }
}

async function store(ctx, owner, card, stage, extra = {}) {
  const base = scoresOf(await ctx.store.one('hk_scorecards', { ownerId: owner.id, stage: 'baseline' }));
  const limits = stageLimits(stage, card.rows, stage === 'baseline' ? {} : base);
  if (limits.block.length) refuse('rule', 'L14 ' + limits.block.map(b => b.message).join(' '), { limits: limits.block });
  const flags = scan(SCAN, { rows: card.rows }, { privateNames: await privateNames(ctx, owner.id) }).map(({ row, ...f }) => ({ ...f, code: card.rows[row].code }));
  const at = nowIso(ctx);
  const next = { ...card, ...extra, flagsOpen: [...flags, ...limits.warn, ...(stage === 'baseline' ? unproven(card.rows) : [])], updatedAt: at };
  if (card.id) { next.history = [...card.history, { rows: (await ctx.store.get('hk_scorecards', card.id)).rows, at, by: ctx.user.id }]; await ctx.store.update('hk_scorecards', card.id, next); }
  else { const { id, ...row } = { ...next, createdAt: at }; Object.assign(next, await ctx.store.insert('hk_scorecards', row)); }
  return view(ctx, owner, stage);
}

export async function save(ctx, owner, a) {
  const stage = stageOf(a.stage), m = await guard(ctx, owner, stage), card = await load(ctx, owner, stage);
  const reopened = card.status === 'Submitted' && m?.state === 'Needs resubmission'; // R7: the coach marked it
  if (card.status !== 'Draft' && !reopened) refuse('rule', `L14 Your ${NAME[stage]} scorecard was submitted. It is read-only now.`);
  for (const k of COUNTS) if (k in a) {
    if (stage === 'baseline') refuse('input', `SC-S8 At baseline, ${label(k).toLowerCase()} comes from your Day 1 Baseline Profile.`);
    const r = normalise({ kind: 'number', min: 0, integer: true }, a[k]);
    if (!r.ok) refuse('input', `${label(k)}: ${r.error}`);
    card[k] = r.value;
  }
  await setRows(ctx, owner, card, a.rows, OWNER_ROW, COACH_ROW, 'written by your coach');
  return store(ctx, owner, card, stage);
}

export async function submit(ctx, owner, a) {
  const stage = stageOf(a.stage);
  await guard(ctx, owner, stage);
  const card = await load(ctx, owner, stage);
  if (card.status !== 'Draft') refuse('rule', `Your ${NAME[stage]} scorecard was submitted already.`);
  const gaps = [];
  for (const r of card.rows) if (r.self_score == null) gaps.push({ rule: 'SC-S1', code: r.code, field: 'self_score', message: `${pname(r.code)}: give your score.` });
  if (stage !== 'baseline') {
    for (const k of COUNTS) if (card[k] == null) gaps.push({ rule: 'P14', field: k, message: `${label(k)}: count from your notes. Enter 0 if none.` });
    for (const r of card.rows) if (!filled(r.next_improvement)) gaps.push({ rule: 'P14', code: r.code, field: 'next_improvement', message: `${pname(r.code)}: ${label('next_improvement').toLowerCase()}.` });
    gaps.push(...unproven(card.rows));
  }
  if (gaps.length) {
    const rules = [...new Set(gaps.map(g => g.rule))];
    refuse('rule', `${rules.join(' ')} Your ${NAME[stage]} scorecard is not ready to submit. ${gaps.slice(0, 3).map(g => g.message).join(' ')}${gaps.length > 3 ? ` And ${gaps.length - 3} more.` : ''}`, { gaps });
  }
  const d1 = stage === 'baseline' ? (await latestDay1(ctx, owner.id, 'D1V3'))?.data || {} : null; // SC-S8: baseline counts are Day 1's
  const counts = d1 ? { owner_only_fires_this_week: d1.owner_only_fires ?? null, owner_overrides_this_week: d1.owner_overrides_total ?? null } : {};
  return store(ctx, owner, card, stage, { ...counts, status: 'Submitted', submittedAt: nowIso(ctx) });
}

// The coach's scores (SC-S5): only the assigned coach (the function reaches the owner), only on a submitted checkpoint.
export async function score(ctx, owner, a) {
  const stage = stageOf(a.stage);
  if (stage === 'baseline' && setting('scorecard.baselineOwnerOnly')) refuse('rule', 'D3-3 The baseline scorecard is the owner\'s alone. It has no coach or agreed score.');
  const card = await load(ctx, owner, stage);
  if (card.status === 'Draft') refuse('rule', `The owner has not submitted the ${NAME[stage]} scorecard yet.`);
  if (card.status === 'Agreed') refuse('rule', `L14 The ${NAME[stage]} scorecard is agreed. It is read-only now.`);
  await setRows(ctx, owner, card, a.rows, COACH_ROW, OWNER_ROW, 'the owner\'s own');
  const agreed = card.rows.every(r => r.agreed_score != null); // S7: the agreed score is the result
  return store(ctx, owner, card, stage, { coachId: ctx.user.id, ...(agreed ? { status: 'Agreed', agreedAt: nowIso(ctx) } : {}) });
}
