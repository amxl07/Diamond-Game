// Shared builders used by member, coach and partner functions.
import { GATE_TYPES, SCREENS, ARTEFACT_TYPES, STEPS, gateType, artefactType, screenById } from '../config/programme.js';
import { ITEM_TYPES } from '../config/items.js';
import { BANDWIDTH_QUESTIONS, BARRIERS, PILLAR_PLANS, RETRIEVAL, HABIT } from '../config/habits.js';
import { refuse, fmtPct, istDate, mondayOf, weekday, programmeMonth, endOfProgrammeMonth, fmtRupees, backWorkingDays } from '../lib/util.js';
import * as E from '../engine/core.js';
import { nprView, readingsOf, cohortWord, chainsOf } from '../engine/npr.js';
import { weekRow, themeFor, missedStreak, pausesUsed, closeWeeks } from '../engine/habits.js';

export const ENG_LABEL = e => `Year ${e.no}, ${e.year}–${String((e.year + 1) % 100).padStart(2, '0')}`;
export const STEP_TIER = { O: 'private', P1: 'raw', P2: 'summary', P3: 'summary', P4: 'financial', P5: 'summary', P6: 'private' };
export const SCREEN_TIER = s => ({ npr: 'financial', order: 'financial', costs: 'financial', leaks: 'financial', interviews: 'raw', contradictions: 'raw', goal: 'private', initiative: 'private', strain: 'private', readiness: 'private' }[s] || 'summary');

// Which engagement holds the work for a step: a slipped gate keeps its year's work open (Stage 1 §4).
export async function stepEngagement(ctx, memberId, step) {
  const engs = await E.engagementsOf(ctx, memberId);
  const cur = engs.filter(e => e.status === 'Active').pop() || engs[engs.length - 1];
  const gt = STEPS.find(s => s.id === step).gate;
  for (const e of engs) {
    if (e.id === cur.id) continue;
    const g = (await ctx.store.find('gates', { engagementId: e.id, type: gt }))[0];
    if (g && g.carriedInto && g.status !== 'Certified') return e;
  }
  if (step === 'O' && cur.no > 1) return engs[0]; // the Goal Card and Number Declared belong to year 1
  return cur;
}

export async function itemsView(ctx, eng, screen, viewer) {
  const all = (await ctx.store.find('items', { engagementId: eng.id })).filter(i => ITEM_TYPES[i.type].screen === screen);
  const ledger = await ctx.store.find('ledger', { engagementId: eng.id });
  const notes = await ctx.store.find('notes', { engagementId: eng.id });
  const files = await ctx.store.find('files', { engagementId: eng.id });
  return all.sort((a, b) => (a.loggedAt < b.loggedAt ? -1 : 1)).map(i => {
    const l = ledger.find(x => x.sourceId === i.id) || {};
    const data = Object.assign({}, i.data);
    if (viewer === 'partner') for (const f of ITEM_TYPES[i.type].fields) if (f.staffName) delete data[f.k];
    return { id: i.id, type: i.type, data, status: i.status, locked: !!i.locked, lockedAt: i.lockedAt || null, eventDate: i.eventDate, loggedAt: i.loggedAt, late: !!i.late, lagHours: i.lagHours,
      witness: i.witness || null, supersededBy: i.supersededBy || null, files: (i.files || []).map(id => { const f = files.find(x => x.id === id); return f ? { id, name: f.name, type: f.type, size: f.size } : { id }; }),
      notes: notes.filter(n => n.itemId === i.id).map(n => ({ text: n.text, at: n.at, by: n.byName })), ledgerId: l.id || null, spotCheck: l.spotCheck || null, integrity: l.integrity || 'None', reviewResult: l.reviewResult || null };
  });
}

export async function gateLines(ctx, eng) {
  const gates = await ctx.store.find('gates', { engagementId: eng.id });
  const carried = [];
  for (const e of await E.engagementsOf(ctx, eng.memberId)) if (e.id !== eng.id) for (const g of await ctx.store.find('gates', { engagementId: e.id })) if (g.carriedInto === eng.id && g.status !== 'Certified') carried.push(g);
  const seals = await ctx.store.find('seals', { memberId: eng.memberId });
  const t = E.today(ctx);
  const rows = gates.concat(carried).map(g => {
    const gt = gateType(g.type), s = seals.find(x => x.gateId === g.id);
    return { id: g.id, type: g.type, seal: gt.seal, step: gt.step, month: gt.month, earliestDate: g.earliestDate, status: g.status, earnedOn: s ? s.earnedOn : null,
      certifiedBy: s ? s.certifiedBy : null, checked: s ? s.checked : null, carried: !!g.carriedInto && g.engagementId !== eng.id, recheckOn: g.recheckOn, systemReady: g.systemReady,
      checklist: g.checklist || [], notBefore: t < g.earliestDate };
  }).sort((a, b) => a.earliestDate < b.earliestDate ? -1 : a.earliestDate > b.earliestDate ? 1 : 0);
  const next = rows.find(r => r.status !== 'Certified');
  if (next) next.next = true;
  return rows;
}

