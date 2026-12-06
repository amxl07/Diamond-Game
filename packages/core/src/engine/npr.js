// Business NPR chain and CA statements (Stage 4 §2, Component 3, Mission 01 S5–S6).
// Money is whole paise. Adjusted profit = reported after-tax profit + (owner pay booked − agreed owner pay)
//   + one-off losses − one-off gains. NPR = adjusted ÷ revenue × 100, truncated toward zero to 2 decimals.
import { refuse, ratioHundredths, fmtPct, fmtChange, fmtRupees, addDays, diffDays, endOfProgrammeMonth, fyReadingDue, fyEndDate, nextFy, lastCompletedFy, isFy, randomCode, istDate } from '../lib/util.js';
import { today, nowIso, activeItems, ofType, ensureArtefact, currentArtefact, audit, currentEngagement, engagementsOf } from './core.js';

export const CREDIT = 100; // +1.00 percentage point (Stage 4 §2 rule 1)
export function classify(changeH) { return changeH == null ? null : changeH >= CREDIT ? 'Improved' : changeH >= 0 ? 'Held' : 'Declined'; }

export async function chainsOf(ctx, memberId) { return (await ctx.store.find('chains', { memberId })).sort((a, b) => a.no - b.no); }
export async function currentChain(ctx, memberId) { const c = await chainsOf(ctx, memberId); return c[c.length - 1] || null; }
export async function readingsOf(ctx, memberId) { return (await ctx.store.find('readings', { memberId })).sort((a, b) => (a.fy === b.fy ? a.version - b.version : a.fy < b.fy ? -1 : 1)); }

export async function createChain(ctx, { memberId, no, baselineFy, baselineReadingId = null, agreedOwnerPay = null, baseDue = null }) {
  return ctx.store.insert('chains', { memberId, no, status: 'Waiting for CA baseline statement', baselineFy, baselineReadingId, baselineNpr: null, agreedOwnerPay, improvementsCredited: 0,
    endedReason: null, openedOn: today(ctx), closedOn: null, baseDue });
}

export function figures(r, chain, oneoffs) {
  const gains = oneoffs.filter(o => o.data.kind === 'Gain').reduce((s, o) => s + o.data.amount, 0);
  const losses = oneoffs.filter(o => o.data.kind === 'Loss').reduce((s, o) => s + o.data.amount, 0);
  const agreed = chain && Number.isSafeInteger(chain.agreedOwnerPay) ? chain.agreedOwnerPay : null;
  const have = Number.isSafeInteger(r.reportedProfit) && Number.isSafeInteger(r.revenue);
  const ownerAdj = Number.isSafeInteger(r.ownerPayBooked) && agreed != null ? r.ownerPayBooked - agreed : 0;
  const declaredAdj = have ? r.reportedProfit + ownerAdj + losses - gains : null;
  const counting = Number.isSafeInteger(r.caConfirmedAdj) ? r.caConfirmedAdj : declaredAdj;
  return { gains, losses, agreed, ownerAdj, declaredAdj, nprDeclared: have ? ratioHundredths(declaredAdj, r.revenue) : null, counting, nprCounting: have ? ratioHundredths(counting, r.revenue) : null };
}
export function guidance(r, chain, oneoffs, prevOneoffs) {
  const w = [];
  const f = figures(r, chain, oneoffs);
  if (f.agreed == null) w.push('Your coach sets the agreed owner pay at the baseline. Until then owner pay is not adjusted.');
  else if (Number.isSafeInteger(r.ownerPayBooked) && r.ownerPayBooked !== f.agreed) w.push(`Owner pay booked differs from the agreed ${fmtRupees(f.agreed)}. Adjusted profit corrects it by ${fmtRupees(f.ownerAdj)}.`);
  if (oneoffs.some(o => o.data.category === 'Other, explain')) w.push('“Other” one-offs get extra scrutiny. Make the reason and evidence specific.');
  if (Number.isSafeInteger(r.revenue) && r.revenue > 0 && (f.gains + f.losses) * 50 > r.revenue) w.push('One-offs add up to more than 2% of revenue. Expect your coach and CA to ask for more evidence.');
  if (prevOneoffs.length) w.push('Symmetry: last year you excluded ' + [...new Set(prevOneoffs.map(o => o.data.category + ' (' + o.data.kind.toLowerCase() + ')'))].join(', ') + '. Treat the same kinds the same way this year.');
  return w;
}

