// Engine core: access (the three checks), Evidence Ledger, points, the artefact ladder, reviews, gates and seals.
// Every function takes ctx = { store, blobs, now(), user } and is called only from a backend function.
import { STEPS, GATE_TYPES, ARTEFACT_TYPES, SCREENS, RUBRIC, POINTS, FREE_ROUNDS, stepById, gateType, artefactType, screenById } from '../config/programme.js';
import { ITEM_TYPES } from '../config/items.js';
import { DEFAULT_ABSENCES, ANCHOR_BANNED, DECISION_BANNED } from '../config/reference.js';
import { refuse, istDate, addDays, diffDays, endOfProgrammeMonth, workingDaysBetween, backWorkingDays, bannedHits, hasNumber, ratioHundredths, seededPick } from '../lib/util.js';

export const SETTINGS_DEFAULT = { id: 'main', blindCall: true, capacityHours: 30, demoClockOffsetDays: 0 };
export const today = ctx => istDate(ctx.now());
export const nowIso = ctx => new Date(ctx.now()).toISOString();

export async function settings(ctx) { return (await ctx.store.get('settings', 'main')) || SETTINGS_DEFAULT; }
export async function absences(ctx) { const l = await ctx.store.get('lists', 'absences'); return (l && l.values) || DEFAULT_ABSENCES; }
export async function audit(ctx, action, detail, memberId) {
  await ctx.store.insert('audit', { userId: ctx.user ? ctx.user.id : null, role: ctx.user ? ctx.user.role : 'public', action, detail: detail || '', memberId: memberId || null, at: nowIso(ctx) });
}
export async function viewLog(ctx, memberId, what, ref) {
  await ctx.store.insert('viewLog', { userId: ctx.user.id, role: ctx.user.role, memberId, what, ref: ref || null, at: nowIso(ctx) });
}

/* ================= ACCESS: check 3, "is this record yours or assigned to you?" ================= */
export async function engagementsOf(ctx, memberId) { return (await ctx.store.find('engagements', { memberId })).sort((a, b) => a.no - b.no); }
export async function currentEngagement(ctx, memberId) { const e = await engagementsOf(ctx, memberId); return e.filter(x => x.status === 'Active').pop() || e[e.length - 1] || null; }
const DENY = 'Not found, or this member is not assigned to you.';

// tier: 'financial' | 'private' | 'summary' | 'raw' | 'status'. Returns { member, eng } or refuses.
export async function reach(ctx, memberId, tier, opts = {}) {
  const u = ctx.user;
  const member = memberId ? await ctx.store.get('members', memberId) : null;
  if (!member) refuse('assign', DENY);
  const eng = await currentEngagement(ctx, member.id);
  if (!eng) refuse('assign', DENY);
  if (u.role === 'member') { if (u.memberId !== member.id) refuse('assign', DENY); return { member, eng }; }
  if (u.role === 'coach') {
    if (eng.coachId !== u.id) refuse('assign', DENY);
    if (tier === 'financial' && !opts.quiet) await viewLog(ctx, member.id, opts.what || 'Viewed financial data', opts.ref);
    return { member, eng };
  }
  if (u.role === 'partner') {
    if (eng.partnerId !== u.id) refuse('assign', DENY);
    if (tier === 'financial') refuse('wall', 'The financial wall: Cluster partners never see figures or financial files.');
    if (tier === 'private') refuse('role', 'This is held between the member and their coach.');
    if (tier === 'raw' && !opts.coInterviewed) refuse('role', 'Raw interview logs are open to a Cluster partner only for interviews they joined.');
    return { member, eng };
  }
  if (u.role === 'admin') {
    if ((tier === 'financial' || tier === 'raw' || tier === 'private') && !opts.quiet) await viewLog(ctx, member.id, opts.what || 'Admin viewed ' + tier + ' data', opts.ref);
    return { member, eng };
  }
  refuse('assign', DENY);
}
export function tierAllows(user, eng, tier, item) {
  if (user.role === 'admin') return true;
  if (user.role === 'member') return user.memberId === eng.memberId;
  if (user.role === 'coach') return eng.coachId === user.id;
  if (user.role === 'partner') {
    if (eng.partnerId !== user.id) return false;
    if (tier === 'summary' || tier === 'status') return true;
    if (tier === 'raw') return !!(item && item.partnerPresent);
    return false;
  }
  return false;
}

/* ================= ITEMS AND THE EVIDENCE LEDGER ================= */
export async function activeItems(ctx, engagementId) { return (await ctx.store.find('items', { engagementId })).filter(i => i.status !== 'Superseded'); }
export const ofType = (items, t) => items.filter(i => i.type === t);