export async function screenData(ctx, member, screenId, viewer) {
  const sc = screenById(screenId);
  if (!sc) refuse('input', 'No such screen.');
  const eng = await stepEngagement(ctx, member.id, sc.step);
  const items = await itemsView(ctx, eng, screenId, viewer);
  const raw = await E.activeItems(ctx, eng.id);
  let artefact = null, checks = [];
  if (sc.artefact && sc.artefact !== 'npr_reading') {
    const at = artefactType(sc.artefact);
    if (at.yearOneOnly && eng.no !== 1) refuse('rule', 'The Goal Card belongs to year 1.');
    const a = await E.currentArtefact(ctx, eng, sc.artefact);
    if (a) { artefact = pickArtefact(a); checks = await E.artefactChecks(ctx, a, raw); }
    else checks = await E.artefactChecks(ctx, { type: sc.artefact, engagementId: eng.id }, raw);
  }
  const gate = (await ctx.store.find('gates', { engagementId: eng.id, type: STEPS.find(s => s.id === sc.step).gate }))[0] || null;
  const computed = {};
  if (['flowmap', 'fixrun', 'freeze'].includes(screenId)) computed.flow = E.flowStats(raw);
  if (['order', 'costs', 'leaks'].includes(screenId)) { const n = E.orderNumbers(raw); computed.order = Object.assign({}, n, { fprText: fmtPct(n.fpr) }); }
  if (screenId === 'leaks') computed.sensitivity = Object.fromEntries(E.ofType(raw, 'leak').map(l => [l.id, E.sensitivity(l.data)]));
  if (screenId === 'readiness') computed.readiness = await readinessPreview(ctx, eng);
  if (screenId === 'deviations') computed.weekly = weeklyDeviationReport(raw);
  const lists = { absences: await E.absences(ctx), flowSteps: eng.flowSteps || [], groups: [...new Set(E.ofType(raw, 'event').map(e => e.data.group).filter(Boolean))], refs: refOptions(raw, screenId, viewer) };
  const editable = viewer === 'member' && eng.status === 'Active' || (viewer === 'member' && gate && gate.carriedInto);
  return { screen: sc, step: STEPS.find(s => s.id === sc.step), engagement: { id: eng.id, no: eng.no, label: ENG_LABEL(eng), status: eng.status, flowSteps: eng.flowSteps || [] },
    items, artefact, checks, gate: gate ? { id: gate.id, status: gate.status, earliestDate: gate.earliestDate, systemReady: gate.systemReady, checklist: gate.checklist || [], recheckOn: gate.recheckOn } : null,
    computed, lists, editable: !!editable && !(artefact && artefact.status !== 'In progress') };
}
// Options for linked fields (a loop links a leak, an override links a card): the engagement's own active items
// of each target type, wherever they were logged. Labels follow the same visibility rules as the items.
function refOptions(raw, screenId, viewer) {
  const targets = new Set();
  for (const def of Object.values(ITEM_TYPES)) if (def.screen === screenId) for (const f of def.fields) if (f.ref) targets.add(f.ref);
  const out = {};
  for (const t of targets) out[t] = E.ofType(raw, t).map(i => {
    let label = String(ITEM_TYPES[t].summary(i.data) || ITEM_TYPES[t].label);
    if (t === 'statement') { const iv = raw.find(x => x.id === i.data.interview); label = (iv ? iv.data.role + ': ' : '') + '“' + i.data.sentence + '”'; }
    if (viewer === 'partner' && t === 'interview') label = i.data.role + ' (' + i.data.fn + ')';
    return { id: i.id, label: label.slice(0, 160), locked: !!i.locked };
  });
  return out;
}
export const pickArtefact = a => ({ id: a.id, type: a.type, name: artefactType(a.type).name, status: a.status, round: a.round, result: a.result, coachNote: a.coachNote, version: a.version,
  submittedAt: a.submittedAt, openedAt: a.openedAt, certifiedAt: a.certifiedAt, readingId: a.readingId || null, history: a.history || [] });