// The word shown for a reading (NPR Result status words, Component 3 + Stage 4).
export function readingWord(r, artefact) {
  if (r.status === 'Superseded') return 'Superseded';
  if (r.result && r.result !== 'Not posted') return r.result;
  if (artefact && artefact.status === 'Ready for review') return 'Under review';
  if (r.caRequired && !r.caReceivedOn) return 'Waiting for CA statement';
  return 'Not posted';
}

async function issueCode(ctx, r, due) {
  let code; do { code = 'CA-' + randomCode(4) + '-' + randomCode(4); } while (await ctx.store.one('readings', { caCode: code }));
  return ctx.store.update('readings', r.id, { caCode: code, caCodeActive: true, caDue: due || r.caDue });
}

/* ---------- member enters a reading ---------- */
export async function saveReading(ctx, eng, input) {
  const chain = await currentChain(ctx, eng.memberId);
  if (!chain || chain.status === 'Completed') refuse('rule', chain ? 'Your chain is complete. Talk to the Community about the next one.' : 'No NPR chain is open.');
  if (chain.status === 'Ended') refuse('rule', 'This chain has ended. The Community opens a new one.');
  for (const k of ['revenue', 'reportedProfit', 'ownerPayBooked']) if (!Number.isSafeInteger(input[k])) refuse('input', 'Enter revenue, after-tax profit and owner pay booked as amounts.');
  if (input.revenue <= 0) refuse('input', 'Revenue excluding GST must be more than zero.');
  if (input.ownerPayBooked < 0) refuse('input', 'Owner pay booked cannot be negative.');
  const all = await readingsOf(ctx, eng.memberId);
  const mine = all.filter(r => r.chainId === chain.id && r.status === 'Active');
  let r = input.id ? all.find(x => x.id === input.id) : null;
  if (r) {
    if (r.status !== 'Active') refuse('rule', 'This version is superseded.');
    if (r.result && r.result !== 'Not posted') refuse('rule', 'This result is posted and final.');
    const a = await currentArtefact(ctx, eng, 'npr_reading', r.id);
    if (a && a.status !== 'In progress') refuse('rule', a.status === 'Ready for review' ? 'Withdraw it first to change the figures.' : 'Certified. Ask your coach to restate it if a figure is wrong.');
    return ctx.store.update('readings', r.id, { revenue: input.revenue, reportedProfit: input.reportedProfit, ownerPayBooked: input.ownerPayBooked, updatedAt: nowIso(ctx) });
  }
  // A new reading: the baseline if the chain has none, otherwise the next financial year.
  const fy = input.fy;
  if (!isFy(fy)) refuse('input', 'The financial year looks like 2025-26.');
  const t = today(ctx);
  let role, due;
  if (!chain.baselineReadingId) {
    if (fy !== chain.baselineFy) refuse('rule', 'Your baseline is FY ' + chain.baselineFy + ', the last completed financial year when you joined.');
    role = 'Baseline'; due = chain.baseDue || addDays(t, 30);
  } else {
    const last = mine.sort((a, b) => (a.fy < b.fy ? -1 : 1)).pop() || all.find(x => x.id === chain.baselineReadingId);
    const want = nextFy(last.fy);
    if (fy !== want) refuse('rule', 'The chain has no gaps. The next reading is FY ' + want + '.');
    if (fyEndDate(fy) >= t) refuse('rule', 'FY ' + fy + ' has not closed yet.');
    role = 'Follow-up'; due = fyReadingDue(fy) > t ? fyReadingDue(fy) : t;
  }
  const caRequired = role === 'Baseline' || chain.improvementsCredited === 2;
  r = await ctx.store.insert('readings', { chainId: chain.id, memberId: eng.memberId, engagementId: eng.id, fy, role, version: 1, status: 'Active', supersedes: null,
    revenue: input.revenue, reportedProfit: input.reportedProfit, ownerPayBooked: input.ownerPayBooked, files: [], caRequired, caReasons: caRequired ? [role === 'Baseline' ? 'Baseline' : 'Would complete the chain'] : [],
    caCode: null, caCodeActive: false, caDue: due, caReceivedOn: null, caDaysLate: null, caStatementId: null, caConfirmedAdj: null, result: 'Not posted', postedAt: null, createdAt: nowIso(ctx) });
  if (role === 'Baseline') await ctx.store.update('chains', chain.id, { baselineReadingId: r.id });
  if (caRequired) r = await issueCode(ctx, r, due);
  await ensureArtefact(ctx, eng, 'npr_reading', { readingId: r.id });
  return r;
}

