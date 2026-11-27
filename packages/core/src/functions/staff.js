// Coach and Cluster partner functions (Component 8, Stage 7 §2, Stage 4 §1 partner access).
import { STEPS, GATE_TYPES, ARTEFACT_TYPES, RUBRIC, STRONG_STATEMENTS, FREE_ROUNDS, LOAD, artefactType, gateType, screenById } from '../config/programme.js';
import { ITEM_TYPES } from '../config/items.js';
import { refuse, istDate, mondayOf, addDays, diffDays, fmtPct, fmtRupees } from '../lib/util.js';
import * as E from '../engine/core.js';
import * as N from '../engine/npr.js';
import { missedStreak, pausesUsed, closeWeeks } from '../engine/habits.js';
import { screenData, homeData, gateLines, nprView, ENG_LABEL, itemsView, stepEngagement, SCREEN_TIER } from './shared.js';

async function assigned(ctx, field) { // active engagements assigned to this coach or partner
  return (await ctx.store.find('engagements', { [field]: ctx.user.id })).filter(e => e.status === 'Active');
}
async function stageOf(ctx, eng) {
  const gates = (await ctx.store.find('gates', { engagementId: eng.id })).filter(g => g.status !== 'Certified');
  const g = gates.sort((a, b) => (a.earliestDate < b.earliestDate ? -1 : 1))[0];
  return g ? STEPS.find(s => s.id === gateType(g.type).step).name : 'All gates certified';
}