function weeklyDeviationReport(raw) {
  const loops = E.ofType(raw, 'loop'), devs = E.ofType(raw, 'deviation'), reviews = E.ofType(raw, 'loop_review');
  return loops.map(l => {
    const ds = devs.filter(d => d.data.loop === l.id);
    const weeks = {};
    for (const d of ds) { const w = mondayOf(d.data.date); weeks[w] = weeks[w] || { week: w, count: 0, kinds: {} }; weeks[w].count++; weeks[w].kinds[d.data.kind] = (weeks[w].kinds[d.data.kind] || 0) + 1; }
    return { loop: l.id, signal: l.data.signal, deviations: ds.length, reviews: reviews.filter(r => r.data.loop === l.id).length, reviewed: reviews.filter(r => r.data.loop === l.id && r.witness && r.witness.confirmed).length,
      weeks: Object.values(weeks).sort((a, b) => (a.week < b.week ? 1 : -1)) };
  });
}

// P6 readiness: rhythm, authority, baseline, overrides and capacity (Stage 3). READY or NOT_READY, re-check after 14 days.
export async function readinessPreview(ctx, eng) {
  const raw = await E.activeItems(ctx, eng.id);
  const gates = await ctx.store.find('gates', { engagementId: eng.id });
  const cert = t => gates.some(g => g.type === t && g.status === 'Certified');
  const chains = await ctx.store.find('chains', { memberId: eng.memberId });
  const t = E.today(ctx);
  const recentOverride = E.ofType(raw, 'override').some(o => o.data.date >= backWorkingDays(t, 9));
  const weeks = (await ctx.store.find('weeks', { engagementId: eng.id })).sort((a, b) => (a.weekStart < b.weekStart ? 1 : -1)).slice(0, 2);
  const overloaded = weeks.some(w => w.bandwidth && w.bandwidth.result === 'Overloaded');
  const checks = [
    { ok: cert('rhythm_running'), text: 'Rhythm: Rhythm Running certified' },
    { ok: cert('seats_certified'), text: 'Authority: Seats Certified' },
    { ok: chains.some(c => ['Running', 'Completed'].includes(c.status)), text: 'Baseline: NPR chain running' },
    { ok: !recentOverride, text: 'Overrides: none in the last 10 working days' },
    { ok: !overloaded, text: 'Capacity: no overloaded week in the last two bandwidth checks' }
  ];
  const last = E.ofType(raw, 'readiness_check').sort((a, b) => (a.loggedAt < b.loggedAt ? -1 : 1)).pop();
  const lockedUntil = last && last.data.result === 'NOT_READY' ? new Date(Date.parse(last.loggedAt) + 14 * 86400000).toISOString().slice(0, 10) : null;
  return { checks, ready: checks.every(c => c.ok), last: last ? { result: last.data.result, at: last.loggedAt, checks: last.data.checks } : null, recheckFrom: lockedUntil && lockedUntil > t ? lockedUntil : null };
}