export function lagFor(type, eventDate, loggedAtMs) {
  const def = ITEM_TYPES[type];
  if (!eventDate) return { lagHours: 0, late: false };
  const endOfDayIst = Date.parse(eventDate + 'T23:59:59+05:30');
  const lagHours = Math.max(0, Math.round((loggedAtMs - endOfDayIst) / 3600000));
  const late = def.lateHours != null && loggedAtMs > endOfDayIst + def.lateHours * 3600000;
  return { lagHours, late };
}
export async function ledgerFor(ctx, item) { return ctx.store.one('ledger', { sourceId: item.id }); }
export async function writeLedger(ctx, item) {
  const def = ITEM_TYPES[item.type];
  const scr = screenById(def.screen);
  const row = {
    engagementId: item.engagementId, memberId: item.memberId, step: scr.step, screen: def.screen, itemType: item.type,
    sourceTable: 'items', sourceId: item.id, eventDate: item.eventDate || null, loggedAt: item.loggedAt,
    lagHours: item.lagHours, late: item.late, loggedBy: item.loggedBy, evidence: (item.files || []).length > 0,
    witnessRequired: !!def.witness, witnessBy: null, witnessConfirmed: false, coInterviewer: item.data.coInterviewer || null,
    consent: def.consent ? !!item.data.consent : null, reviewResult: null, round: null, tier: def.tier, status: item.status,
    locked: !!item.locked, supersededBy: null, integrity: 'None', spotCheck: null
  };
  return ctx.store.insert('ledger', row);
}
export async function syncLedger(ctx, item, extra = {}) {
  const row = await ledgerFor(ctx, item);
  if (!row) return writeLedger(ctx, item);
  return ctx.store.update('ledger', row.id, Object.assign({ eventDate: item.eventDate || null, evidence: (item.files || []).length > 0, status: item.status,
    locked: !!item.locked, late: item.late, lagHours: item.lagHours, consent: ITEM_TYPES[item.type].consent ? !!item.data.consent : null,
    coInterviewer: item.data.coInterviewer || null }, extra));
}

/* ================= POINTS (add-only ledger, Component 9) ================= */
export async function pointsRows(ctx, engagementId) { return ctx.store.find('points', { engagementId }); }
export const pointsTotal = rows => rows.reduce((a, r) => a + r.points, 0);
async function openConcern(ctx, memberId, lineage) {
  return (await ctx.store.find('integrity', { memberId, status: 'Concern raised' })).find(c => c.lineage === lineage) || null;
}
export async function earn(ctx, eng, { type, points, lineage, sourceTable, sourceId, label }) {
  const prior = (await pointsRows(ctx, eng.id)).find(r => r.lineage === lineage && r.type === type);
  if (prior) return null; // once per artefact per engagement year; a replacement is not paid again
  const row = await ctx.store.insert('points', { engagementId: eng.id, memberId: eng.memberId, type, points, lineage, sourceTable, sourceId, label, at: nowIso(ctx) });
  const c = await openConcern(ctx, eng.memberId, lineage);
  if (c && points) await ctx.store.insert('points', { engagementId: eng.id, memberId: eng.memberId, type: 'Hold', points: -points, lineage, sourceTable: 'integrity', sourceId: c.id, label: 'Held while an integrity concern is open', at: nowIso(ctx) });
  return row;
}

/* ================= THE ARTEFACT LADDER (Component 5) ================= */
// In progress → Ready for review → Certified → Superseded. Not Yet returns to In progress with the round + 1.
export async function artefactsOf(ctx, engagementId) { return ctx.store.find('artefacts', { engagementId }); }
export async function currentArtefact(ctx, eng, type, readingId) {
  const all = (await ctx.store.find('artefacts', { engagementId: eng.id, type })).filter(a => a.status !== 'Superseded' && (readingId ? a.readingId === readingId : true));
  return all.sort((a, b) => b.version - a.version)[0] || null;
}
export async function ensureArtefact(ctx, eng, type, extra = {}) {
  const cur = await currentArtefact(ctx, eng, type, extra.readingId);
  if (cur) return cur;
  const row = { engagementId: eng.id, memberId: eng.memberId, type, version: 1, status: 'In progress', round: 1, result: null, coachNote: '',
    submittedAt: null, openedAt: null, openedBy: null, certifiedAt: null, certifiedBy: null, sourceLocked: false, history: [{ status: 'In progress', at: nowIso(ctx) }] };
  Object.assign(row, extra);
  const a = await ctx.store.insert('artefacts', row);
  return ctx.store.update('artefacts', a.id, { lineage: extra.lineage || a.id });
}
const push = (a, status, ctx, why) => (a.history || []).concat([{ status, at: nowIso(ctx), by: ctx.user ? ctx.user.id : null, why: why || null }]);