export function register(def) {
  /* ---------------- coach dashboard ---------------- */
  def('coachHome', ['coach'], async ctx => {
    const engs = await assigned(ctx, 'coachId');
    const queue = [], gates = [], alerts = [], spot = [], caFigures = [], map = {};
    const t = E.today(ctx);
    let reviewMin = 0, gateMin = 0, spotMin = 0;
    for (const eng of engs) {
      const m = await ctx.store.get('members', eng.memberId);
      await closeWeeks(ctx, eng);
      for (const e of await E.engagementsOf(ctx, m.id)) await E.refreshGates(ctx, e);
      const allArts = []; for (const e of await E.engagementsOf(ctx, m.id)) allArts.push(...await E.artefactsOf(ctx, e.id));
      for (const a of allArts.filter(a => a.status === 'Ready for review')) {
        queue.push({ id: a.id, member: m.name, memberId: m.id, name: artefactType(a.type).name, type: a.type, round: a.round, tier: a.round <= FREE_ROUNDS ? 1 : 2, started: !!a.openedAt,
          waitingDays: Math.max(0, diffDays(istDate(Date.parse(a.submittedAt)), t)), step: artefactType(a.type).step });
        reviewMin += LOAD.evidenceReviewMin;
      }
      for (const e of await E.engagementsOf(ctx, m.id)) for (const g of (await ctx.store.find('gates', { engagementId: e.id })).filter(g => g.status === 'Ready for review')) {
        gates.push({ id: g.id, member: m.name, memberId: m.id, seal: gateType(g.type).seal, earliestDate: g.earliestDate, timeLocked: t < g.earliestDate, readySince: g.readySince });
        gateMin += LOAD.gateReviewMin;
        alerts.push({ tone: 'plain', kind: 'gate', text: `${m.name}: ${gateType(g.type).seal} gate is READY.`, go: 'gate/' + g.id });
      }
      for (const r of (await ctx.store.find('ledger', { engagementId: eng.id })).filter(r => r.spotCheck && !r.spotCheck.result)) {
        const it = r.sourceTable === 'items' ? await ctx.store.get('items', r.sourceId) : null;
        spot.push({ ledgerId: r.id, member: m.name, memberId: m.id, step: STEPS.find(s => s.id === r.step).name, item: ITEM_TYPES[r.itemType] ? ITEM_TYPES[r.itemType].label : r.itemType, summary: it ? ITEM_TYPES[it.type].summary(it.data) : '', eventDate: r.eventDate });
        spotMin += LOAD.spotCheckMin;
      }
      for (const r of (await N.readingsOf(ctx, m.id)).filter(r => r.status === 'Active')) {
        if (r.caReceivedOn && !Number.isSafeInteger(r.caConfirmedAdj)) caFigures.push({ readingId: r.id, member: m.name, memberId: m.id, fy: r.fy, receivedOn: r.caReceivedOn });
        if (r.caRequired && !r.caReceivedOn) {
          if (r.caDue < t) alerts.push({ tone: 'flag', kind: 'ca', text: `${m.name}: CA statement for FY ${r.fy} overdue since ${r.caDue}.`, go: 'npr/' + m.id });
          else if (r.role === 'Baseline' && diffDays(t, r.caDue) <= 61) alerts.push({ tone: 'plain', kind: 'ca', text: `${m.name}: baseline CA statement due ${r.caDue}. Send a reminder.`, go: 'npr/' + m.id });
        }
      }
      const missed = await missedStreak(ctx, eng);
      if (missed >= 2) alerts.push({ tone: 'flag', kind: 'habit', text: `${m.name}: ${missed} missed weeks in a row. Time for a check-in.`, go: 'member/' + m.id });
      if (await pausesUsed(ctx, eng) >= 3) alerts.push({ tone: 'plain', kind: 'habit', text: `${m.name} has used all three pause weeks.`, go: 'member/' + m.id });
      const items = await E.activeItems(ctx, eng.id);
      const strain = E.ofType(items, 'strain').sort((a, b) => (a.data.date < b.data.date ? -1 : 1));
      let open = false; for (const s of strain) { if (s.data.containment === 'Opened') open = true; if (s.data.containment === 'Closed') open = false; }
      if (open) alerts.push({ tone: 'flag', kind: 'containment', text: `${m.name}: containment open.`, go: 'member/' + m.id });
      if (strain.length && strain[strain.length - 1].data.buffer === 'NO_BUFFER') alerts.push({ tone: 'flag', kind: 'buffer', text: `${m.name}: buffer status NO_BUFFER.`, go: 'member/' + m.id });
      const late = items.filter(i => i.late && diffDays(istDate(Date.parse(i.loggedAt)), t) <= 14).length;
      if (late >= 3) alerts.push({ tone: 'plain', kind: 'late', text: `${m.name}: ${late} late logs in the last two weeks.`, go: 'member/' + m.id });
      for (const c of await ctx.store.find('integrity', { memberId: m.id, status: 'Concern raised' })) alerts.push({ tone: 'flag', kind: 'integrity', text: `${m.name}: integrity concern open.`, go: 'member/' + m.id });
      const stage = await stageOf(ctx, eng); map[stage] = (map[stage] || 0) + 1;
    }
    const checkInMin = engs.length * LOAD.checkInMinPerMonth / 4.33;
    const hours = (reviewMin + gateMin + spotMin + checkInMin) / 60;
    queue.sort((a, b) => a.tier - b.tier || b.waitingDays - a.waitingDays);
    const st = await E.settings(ctx);
    return { name: ctx.user.name, queue, gates, alerts, spot, caFigures, map: STEPS.map(s => s.name).concat(['All gates certified']).filter(k => map[k]).map(k => ({ stage: k, n: map[k] })),
      load: { members: engs.length, hours: Math.round(hours * 10) / 10, capacity: st.capacityHours || LOAD.weeklyCapacityHours } };
  });

  def('reviewView', ['coach'], async (ctx, a) => {
    const art = await ctx.store.get('artefacts', a.id);
    if (!art) refuse('assign', 'Not found, or this member is not assigned to you.');
    const at = artefactType(art.type);
    const { member } = await E.reach(ctx, art.memberId, SCREEN_TIER(at.screen), { what: 'Reviewed ' + at.name, quiet: at.screen !== 'npr' && SCREEN_TIER(at.screen) !== 'financial' });
    const reviews = (await ctx.store.find('reviews', { artefactId: art.id })).concat(art.supersedes ? await ctx.store.find('reviews', { artefactId: art.supersedes }) : []).sort((x, y) => (x.at < y.at ? -1 : 1));
    const out = { artefact: Object.assign({}, art, { name: at.name, meets: at.meets, strong: at.strong }), member: { id: member.id, name: member.name, business: member.business },
      rubric: RUBRIC, strongStatements: STRONG_STATEMENTS, reviews, freeRounds: FREE_ROUNDS, checks: await E.artefactChecks(ctx, art) };
    if (art.type === 'npr_reading') {
      const v = await nprView(ctx, member.id);
      out.reading = v.readings.find(r => r.id === art.readingId);
      out.chain = v.chains.find(c => c.id === out.reading.chainId);
    } else if (at.screen === 'costs' || at.screen === 'order') {
      out.screens = [await screenData(ctx, member, 'order', 'coach'), await screenData(ctx, member, 'costs', 'coach')];
    } else out.screens = [await screenData(ctx, member, at.screen, 'coach')];
    return out;
  });
  def('startReview', ['coach'], async (ctx, a) => {
    const art = await ctx.store.get('artefacts', a.id);
    if (!art) refuse('assign', 'Not found, or this member is not assigned to you.');
    await E.reach(ctx, art.memberId, 'status');
    return { openedAt: (await E.startReview(ctx, art)).openedAt };
  });
  def('submitReview', ['coach'], async (ctx, a) => {
    const art = await ctx.store.get('artefacts', a.id);
    if (!art) refuse('assign', 'Not found, or this member is not assigned to you.');
    await E.reach(ctx, art.memberId, 'status');
    if (art.type === 'npr_reading') {
      const r = await ctx.store.get('readings', art.readingId);
      const chain = await ctx.store.get('chains', r.chainId);
      const passing = Object.values(a.checks || {}).every(c => c && c.pass === true);
      if (passing && r.role === 'Baseline' && !Number.isSafeInteger(chain.agreedOwnerPay)) refuse('rule', 'Set the agreed owner pay for the chain before certifying the baseline.');
    }
    const res = await E.reviewArtefact(ctx, art, a);
    if (art.type === 'npr_reading' && res.artefact.status === 'Certified') await N.tryPost(ctx, art.readingId);
    await E.refreshGates(ctx, await ctx.store.get('engagements', art.engagementId));
    return { status: res.artefact.status, result: res.review.result, points: res.review.points };
  });
  def('replaceArtefact', ['coach', 'admin'], async (ctx, a) => {
    const art = await ctx.store.get('artefacts', a.id);
    if (!art) refuse('assign', 'Not found, or this member is not assigned to you.');
    await E.reach(ctx, art.memberId, 'status');
    if (!String(a.why || '').trim()) refuse('input', 'Say why it is being replaced.');
    if (art.type === 'npr_reading') refuse('rule', 'Restate an NPR reading from the NPR screen instead.');
    const n = await E.replaceArtefact(ctx, art, a.why);
    await E.audit(ctx, 'Replaced ' + artefactType(art.type).name, a.why, art.memberId);
    return { id: n.id };
  });

  /* ---------------- gates ---------------- */
  def('gateView', ['coach'], async (ctx, a) => {
    const g = await ctx.store.get('gates', a.id);
    if (!g) refuse('assign', 'Not found, or this member is not assigned to you.');
    const { member } = await E.reach(ctx, g.memberId, 'status');
    const st = await E.settings(ctx);
    const gt = gateType(g.type);
    const hidden = st.blindCall && !(g.round && g.round.blindCall) && g.status !== 'Certified';
    const decisions = (await ctx.store.find('gateDecisions', { gateId: g.id })).sort((x, y) => (x.at < y.at ? -1 : 1));
    const arts = (await E.artefactsOf(ctx, g.engagementId)).filter(x => artefactType(x.type).gate === g.type && x.status !== 'Superseded').map(x => ({ id: x.id, name: artefactType(x.type).name, status: x.status, result: x.result }));
    return { gate: { id: g.id, type: g.type, seal: gt.seal, earned: gt.earned, status: g.status, earliestDate: g.earliestDate, timeLocked: E.today(ctx) < g.earliestDate, recheckOn: g.recheckOn, blindCall: g.round ? g.round.blindCall : null },
      member: { id: member.id, name: member.name, business: member.business }, blindCallOn: st.blindCall, hidden, readiness: hidden ? null : await E.gateReadiness(ctx, g), decisions, artefacts: arts,
      seal: g.status === 'Certified' ? await ctx.store.one('seals', { gateId: g.id }) : null };
  });
  def('blindCall', ['coach'], async (ctx, a) => {
    const g = await ctx.store.get('gates', a.id);
    if (!g) refuse('assign', 'Not found, or this member is not assigned to you.');
    await E.reach(ctx, g.memberId, 'status');
    await E.recordBlindCall(ctx, g, a.call);
    return { ok: true };
  });
  def('decideGate', ['coach'], async (ctx, a) => {
    const g = await ctx.store.get('gates', a.id);
    if (!g) refuse('assign', 'Not found, or this member is not assigned to you.');
    await E.reach(ctx, g.memberId, 'status');
    const r = await E.decideGate(ctx, g, a);
    for (const rd of (await N.readingsOf(ctx, g.memberId)).filter(x => x.status === 'Active' && x.result === 'Not posted')) await N.tryPost(ctx, rd.id);
    return r;
  });
  def('readinessTable', ['coach'], async ctx => {
    const rows = [];
    for (const eng of await assigned(ctx, 'coachId')) {
      const m = await ctx.store.get('members', eng.memberId);
      await E.refreshGates(ctx, eng);
      const lines = await gateLines(ctx, eng);
      rows.push({ memberId: m.id, name: m.name, year: eng.no, cells: GATE_TYPES.map(gt => { const l = lines.find(x => x.type === gt.id); return l ? { id: l.id, status: l.status, ready: l.systemReady, failing: l.checklist.filter(c => !c.ok).map(c => c.text), earliestDate: l.earliestDate } : null; }) });
    }
    return { gates: GATE_TYPES.map(g => ({ id: g.id, seal: g.seal })), rows };
  });

  /* ---------------- member file, ledger, spot-checks, witness, integrity ---------------- */
  def('memberFile', ['coach', 'admin'], async (ctx, a) => {
    const { member, eng } = await E.reach(ctx, a.memberId, 'status');
    const home = await homeData(ctx, member);
    const engs = await E.engagementsOf(ctx, member.id);
    const ledger = [];
    for (const e of engs) for (const r of await ctx.store.find('ledger', { engagementId: e.id })) {
      const it = r.sourceTable === 'items' ? await ctx.store.get('items', r.sourceId) : null;
      ledger.push(Object.assign({}, r, { label: ITEM_TYPES[r.itemType] ? ITEM_TYPES[r.itemType].label : 'CA statement', summary: it && ITEM_TYPES[it.type].summary ? String(ITEM_TYPES[it.type].summary(it.data) || '').slice(0, 140) : '', year: e.no }));
    }
    ledger.sort((x, y) => (x.loggedAt < y.loggedAt ? 1 : -1));
    const artefacts = [];
    for (const e of engs) for (const x of await E.artefactsOf(ctx, e.id)) artefacts.push({ id: x.id, name: artefactType(x.type).name, type: x.type, status: x.status, result: x.result, round: x.round, version: x.version, year: e.no, screen: artefactType(x.type).screen });
    const weeks = (await ctx.store.find('weeks', { engagementId: eng.id })).sort((x, y) => (x.weekStart < y.weekStart ? 1 : -1)).slice(0, 12).map(w => ({ weekStart: w.weekStart, habitCount: w.habitCount, pause: w.pause, bandwidth: w.bandwidth && w.bandwidth.result, closed: w.closed }));
    const council = (await ctx.store.find('council', { memberId: member.id })).sort((x, y) => (x.sessionDate < y.sessionDate ? 1 : -1));
    const concerns = await ctx.store.find('integrity', { memberId: member.id });
    const pts = (await E.pointsRows(ctx, eng.id)).sort((x, y) => (x.at < y.at ? 1 : -1));
    const coach = await ctx.store.get('users', eng.coachId), partner = await ctx.store.get('users', eng.partnerId);
    return { member: { id: member.id, name: member.name, business: member.business, city: member.city, consent: member.consent.leaderboard, status: member.status },
      engagement: { id: eng.id, label: ENG_LABEL(eng), startDate: eng.startDate, anchor: eng.anchor || '', coach: coach && coach.name, partner: partner && partner.name }, home, ledger, artefacts, weeks, council, concerns, points: pts };
  });
  def('spotCheck', ['coach'], async (ctx, a) => {
    const r = await ctx.store.get('ledger', a.ledgerId);
    if (!r) refuse('assign', 'Not found, or this member is not assigned to you.');
    await E.reach(ctx, r.memberId, 'status');
    if (!r.spotCheck) refuse('rule', 'This log was not picked for a spot-check.');
    if (!['Confirmed', 'Concern'].includes(a.result)) refuse('input', 'Choose Confirmed or Concern.');
    if (a.result === 'Concern' && !String(a.note || '').trim()) refuse('input', 'Describe the concern.');
    await ctx.store.update('ledger', r.id, { spotCheck: { selected: true, result: a.result, note: String(a.note || ''), by: ctx.user.id, at: E.nowIso(ctx) } });
    if (a.result === 'Concern') await E.raiseConcern(ctx, { memberId: r.memberId, engagementId: r.engagementId, targetTable: 'ledger', targetId: r.id, lineage: r.sourceId, step: r.step, reason: a.note });
    await E.refreshGates(ctx, await ctx.store.get('engagements', r.engagementId));
    return { ok: true };
  });
  def('confirmWitness', ['coach', 'partner'], async (ctx, a) => {
    const it = await ctx.store.get('items', a.id);
    if (!it || !it.witness) refuse('assign', 'Not found, or nothing to witness here.');
    await E.reach(ctx, it.memberId, 'summary');
    if (it.witness.required === 'partner_review' && ctx.user.role !== 'partner') refuse('role', 'The Cluster partner reviews loop summaries.');
    if (it.witness.confirmed) return { ok: true };
    const witness = Object.assign({}, it.witness, { confirmed: true, by: ctx.user.id, byName: ctx.user.name, role: ctx.user.role, at: E.nowIso(ctx), note: String(a.note || '') });
    await ctx.store.update('items', it.id, { witness });
    await E.syncLedger(ctx, await ctx.store.get('items', it.id), { witnessBy: ctx.user.name, witnessConfirmed: true });
    await E.refreshGates(ctx, await ctx.store.get('engagements', it.engagementId));
    return { ok: true };
  });
  def('raiseConcern', ['coach'], async (ctx, a) => {
    const r = await ctx.store.get('ledger', a.ledgerId);
    if (!r) refuse('assign', 'Not found, or this member is not assigned to you.');
    await E.reach(ctx, r.memberId, 'status');
    const c = await E.raiseConcern(ctx, { memberId: r.memberId, engagementId: r.engagementId, targetTable: 'ledger', targetId: r.id, lineage: r.sourceId, step: r.step, reason: a.reason });
    return { id: c.id };
  });
  def('settleConcern', ['coach', 'admin'], async (ctx, a) => {
    const c = await ctx.store.get('integrity', a.id);
    if (!c) refuse('assign', 'Not found, or this member is not assigned to you.');
    await E.reach(ctx, c.memberId, 'status');
    if (!['Cleared', 'Falsified'].includes(a.outcome)) refuse('input', 'Choose Cleared or Falsified.');
    const next = await E.settleConcern(ctx, c, a.outcome, a.note);
    await E.audit(ctx, 'Integrity concern ' + next.status, a.note || '', c.memberId);
    return { status: next.status };
  });

  /* ---------------- NPR (coach side) ---------------- */
  def('enterCaFigure', ['coach'], async (ctx, a) => {
    const r = await ctx.store.get('readings', a.readingId);
    if (!r) refuse('assign', 'Not found, or this member is not assigned to you.');
    await E.reach(ctx, r.memberId, 'financial', { what: 'Entered CA figure FY ' + r.fy });
    const n = await N.enterCaFigure(ctx, r.id, a.amount);
    await E.refreshGates(ctx, await ctx.store.get('engagements', r.engagementId));
    return { result: n ? n.result : null };
  });
  def('setAgreedOwnerPay', ['coach'], async (ctx, a) => {
    const c = await ctx.store.get('chains', a.chainId);
    if (!c) refuse('assign', 'Not found, or this member is not assigned to you.');
    await E.reach(ctx, c.memberId, 'financial', { what: 'Set agreed owner pay' });
    await N.setAgreedOwnerPay(ctx, c, a.amount);
    await E.audit(ctx, 'Agreed owner pay set', fmtRupees(a.amount), c.memberId);
    return { ok: true };
  });
  def('restateReading', ['coach', 'admin'], async (ctx, a) => {
    const r = await ctx.store.get('readings', a.readingId);
    if (!r) refuse('assign', 'Not found, or this member is not assigned to you.');
    await E.reach(ctx, r.memberId, 'financial', { what: 'Restated FY ' + r.fy });
    const n = await N.restateReading(ctx, r.id, a.why);
    return { id: n.id, code: n.caCode };
  });

  /* ---------------- council actions ---------------- */
  def('saveCouncil', ['coach'], async (ctx, a) => {
    const { member, eng } = await E.reach(ctx, a.memberId, 'status');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(a.sessionDate || '')) refuse('input', 'Set the session date.');
    const actions = (Array.isArray(a.actions) ? a.actions : String(a.actions || '').split('\n')).map(s => String(s).trim()).filter(Boolean).slice(0, 8);
    if (!actions.length) refuse('input', 'Write at least one action.');
    await ctx.store.insert('council', { memberId: member.id, engagementId: eng.id, sessionDate: a.sessionDate, actions, by: ctx.user.id, at: E.nowIso(ctx) });
    return { ok: true };
  });

  /* ---------------- pilot report (Stage 8 §1 measures) ---------------- */
  def('reports', ['coach', 'admin'], async ctx => {
    const engs = ctx.user.role === 'coach' ? await assigned(ctx, 'coachId') : (await ctx.store.find('engagements', {})).filter(e => e.status === 'Active');
    const ids = new Set(engs.map(e => e.id));
    const reviews = (await ctx.store.find('reviews', {})).filter(r => ids.has(r.engagementId));
    const decisions = (await ctx.store.find('gateDecisions', {})).filter(d => ids.has(d.engagementId));
    const mins = reviews.map(r => r.minutes).sort((x, y) => x - y);
    const median = mins.length ? (mins.length % 2 ? mins[(mins.length - 1) / 2] : (mins[mins.length / 2 - 1] + mins[mins.length / 2]) / 2) : null;
    const notYet = {}; for (const r of reviews.filter(r => r.result === 'Not Yet')) for (const k of RUBRIC) if (!r.checks[k.k].pass) notYet[k.l] = (notYet[k.l] || 0) + 1;
    const blind = decisions.filter(d => d.blindCall);
    const agree = blind.filter(d => (d.blindCall === 'READY') === d.systemReady).length;
    let weeks = 0, done = 0, pauses = 0;
    for (const e of engs) for (const w of (await ctx.store.find('weeks', { engagementId: e.id })).filter(w => w.closed)) { weeks++; done += w.habitCount; if (w.pause) pauses++; }
    const readings = (await ctx.store.find('readings', {})).filter(r => ids.has(r.engagementId) && r.caReceivedOn);
    const turnaround = readings.map(r => r.caDaysLate || 0);
    const anchor = []; for (const e of engs) { const g = (await ctx.store.find('gates', { engagementId: e.id, type: 'anchor_locked' }))[0]; if (g && g.status === 'Certified') anchor.push(Math.ceil(diffDays(e.startDate, istDate(Date.parse(g.certifiedAt))) / 7)); }
    const coachMinutes = reviews.reduce((s, r) => s + r.minutes, 0) + decisions.reduce((s, d) => s + d.minutes, 0);
    const span = engs.length ? Math.max(1, Math.ceil(Math.max(...engs.map(e => diffDays(e.startDate, E.today(ctx)))) / 7)) : 1;
    return { members: engs.length, reviews: reviews.length, medianReviewMinutes: median, coachHoursPerMemberWeek: engs.length ? Math.round(coachMinutes / 60 / engs.length / span * 100) / 100 : null,
      readinessAgreement: blind.length ? Math.round(agree / blind.length * 100) : null, blindCalls: blind.length, notYetByCheck: notYet, integrity: (await ctx.store.find('integrity', {})).filter(c => ids.has(c.engagementId)).length,
      habitCompletion: weeks ? Math.round(done / (weeks * 5) * 100) : null, pauseWeeks: pauses, caLateDays: turnaround, anchorWeeks: anchor };
  });

  /* ---------------- Cluster partner (summary cards, witness actions) ---------------- */
  def('partnerHome', ['partner'], async ctx => {
    const cards = [], witness = [];
    for (const eng of await assigned(ctx, 'partnerId')) {
      const m = await ctx.store.get('members', eng.memberId);
      const items = await E.activeItems(ctx, eng.id);
      const T = t => E.ofType(items, t);
      const anchor = T('anchor')[0], wf = T('workflow')[0], fs = E.flowStats(items);
      const gates = await gateLines(ctx, eng);
      const v = await nprView(ctx, m.id);
      cards.push({ memberId: m.id, name: m.name, business: m.business, year: eng.no, stage: await stageOf(ctx, eng),
        anchor: anchor ? { phrase: anchor.data.phrase, locked: !!anchor.locked, issues: T('issue').filter(i => (anchor.data.issues || []).includes(i.id)).map(i => i.data.title) } : null,
        flow: wf ? { workflow: wf.data.name, groups: fs.groups.map(g => ({ name: g.name, events: g.events })), frozen: gates.some(g => g.type === 'flow_frozen' && g.status === 'Certified') } : null,
        authority: T('card').map(c => ({ step: c.data.step, seat: c.data.seat })),
        rhythm: T('loop').map(l => ({ signal: l.data.signal, reviewDay: l.data.reviewDay, deviations: T('deviation').filter(d => d.data.loop === l.id).length })),
        seals: gates.filter(g => g.status === 'Certified').map(g => ({ seal: g.seal, earnedOn: g.earnedOn })),
        npr: v.readings.filter(r => r.status === 'Active').map(r => ({ fy: r.fy, word: r.word })),
        points: E.pointsTotal(await E.pointsRows(ctx, eng.id)) });
      for (const it of items.filter(i => i.witness && !i.witness.confirmed)) witness.push({ id: it.id, memberId: m.id, member: m.name, kind: ITEM_TYPES[it.type].label, summary: ITEM_TYPES[it.type].summary(it.data), date: it.eventDate });
      for (const it of T('interview').filter(i => i.partnerPresent)) witness.push({ id: it.id, memberId: m.id, member: m.name, kind: 'Interview you joined', summary: ITEM_TYPES.interview.summary(it.data), date: it.eventDate, readOnly: true });
    }
    return { name: ctx.user.name, cards, witness };
  });
  def('partnerItem', ['partner'], async (ctx, a) => {
    const it = await ctx.store.get('items', a.id);
    if (!it) refuse('assign', 'Not found, or this member is not assigned to you.');
    const tier = ITEM_TYPES[it.type].tier;
    await E.reach(ctx, it.memberId, tier, { coInterviewed: !!it.partnerPresent });
    const data = Object.assign({}, it.data);
    let statements = [];
    if (it.type === 'interview') statements = (await E.activeItems(ctx, it.engagementId)).filter(s => s.type === 'statement' && s.data.interview === it.id).map(s => s.data.sentence);
    if (!it.partnerPresent) for (const f of ITEM_TYPES[it.type].fields) if (f.staffName) delete data[f.k];
    return { id: it.id, type: it.type, label: ITEM_TYPES[it.type].label, data, statements, eventDate: it.eventDate, witness: it.witness };
  });
}
