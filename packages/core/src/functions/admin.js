// Admin and public functions. Admin sees everything (with an audit trail) but cannot set a status,
// cannot add a review and cannot delete anything (Component 6).
import { GATE_TYPES, gateType, artefactType } from '../config/programme.js';
import { DEFAULT_ABSENCES, NPR_DIRECTIONS } from '../config/reference.js';
import { refuse, isDate, fyOf, lastCompletedFy, endOfProgrammeMonth, addMonths, istDate, fmtPct } from '../lib/util.js';
import * as E from '../engine/core.js';
import * as N from '../engine/npr.js';
import { closeWeeks } from '../engine/habits.js';
import { ENG_LABEL } from './shared.js';

export const CA_WORDING = 'I have examined the books of account of the business identified by this reference code for the financial year stated. I confirm the revenue (excluding GST) and the after-tax profit shown in them, and the adjusted profit after the one-off items and owner pay adjustment listed by the business. I am independent of the business, its owner and their family, and I have no financial interest in it.';

async function uniqueDisplayNo(ctx, year) {
  const used = new Set((await ctx.store.find('engagements', { year })).map(e => e.displayNo));
  const max = used.size > 80 ? 999 : 99;
  for (let i = 0; i < 5000; i++) { const n = 1 + Math.floor(Math.random() * max); if (!used.has(n)) return n; }
  return used.size + 1;
}
export async function openEngagement(ctx, { memberId, no, year, startDate, coachId, partnerId, renewedFrom = null }) {
  const eng = await ctx.store.insert('engagements', { memberId, no, year, startDate, programFy: fyOf(startDate), coachId, partnerId, status: 'Active', renewedFrom, anchor: '', flowSteps: [],
    displayNo: await uniqueDisplayNo(ctx, year), openedAt: E.nowIso(ctx) });
  await E.createGates(ctx, eng);
  if (no === 1) await E.ensureArtefact(ctx, eng, 'goal_card');
  return eng;
}
export async function enrolMember(ctx, a) {
  const name = String(a.name || '').trim(), email = String(a.email || '').trim().toLowerCase();
  if (name.length < 2) refuse('input', 'Enter the member’s name.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) refuse('input', 'Enter a valid email.');
  if (await ctx.store.one('users', { email })) refuse('rule', 'That email already has an account.');
  const cohort = await ctx.store.get('cohorts', a.cohortId); if (!cohort) refuse('input', 'Choose a cohort.');
  if (!isDate(a.startDate)) refuse('input', 'Enter the start date.');
  const coach = await ctx.store.get('users', a.coachId), partner = await ctx.store.get('users', a.partnerId);
  if (!coach || coach.role !== 'coach') refuse('input', 'Assign a coach.');
  if (!partner || partner.role !== 'partner') refuse('input', 'Assign a Cluster partner.');
  const member = await ctx.store.insert('members', { name, business: String(a.business || '').trim() || 'Business', city: String(a.city || '').trim(), cohortId: cohort.id, status: 'Active',
    consent: { leaderboard: 'Not yet answered', at: null }, enrolledAt: E.nowIso(ctx) });
  const user = await ctx.store.insert('users', { email, name, role: 'member', memberId: member.id, active: true, label: a.label || '' });
  await ctx.store.update('members', member.id, { userId: user.id });
  const eng = await openEngagement(ctx, { memberId: member.id, no: 1, year: cohort.intakeYear, startDate: a.startDate, coachId: coach.id, partnerId: partner.id });
  await N.createChain(ctx, { memberId: member.id, no: 1, baselineFy: lastCompletedFy(a.startDate), baseDue: endOfProgrammeMonth(a.startDate, 3) });
  await ctx.store.insert('assignmentLog', { memberId: member.id, engagementId: eng.id, coachId: coach.id, partnerId: partner.id, reason: 'Enrolment', by: ctx.user ? ctx.user.id : null, at: E.nowIso(ctx) });
  await E.audit(ctx, 'Enrolled member', name + ', starts ' + a.startDate, member.id);
  const m = Number(a.startDate.slice(5, 7));
  return { memberId: member.id, userId: user.id, baselineFy: lastCompletedFy(a.startDate), warning: m >= 4 && m <= 6 ? null : 'Starts outside April to June. The baseline is FY ' + lastCompletedFy(a.startDate) + ', so its CA statement will need the books closed early.' };
}

// Passwords: PBKDF2-SHA256 through Web Crypto, so the core still runs in Node and in the browser.
// The credentials table (one row per user, id = user id) is never returned by any function and is not exported.
const ITERATIONS = 600000, LINK_DAYS = 7, LOCK_MS = 15 * 60000;
const enc = s => new TextEncoder().encode(s);
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const sha256 = async s => b64(await crypto.subtle.digest('SHA-256', enc(s)));
const randomToken = () => b64(crypto.getRandomValues(new Uint8Array(32))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function pbkdf2(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', enc(password), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc(salt), iterations }, key, 256));
}

export function register(def) {
  /* ---------- public ---------- */
  def('caInfo', 'public', async () => ({ wording: CA_WORDING, maxMb: N.MAX_UPLOAD / 1048576, bases: ['Audited accounts', 'Books of account (unaudited)', 'Provisional accounts'] }));
  def('caUpload', 'public', async (ctx, a) => N.caUpload(ctx, a, (id, data) => ctx.blobs.put(id, data)));

  /* ---------- password sign-in (the API turns the returned userId into a session) ---------- */
  // ponytail: lockout is per email only; add per-IP limits (Vercel Firewall) if the sign-in page is attacked.
  def('signIn', 'public', async (ctx, a) => {
    const email = String(a.email || '').trim().toLowerCase(), now = ctx.now(), key = 'login:' + email;
    const th = await ctx.store.get('throttle', key);
    if (th && th.lockUntil > now) refuse('rate', 'Too many wrong passwords. Wait 15 minutes and try again.');
    const user = email ? await ctx.store.one('users', { email }) : null;
    const cred = user ? await ctx.store.get('credentials', user.id) : null;
    // Hash even when there is no account, so the time taken does not reveal who has one.
    const hash = await pbkdf2(String(a.password || ''), cred && cred.salt ? cred.salt : 'no-account', cred && cred.iterations ? cred.iterations : ITERATIONS);
    if (!user || user.active === false || !cred || !cred.hash || hash !== cred.hash) {
      const fails = (th ? th.fails : []).filter(t => t > now - LOCK_MS).concat(now);
      const patch = { fails, lockUntil: fails.length >= 5 ? now + LOCK_MS : 0 };
      if (th) await ctx.store.update('throttle', key, patch); else await ctx.store.insert('throttle', Object.assign({ id: key }, patch));
      refuse('auth', 'That email and password do not match.');
    }
    if (th && th.fails.length) await ctx.store.update('throttle', key, { fails: [], lockUntil: 0 });
    return { userId: user.id };
  });
  def('setPassword', 'public', async (ctx, a) => {
    const password = String(a.password || '');
    if (password.length < 10 || password.length > 200) refuse('input', 'Use a password of at least 10 characters.');
    const cred = a.token ? await ctx.store.one('credentials', { linkHash: await sha256(String(a.token)) }) : null;
    const user = cred && cred.linkUntil > ctx.now() ? await ctx.store.get('users', cred.id) : null;
    if (!user || user.active === false) refuse('auth', 'This link has expired or was already used. Ask the Hub for a new one.');
    const salt = randomToken();
    await ctx.store.update('credentials', cred.id, { salt, iterations: ITERATIONS, hash: await pbkdf2(password, salt, ITERATIONS), linkHash: null, linkUntil: null, setAt: E.nowIso(ctx) });
    await E.audit(ctx, 'Set password', user.name, user.memberId);
    return { userId: user.id };
  });
  // Admin makes a one-time link and sends it by hand. It works for 7 days, and a new link stops the old one.
  // The same link resets a forgotten password: the old password keeps working until the new one is set.
  def('passwordLink', ['admin'], async (ctx, a) => {
    const user = await ctx.store.get('users', a.userId);
    if (!user || user.active === false) refuse('input', 'No such person.');
    const token = randomToken(), patch = { linkHash: await sha256(token), linkUntil: ctx.now() + LINK_DAYS * 86400000 };
    if (await ctx.store.get('credentials', user.id)) await ctx.store.update('credentials', user.id, patch);
    else await ctx.store.insert('credentials', Object.assign({ id: user.id }, patch));
    await E.audit(ctx, 'Made sign-in link', user.name, user.memberId);
    return { path: '#/set-password/' + token, days: LINK_DAYS };
  });

  /* ---------- admin home and people ---------- */
  def('adminHome', ['admin'], async ctx => {
    const members = await ctx.store.find('members', {});
    const holding = (await ctx.store.find('caStatements', {})).filter(s => s.status === 'Unmatched').length;
    const falsified = (await ctx.store.find('integrity', {})).filter(c => c.status === 'Falsified (pending Admin)').length;
    const overdue = (await ctx.store.find('readings', {})).filter(r => r.status === 'Active' && r.caRequired && !r.caReceivedOn && r.caDue < E.today(ctx)).length;
    const eligible = [];
    for (const c of (await ctx.store.find('chains', {})).filter(c => c.status === 'Completed')) {
      if (await ctx.store.one('certificates', { chainId: c.id })) continue;
      const m = members.find(x => x.id === c.memberId), engs = await E.engagementsOf(ctx, c.memberId);
      const consecutive = engs.every((e, i) => !i || e.year === engs[i - 1].year + 1);
      const cycles = (await ctx.store.find('seals', { memberId: c.memberId })).filter(s => s.type === 'cycle_closed').length;
      eligible.push({ chainId: c.id, memberId: c.memberId, name: m.name, consecutive, cycles, ok: consecutive && cycles >= 3 });
    }
    return { members: members.length, active: members.filter(m => m.status === 'Active').length, holding, falsified, overdue, eligible };
  });
  def('people', ['admin'], async ctx => {
    const users = await ctx.store.find('users', {});
    const out = [];
    for (const m of await ctx.store.find('members', {})) {
      const e = await E.currentEngagement(ctx, m.id);
      const chain = await N.currentChain(ctx, m.id);
      out.push({ id: m.id, userId: (users.find(u => u.memberId === m.id) || {}).id, name: m.name, business: m.business, city: m.city, status: m.status, consent: m.consent.leaderboard, cohortId: m.cohortId, year: e.no, label: ENG_LABEL(e), engStatus: e.status,
        startDate: e.startDate, coachId: e.coachId, partnerId: e.partnerId, coach: (users.find(u => u.id === e.coachId) || {}).name, partner: (users.find(u => u.id === e.partnerId) || {}).name, displayNo: e.displayNo, chain: chain ? chain.status : '' });
    }
    return { members: out.sort((a, b) => a.name.localeCompare(b.name)), users: users.map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role, active: u.active !== false })),
      cohorts: await ctx.store.find('cohorts', {}), coaches: users.filter(u => u.role === 'coach').map(u => ({ id: u.id, name: u.name })), partners: users.filter(u => u.role === 'partner').map(u => ({ id: u.id, name: u.name })) };
  });
  def('createCohort', ['admin'], async (ctx, a) => {
    const name = String(a.name || '').trim(); const y = Number(a.intakeYear);
    if (!name) refuse('input', 'Name the cohort.');
    if (!(y >= 2024 && y <= 2050)) refuse('input', 'Enter the intake year.');
    const c = await ctx.store.insert('cohorts', { name, intakeYear: y, pilot: !!a.pilot, createdAt: E.nowIso(ctx) });
    await E.audit(ctx, 'Created cohort', name);
    return { id: c.id };
  });
  def('enrol', ['admin'], async (ctx, a) => enrolMember(ctx, a));
  def('addStaff', ['admin'], async (ctx, a) => {
    const name = String(a.name || '').trim(), email = String(a.email || '').trim().toLowerCase();
    if (!['coach', 'partner', 'admin'].includes(a.role)) refuse('input', 'Choose coach, Cluster partner or admin.');
    if (name.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) refuse('input', 'Enter a name and a valid email.');
    if (await ctx.store.one('users', { email })) refuse('rule', 'That email already has an account.');
    const u = await ctx.store.insert('users', { email, name, role: a.role, active: true, label: '' });
    await E.audit(ctx, 'Added ' + a.role, name);
    return { id: u.id };
  });
  def('reassign', ['admin'], async (ctx, a) => {
    const e = await E.currentEngagement(ctx, a.memberId); if (!e) refuse('input', 'No such member.');
    const coach = await ctx.store.get('users', a.coachId), partner = await ctx.store.get('users', a.partnerId);
    if (!coach || coach.role !== 'coach' || !partner || partner.role !== 'partner') refuse('input', 'Choose a coach and a Cluster partner.');
    await ctx.store.update('engagements', e.id, { coachId: coach.id, partnerId: partner.id });
    await ctx.store.insert('assignmentLog', { memberId: a.memberId, engagementId: e.id, coachId: coach.id, partnerId: partner.id, fromCoach: e.coachId, fromPartner: e.partnerId, reason: String(a.reason || ''), by: ctx.user.id, at: E.nowIso(ctx) });
    await E.audit(ctx, 'Reassigned member', 'Coach ' + coach.name + ', partner ' + partner.name, a.memberId);
    return { ok: true };
  });
  // Renewal: close the year, open the next with six gates; slipped gates carry with their original earliest dates.
  def('renew', ['admin'], async (ctx, a) => {
    const old = await E.currentEngagement(ctx, a.memberId);
    if (!old || old.status !== 'Active') refuse('rule', 'No active year to renew.');
    if (old.no >= 3) refuse('rule', 'The programme runs for three years.');
    await closeWeeks(ctx, old);
    await ctx.store.update('engagements', old.id, { status: 'Closed', closedOn: E.today(ctx) });
    const start = isDate(a.startDate) ? a.startDate : addMonths(old.startDate, 12);
    const eng = await openEngagement(ctx, { memberId: a.memberId, no: old.no + 1, year: old.year + 1, startDate: start, coachId: old.coachId, partnerId: old.partnerId, renewedFrom: old.id });
    const slipped = (await ctx.store.find('gates', { engagementId: old.id })).filter(g => g.status !== 'Certified');
    for (const g of slipped) await ctx.store.update('gates', g.id, { carriedInto: eng.id });
    await E.audit(ctx, 'Renewed member', ENG_LABEL(old) + ' → ' + ENG_LABEL(eng) + (slipped.length ? '; carried: ' + slipped.map(g => gateType(g.type).seal).join(', ') : ''), a.memberId);
    return { engagementId: eng.id, carried: slipped.map(g => gateType(g.type).seal) };
  });
  def('notRenewed', ['admin'], async (ctx, a) => {
    const e = await E.currentEngagement(ctx, a.memberId); if (!e) refuse('input', 'No such member.');
    await ctx.store.update('engagements', e.id, { status: 'Closed', closedOn: E.today(ctx) });
    await ctx.store.update('members', a.memberId, { status: 'Left' });
    const c = await N.currentChain(ctx, a.memberId);
    if (c && !['Ended', 'Completed'].includes(c.status)) await N.endChain(ctx, a.memberId, 'Not renewed');
    await E.audit(ctx, 'Not renewed', String(a.reason || ''), a.memberId);
    return { ok: true };
  });

  /* ---------- NPR administration ---------- */
  def('holdingList', ['admin'], async ctx => {
    const st = (await ctx.store.find('caStatements', {})).filter(s => s.status === 'Unmatched').sort((a, b) => (a.receivedAt < b.receivedAt ? 1 : -1));
    const readings = [];
    for (const r of (await ctx.store.find('readings', {})).filter(r => r.status === 'Active' && r.caRequired && !r.caReceivedOn)) {
      const m = await ctx.store.get('members', r.memberId);
      readings.push({ id: r.id, member: m.name, memberId: m.id, fy: r.fy, role: r.role, code: r.caCode, due: r.caDue, overdue: r.caDue < E.today(ctx) });
    }
    await E.audit(ctx, 'Opened CA holding list', st.length + ' unmatched');
    return { statements: st.map(s => ({ id: s.id, codeEntered: s.codeEntered, receivedAt: s.receivedAt, basis: s.basis, statementDate: s.statementDate, membershipNo: s.membershipNo, caName: s.caName, fileId: s.fileId })), readings };
  });
  def('attachStatement', ['admin'], async (ctx, a) => { await N.attachUnmatched(ctx, a.statementId, a.readingId); return { ok: true }; });
  def('openHoldingFile', ['admin'], async (ctx, a) => {
    const st = await ctx.store.get('caStatements', a.statementId);
    if (!st) refuse('input', 'No such statement.');
    const f = await ctx.store.get('files', st.fileId);
    await E.audit(ctx, 'Opened unmatched CA statement', f.name);
    return { name: f.name, type: f.type, size: f.size, data: await ctx.blobs.get(f.id) };
  });
  def('reissueCode', ['admin'], async (ctx, a) => ({ code: await N.reissueCode(ctx, a.readingId) }));
  def('requireCa', ['admin'], async (ctx, a) => { await N.requireCa(ctx, a.readingId); return { ok: true }; });
  def('chainAdmin', ['admin'], async (ctx, a) => {
    const { member } = await E.reach(ctx, a.memberId, 'financial', { what: 'Admin opened NPR chain' });
    const v = await N.nprView(ctx, member.id);
    return Object.assign(v, { member: { id: member.id, name: member.name } });
  });
  def('endChainFalsified', ['admin'], async (ctx, a) => {
    if (!String(a.reason || '').trim()) refuse('input', 'Record the falsification finding.');
    await N.endChain(ctx, a.memberId, 'Falsified evidence');
    await E.audit(ctx, 'Chain ended for falsified evidence', a.reason, a.memberId);
    return { ok: true };
  });
  def('issueWitnessLeader', ['admin'], async (ctx, a) => {
    const c = await ctx.store.get('chains', a.chainId);
    if (!c || c.status !== 'Completed') refuse('rule', 'The chain is not complete.');
    if (await ctx.store.one('certificates', { chainId: c.id })) refuse('rule', 'Already issued.');
    const readings = (await N.readingsOf(ctx, c.memberId)).filter(r => r.chainId === c.id || r.id === c.baselineReadingId);
    const reviews = [];
    for (const r of readings) { const art = (await ctx.store.find('artefacts', { readingId: r.id })).find(x => x.status === 'Certified'); if (art) { const u = await ctx.store.get('users', art.certifiedBy); reviews.push(u ? u.name : ''); } }
    const cert = await ctx.store.insert('certificates', { memberId: c.memberId, chainId: c.id, kind: 'Witness Leader', issuedOn: E.today(ctx), issuedBy: ctx.user.id,
      readings: readings.map((r, i) => ({ fy: r.fy, result: r.result, npr: fmtPct(r.nprCounting), caVerified: !!r.caReceivedOn, reviewedBy: reviews[i] || '' })) });
    await E.audit(ctx, 'Issued Witness Leader certificate', '', c.memberId);
    return { id: cert.id };
  });

  /* ---------- integrity cases ---------- */
  def('integrityCases', ['admin'], async ctx => {
    const out = [];
    for (const c of (await ctx.store.find('integrity', {})).sort((a, b) => (a.at < b.at ? 1 : -1))) { const m = await ctx.store.get('members', c.memberId); out.push(Object.assign({}, c, { member: m ? m.name : '' })); }
    return out;
  });

  /* ---------- settings and reference lists ---------- */
  def('settings', ['admin', 'coach'], async ctx => Object.assign({}, await E.settings(ctx), { absences: await E.absences(ctx), directions: NPR_DIRECTIONS }));
  def('setSetting', ['admin'], async (ctx, a) => {
    const cur = await E.settings(ctx);
    const patch = {};
    if (a.key === 'blindCall') patch.blindCall = !!a.value;
    else if (a.key === 'capacityHours') { const v = Number(a.value); if (!(v >= 1 && v <= 80)) refuse('input', 'Enter hours between 1 and 80.'); patch.capacityHours = v; }
    else refuse('input', 'That setting is part of the locked rule set. Change the Specification first.');
    if (!String(a.reason || '').trim()) refuse('input', 'Give a reason for the change log.');
    const exists = await ctx.store.get('settings', 'main');
    if (exists) await ctx.store.update('settings', 'main', patch); else await ctx.store.insert('settings', Object.assign({}, E.SETTINGS_DEFAULT, patch));
    await E.audit(ctx, 'Changed setting ' + a.key, String(cur[a.key]) + ' → ' + String(Object.values(patch)[0]) + '. ' + a.reason);
    return { ok: true };
  });
  def('setAbsences', ['admin'], async (ctx, a) => {
    const list = (a.values || []).map((x, i) => ({ id: x.id || 'abs' + (i + 1), name: String(x.name || '').trim(), direction: NPR_DIRECTIONS.includes(x.direction) ? x.direction : 'Both', keywords: String(x.keywords || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean) }));
    if (list.length !== 6 || list.some(x => !x.name)) refuse('input', 'The P1 manual has six structural absences. Name all six.');
    const exists = await ctx.store.get('lists', 'absences');
    if (exists) await ctx.store.update('lists', 'absences', { values: list }); else await ctx.store.insert('lists', { id: 'absences', values: list });
    await E.audit(ctx, 'Updated structural absences', list.map(x => x.name).join('; '));
    return { ok: true };
  });

  /* ---------- audit, view log, export, daily job ---------- */
  def('auditLog', ['admin'], async ctx => {
    const users = await ctx.store.find('users', {}), members = await ctx.store.find('members', {});
    const nm = id => (users.find(u => u.id === id) || {}).name || 'Public', mm = id => (members.find(m => m.id === id) || {}).name || '';
    return { audit: (await ctx.store.find('audit', {})).sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 400).map(x => Object.assign({}, x, { who: nm(x.userId), member: mm(x.memberId) })),
      views: (await ctx.store.find('viewLog', {})).sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 400).map(x => Object.assign({}, x, { who: nm(x.userId), member: mm(x.memberId) })),
      assignments: (await ctx.store.find('assignmentLog', {})).sort((a, b) => (a.at < b.at ? 1 : -1)).map(x => Object.assign({}, x, { coach: nm(x.coachId), partner: nm(x.partnerId), member: mm(x.memberId) })) };
  });
  def('exportData', ['admin'], async ctx => {
    const tables = ['users', 'cohorts', 'members', 'engagements', 'assignmentLog', 'artefacts', 'reviews', 'gates', 'gateDecisions', 'seals', 'items', 'ledger', 'notes', 'files', 'chains', 'readings', 'caStatements', 'points', 'weeks', 'council', 'integrity', 'viewLog', 'audit', 'settings', 'lists', 'certificates'];
    const out = { exportedAt: E.nowIso(ctx) };
    for (const t of tables) out[t] = await ctx.store.find(t, {});
    await E.audit(ctx, 'Ran data export', 'All tables; file contents stay in file storage.');
    return { filename: 'diamond-game-export-' + E.today(ctx) + '.json', json: JSON.stringify(out, null, 2) };
  });
  def('dailyJob', ['admin', 'job'], async ctx => {
    let n = 0;
    for (const e of (await ctx.store.find('engagements', {})).filter(e => e.status === 'Active')) { await closeWeeks(ctx, e); await E.refreshGates(ctx, e); n++; }
    return { engagements: n };
  });
}
export { GATE_TYPES, artefactType, DEFAULT_ABSENCES };