export async function submitArtefact(ctx, a) {
  if (a.status !== 'In progress') refuse('rule', 'Only work that is In progress can be submitted. This is ' + a.status + '.');
  const checks = await artefactChecks(ctx, a);
  const missing = checks.filter(c => !c.ok);
  if (missing.length) refuse('input', 'Not ready to submit yet: ' + missing.map(c => c.text).join('; ') + '.', missing);
  const next = await ctx.store.update('artefacts', a.id, { status: 'Ready for review', submittedAt: nowIso(ctx), sourceLocked: true, openedAt: null, openedBy: null, history: push(a, 'Ready for review', ctx) });
  await pickSpotChecks(ctx, a);
  return next;
}
export async function withdrawArtefact(ctx, a) {
  if (a.status !== 'Ready for review') refuse('rule', 'Only work waiting for review can be withdrawn.');
  if (a.openedAt) refuse('rule', 'Your coach has started the review, so it can no longer be withdrawn.');
  return ctx.store.update('artefacts', a.id, { status: 'In progress', sourceLocked: false, submittedAt: null, history: push(a, 'In progress', ctx, 'Withdrawn by the member') });
}
export async function startReview(ctx, a) {
  if (a.status !== 'Ready for review') refuse('rule', 'This is not waiting for review.');
  if (a.openedAt) return a;
  return ctx.store.update('artefacts', a.id, { openedAt: nowIso(ctx), openedBy: ctx.user.id });
}
// The result is calculated from the four checks and the Strong box, never chosen (Component 8).
export function computeResult(form) {
  const checks = {};
  for (const r of RUBRIC) {
    const c = (form.checks || {})[r.k] || {};
    if (c.pass !== true && c.pass !== false) refuse('input', 'Mark every check pass or fail.');
    if (c.pass === false && !String(c.reason || '').trim()) refuse('input', `Give a reason for the ${r.l} fail.`);
    checks[r.k] = { pass: c.pass, reason: c.pass ? '' : String(c.reason).trim() };
  }
  const allPass = RUBRIC.every(r => checks[r.k].pass);
  const strong = { audit: !!(form.strong || {}).audit, marker: !!(form.strong || {}).marker };
  const result = !allPass ? 'Not Yet' : strong.audit && strong.marker ? 'Strong' : 'Meets standard';
  return { checks, strong: allPass ? strong : { audit: false, marker: false }, result, points: result === 'Strong' ? POINTS.strong : result === 'Meets standard' ? POINTS.meets : POINTS.notYet };
}
export async function reviewArtefact(ctx, a, form) {
  if (a.status !== 'Ready for review') refuse('rule', 'Only work that is Ready for review can be reviewed.');
  if (!a.openedAt) refuse('rule', 'Press Start review first. It stops the member withdrawing while you review.');
  const r = computeResult(form);
  const minutes = Number(form.minutes);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 600) refuse('input', 'Enter the minutes you spent (1 to 600).');
  const note = String(form.note || '').trim();
  if (r.result === 'Not Yet' && !note) refuse('input', 'A Not Yet needs a note telling the member what to change.');
  const eng = await ctx.store.get('engagements', a.engagementId);
  const review = await ctx.store.insert('reviews', { artefactId: a.id, memberId: a.memberId, engagementId: a.engagementId, round: a.round, checks: r.checks, strong: r.strong,
    result: r.result, points: r.points, note, minutes, by: ctx.user.id, at: nowIso(ctx) });
  let next;
  if (r.result === 'Not Yet') {
    next = await ctx.store.update('artefacts', a.id, { status: 'In progress', round: a.round + 1, result: 'Not Yet', coachNote: note, sourceLocked: false, openedAt: null, history: push(a, 'In progress', ctx, 'Not Yet, round ' + a.round) });
  } else {
    next = await ctx.store.update('artefacts', a.id, { status: 'Certified', result: r.result, coachNote: note, certifiedAt: nowIso(ctx), certifiedBy: ctx.user.id, history: push(a, 'Certified', ctx, r.result) });
    await earn(ctx, eng, { type: 'Earned (artefact)', points: r.points, lineage: a.lineage, sourceTable: 'artefacts', sourceId: a.id, label: artefactType(a.type).name + ': ' + r.result });
  }
  // The ledger rows behind it carry the latest review result (Component 4, field 13).
  const scr = artefactType(a.type).screen;
  for (const row of (await ctx.store.find('ledger', { engagementId: a.engagementId })).filter(x => x.screen === scr || (a.type === 'order_costs' && (x.screen === 'order' || x.screen === 'costs'))))
    await ctx.store.update('ledger', row.id, { reviewResult: r.result, round: a.round });
  if (form.integrity && form.integrity.raise) await raiseConcern(ctx, { memberId: a.memberId, engagementId: a.engagementId, targetTable: 'artefacts', targetId: a.id, lineage: a.lineage, step: artefactType(a.type).step, reason: form.integrity.reason });
  return { artefact: next, review };
}
export async function replaceArtefact(ctx, a, why) {
  if (a.status !== 'Certified') refuse('rule', 'Only certified work can be replaced. Use Not Yet for work under review.');
  await ctx.store.update('artefacts', a.id, { status: 'Superseded', history: push(a, 'Superseded', ctx, why || 'Replaced') });
  const n = await ctx.store.insert('artefacts', Object.assign({}, a, { id: undefined, version: a.version + 1, status: 'In progress', round: 1, result: null, coachNote: '', submittedAt: null,
    openedAt: null, certifiedAt: null, certifiedBy: null, sourceLocked: false, supersedes: a.id, history: [{ status: 'In progress', at: nowIso(ctx), why: 'Replaces version ' + a.version }] }));
  await ctx.store.update('artefacts', a.id, { supersededBy: n.id });
  return n;
}