// The member home (Stage 7 §1), also used by the coach to see "what the member sees".
export async function homeData(ctx, member) {
  const eng = await E.currentEngagement(ctx, member.id);
  await closeWeeks(ctx, eng);
  for (const e of await E.engagementsOf(ctx, member.id)) await E.refreshGates(ctx, e);
  const t = E.today(ctx);
  const attention = [];
  const engs = await E.engagementsOf(ctx, member.id);
  for (const e of engs) for (const a of (await E.artefactsOf(ctx, e.id)).filter(a => a.status === 'In progress' && a.result === 'Not Yet'))
    attention.push({ tone: 'flag', kind: 'notyet', text: `${artefactType(a.type).name}: Not Yet. ${a.coachNote}`, go: a.type === 'npr_reading' ? 'npr' : 'screen/' + artefactType(a.type).screen, act: 'Open' });
  const view = await nprView(ctx, member.id);
  for (const r of view.readings.filter(r => r.status === 'Active' && r.caRequired && !r.caReceivedOn)) {
    const days = Math.round((Date.parse(r.caDue) - Date.parse(t)) / 86400000);
    if (days < 0) attention.push({ tone: 'flag', kind: 'ca', text: `CA statement for FY ${r.fy} is ${-days} day${days === -1 ? '' : 's'} overdue. Give your CA code ${r.caCode}.`, go: 'npr', act: 'Open NPR' });
    else if (days <= 60) attention.push({ tone: 'plain', kind: 'ca', text: `CA statement for FY ${r.fy} due ${r.caDue}. Give your CA code ${r.caCode}.`, go: 'npr', act: 'Open NPR' });
  }
  if (member.consent.leaderboard === 'Not yet answered') attention.push({ tone: 'plain', kind: 'consent', text: 'Do you want your real name on the leaderboard?', go: 'consent', act: 'Answer' });
  const order = { flag: 0, plain: 1 };
  attention.sort((a, b) => order[a.tone] - order[b.tone]);

  const path = await gateLines(ctx, eng);
  const nextGate = path.find(p => p.next) || null;
  if (nextGate) { const g = await ctx.store.get('gates', nextGate.id); nextGate.checklist = (await E.gateReadiness(ctx, g)).checks; }

  const ws = mondayOf(t);
  const week = eng.status === 'Active' ? await weekRow(ctx, eng, ws) : null;
  const theme = themeFor(eng, t);
  const qs = week && week.retrieval ? week.retrieval.questions.map(id => { const q = RETRIEVAL.find(x => x.id === id); return { id, q: q.q, step: q.step, answer: (week.retrieval.answers || {})[id] || '', model: (week.retrieval.answers || {})[id] ? q.a : null }; }) : [];
  const wd = weekday(t);

  const pts = await E.pointsRows(ctx, eng.id);
  const board = await boardRows(ctx, eng.year, { viewer: 'member', memberId: member.id });
  const me = board.rows.find(r => r.me);
  const council = (await ctx.store.find('council', { memberId: member.id })).sort((a, b) => (a.sessionDate < b.sessionDate ? 1 : -1))[0] || null;
  const chainWords = view.readings.filter(r => r.status === 'Active').map(r => ({ fy: r.fy, role: r.role, word: r.word, chainNo: r.chainNo }));
  const restarts = view.chains.filter(c => ['Reset', 'Ended'].includes(c.status)).map(c => ({ on: c.closedOn, why: c.endedReason }));
  return {
    member: { id: member.id, name: member.name, business: member.business, consent: member.consent.leaderboard },
    engagement: { id: eng.id, no: eng.no, label: ENG_LABEL(eng), startDate: eng.startDate, month: Math.min(12, programmeMonth(eng.startDate, t)), today: t, anchor: eng.anchor || '', status: eng.status },
    attention: attention.slice(0, 3), path, nextGate,
    week: week ? { weekStart: ws, theme, bandwidth: week.bandwidth, plan: week.plan, tiny: week.tiny || {}, evidence: week.evidence, pause: week.pause, habitCount: week.habitCount,
      questions: qs, retrievalOpen: wd === 5 || wd === 6 || wd === 0, bandwidthQuestions: BANDWIDTH_QUESTIONS, barriers: BARRIERS, pillarPlan: PILLAR_PLANS[theme.step] || PILLAR_PLANS.O,
      pausesUsed: await pausesUsed(ctx, eng), pausesAllowed: HABIT.pauseWeeksPerYear, weekday: wd } : null,
    npr: { words: chainWords, restarts, credited: view.credited, chainStatus: (view.chains[view.chains.length - 1] || {}).status || null },
    points: { total: E.pointsTotal(pts), rank: me ? me.rank : null, of: board.rows.length, display: me ? me.name : null },
    council: council ? { sessionDate: council.sessionDate, actions: council.actions } : null,
    goal: await goalCard(ctx, member)
  };
}
async function goalCard(ctx, member) {
  const engs = await E.engagementsOf(ctx, member.id);
  const g = engs.length ? E.ofType(await E.activeItems(ctx, engs[0].id), 'goal')[0] : null;
  return g ? { outcome: g.data.outcome } : null;
}

// Leaderboard (Component 9): one board per intake year, real name only with consent, ties share a rank.
export async function boardRows(ctx, year, { viewer, memberId, partnerId }) {
  const engs = (await ctx.store.find('engagements', { year })).filter(e => e.status === 'Active');
  const rows = [];
  for (const e of engs) {
    const m = await ctx.store.get('members', e.memberId);
    if (!m || m.status === 'Left') continue;
    const total = E.pointsTotal(await E.pointsRows(ctx, e.id));
    const real = viewer === 'coach' || viewer === 'admin' || m.consent.leaderboard === 'Yes';
    rows.push({ name: real ? m.name : 'Member ' + e.displayNo, total, me: m.id === memberId, sortName: real ? m.name : 'Member ' + String(e.displayNo).padStart(3, '0'), memberId: viewer === 'member' ? undefined : m.id });
  }
  rows.sort((a, b) => b.total - a.total || a.sortName.localeCompare(b.sortName));
  rows.forEach((r, i) => { r.rank = i && rows[i - 1].total === r.total ? rows[i - 1].rank : i + 1; delete r.sortName; });
  return { year, rows };
}
export { nprView, readingsOf, cohortWord, chainsOf, missedStreak, pausesUsed };
