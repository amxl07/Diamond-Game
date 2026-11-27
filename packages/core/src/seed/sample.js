// Sample data for development, demos and tests. Every record is created by calling the real backend
// functions on a simulated clock, so the seed obeys exactly the rules a pilot member would.
import { createBackend } from '../backend.js';
import { MemoryStore } from '../store/memory-store.js';
import { MemoryBlobs } from '../store/memory-blobs.js';
import { DEFAULT_ABSENCES } from '../config/reference.js';
import { istDate, addDays, addMonths, mondayOf, endOfProgrammeMonth, isWorkingDay } from '../lib/util.js';
import { pdfBase64 } from '../lib/pdf.js';
import { suggestFrom } from '../functions/member.js';
import { PROFILES } from './profiles.js';

const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const fwd = (d, n) => { let c = d, k = 0; while (!isWorkingDay(c)) c = addDays(c, 1); while (k < n) { c = addDays(c, 1); if (isWorkingDay(c)) k++; } return c; };

export async function buildSeed(realNow = Date.now()) {
  const store = new MemoryStore(), blobs = new MemoryBlobs();
  let clock = realNow;
  const B = createBackend({ store, blobs, now: () => clock, allowDevLogin: true });
  const TODAY = istDate(realNow);
  const S0 = mondayOf(addDays(TODAY, -178)); // pilot group start: about six months ago
  const S1 = addMonths(S0, -12);               // the 2025 intake, now in year 2
  const at = (d, h = 10) => { clock = Date.parse(`${d}T${String(h).padStart(2, '0')}:00:00+05:30`); };
  const past = d => d <= TODAY;
  const as = uid => async (fn, args) => { const r = await B.call(fn, uid, args); if (!r.ok) throw new Error(`seed ${uid} ${fn}: ${r.error}`); return r.data; };

  // Bootstrap: staff accounts exist before any admin can act.
  const staff = [['u_coach', 'Deepa Raghunath', 'coach', 'Coach', 'coach@diamond-hub.in'], ['u_coach2', 'Lakshmi Iyer', 'coach', 'Second coach', 'lakshmi@diamond-hub.in'],
    ['u_pn', 'Thomas Kurian', 'partner', 'Cluster partner, North', 'thomas@diamond-hub.in'], ['u_ps', 'Nisha Mohan', 'partner', 'Cluster partner, South', 'nisha@diamond-hub.in'],
    ['u_admin', 'Deepa Raghunath (Admin)', 'admin', 'Admin', 'admin@diamond-hub.in']];
  for (const [id, name, role, label, email] of staff) await store.insert('users', { id, name, role, label, email, active: true });
  await store.insert('settings', { id: 'main', blindCall: true, capacityHours: 30, demoClockOffsetDays: 0 });
  await store.insert('lists', { id: 'absences', values: DEFAULT_ABSENCES });
  const A = as('u_admin'), C1 = as('u_coach'), C2 = as('u_coach2'), PN = as('u_pn'), PS = as('u_ps');

  at(addDays(S1, -30)); const c25 = (await A('createCohort', { name: 'Intake ' + S1.slice(0, 4), intakeYear: Number(S1.slice(0, 4)) })).id;
  at(addDays(S0, -30)); const c26 = (await A('createCohort', { name: 'Pilot group, intake ' + S0.slice(0, 4), intakeYear: Number(S0.slice(0, 4)), pilot: true })).id;

  const people = [
    ['m_ravi', 'Ravi Varma', 'Varma Textiles', 'Palakkad', c26, S0, 'u_coach', 'u_pn', 'Member A', 'ravi@example.in'],
    ['m_divya', 'Divya Nair', 'Nair Bakes & Café', 'Thrissur', c26, S0, 'u_coach', 'u_pn', 'Member B', 'divya@example.in'],
    ['m_arjun', 'Arjun Pillai', 'Pillai Hardware', 'Ottapalam', c26, S0, 'u_coach', 'u_pn', '', 'arjun@example.in'],
    ['m_meera', 'Meera Krishnan', 'Krishnan Dental Care', 'Coimbatore', c26, S0, 'u_coach', 'u_ps', '', 'meera@example.in'],
    ['m_sanjay', 'Sanjay Menon', 'Menon Logistics', 'Kochi', c26, S0, 'u_coach2', 'u_ps', '', 'sanjay@example.in'],
    ['m_joseph', 'Joseph Mathew', 'Mathew Spices', 'Kumily', c25, S1, 'u_coach', 'u_pn', 'Year 2', 'joseph@example.in'],
    ['m_gayathri', 'Gayathri Das', 'Das Interiors', 'Kannur', c25, S1, 'u_coach2', 'u_ps', 'Year 2', 'gayathri@example.in']
  ];
  const ID = {};
  for (const p of people) {
    at(addDays(p[5], -5));
    const r = await A('enrol', { name: p[1], business: p[2], city: p[3], cohortId: p[4], startDate: p[5], coachId: p[6], partnerId: p[7], email: p[9], label: p[8] });
    ID[p[0]] = { memberId: r.memberId, userId: r.userId, M: as(r.userId), C: as(p[6]), P: as(p[7]), start: p[5] };
  }

  /* ---------------- helpers ---------------- */
  const upload = async (M, screen, title, png) => (await M('uploadFile', png ? { screen, name: title + '.png', type: 'image/png', size: 70, data: PNG }
    : { screen, name: title.replace(/\W+/g, '-') + '.pdf', type: 'application/pdf', size: 1600, data: pdfBase64([{ t: 'h', text: title }, { t: 'p', text: 'Sample evidence file generated for the Diamond Game demo. Not a real document.' }]) })).id;
  const art = async (x, screen) => (await x.C('screen', { memberId: x.memberId, screen })).artefact;
  async function review(x, screen, result = 'Meets', o = {}) {
    const a = o.artefactId ? { id: o.artefactId } : await art(x, screen);
    await x.C('startReview', { id: a.id });
    const pass = { pass: true };
    const checks = { traceable: pass, honest: pass, real: pass, plain: pass };
    if (result === 'Not Yet') checks[o.fail || 'plain'] = { pass: false, reason: o.reason || 'Not specific enough yet.' };
    return x.C('submitReview', { id: a.id, checks, strong: { audit: result === 'Strong', marker: result === 'Strong' }, note: o.note || (result === 'Not Yet' ? 'Needs another pass.' : ''), minutes: o.minutes || 15 });
  }
  async function gate(x, type, when) {
    if (!past(when)) return false;
    at(when, 17);
    const f = await x.C('memberFile', { memberId: x.memberId });
    const line = f.home.path.find(p => p.type === type);
    await x.C('blindCall', { id: line.id, call: 'READY' });
    await x.C('decideGate', { id: line.id, decision: 'Pass', minutes: 25 + (type.length % 4) * 10 });
    return true;
  }
  const gateDay = (x, month) => endOfProgrammeMonth(x.start, month);

  async function orientation(x, prof, o) {
    const S = x.start;
    at(addDays(S, 2), 19); await x.M('saveItem', { type: 'goal', data: prof.goal });
    await x.M('submitArtefact', { screen: 'goal' });
    at(addDays(S, 4)); await review(x, 'goal', o.goal || 'Meets', { note: o.goalNote });
    at(addDays(S, 8), 20);
    const v = await x.M('npr', {});
    const pl = await upload(x.M, 'npr', 'Profit and loss FY ' + v.next.fy);
    const rid = (await x.M('saveReading', { fy: v.next.fy, revenue: o.revenue, reportedProfit: o.profit, ownerPayBooked: o.ownerPay, files: [pl] })).id;
    for (const oo of o.oneoffs || []) await x.M('saveItem', { type: 'oneoff', data: Object.assign({ readingId: rid }, oo), files: [await upload(x.M, 'npr', oo.category)] });
    await x.M('submitReading', { readingId: rid });
    at(addDays(S, 10));
    const view = await x.C('npr', { memberId: x.memberId });
    const r = view.readings.find(y => y.id === rid);
    await x.C('setAgreedOwnerPay', { chainId: r.chainId, amount: o.agreedPay });
    await review(x, 'npr', 'Meets', { artefactId: r.artefact.id, minutes: 30 });
    if (o.caDay) {
      at(addDays(S, o.caDay), 15);
      const res = await B.call('caUpload', null, { code: r.caCode, file: { name: 'CA-statement.pdf', type: 'application/pdf', size: 1800, data: pdfBase64([{ t: 'h', text: 'CA statement' }, { t: 'p', text: 'Sample.' }]) },
        basis: 'Books of account (unaudited)', statementDate: addDays(S, o.caDay - 2), membershipNo: '2' + String(10000 + o.revenue % 89999).slice(0, 5), caName: o.caName || 'Menon & Warrier, Chartered Accountants', confirm: true });
      if (!res.ok) throw new Error('seed CA upload ' + res.error);
      at(addDays(S, o.caDay + 2));
      await x.C('enterCaFigure', { readingId: rid, amount: o.caAdjusted });
      if (o.gate !== false) await gate(x, 'number_declared', gateDay(x, 3));
    }
    return rid;
  }

  async function p1(x, prof, day0, o = {}) {
    const S = x.start; const sIds = [];
    for (let i = 0; i < prof.people.length; i++) {
      const p = prof.people[i], d = addDays(S, day0 + i * 2);
      if (!past(d)) break;
      at(d, 18);
      const iv = (await x.M('saveItem', { type: 'interview', data: { date: d, fn: p.fn, role: p.role, person: p.person, consent: true, consentHow: 'Told them how the log is used; they agreed out loud', coInterviewer: i === 2 ? 'Cluster partner' : 'None', notesRef: 'Notebook, page ' + (4 + i * 3) } })).id;
      sIds[i] = [];
      for (const s of p.statements) sIds[i].push((await x.M('saveItem', { type: 'statement', data: { interview: iv, sentence: s } })).id);
      if (o.lock !== false) await x.M('lockItem', { id: iv });
    }
    if (o.stopAfterInterviews) return sIds;
    let d = addDays(S, day0 + 16); at(d, 19);
    await x.M('submitArtefact', { screen: 'interviews' });
    at(addDays(d, 1));
    const f = await x.C('memberFile', { memberId: x.memberId });
    for (const r of f.ledger.filter(r => r.spotCheck && !r.spotCheck.result)) await x.C('spotCheck', { ledgerId: r.id, result: o.spotConcern && r === f.ledger.filter(q => q.spotCheck && !q.spotCheck.result)[0] ? 'Concern' : 'Confirmed', note: o.spotConcern || 'Matches the notebook.' });
    if (o.stopAfterSpot) return sIds;
    await review(x, 'interviews', o.interviewResult || 'Strong', { minutes: 25 });
    d = addDays(S, day0 + 20); at(d, 19);
    const cIds = [];
    for (let k = 0; k < prof.contradictions.length; k++) {
      const c = prof.contradictions[k], sug = suggestFrom(DEFAULT_ABSENCES, c.conflict);
      const override = o.override && k === 0;
      cIds.push((await x.M('saveItem', { type: 'contradiction', data: { a: sIds[c.a[0]][c.a[1]], b: sIds[c.b[0]][c.b[1]], conflict: c.conflict, absence: sug.id,
        direction: override ? (sug.direction === 'Both' ? 'Pushes cost up' : 'Both') : sug.direction, overrideReason: override ? 'The waiting also delays the invoice, so it hits revenue as well as cost.' : '' } })).id);
    }
    const iIds = [];
    for (const is of prof.issues) iIds.push((await x.M('saveItem', { type: 'issue', data: { title: is.title, contradictions: is.links.map(n => cIds[n]) } })).id);
    if (o.stopAfterIssues) return sIds;
    const an = (await x.M('saveItem', { type: 'anchor', data: { phrase: prof.anchor.phrase, issues: iIds, trace: prof.anchor.trace } })).id;
    await x.M('lockItem', { id: an });
    await x.M('submitArtefact', { screen: 'contradictions' });
    await x.M('submitArtefact', { screen: 'anchor' });
    at(addDays(d, 2)); await review(x, 'contradictions', o.override ? 'Strong' : 'Meets', { minutes: 20 }); await review(x, 'anchor', 'Strong', { minutes: 20 });
    await gate(x, 'anchor_locked', [gateDay(x, 2), addDays(d, 3)].sort()[1]);
    return sIds;
  }

  async function p2(x, prof, day0, o = {}) {
    const S = x.start; let d = addDays(S, day0); at(d, 18);
    await x.M('saveItem', { type: 'workflow', data: { name: prof.workflow.name, anchorLink: prof.workflow.link, cycleDays: prof.workflow.cycleDays, documented: prof.workflow.documented, real: prof.workflow.real } });
    const runIds = [];
    for (let k = 0; k < 6; k++) {
      d = fwd(addDays(S, day0), k + 1); at(d, 18);
      const rid = (await x.M('saveItem', { type: 'run', data: { date: d, ref: 'Run ' + (k + 1), note: '' } })).id; runIds.push(rid);
      const g = prof.groups[k % 2], ev = g.events[Math.floor(k / 2)];
      await x.M('saveItem', { type: 'event', data: { date: d, run: rid, step: g.step, what: ev, group: g.name } });
    }
    await x.M('submitArtefact', { screen: 'flowmap' });
    at(addDays(d, 1)); await review(x, 'flowmap', 'Strong', { minutes: 20 });
    d = fwd(d, 2); at(d, 18);
    const fixId = (await x.M('saveItem', { type: 'fix', data: { version: 1, change: prof.fix.change, rejected: prof.fix.rejected, outcome: 'Running' } })).id;
    const total = o.runs || 15;
    for (let k = 0; k < total; k++) {
      const rd = fwd(d, k + 1); if (!past(rd)) break; at(rd, 18);
      const fr = (await x.M('saveItem', { type: 'fixrun', data: { date: rd, fixVersion: 1, cycle: k < 7 ? 1 : 2, transactions: 4, events: k < 5 ? 1 : 0, rescue: 'No', rescueWitnessed: '', note: '' } })).id;
      if (!o.unwitnessedFrom || k < o.unwitnessedFrom) { at(rd, 19); await (k % 2 ? x.P : x.C)('confirmWitness', { id: fr }); }
    }
    if (o.stopAfterRuns) return;
    const last = fwd(d, total);
    at(addDays(last, 1), 9);
    await x.M('saveItem', { type: 'fix', id: fixId, data: { version: 1, change: prof.fix.change, rejected: prof.fix.rejected, outcome: 'Passed' } });
    await x.M('submitArtefact', { screen: 'fixrun' });
    at(addDays(last, 2)); await review(x, 'fixrun', 'Meets', { minutes: 20 });
    await gate(x, 'flow_frozen', [gateDay(x, 4), addDays(last, 3)].sort()[1]);
  }

  async function p3(x, prof, day0, o = {}) {
    const S = x.start; let d = addDays(S, day0); at(d, 18);
    const f = await x.C('screen', { memberId: x.memberId, screen: 'decisions' });
    const cards = {};
    for (const step of f.engagement.flowSteps) { const c = prof.cards[step]; cards[step] = (await x.M('saveItem', { type: 'card', data: { step, seat: c[0], limitNumber: c[1], limitCondition: c[2], triggers: c[3], target: c[4], tested: true, testedNote: 'Checked against last month’s largest order' } })).id; }
    if (o.cardsOnly) return;
    await x.M('submitArtefact', { screen: 'decisions' });
    if (!o.holdCards) { at(addDays(d, 1)); await review(x, 'decisions', 'Strong', { minutes: 25 }); }
    const ov = fwd(d, 2); at(ov, 18);
    await x.M('saveItem', { type: 'override', data: { date: ov, card: cards[f.engagement.flowSteps[1]], what: 'Approved a credit order myself while the order desk was at lunch.' }, files: [await upload(x.M, 'overrides', 'Override note')] });
    const steps = f.engagement.flowSteps;
    for (let k = 0; k < 3; k++) for (let s = 0; s < steps.length; s++) {
      const od = fwd(ov, 1 + k * 3 + (s % 3)); if (!past(od)) continue; at(od, 18);
      await x.M('saveItem', { type: 'observation', data: { date: od, card: cards[steps[s]], seatDecided: 'Yes', withinLimit: 'Yes', note: '' } });
    }
    for (let k = 0; k < 2; k++) { const wd = fwd(ov, 4 + k * 5); if (!past(wd)) continue; at(wd, 18); await x.M('saveItem', { type: 'weekcheck', data: { date: wd, seatDecided: 'Yes', escalationValid: 'Yes', accountabilityStayed: 'Yes', note: '' } }); }
    if (o.lateOverride) { const ld = fwd(ov, o.lateOverride); at(addDays(ld, 1), 9); await x.M('saveItem', { type: 'override', data: { date: ld, card: cards[steps[0]], what: 'Told the order desk to hold an order for a regular retailer.' }, files: [await upload(x.M, 'overrides', 'Override WhatsApp')] }); }
    if (o.stopBeforeOverrideSubmit) return;
    const sub = fwd(ov, 13); at(sub, 18);
    await x.M('submitArtefact', { screen: 'overrides' });
    at(addDays(sub, 1)); await review(x, 'overrides', 'Meets', { minutes: 20 });
    if (o.noGate) return;
    await gate(x, 'seats_certified', [gateDay(x, 6), addDays(sub, 2)].sort()[1]);
  }

  async function p4(x, prof, day0, o = {}) {
    const S = x.start; let d = addDays(S, day0); at(d, 18);
    await x.M('saveItem', { type: 'order', data: { ref: prof.order.ref, invoiceNo: prof.order.invoiceNo, invoiceDate: d, revenue: prof.order.revenue * 100, step: prof.order.step }, files: [await upload(x.M, 'order', 'Invoice ' + prof.order.invoiceNo)] });
    const costIds = [];
    for (const c of prof.costs.slice(0, o.costs || 99)) costIds.push((await x.M('saveItem', { type: 'cost', data: { date: d, what: c.what, amount: c.amount * 100, hidden: c.hidden, exclude: c.exclude || 'No', excludeReason: c.excludeReason || '' }, files: [await upload(x.M, 'costs', c.what)] })).id);
    if (o.orderOnly) return;
    const md = (await x.M('saveItem', { type: 'margin_decision', data: { date: d, decision: prof.margin.decision, effect: prof.margin.effect } })).id;
    const gp = (await x.M('saveItem', { type: 'report_gap', data: prof.gap })).id;
    for (const id of costIds.concat([md, gp])) await x.M('lockItem', { id });
    await x.M('submitArtefact', { screen: 'costs' });
    at(addDays(d, 1)); await review(x, 'costs', 'Strong', { minutes: 30 });
    d = addDays(d, 3); at(d, 18);
    const leakIds = [];
    for (const l of prof.leaks) { const id = (await x.M('saveItem', { type: 'leak', data: { name: l.name, costs: l.costIdx.map(i => costIds[i]), recurrence: l.recurrence, share: l.share, delayedInvoice: l.delayedInvoice, delays: l.delays, distortion: l.distortion } })).id; leakIds.push(id); await x.M('lockItem', { id }); }
    await x.M('submitArtefact', { screen: 'leaks' });
    at(addDays(d, 1)); await review(x, 'leaks', 'Meets', { minutes: 25 });
    await gate(x, 'number_explained', [gateDay(x, 7), addDays(d, 2)].sort()[1]);
    return leakIds;
  }

  async function p5(x, prof, day0, leakIds) {
    const S = x.start; let d = addDays(S, day0); at(d, 18);
    const loopIds = [];
    for (const l of prof.loops) loopIds.push((await x.M('saveItem', { type: 'loop', data: { signal: l.signal, leak: leakIds[l.leak], seat: l.seat, lagDays: l.lagDays, reviewDay: l.reviewDay, windowDays: l.windowDays, reviewsPerWeek: 1, minutesPerReview: 30, escalationsPerWeek: 0, agreed: true } })).id);
    await x.M('submitArtefact', { screen: 'loops' });
    at(addDays(d, 1)); await review(x, 'loops', 'Strong', { minutes: 20 });
    for (let w = 0; w < 3; w++) for (let k = 0; k < loopIds.length; k++) {
      const dd = fwd(d, 2 + w * 5 + k); at(dd, 17);
      await x.M('saveItem', { type: 'deviation', data: { loop: loopIds[k], kind: ['Signal outside the line', 'Correction late', 'Review missed'][(w + k) % 3], date: dd, note: '' }, files: [await upload(x.M, 'deviations', 'Photo', true)] });
      if (w > 0) { const rv = (await x.M('saveItem', { type: 'loop_review', data: { date: dd, loop: loopIds[k], found: 'The deviation came from the same step as last week.', correction: 'Owner briefed the seat at the start of the shift.', escalated: 'No', resolved: w === 2 } })).id; at(dd, 19); await x.P('confirmWitness', { id: rv }); }
    }
    d = fwd(d, 18); at(d, 18);
    await x.M('submitArtefact', { screen: 'deviations' });
    at(addDays(d, 1)); await review(x, 'deviations', 'Meets', { minutes: 20 });
    await gate(x, 'rhythm_running', [gateDay(x, 9), addDays(d, 2)].sort()[1]);
  }

  async function p6(x, prof, day0, leakIds) {
    const S = x.start; let d = addDays(S, day0); at(d, 11);
    await x.M('runReadiness', {});
    const launch = addDays(d, 7);
    const ini = (await x.M('saveItem', { type: 'initiative', data: Object.assign({}, prof.initiative, { driver: leakIds[prof.initiative.leak], launch, rehearsed: true, rehearsedOn: addDays(d, 5) }) })).id;
    at(addDays(d, 1), 12); await x.M('lockItem', { id: ini });
    await x.M('submitArtefact', { screen: 'initiative' });
    at(addDays(d, 2)); await review(x, 'initiative', 'Strong', { minutes: 30 });
    for (let w = 0; w <= 7; w++) { const wd = addDays(launch, 6 + w * 7); at(wd, 19); await x.M('saveItem', { type: 'strain', data: { date: wd, progress: 'Second buyer’s lots ran on the dryer board.', level: w === 2 ? 'Minor' : 'None', buffer: 'OK', containment: 'None', rollback: 'No', early: w === 2 } }); }
    const end = addDays(launch, 6 + 7 * 7); at(addDays(end, 1), 10);
    await x.M('submitArtefact', { screen: 'strain' });
    at(addDays(end, 2)); await review(x, 'strain', 'Meets', { minutes: 20 });
    await gate(x, 'cycle_closed', [gateDay(x, 12), addDays(end, 3)].sort()[1]);
  }

  async function habits(x, from, opts = {}) {
    for (let ws = mondayOf(from); addDays(ws, 4) <= TODAY; ws = addDays(ws, 7)) {
      const k = Math.round((Date.parse(ws) - Date.parse(from)) / 604800000);
      if (opts.skip && opts.skip(ws, k)) continue;
      if (opts.pause && opts.pause(ws, k)) { at(ws, 9); await x.M('saveWeek', { part: 'pause', value: { reason: 'Festival orders took the whole week.' } }).catch(() => null); continue; }
      at(ws, 9);
      await x.M('saveWeek', { part: 'bandwidth', value: { hours: 'Two hours or more', urgent: k % 5 === 3 ? 'A little' : 'No', load: k % 7 === 4 ? 'Normal' : 'Light' } });
      if (k % 6 !== 5) await x.M('saveWeek', { part: 'plan', value: { barrier: 'forgetting', text: 'If I finish the morning tea, then I open my step for five minutes.' } });
      for (const [i, day] of ['tue', 'wed', 'thu'].entries()) { at(addDays(ws, i + 1), 18); if (k % 4 !== 2 || day !== 'thu') await x.M('saveWeek', { part: 'tiny', value: { day, done: true } }); }
      at(addDays(ws, 4), 17);
      await x.M('saveWeek', { part: 'evidence', value: true });
      if (k % 3 !== 1) { const h = await x.M('home', {}); for (const q of h.week.questions) await x.M('saveWeek', { part: 'retrieval', value: { id: q.id, answer: 'From memory: ' + q.q.toLowerCase().replace('?', '') + '.' } }); }
    }
  }

  /* ---------------- the 2025 intake: Joseph completes year 1; Gayathri slips Cycle Closed ---------------- */
  const J = ID.m_joseph, G = ID.m_gayathri;
  await orientation(J, PROFILES.spices, { revenue: 21000000_00, profit: 1764000_00, ownerPay: 1200000_00, agreedPay: 1200000_00, caDay: 35, caAdjusted: 1764000_00, caName: 'Kurian & Associates' });
  await p1(J, PROFILES.spices, 10, { override: true });
  await p2(J, PROFILES.spices, 62);
  await p3(J, PROFILES.spices, 125);
  const jl = await p4(J, PROFILES.spices, 185);
  await p5(J, PROFILES.spices, 215, jl);
  await p6(J, PROFILES.spices, 280, jl);
  await orientation(G, PROFILES.interiors, { revenue: 9800000_00, profit: 637000_00, ownerPay: 900000_00, agreedPay: 900000_00, caDay: 40, caAdjusted: 637000_00, caName: 'Nambiar & Co.' });
  await p1(G, PROFILES.interiors, 12);
  await p2(G, PROFILES.interiors, 64);
  await p3(G, PROFILES.interiors, 128);
  const gl = await p4(G, PROFILES.interiors, 190);
  await p5(G, PROFILES.interiors, 222, gl);
  // Renewal into year 2 (Gayathri's Cycle Closed slips and carries).
  at(S0, 8); await A('renew', { memberId: J.memberId, startDate: S0 }); await A('renew', { memberId: G.memberId, startDate: S0 });
  for (const x of [J, G]) x.start = S0;
  await habits(J, S0); await habits(G, S0, { skip: (ws, k) => k % 9 === 4 });
  // Year-end FY reading for year 1: Joseph improves +1.25 with Cycle Closed (credited); Gayathri improves but has no Cycle Closed, so her chain resets.
  for (const [x, rev, prof, pay] of [[J, 23600000_00, 2398000_00, 1200000_00], [G, 11200000_00, 840000_00, 900000_00]]) {
    at(addDays(S0, 60), 20);
    const v = await x.M('npr', {});
    const pl = await upload(x.M, 'npr', 'Profit and loss FY ' + v.next.fy);
    const rid = (await x.M('saveReading', { fy: v.next.fy, revenue: rev, reportedProfit: prof, ownerPayBooked: pay, files: [pl] })).id;
    if (x === J) await x.M('saveItem', { type: 'oneoff', data: { readingId: rid, kind: 'Gain', amount: 120000_00, category: 'Asset sale gain or loss', reason: 'Sold the old dryer.' }, files: [await upload(x.M, 'npr', 'Sale of old dryer')] });
    await x.M('submitReading', { readingId: rid });
    at(addDays(S0, 66));
    const r = (await x.C('npr', { memberId: x.memberId })).readings.find(y => y.id === rid);
    await review(x, 'npr', x === J ? 'Strong' : 'Meets', { artefactId: r.artefact.id, minutes: 30 });
  }
  await p1(J, PROFILES.spices, 20, { stopAfterInterviews: true });

  /* ---------------- the pilot group ---------------- */
  const R = ID.m_ravi, D = ID.m_divya, Ar = ID.m_arjun, Me = ID.m_meera, Sa = ID.m_sanjay;
  await habits(R, S0); await habits(Ar, S0, { skip: (ws, k) => k === 7 }); await habits(Me, S0); await habits(Sa, S0, { skip: (ws, k) => k % 4 === 1 });
  const lastTwo = ws => ws >= addDays(mondayOf(TODAY), -14);
  await habits(D, S0, { skip: (ws, k) => lastTwo(ws) || k % 3 === 2, pause: (ws, k) => k === 9 });

  await orientation(R, PROFILES.textiles, { revenue: 48250000_00, profit: 3136250_00, ownerPay: 1800000_00, agreedPay: 1500000_00, caDay: 38, caAdjusted: 3436250_00 });
  await p1(R, PROFILES.textiles, 9, { override: true });
  await p2(R, PROFILES.textiles, 61);
  await p3(R, PROFILES.textiles, 124, { holdCards: true, stopBeforeOverrideSubmit: true, lateOverride: 9 });

  await orientation(Me, PROFILES.dental, { revenue: 15800000_00, profit: 2054000_00, ownerPay: 1500000_00, agreedPay: 1500000_00, caDay: 34, caAdjusted: 2054000_00, caName: 'Subramanian & Co.' });
  await p1(Me, PROFILES.dental, 8);
  await p2(Me, PROFILES.dental, 60);
  await p3(Me, PROFILES.dental, 122, { noGate: false });
  await p4(Me, { order: { ref: 'Crown, patient file 2231', invoiceNo: 'KDC/1187', revenue: 18000, step: 'Crown fitted and approved' }, costs: [{ what: 'Lab fee for the crown', amount: 6500, hidden: 'No' }, { what: 'Second fitting chair time', amount: 1200, hidden: 'Yes' }] }, 172, { orderOnly: true });

  await orientation(Ar, PROFILES.hardware, { revenue: 36500000_00, profit: 2007000_00, ownerPay: 1200000_00, agreedPay: 1200000_00, caDay: 44, caAdjusted: 2007000_00, caName: 'Haneefa & Co.' });
  await p1(Ar, PROFILES.hardware, 10);
  await p2(Ar, PROFILES.hardware, 66, { runs: 12, unwitnessedFrom: 9, stopAfterRuns: true });

  await orientation(Sa, PROFILES.logistics, { revenue: 54000000_00, profit: 2430000_00, ownerPay: 1800000_00, agreedPay: 1800000_00, caDay: 50, caAdjusted: 2430000_00, caName: 'Varghese & Co.' });
  await p1(Sa, Object.assign({}, PROFILES.logistics, { contradictions: [] }), 14, { stopAfterSpot: true, spotConcern: 'The notebook has no entry for this interview date.' });

  // Divya: Goal Card came back Not Yet; baseline reading certified but the CA statement is overdue; interviews under way.
  at(addDays(S0, 3), 19); await D.M('saveItem', { type: 'goal', data: PROFILES.bakery.goal }); await D.M('submitArtefact', { screen: 'goal' });
  at(addDays(S0, 5)); await review(D, 'goal', 'Not Yet', { fail: 'plain', reason: '“Better” and “ownership” are not checkable.', note: 'Write one outcome you could check on a date, and a checkpoint for each quarter that the platform will show. “Better mornings” is not checkable; “the bake list is up before baking starts” is.' });
  at(addDays(S0, 9), 20);
  { const v = await D.M('npr', {}); const pl = await upload(D.M, 'npr', 'Profit and loss FY ' + v.next.fy);
    const rid = (await D.M('saveReading', { fy: v.next.fy, revenue: 12640000_00, reportedProfit: 910080_00, ownerPayBooked: 600000_00, files: [pl] })).id;
    await D.M('saveItem', { type: 'oneoff', data: { readingId: rid, kind: 'Gain', amount: 150000_00, category: 'Insurance claim', reason: 'Insurance paid for the oven fire.' }, files: [await upload(D.M, 'npr', 'Insurance settlement letter')] });
    await D.M('submitReading', { readingId: rid });
    at(addDays(S0, 12)); const r = (await D.C('npr', { memberId: D.memberId })).readings.find(y => y.id === rid);
    await D.C('setAgreedOwnerPay', { chainId: r.chainId, amount: 600000_00 }); await review(D, 'npr', 'Meets', { artefactId: r.artefact.id });
    // A CA typed the code wrong: the statement waits in the Admin holding list.
    at(addDays(S0, 70), 16);
    await B.call('caUpload', null, { code: r.caCode.slice(0, -1) + (r.caCode.endsWith('A') ? 'B' : 'A'), file: { name: 'statement.pdf', type: 'application/pdf', size: 1500, data: pdfBase64([{ t: 'p', text: 'Sample CA statement' }]) }, basis: 'Books of account (unaudited)', statementDate: addDays(S0, 68), membershipNo: '214455', caName: 'Thomas & Thomas', confirm: true }); }
  await p1(D, PROFILES.bakery, 30, { stopAfterInterviews: true, lock: false });

  /* ---------------- council actions and consent ---------------- */
  const sess = addDays(TODAY, -9);
  if (past(sess)) {
    at(sess, 18);
    await R.C('saveCouncil', { memberId: R.memberId, sessionDate: sess, actions: ['Log every step-in the same day, with the WhatsApp screenshot.', 'Brief Suresh on the ₹2,00,000 outstanding limit before Monday.'] });
    await Me.C('saveCouncil', { memberId: Me.memberId, sessionDate: sess, actions: ['Pick one crown order and cost it end to end.', 'Ask the lab for invoices by order number.'] });
    await D.C('saveCouncil', { memberId: D.memberId, sessionDate: sess, actions: ['Rewrite the Goal Card with one checkable outcome.', 'Send the CA your reference code again.'] });
    await J.C('saveCouncil', { memberId: J.memberId, sessionDate: sess, actions: ['Finish the year 2 interviews with grading and packing.'] });
  }
  at(addDays(TODAY, -1), 12);
  for (const [x, ans] of [[R, 'Yes'], [Me, 'Yes'], [J, 'Yes'], [G, 'Yes'], [Ar, 'No'], [Sa, 'No']]) await x.M('setConsent', { answer: ans });
  await A('dailyJob', {});
  clock = realNow;
  return { store, blobs, startDates: { pilot: S0, intake2025: S1 } };
}