/* ================= INTEGRITY (Component 4 §6, Component 9) ================= */
export async function raiseConcern(ctx, { memberId, engagementId, targetTable, targetId, lineage, step, reason }) {
  if (!String(reason || '').trim()) refuse('input', 'Describe the integrity concern.');
  const c = await ctx.store.insert('integrity', { memberId, engagementId, targetTable, targetId, lineage: lineage || targetId, step, status: 'Concern raised', reason: String(reason).trim(), raisedBy: ctx.user.id, at: nowIso(ctx), history: [] });
  // Pause: hold points already earned on this lineage.
  const earned = (await ctx.store.find('points', { memberId })).filter(p => p.lineage === (lineage || targetId) && p.type === 'Earned (artefact)');
  for (const p of earned) await ctx.store.insert('points', { engagementId: p.engagementId, memberId, type: 'Hold', points: -p.points, lineage: p.lineage, sourceTable: 'integrity', sourceId: c.id, label: 'Held while an integrity concern is open', at: nowIso(ctx) });
  if (targetTable === 'ledger') await ctx.store.update('ledger', targetId, { integrity: 'Concern raised' });
  return c;
}
export async function settleConcern(ctx, c, outcome, note) {
  if (c.status !== 'Concern raised' && !(c.status === 'Falsified (pending Admin)' && ctx.user.role === 'admin')) refuse('rule', 'This concern is already settled.');
  const holds = (await ctx.store.find('points', { memberId: c.memberId })).filter(p => p.type === 'Hold' && p.sourceId === c.id);
  if (outcome === 'Cleared') {
    for (const h of holds) await ctx.store.insert('points', { engagementId: h.engagementId, memberId: c.memberId, type: 'Release', points: -h.points, lineage: h.lineage, sourceTable: 'integrity', sourceId: c.id, label: 'Released: concern cleared', at: nowIso(ctx) });
  } else if (outcome === 'Falsified') {
    for (const h of holds) await ctx.store.insert('points', { engagementId: h.engagementId, memberId: c.memberId, type: 'Withdrawn', points: 0, lineage: h.lineage, sourceTable: 'integrity', sourceId: c.id, label: 'Withdrawn: evidence falsified', at: nowIso(ctx) });
  }
  const status = outcome === 'Falsified' && ctx.user.role !== 'admin' ? 'Falsified (pending Admin)' : outcome;
  const next = await ctx.store.update('integrity', c.id, { status, settledBy: ctx.user.id, settledAt: nowIso(ctx), note: String(note || ''), history: (c.history || []).concat([{ status, by: ctx.user.id, at: nowIso(ctx), note }]) });
  if (c.targetTable === 'ledger') await ctx.store.update('ledger', c.targetId, { integrity: outcome === 'Falsified' ? 'Falsified' : 'Cleared' });
  return next;
}

/* ================= SPOT-CHECKS: two logs per member per step, picked at random ================= */
export async function pickSpotChecks(ctx, a) {
  const step = artefactType(a.type).step;
  if (step === 'O') return;
  const rows = (await ctx.store.find('ledger', { engagementId: a.engagementId })).filter(r => r.step === step && r.status !== 'Superseded');
  if (rows.some(r => r.spotCheck)) return;
  const pool = step === 'P1' ? rows.filter(r => r.itemType === 'interview') : rows;
  for (const r of seededPick(a.engagementId + step, pool.map(x => x.id).sort(), 2))
    await ctx.store.update('ledger', r, { spotCheck: { selected: true, result: null, note: '', by: null, at: null } });
}

/* ================= COMPUTED VIEWS USED BY CHECKS AND SCREENS ================= */
const people = (items, ids) => { // distinct interviews behind a set of contradictions
  const byId = Object.fromEntries(items.map(i => [i.id, i]));
  const s = new Set();
  for (const id of ids) { const c = byId[id]; if (!c) continue; for (const k of ['a', 'b']) { const st = byId[c.data[k]]; if (st) s.add(st.data.interview); } }
  return s.size;
};
export function flowStats(items) {
  const runs = ofType(items, 'run'), events = ofType(items, 'event'), fixruns = ofType(items, 'fixrun');
  const groups = {};
  for (const e of events) { const g = (e.data.group || '').trim(); if (!g) continue; (groups[g] = groups[g] || { name: g, events: 0, days: new Set() }); groups[g].events++; groups[g].days.add(e.data.date); }
  const groupList = Object.values(groups).map(g => ({ name: g.name, events: g.events, days: g.days.size, ok: g.events >= 3 && g.days.size >= 2 }));
  const baselinePerTxn = runs.length ? events.length / runs.length : null;
  const tx = fixruns.reduce((s, r) => s + Number(r.data.transactions || 0), 0), ev = fixruns.reduce((s, r) => s + Number(r.data.events || 0), 0);
  const afterPerTxn = tx ? ev / tx : null;
  const dates = fixruns.map(r => r.data.date).filter(Boolean).sort();
  const span = dates.length ? workingDaysBetween(dates[0], dates[dates.length - 1]) : 0;
  const cycles = new Set(fixruns.map(r => Number(r.data.cycle))).size;
  const lastDate = dates[dates.length - 1];
  const windowStart = lastDate ? backWorkingDays(lastDate, 9) : null;
  const windowRuns = windowStart ? fixruns.filter(r => r.data.date >= windowStart) : [];
  const cleanWindow = !!lastDate && span >= 10 && windowRuns.length > 0 && windowRuns.every(r => Number(r.data.events) === 0);
  const unwitnessedRescue = fixruns.some(r => r.data.rescue === 'Yes' && r.data.rescueWitnessed !== 'Yes');
  return { runs: runs.length, events: events.length, groups: groupList, baselinePerTxn, afterPerTxn, span, cycles, cleanWindow, unwitnessedRescue,
    allWitnessed: fixruns.length > 0 && fixruns.every(r => r.witness && r.witness.confirmed), fixruns: fixruns.length };
}
export function sensitivity(d) {
  const lv = ['LOW', 'MODERATE', 'HIGH', 'CRITICAL'];
  const n = Number(d.recurrence || 0), s = Number(d.share || 0);
  const r = n >= 8 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0;
  const du = s > 50 ? 3 : s >= 25 ? 2 : s >= 10 ? 1 : 0;
  const crit = d.delayedInvoice === 'Yes' && s >= 25 ? 3 : 0;
  return lv[Math.max(r, du, crit)];
}
export function orderNumbers(items) {
  const order = ofType(items, 'order')[0];
  const costs = ofType(items, 'cost');
  const counted = costs.filter(c => c.data.exclude !== 'Yes');
  const totalCost = counted.reduce((s, c) => s + (c.data.amount || 0), 0);
  const revenue = order ? order.data.revenue : null;
  const fpr = revenue ? ratioHundredths(revenue - totalCost, revenue) : null;
  return { revenue, totalCost, excluded: costs.filter(c => c.data.exclude === 'Yes').length, hidden: costs.filter(c => c.data.hidden === 'Yes').length, fpr, costs: costs.length };
}
export function flowSteps(eng) { return eng.flowSteps || []; }