/* ---------- posting a result ---------- */
async function oneoffsFor(ctx, r) { return ofType(await activeItems(ctx, r.engagementId), 'oneoff').filter(o => o.data.readingId === r.id); }
export async function tryPost(ctx, readingId) {
  let r = await ctx.store.get('readings', readingId);
  if (!r || r.status !== 'Active') return null;
  const chain = await ctx.store.get('chains', r.chainId);
  const eng = await ctx.store.get('engagements', r.engagementId);
  const art = await currentArtefact(ctx, eng, 'npr_reading', r.id);
  const caIn = !r.caRequired || (r.caReceivedOn && Number.isSafeInteger(r.caConfirmedAdj));
  const f = figures(r, chain, await oneoffsFor(ctx, r));

  // A reset baseline waiting on its CA statement: open the new chain once it is in.
  if (r.newChainId) {
    const nc = await ctx.store.get('chains', r.newChainId);
    if (nc.status === 'Waiting for CA baseline statement' && r.caReceivedOn && Number.isSafeInteger(r.caConfirmedAdj))
      await ctx.store.update('chains', nc.id, { status: 'Running', baselineNpr: ratioHundredths(r.caConfirmedAdj, r.revenue) });
    return r;
  }
  if (r.result !== 'Not posted' || !art || art.status !== 'Certified' || !caIn) return r;

  if (r.role === 'Baseline') {
    r = await ctx.store.update('readings', r.id, { result: 'Baseline', postedAt: nowIso(ctx), nprDeclared: f.nprDeclared, nprCounting: f.nprCounting });
    await ctx.store.update('chains', chain.id, { status: 'Running', baselineNpr: f.nprCounting });
    await audit(ctx, 'NPR baseline posted', 'FY ' + r.fy + ' ' + fmtPct(f.nprCounting) + '%', r.memberId);
    return r;
  }
  if (chain.status !== 'Running') return r; // rule 9: no result before the baseline CA statement is in
  const posted = (await readingsOf(ctx, r.memberId)).filter(x => x.chainId === chain.id && x.status === 'Active' && x.role === 'Follow-up' && x.result !== 'Not posted' && x.fy < r.fy);
  const prevH = posted.length ? posted[posted.length - 1].nprCounting : chain.baselineNpr;
  const change = f.nprCounting - prevH;
  let result = classify(change);
  let reset = null;
  if (result === 'Improved') {
    // Credited only if that programme year's Cycle Closed seal is certified (Stage 4 §2 rule 4).
    const yearEng = (await engagementsOf(ctx, r.memberId)).find(e => e.programFy === r.fy);
    const cc = yearEng ? (await ctx.store.find('gates', { engagementId: yearEng.id, type: 'cycle_closed' })).find(g => g.status === 'Certified') : null;
    if (!cc) reset = 'Improved without a certified Cycle Closed seal for that year';
  } else reset = result + ' (' + fmtChange(change) + ')';
  r = await ctx.store.update('readings', r.id, { result, postedAt: nowIso(ctx), nprDeclared: f.nprDeclared, nprCounting: f.nprCounting, prevNpr: prevH, changeH: change });
  if (!reset) {
    const n = chain.improvementsCredited + 1;
    await ctx.store.update('chains', chain.id, n >= 3 ? { improvementsCredited: n, status: 'Completed', closedOn: today(ctx) } : { improvementsCredited: n });
  } else {
    // Reset: the chain closes and this reading becomes the baseline of a new chain, which needs its own CA statement.
    await ctx.store.update('chains', chain.id, { status: 'Reset', endedReason: reset, closedOn: today(ctx) });
    const t = today(ctx);
    const nc = await createChain(ctx, { memberId: r.memberId, no: chain.no + 1, baselineFy: r.fy, baselineReadingId: r.id, agreedOwnerPay: chain.agreedOwnerPay, baseDue: fyReadingDue(r.fy) > t ? fyReadingDue(r.fy) : t });
    r = await ctx.store.update('readings', r.id, { newChainId: nc.id, caRequired: true, caReasons: (r.caReasons || []).concat(['Reset baseline']), caDue: r.caDue && r.caReceivedOn ? r.caDue : nc.baseDue });
    if (!r.caCode && !r.caReceivedOn) r = await issueCode(ctx, r, nc.baseDue);
    if (r.caReceivedOn && Number.isSafeInteger(r.caConfirmedAdj)) await ctx.store.update('chains', nc.id, { status: 'Running', baselineNpr: ratioHundredths(r.caConfirmedAdj, r.revenue) });
  }
  await audit(ctx, 'NPR result posted', 'FY ' + r.fy + ': ' + result + (reset ? '; chain reset: ' + reset : ''), r.memberId);
  return r;
}