/* ================= CHECKS: what must be true to submit, and for a gate to be READY ================= */
const ok = (cond, text) => ({ ok: !!cond, text });
async function gateCertified(ctx, eng, type) { return !!(await ctx.store.find('gates', { engagementId: eng.id, type })).find(g => g.status === 'Certified'); }

export async function artefactChecks(ctx, a, preloaded) {
  const eng = await ctx.store.get('engagements', a.engagementId);
  const items = preloaded || await activeItems(ctx, eng.id);
  const T = t => ofType(items, t);
  switch (a.type) {
    case 'goal_card': { const g = T('goal')[0]; return [ok(g && g.data.outcome, 'One freedom outcome written'), ok(g && ['q1', 'q2', 'q3', 'q4'].every(k => g.data[k]), 'A checkpoint for each quarter')]; }
    case 'npr_reading': {
      const r = await ctx.store.get('readings', a.readingId);
      const oo = T('oneoff').filter(o => o.data.readingId === a.readingId);
      return [ok(r && Number.isSafeInteger(r.revenue) && r.revenue > 0, 'Revenue excluding GST entered'), ok(r && Number.isSafeInteger(r.reportedProfit), 'Reported after-tax profit entered'),
        ok(r && Number.isSafeInteger(r.ownerPayBooked), 'Owner pay booked entered'), ok(oo.every(o => (o.files || []).length), 'Every one-off has evidence'),
        ok(r && (r.files || []).length, 'The profit and loss statement is attached')];
    }
    case 'interview_logs': {
      const iv = T('interview'), st = T('statement'), fns = new Set(iv.map(i => i.data.fn));
      return [ok(iv.length >= 6 && iv.length <= 10, '6 to 10 interviews (' + iv.length + ' logged)'), ok(iv.some(i => i.data.fn === 'Founder'), 'The founder is interviewed'),
        ok([...fns].filter(f => f !== 'Founder').length >= 3, 'Staff across at least 3 functions'), ok(iv.length && iv.every(i => i.data.consent), 'Consent recorded for every interview'),
        ok(iv.length && iv.every(i => st.some(s => s.data.interview === i.id)), 'At least one verbatim sentence from every interview'), ok(iv.length && iv.every(i => i.locked), 'Every log locked')];
    }
    case 'contradictions': {
      const is = T('issue'), cs = T('contradiction');
      return [ok(is.length >= 1 && is.length <= 6, '1 to 6 issues (' + is.length + ')'),
        ok(is.length && is.every(i => (i.data.contradictions || []).length >= 3), 'Each issue links at least 3 contradictions'),
        ok(is.length && is.every(i => people(items, i.data.contradictions || []) >= 2), 'Each issue draws on at least 2 people'),
        ok(cs.every(c => !c.data.overridden || c.data.overrideReason), 'Every override of a suggested default has a reason')];
    }
    case 'anchor': {
      const an = T('anchor')[0];
      const hits = an ? bannedHits(an.data.phrase, ANCHOR_BANNED) : [];
      return [ok(an, 'Anchor written'), ok(an && !hits.length, 'Passes the word check' + (hits.length ? ' (remove: ' + hits.join(', ') + ')' : '')),
        ok(an && (an.data.issues || []).length >= 2, 'Explains at least 2 issues'), ok(an && an.locked, 'You pressed lock')];
    }
    case 'flow_map': {
      const wf = T('workflow')[0], s = flowStats(items);
      return [ok(wf, 'Workflow chosen and tied to the Anchor'), ok(wf && Number(wf.data.cycleDays) <= 14, 'Cycle of 2 weeks or less'),
        ok(s.runs >= 5 && s.runs <= 10, '5 to 10 live runs logged (' + s.runs + ')'), ok(s.groups.length >= 1, 'Repeats grouped into failure groups'),
        ok(s.groups.length && s.groups.every(g => g.ok), 'Each failure group has 3+ events across different days')];
    }
    case 'fix_run': {
      const fx = T('fix'), s = flowStats(items);
      return [ok(fx.length && fx.every(x => x.data.change && x.data.rejected), 'Smallest change written, bigger version struck out'),
        ok(s.cycles >= 2, 'At least 2 full cycles (' + s.cycles + ')'), ok(s.span >= 10, 'At least 10 working days (' + s.span + ')'), ok(s.allWitnessed, 'Every run confirmed by your coach or Cluster partner')];
    }
    case 'decision_cards': {
      const cards = T('card'), steps = flowSteps(eng);
      const bad = cards.filter(c => bannedHits(c.data.limitCondition + ' ' + c.data.triggers, DECISION_BANNED).length);
      return [ok(steps.length, 'Flow steps generated (they come from the frozen flow)'), ok(steps.length && steps.every(s => cards.some(c => c.data.step === s)), 'Every flow step has a card'),
        ok(steps.every(s => cards.filter(c => c.data.step === s).length <= 1), 'One seat per step'), ok(cards.length && cards.every(c => hasNumber(c.data.limitNumber) && c.data.limitCondition), 'Every limit is a number plus a condition'),
        ok(!bad.length, 'No “as required” or “if unsure”')];
    }
    case 'override_log': {
      const cards = T('card'), obs = T('observation'), ov = T('override');
      const t = today(ctx), from = backWorkingDays(t, 9);
      return [ok(T('weekcheck').length >= 1, 'At least one weekly check'), ok(cards.length && cards.every(c => obs.filter(o => o.data.card === c.id && o.data.seatDecided === 'Yes').length >= 3), 'At least 3 observed decisions per decision'),
        ok(!ov.some(o => o.data.date >= from), 'A clean window: no overrides in the last 10 working days'), ok(ov.every(o => (o.files || []).length), 'Every override has evidence')];
    }
    case 'order_costs': {
      const o = T('order')[0], costs = T('cost'), lockables = costs.concat(T('margin_decision'), T('report_gap'));
      return [ok(o && (o.files || []).length, 'One order with its invoice proof'), ok(costs.length, 'Costs logged with evidence'),
        ok(costs.filter(c => c.data.exclude === 'Yes').every(c => c.data.excludeReason && (c.files || []).length), 'Every exclusion has a reason and evidence'),
        ok(lockables.length && lockables.every(x => x.locked), 'All entries locked')];
    }
    case 'leaks': {
      const lk = T('leak'), n = orderNumbers(items);
      return [ok(lk.length, 'Repeating costs grouped into leaks'), ok(lk.every(l => l.data.distortion && l.data.delays), 'Each leak notes what it delays and its distortion'),
        ok(n.fpr != null, 'Flow Profit Ratio calculated'), ok(lk.length && lk.every(l => l.locked), 'Every leak locked')];
    }
    case 'loop_setup': {
      const lp = T('loop');
      return [ok(lp.length >= 1 && lp.length <= 3, '1 to 3 loops'), ok(lp.length && lp.every(l => l.data.leak && l.data.seat && l.data.signal), 'Each loop tied to a leak and a seat'),
        ok(lp.reduce((s, l) => s + Number(l.data.reviewsPerWeek || 0), 0) <= 3, 'At most 3 reviews a week in total'),
        ok(lp.every(l => Number(l.data.minutesPerReview) <= 30), '30 minutes or less per review'), ok(lp.reduce((s, l) => s + Number(l.data.escalationsPerWeek || 0), 0) <= 1, 'At most 1 escalation a week')];
    }
    case 'deviation_log': {
      const lp = T('loop'), rv = T('loop_review');
      return [ok(lp.length && lp.every(l => rv.filter(r => r.data.loop === l.id).length >= 2), 'At least 2 cycles per loop'),
        ok(rv.length && rv.every(r => r.witness && r.witness.confirmed), 'Every weekly summary reviewed by your Cluster partner')];
    }
    case 'initiative': {
      const ini = T('initiative')[0], rc = T('readiness_check').sort((x, y) => (x.loggedAt < y.loggedAt ? -1 : 1)).pop();
      return [ok(rc && rc.data.result === 'READY', 'Readiness check READY'), ok(ini, 'Initiative written'), ok(ini && Number(ini.data.lagWeeks) <= 8, 'Lag of 8 weeks or less'),
        ok(ini && ini.locked, 'Locked'), ok(ini && ini.locked && istDate(Date.parse(ini.lockedAt)) <= ini.data.launch, 'Locked before the launch date')];
    }
    case 'strain_log': {
      const st = T('strain').map(s => s.data.date).sort(), ini = T('initiative')[0];
      let gaps = false; for (let i = 1; i < st.length; i++) if (diffDays(st[i - 1], st[i]) > 7) gaps = true;
      return [ok(st.length, 'Weekly entries logged'), ok(!gaps && (!ini || !st.length || diffDays(ini.data.launch, st[0]) <= 7), 'An entry every week since launch')];
    }
  }
  return [];
}

export async function gateReadiness(ctx, gate) {
  const eng = await ctx.store.get('engagements', gate.engagementId);
  const items = await activeItems(ctx, eng.id);
  const arts = (await artefactsOf(ctx, eng.id)).filter(a => a.status !== 'Superseded');
  const certified = t => arts.some(a => a.type === t && a.status === 'Certified');
  const checks = [];
  const add = (c, t) => checks.push(ok(c, t));
  const sub = async t => { const a = arts.find(x => x.type === t); return a ? (await artefactChecks(ctx, a, items)) : [ok(false, artefactType(t).name + ' started')]; };
  const T = t => ofType(items, t);
  switch (gate.type) {
    case 'number_declared': {
      add(certified('goal_card'), 'Goal Card certified');
      const chain = await ctx.store.one('chains', { memberId: eng.memberId, no: 1 });
      const base = chain && chain.baselineReadingId ? await ctx.store.get('readings', chain.baselineReadingId) : null;
      const ba = base ? arts.find(a => a.type === 'npr_reading' && a.readingId === base.id) : null;
      add(ba && ['Ready for review', 'Certified'].includes(ba.status), 'Baseline Business NPR reading submitted');
      add(base && base.caReceivedOn, 'Baseline CA statement uploaded');
      break;
    }
    case 'anchor_locked': {
      for (const t of ['interview_logs', 'contradictions', 'anchor']) for (const c of await sub(t)) checks.push(c);
      const sc = (await ctx.store.find('ledger', { engagementId: eng.id })).filter(r => r.itemType === 'interview' && r.spotCheck);
      add(sc.length >= 2 && sc.every(r => r.spotCheck.result === 'Confirmed'), 'Your coach checked 2 logs against notes or recording');
      for (const t of ['interview_logs', 'contradictions', 'anchor']) add(certified(t), artefactType(t).name + ' certified');
      break;
    }
    case 'flow_frozen': {
      const s = flowStats(items);
      for (const t of ['flow_map', 'fix_run']) add(certified(t), artefactType(t).name + ' certified');
      add(s.cycles >= 2 && s.span >= 10 && s.allWitnessed, '2 cycles and 10 working days, witnessed');
      add(s.baselinePerTxn != null && s.afterPerTxn != null && s.afterPerTxn < s.baselinePerTxn, 'Events per transaction reduced' + (s.afterPerTxn != null && s.baselinePerTxn != null ? ` (${s.baselinePerTxn.toFixed(2)} → ${s.afterPerTxn.toFixed(2)})` : ''));
      add(s.cleanWindow, 'Clean window: no failures in the last 10 working days of runs');
      add(!s.unwitnessedRescue, 'No unwitnessed founder rescue');
      break;
    }
    case 'seats_certified': for (const t of ['decision_cards', 'override_log']) { for (const c of await sub(t)) checks.push(c); add(certified(t), artefactType(t).name + ' certified'); } break;
    case 'number_explained': {
      const n = orderNumbers(items);
      add(T('order')[0] && n.costs, 'Order costed');
      add(T('cost').filter(c => c.data.exclude === 'Yes').every(c => c.data.excludeReason && (c.files || []).length), 'Exclusions evidenced');
      add(T('leak').length && T('leak').every(l => l.data.distortion), 'Leaks graded');
      add(n.fpr != null, 'Flow Profit Ratio calculated');
      for (const t of ['order_costs', 'leaks']) add(certified(t), artefactType(t).name + ' certified');
      break;
    }
    case 'rhythm_running': for (const t of ['loop_setup', 'deviation_log']) { for (const c of await sub(t)) checks.push(c); add(certified(t), artefactType(t).name + ' certified'); } break;
    case 'cycle_closed': {
      const ini = T('initiative')[0];
      const rc = T('readiness_check').sort((x, y) => (x.loggedAt < y.loggedAt ? -1 : 1)).pop();
      add(rc && rc.data.result === 'READY' && (!ini || istDate(Date.parse(rc.loggedAt)) <= ini.data.launch), 'Readiness passed before launch');
      add(ini && ini.locked && istDate(Date.parse(ini.lockedAt)) <= ini.data.launch, 'Hypothesis locked before launch');
      add(ini && diffDays(ini.data.launch, today(ctx)) > Number(ini.data.lagWeeks) * 7, 'Duration longer than the lag');
      const st = T('strain').sort((x, y) => (x.data.date < y.data.date ? -1 : 1));
      let open = false; for (const s of st) { if (s.data.containment === 'Opened') open = true; if (s.data.containment === 'Closed') open = false; }
      add(!open, 'No open containment');
      const chains = await ctx.store.find('chains', { memberId: eng.memberId });
      add(chains.some(c => ['Running', 'Completed'].includes(c.status)), 'Baseline intact (NPR chain running)');
      add(await gateCertified(ctx, eng, 'rhythm_running'), 'Rhythm intact (Rhythm Running certified)');
      for (const c of await sub('strain_log')) checks.push(c);
      for (const t of ['initiative', 'strain_log']) add(certified(t), artefactType(t).name + ' certified');
      break;
    }
  }
  const step = gateType(gate.type).step;
  const concerns = (await ctx.store.find('integrity', { memberId: eng.memberId, status: 'Concern raised' })).filter(c => c.step === step);
  add(!concerns.length, 'No open integrity concern on this step’s evidence');
  return { ready: checks.every(c => c.ok), checks };
}