/* ---------- CA statements ---------- */
const MAGIC = { 'application/pdf': 'JVBER', 'image/png': 'iVBORw0KGgo', 'image/jpeg': '/9j/' };
const EXT = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };
export const MAX_UPLOAD = 3 * 1024 * 1024; // Vercel accepts 4.5 MB per request; 3 MB is about 4 MB as base64
export function checkUpload(file, allowImages = true) {
  const name = String(file.name || ''), type = String(file.type || ''), b64 = String(file.data || '');
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (!EXT[ext] || EXT[ext] !== type || (!allowImages && type !== 'application/pdf')) return 'Only PDF, JPG or PNG files.';
  if (!b64.startsWith(MAGIC[type])) return 'The file is not a real ' + ext.toUpperCase() + '.';
  const bytes = Math.floor(b64.length * 3 / 4) - (b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0);
  if (bytes > MAX_UPLOAD || Number(file.size) > MAX_UPLOAD) return 'The file is larger than ' + MAX_UPLOAD / 1048576 + ' MB.';
  if (bytes < 8) return 'The file is empty.';
  return '';
}
async function acceptStatement(ctx, st, r) {
  const t = today(ctx);
  for (const old of (await ctx.store.find('caStatements', { readingId: r.id })).filter(x => x.status === 'Accepted' && x.id !== st.id))
    await ctx.store.update('caStatements', old.id, { status: 'Superseded' });
  await ctx.store.update('caStatements', st.id, { readingId: r.id, status: 'Accepted', memberId: r.memberId });
  await ctx.store.update('readings', r.id, { caReceivedOn: t, caDaysLate: Math.max(0, diffDays(r.caDue || t, t)), caStatementId: st.id, caCodeActive: false });
  await ctx.store.update('files', st.fileId, { memberId: r.memberId, engagementId: r.engagementId, tier: 'financial' });
  await ctx.store.insert('ledger', { engagementId: r.engagementId, memberId: r.memberId, step: 'O', screen: 'npr', itemType: 'ca_statement', sourceTable: 'caStatements', sourceId: st.id,
    eventDate: st.statementDate, loggedAt: nowIso(ctx), lagHours: 0, late: (r.caDue && t > r.caDue) || false, loggedBy: null, evidence: true, witnessRequired: false, tier: 'financial', status: 'Active', locked: true, integrity: 'None', spotCheck: null });
}
// PUBLIC endpoint. Reads nothing back, single-use codes, type and size checks, slows repeated failures.
export async function caUpload(ctx, a, putBlob) {
  const nowMs = ctx.now();
  const th = (await ctx.store.get('throttle', 'ca')) || await ctx.store.insert('throttle', { id: 'ca', fails: [], lockUntil: 0 });
  const fails = (th.fails || []).filter(x => nowMs - x < 10 * 60000);
  if (th.lockUntil && nowMs < th.lockUntil) refuse('rate', 'Too many tries. Wait ' + Math.ceil((th.lockUntil - nowMs) / 1000) + ' seconds, then try again.');
  const fail = async msg => { fails.push(nowMs); await ctx.store.update('throttle', 'ca', { fails, lockUntil: fails.length >= 5 ? nowMs + 30000 * (fails.length - 4) : 0 }); refuse('input', msg); };
  const bad = checkUpload(a.file || {});
  if (bad) await fail(bad);
  if (!String(a.membershipNo || '').trim()) refuse('input', 'Enter your ICAI membership number.');
  if (!['Audited accounts', 'Books of account (unaudited)', 'Provisional accounts'].includes(a.basis)) refuse('input', 'Choose the basis you used.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a.statementDate || '')) refuse('input', 'Enter the statement date.');
  if (!a.confirm) refuse('input', 'Confirm the statement wording.');
  const code = String(a.code || '').trim().toUpperCase();
  const r = code ? await ctx.store.one('readings', { caCode: code }) : null;
  const file = await ctx.store.insert('files', { memberId: r && r.caCodeActive ? r.memberId : null, engagementId: null, name: String(a.file.name).slice(0, 120), type: a.file.type, size: Number(a.file.size), tier: 'financial', kind: 'CA statement', uploadedBy: null, at: nowIso(ctx) });
  await putBlob(file.id, a.file.data);
  const st = await ctx.store.insert('caStatements', { readingId: null, memberId: null, codeEntered: code, fileId: file.id, basis: a.basis, statementDate: a.statementDate,
    membershipNo: String(a.membershipNo).trim().slice(0, 20), caName: String(a.caName || '').trim().slice(0, 120), receivedAt: nowIso(ctx), status: 'Unmatched' });
  if (!r || !r.caCodeActive || r.status !== 'Active') {
    await fail('We could not match this code to an open reading. Your statement is kept and the Community will check it with the business owner.');
  }
  await acceptStatement(ctx, st, r);
  await tryPost(ctx, r.id);
  return { message: 'Statement received. Thank you. You can close this page.' };
}
export async function attachUnmatched(ctx, statementId, readingId) {
  const st = await ctx.store.get('caStatements', statementId), r = await ctx.store.get('readings', readingId);
  if (!st || st.status !== 'Unmatched') refuse('rule', 'That statement is not in the holding list.');
  if (!r || r.status !== 'Active') refuse('input', 'Choose an open reading.');
  await acceptStatement(ctx, st, r);
  await audit(ctx, 'Attached unmatched CA statement', 'Statement ' + st.id + ' to FY ' + r.fy, r.memberId);
  await tryPost(ctx, r.id);
}
export async function reissueCode(ctx, readingId) {
  const r = await ctx.store.get('readings', readingId);
  if (!r || r.status !== 'Active') refuse('input', 'Choose an open reading.');
  if (r.caReceivedOn) refuse('rule', 'The statement is already in.');
  const old = r.caCode;
  const n = await issueCode(ctx, Object.assign(r, { caRequired: true }), r.caDue);
  await ctx.store.update('readings', r.id, { caRequired: true });
  await audit(ctx, 'Reissued CA code', (old ? 'Voided ' + old + '. ' : '') + 'New code for FY ' + r.fy, r.memberId);
  return n.caCode;
}
export async function requireCa(ctx, readingId) {
  const r = await ctx.store.get('readings', readingId);
  if (!r || r.status !== 'Active') refuse('input', 'Choose an open reading.');
  if (r.caRequired) refuse('rule', 'This reading already needs a CA statement.');
  const t = today(ctx), due = fyReadingDue(r.fy) > t ? fyReadingDue(r.fy) : addDays(t, 30);
  await ctx.store.update('readings', r.id, { caRequired: true, caReasons: (r.caReasons || []).concat(['Required by Admin']), caDue: due });
  await issueCode(ctx, await ctx.store.get('readings', r.id), due);
  await audit(ctx, 'Required a CA statement', 'FY ' + r.fy, r.memberId);
}
export async function enterCaFigure(ctx, readingId, adjustedPaise) {
  const r = await ctx.store.get('readings', readingId);
  if (!r || r.status !== 'Active') refuse('input', 'Choose an open reading.');
  if (!r.caReceivedOn) refuse('rule', 'The CA statement is not in yet.');
  if (!Number.isSafeInteger(adjustedPaise)) refuse('input', 'Enter the CA-confirmed adjusted profit as an amount.');
  await ctx.store.update('readings', r.id, { caConfirmedAdj: adjustedPaise, caFigureBy: ctx.user.id, caFigureAt: nowIso(ctx) });
  return tryPost(ctx, r.id);
}
export async function setAgreedOwnerPay(ctx, chain, paise) {
  if (!Number.isSafeInteger(paise) || paise < 0) refuse('input', 'Enter the agreed owner pay as an amount.');
  if (chain.status === 'Running' || chain.status === 'Completed') refuse('rule', 'The agreed owner pay is held on the chain once the baseline posts. Changing it means restating the readings with CA confirmation.');
  return ctx.store.update('chains', chain.id, { agreedOwnerPay: paise });
}
// Restatement: a new version of an unposted reading; the old one is Superseded and the new one needs CA confirmation.
export async function restateReading(ctx, readingId, why) {
  const r = await ctx.store.get('readings', readingId);
  if (!r || r.status !== 'Active') refuse('input', 'Choose an open reading.');
  if (r.result !== 'Not posted') refuse('rule', 'Posted results are final. A restatement applies to readings not yet posted.');
  if (!String(why || '').trim()) refuse('input', 'Give the reason for the restatement.');
  await ctx.store.update('readings', r.id, { status: 'Superseded', caCodeActive: false });
  const eng = await ctx.store.get('engagements', r.engagementId);
  const oldArt = await currentArtefact(ctx, eng, 'npr_reading', r.id);
  if (oldArt) await ctx.store.update('artefacts', oldArt.id, { status: 'Superseded', history: (oldArt.history || []).concat([{ status: 'Superseded', at: nowIso(ctx), why }]) });
  let n = await ctx.store.insert('readings', Object.assign({}, r, { id: undefined, version: r.version + 1, status: 'Active', supersedes: r.id, caRequired: true, caReasons: (r.caReasons || []).concat(['Restatement']),
    caCode: null, caCodeActive: false, caReceivedOn: null, caStatementId: null, caConfirmedAdj: null, files: r.files || [], createdAt: nowIso(ctx), restatedBecause: why }));
  n = await issueCode(ctx, n, r.caDue);
  const chain = await ctx.store.get('chains', r.chainId);
  if (chain.baselineReadingId === r.id) await ctx.store.update('chains', chain.id, { baselineReadingId: n.id });
  for (const o of ofType(await activeItems(ctx, r.engagementId), 'oneoff').filter(o => o.data.readingId === r.id))
    await ctx.store.update('items', o.id, { data: Object.assign({}, o.data, { readingId: n.id }) });
  await ensureArtefact(ctx, eng, 'npr_reading', { readingId: n.id, lineage: oldArt ? oldArt.lineage : undefined });
  await audit(ctx, 'Restated NPR reading', 'FY ' + r.fy + ': ' + why, r.memberId);
  return n;
}
export async function endChain(ctx, memberId, reason) {
  const c = await currentChain(ctx, memberId);
  if (!c || ['Ended', 'Completed'].includes(c.status)) refuse('rule', 'No open chain to end.');
  await ctx.store.update('chains', c.id, { status: 'Ended', endedReason: reason, closedOn: today(ctx) });
  if (reason === 'Falsified evidence') {
    const eng = await currentEngagement(ctx, memberId);
    await createChain(ctx, { memberId, no: c.no + 1, baselineFy: lastCompletedFy(today(ctx)), agreedOwnerPay: c.agreedOwnerPay, baseDue: addDays(today(ctx), 90) });
    await audit(ctx, 'Chain restarted', 'Falsified evidence: a new chain starts with a new baseline', memberId);
    return eng;
  }
  await audit(ctx, 'Chain ended', reason, memberId);
}

/* ---------- the view a member or coach sees ---------- */
export async function nprView(ctx, memberId) {
  const chains = await chainsOf(ctx, memberId);
  const readings = await readingsOf(ctx, memberId);
  const engs = await engagementsOf(ctx, memberId);
  const out = [];
  for (const r of readings) {
    const eng = engs.find(e => e.id === r.engagementId);
    const items = await activeItems(ctx, r.engagementId);
    const oo = ofType(items, 'oneoff').filter(o => o.data.readingId === r.id);
    const chain = chains.find(c => c.id === r.chainId);
    const prev = readings.filter(x => x.fy < r.fy && x.status === 'Active').pop();
    const prevOo = prev ? ofType(await activeItems(ctx, prev.engagementId), 'oneoff').filter(o => o.data.readingId === prev.id) : [];
    const art = await currentArtefact(ctx, eng, 'npr_reading', r.id) || (await ctx.store.find('artefacts', { readingId: r.id })).pop();
    const f = figures(r, chain, oo);
    const st = r.caStatementId ? await ctx.store.get('caStatements', r.caStatementId) : null;
    const fileList = [];
    for (const id of r.files || []) { const x = await ctx.store.get('files', id); if (x) fileList.push({ id, name: x.name, type: x.type, size: x.size }); }
    out.push(Object.assign({}, r, { caFile: st ? { id: st.fileId, name: 'CA statement', basis: st.basis, statementDate: st.statementDate, caName: st.caName, membershipNo: st.membershipNo } : null, fileList, chainNo: chain.no, figures: f, npr: fmtPct(f.nprCounting), nprDeclaredText: fmtPct(f.nprDeclared), changeText: fmtChange(r.changeH),
      word: readingWord(r, art), artefact: art ? { id: art.id, status: art.status, round: art.round, result: art.result, coachNote: art.coachNote } : null,
      oneoffs: await Promise.all(oo.map(async o => ({ id: o.id, data: o.data, late: !!o.late, files: await Promise.all((o.files || []).map(async id => { const x = await ctx.store.get('files', id); return { id, name: x ? x.name : 'file' }; })) }))), guidance: r.status === 'Active' ? guidance(r, chain, oo, prevOo) : [],
      overdue: !!(r.caRequired && !r.caReceivedOn && r.caDue && r.caDue < today(ctx)) }));
  }
  const cur = chains[chains.length - 1] || null;
  const open = cur && !['Completed', 'Ended'].includes(cur.status);
  const last = readings.filter(r => r.status === 'Active' && r.chainId === (cur && cur.id)).pop();
  let next = null;
  if (open && !cur.baselineReadingId) next = { fy: cur.baselineFy, role: 'Baseline' };
  else if (open) { const lr = last || readings.find(r => r.id === cur.baselineReadingId); if (lr) { const fy = nextFy(lr.fy); next = { fy, role: 'Follow-up', open: fyEndDate(fy) < today(ctx), due: fyReadingDue(fy) }; } }
  return { chains: chains.map(c => Object.assign({}, c, { baselineNprText: fmtPct(c.baselineNpr) })), readings: out, next, credited: cur ? cur.improvementsCredited : 0 };
}
export function cohortWord(readings) {
  const r = readings.filter(x => x.status === 'Active' && ['Improved', 'Held'].includes(x.result)).pop();
  return r ? r.result : '–';
}
export { istDate };