/* ================= GATES AND SEALS (Component 7 rules 9–10, Component 8) ================= */
export async function createGates(ctx, eng) {
  for (const g of GATE_TYPES) {
    if (g.yearOneOnly && eng.no !== 1) continue;
    await ctx.store.insert('gates', { engagementId: eng.id, memberId: eng.memberId, type: g.id, earliestDate: endOfProgrammeMonth(eng.startDate, g.month), status: 'In progress',
      systemReady: false, checklist: [], recheckOn: null, round: { blindCall: null }, carriedFrom: null, carriedInto: null, certifiedAt: null });
  }
}
export async function refreshGates(ctx, eng) {
  const gates = (await ctx.store.find('gates', { engagementId: eng.id })).filter(g => g.status !== 'Certified');
  const t = today(ctx);
  for (const g of gates) {
    const r = await gateReadiness(ctx, g);
    const patch = { systemReady: r.ready, checklist: r.checks, lastChecked: nowIso(ctx) };
    if (g.status === 'In progress' && r.ready && (!g.recheckOn || g.recheckOn <= t)) { patch.status = 'Ready for review'; patch.readySince = nowIso(ctx); }
    if (g.status === 'Ready for review' && !r.ready) patch.status = 'In progress';
    await ctx.store.update('gates', g.id, patch);
  }
}
export async function recordBlindCall(ctx, g, call) {
  if (g.status === 'Certified') refuse('rule', 'This gate is already certified.');
  if (!['READY', 'NOT_READY'].includes(call)) refuse('input', 'Choose Ready or Not ready.');
  if (g.round && g.round.blindCall) refuse('rule', 'Your blind call for this round is already recorded.');
  return ctx.store.update('gates', g.id, { round: { blindCall: call, at: nowIso(ctx) } });
}
export async function decideGate(ctx, g, { decision, reason, minutes }) {
  if (g.status === 'Certified') refuse('rule', 'This gate is already certified.');
  const st = await settings(ctx);
  if (st.blindCall && !(g.round && g.round.blindCall)) refuse('rule', 'Record your blind call first. The readiness checklist stays hidden until you do.');
  if (!['Pass', 'Not yet'].includes(decision)) refuse('input', 'Choose Pass or Not yet.');
  const m = Number(minutes);
  if (!Number.isInteger(m) || m < 1 || m > 600) refuse('input', 'Enter the minutes you spent (1 to 600).');
  const r = await gateReadiness(ctx, g);
  const t = today(ctx);
  if (decision === 'Pass') {
    if (t < g.earliestDate) refuse('rule', 'Pass is blocked until ' + g.earliestDate + ', the earliest date for this gate.');
    if (!r.ready) refuse('rule', 'Pass needs every readiness condition met: ' + r.checks.filter(c => !c.ok).map(c => c.text).join('; ') + '.');
  } else if (!String(reason || '').trim()) refuse('input', 'A Not yet needs a reason.');
  await ctx.store.insert('gateDecisions', { gateId: g.id, memberId: g.memberId, engagementId: g.engagementId, blindCall: g.round ? g.round.blindCall : null, systemReady: r.ready,
    checklist: r.checks, decision, reason: String(reason || ''), minutes: m, by: ctx.user.id, at: nowIso(ctx) });
  const eng = await ctx.store.get('engagements', g.engagementId);
  if (decision === 'Pass') {
    const gt = gateType(g.type);
    await ctx.store.update('gates', g.id, { status: 'Certified', certifiedAt: nowIso(ctx), certifiedBy: ctx.user.id, round: { blindCall: null }, recheckOn: null, systemReady: true, checklist: r.checks });
    const seal = await ctx.store.insert('seals', { engagementId: g.engagementId, memberId: g.memberId, gateId: g.id, type: g.type, name: gt.seal, earnedOn: t,
      certifiedBy: ctx.user.id, checked: r.checks.map(c => c.text), status: 'Certified' });
    const cur = await currentEngagement(ctx, g.memberId);
    await earn(ctx, cur, { type: 'Earned (gate)', points: POINTS.gate, lineage: g.id, sourceTable: 'gates', sourceId: g.id, label: gt.seal + ' seal' });
    if (g.type === 'flow_frozen') { // Flow steps are generated from the real flow (Stage 3, Freeze)
      const wf = ofType(await activeItems(ctx, eng.id), 'workflow')[0];
      if (wf) await ctx.store.update('engagements', eng.id, { flowSteps: (wf.data.real || []).filter(Boolean) });
    }
    if (g.type === 'anchor_locked') {
      const an = ofType(await activeItems(ctx, eng.id), 'anchor')[0];
      if (an) await ctx.store.update('engagements', eng.id, { anchor: an.data.phrase });
    }
    return { status: 'Certified', seal };
  }
  await ctx.store.update('gates', g.id, { status: 'In progress', recheckOn: addDays(t, 14), round: { blindCall: null }, lastReason: String(reason) });
  return { status: 'In progress', recheckOn: addDays(t, 14) };
}

export const STEP_ORDER = STEPS.map(s => s.id);
export { ITEM_TYPES, SCREENS, ARTEFACT_TYPES, GATE_TYPES, stepById, screenById, artefactType, gateType, FREE_ROUNDS };
