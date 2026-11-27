// Member functions. Check 1 (who) and check 2 (role) run in the dispatcher; check 3 (your own record) runs here.
import { SCREENS, STEPS, artefactType, screenById, gateType } from '../config/programme.js';
import { ITEM_TYPES } from '../config/items.js';
import { ANCHOR_BANNED, DECISION_BANNED } from '../config/reference.js';
import { refuse, isDate, bannedHits, istDate, mondayOf } from '../lib/util.js';
import * as E from '../engine/core.js';
import * as N from '../engine/npr.js';
import { updateWeek, weekRow } from '../engine/habits.js';
import { stepEngagement, screenData, homeData, boardRows, nprView, SCREEN_TIER, readinessPreview, ENG_LABEL } from './shared.js';

const meOf = async ctx => { const member = await ctx.store.get('members', ctx.user.memberId); if (!member) refuse('assign', 'No member record.'); return member; };

/* ---------- field cleaning ---------- */
function cleanData(type, input, lists) {
  const def = ITEM_TYPES[type], out = {}, errors = [];
  for (const f of def.fields) {
    let v = input ? input[f.k] : undefined;
    if ((v === undefined || v === '' || v === null) && f.dflt !== undefined) v = f.dflt;
    switch (f.t) {
      case 'text': case 'textarea': v = String(v ?? '').trim().slice(0, f.t === 'text' ? 300 : 3000); break;
      case 'date': v = isDate(v) ? v : ''; break;
      case 'number': v = v === '' || v == null ? null : Number(v); if (v != null && !Number.isFinite(v)) v = null; break;
      case 'money': v = Number.isSafeInteger(v) ? v : null; break;
      case 'yesno': v = v === 'Yes' || v === 'No' ? v : ''; break;
      case 'check': v = !!v; break;
      case 'select': {
        const opts = f.list === 'absences' ? lists.absences.map(a => a.id) : f.list === 'flowSteps' ? lists.flowSteps : f.opts;
        v = opts.includes(v) ? v : ''; break;
      }
      case 'ref': v = typeof v === 'string' ? v : ''; break;
      case 'refs': v = Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string'))].slice(0, 50) : []; break;
      case 'lines': v = (Array.isArray(v) ? v : String(v ?? '').split('\n')).map(s => String(s).trim()).filter(Boolean).slice(0, 40); break;
    }
    const empty = v === '' || v === null || (Array.isArray(v) && !v.length) || (f.t === 'check' && !v);
    if (f.req && empty) errors.push(f.l + ' is required.');
    if (!empty && f.t === 'number' && ((f.min != null && v < f.min) || (f.max != null && v > f.max))) errors.push(f.l + (f.max != null ? ` must be between ${f.min ?? 0} and ${f.max}.` : ` must be at least ${f.min}.`));
    if (!empty && f.t === 'money' && f.positive && v <= 0) errors.push(f.l + ' must be more than zero.');
    if (f.t === 'refs' && f.min && v.length && v.length < f.min) errors.push(`${f.l}: link at least ${f.min}.`);
    out[f.k] = v;
  }
  if (errors.length) refuse('input', errors.join(' '));
  return out;
}

async function suggestAbsence(ctx, text) { return suggestFrom(await E.absences(ctx), text); }
// The system default for a contradiction: the absence whose keywords best match the conflict text.
export function suggestFrom(list, text) {
  const t = String(text || '').toLowerCase();
  let best = list[0], score = -1;
  for (const a of list) { const s = (a.keywords || []).filter(k => t.includes(k)).length; if (s > score) { score = s; best = a; } }
  return best;
}

export function register(def) {
  def('home', ['member'], async ctx => homeData(ctx, await meOf(ctx)));

  // The steps overview: every screen with the state of the work it feeds, for the member's Steps page.
  def('steps', ['member'], async ctx => {
    const member = await meOf(ctx);
    const out = [];
    for (const st of STEPS) {
      const eng = await stepEngagement(ctx, member.id, st.id);
      const raw = await E.activeItems(ctx, eng.id);
      const gate = (await ctx.store.find('gates', { engagementId: eng.id, type: st.gate }))[0] || null;
      const screens = [];
      for (const sc of SCREENS.filter(s => s.step === st.id)) {
        const art = sc.artefact && sc.artefact !== 'npr_reading' ? await E.currentArtefact(ctx, eng, sc.artefact) : null;
        const n = raw.filter(i => ITEM_TYPES[i.type].screen === sc.id).length;
        screens.push({ id: sc.id, title: sc.title, does: sc.does, entries: n, artefact: art ? { status: art.status, result: art.result, round: art.round } : null, shares: sc.sharesArtefactWith || null });
      }
      out.push({ step: st, engagement: ENG_LABEL(eng), carried: !!(gate && gate.carriedInto), screens, gate: gate ? { status: gate.status, earliestDate: gate.earliestDate, seal: gateType(gate.type).seal, ready: !!gate.systemReady } : null });
    }
    return out;
  });

  def('screen', ['member', 'coach', 'admin'], async (ctx, a) => {
    const memberId = ctx.user.role === 'member' ? ctx.user.memberId : a.memberId;
    const sc = screenById(a.screen); if (!sc) refuse('input', 'No such screen.');
    const { member } = await E.reach(ctx, memberId, SCREEN_TIER(sc.id), { what: 'Opened screen ' + sc.title });
    return screenData(ctx, member, sc.id, ctx.user.role);
  });

  def('saveItem', ['member'], async (ctx, a) => {
    const member = await meOf(ctx);
    const def0 = ITEM_TYPES[a.type];
    if (!def0 || def0.system) refuse('input', 'Unknown item type.');
    const sc = screenById(def0.screen);
    // One-off items live with their reading's engagement; everything else with the step's engagement.
    let eng = await stepEngagement(ctx, member.id, sc.step);
    if (a.type === 'oneoff') { const rr = await ctx.store.get('readings', String(a.data && a.data.readingId)); if (rr && rr.memberId === member.id) eng = await ctx.store.get('engagements', rr.engagementId); }
    if (eng.status !== 'Active' && !(await ctx.store.find('gates', { engagementId: eng.id })).some(g => g.carriedInto && g.status !== 'Certified')) refuse('rule', 'This year is closed.');
    // the artefact this screen feeds must be In progress (submitting locks the source, Component 5)
    if (sc.artefact && sc.artefact !== 'npr_reading') {
      const art = await E.currentArtefact(ctx, eng, sc.artefact);
      if (art && art.status !== 'In progress') refuse('rule', art.status === 'Ready for review' ? 'This is waiting for review. Withdraw it first to change anything.' : 'This is certified. Add a correction note instead.');
    }
    const items = await E.activeItems(ctx, eng.id);
    const lists = { absences: await E.absences(ctx), flowSteps: eng.flowSteps || [] };
    let existing = a.id ? items.find(i => i.id === a.id && i.type === a.type) : null;
    if (a.id && !existing) refuse('assign', 'Not found, or this item is not yours.');
    if (!existing && def0.single) existing = E.ofType(items, a.type)[0] || null;
    if (existing && existing.locked) refuse('rule', 'This entry is locked. Add a correction note, or log a replacement.');
    if (!existing && def0.max && E.ofType(items, a.type).length >= def0.max) refuse('rule', `At most ${def0.max} ${(def0.plural || def0.label).toLowerCase()}.`);
    const data = cleanData(a.type, a.data, lists);
    // references must be this engagement's own items of the right type
    for (const f of def0.fields.filter(f => f.t === 'ref' || f.t === 'refs')) {
      for (const id of [].concat(data[f.k] || []).filter(Boolean)) {
        const target = items.find(i => i.id === id);
        if (!target || target.type !== f.ref) refuse('input', f.l + ': choose one of your own ' + (ITEM_TYPES[f.ref].plural || ITEM_TYPES[f.ref].label).toLowerCase() + '.');
        if (f.lockedOnly && !target.locked) refuse('rule', f.l + ' must be a locked leak.');
      }
    }
    // type-specific rules
    if (a.type === 'statement') { const iv = items.find(i => i.id === data.interview); if (iv.locked && !existing) refuse('rule', 'That interview log is locked.'); }
    if (a.type === 'contradiction') {
      if (data.a === data.b) refuse('input', 'Pick two different statements.');
      const sug = await suggestAbsence(ctx, data.conflict);
      data.suggestedAbsence = sug.id; data.suggestedDirection = sug.direction;
      data.overridden = data.absence !== sug.id || data.direction !== sug.direction;
      if (data.overridden && !data.overrideReason) refuse('input', `The system suggests “${sug.name}” and “${sug.direction}”. Keep them, or give a reason for your override.`);
    }
    if (a.type === 'card') {
      if (!lists.flowSteps.length) refuse('rule', 'Flow steps are generated when your flow is frozen (Flow Frozen seal).');
      const hits = bannedHits(data.limitCondition + ' ' + data.triggers, DECISION_BANNED);
      if (hits.length) refuse('input', 'The word check rejects: ' + hits.map(h => '“' + h + '”').join(', ') + '. Make it measurable.');
      if (!/\d/.test(data.limitNumber)) refuse('input', 'The limit needs a number.');
      if (E.ofType(items, 'card').some(c => c.data.step === data.step && (!existing || c.id !== existing.id))) refuse('rule', 'That step already has a card. One seat per step.');
    }
    if (a.type === 'oneoff') {
      const r = await ctx.store.get('readings', String(a.data && a.data.readingId));
      if (!r || r.memberId !== member.id || r.status !== 'Active') refuse('input', 'Choose one of your open readings.');
      const art = await E.currentArtefact(ctx, eng, 'npr_reading', r.id);
      if (art && art.status !== 'In progress') refuse('rule', 'The reading is ' + art.status + '. Withdraw it first.');
      data.readingId = r.id;
    }
    if (a.type === 'cost' && data.exclude === 'Yes' && !data.excludeReason) refuse('input', 'Every exclusion needs a reason.');
    // files: must be the member's own uploads
    const fileIds = Array.isArray(a.files) ? a.files : existing ? existing.files || [] : [];
    for (const id of fileIds) { const f = await ctx.store.get('files', id); if (!f || f.memberId !== member.id) refuse('input', 'Attach your own uploaded files.'); }
    if (def0.evidence === 'required' && !fileIds.length) refuse('input', 'Attach the evidence file.');
    for (const id of fileIds) await ctx.store.update('files', id, { engagementId: eng.id, tier: def0.tier });
    const evField = def0.fields.find(f => f.event);
    const eventDate = evField ? data[evField.k] || null : null;
    if (eventDate && eventDate > E.today(ctx)) refuse('input', 'The date cannot be in the future.');
    let item;
    if (existing) {
      const lag = E.lagFor(a.type, eventDate, Date.parse(existing.loggedAt));
      item = await ctx.store.update('items', existing.id, { data, files: fileIds, eventDate, late: lag.late, lagHours: lag.lagHours, partnerPresent: data.coInterviewer === 'Cluster partner', updatedAt: E.nowIso(ctx) });
    } else {
      const lag = E.lagFor(a.type, eventDate, ctx.now());
      item = await ctx.store.insert('items', { engagementId: eng.id, memberId: member.id, screen: def0.screen, type: a.type, data, files: fileIds, eventDate, loggedAt: E.nowIso(ctx), loggedBy: ctx.user.id,
        late: lag.late, lagHours: lag.lagHours, locked: false, status: 'Active', witness: def0.witness ? { required: def0.witness, confirmed: false } : null, partnerPresent: data.coInterviewer === 'Cluster partner' });
    }
    await E.syncLedger(ctx, item);
    if (sc.artefact && sc.artefact !== 'npr_reading') await E.ensureArtefact(ctx, eng, sc.artefact);
    if (fileIds.length && eng.status === 'Active') { const w = await weekRow(ctx, eng, mondayOf(E.today(ctx))); if (!w.evidence && !w.closed) await ctx.store.update('weeks', w.id, { evidence: true }); }
    await E.refreshGates(ctx, eng);
    const warn = a.type === 'anchor' ? bannedHits(data.phrase, ANCHOR_BANNED) : [];
    return { id: item.id, late: item.late, warnings: warn.length ? ['The word check will block locking: remove ' + warn.join(', ') + '.'] : [] };
  });

  def('replaceItem', ['member'], async (ctx, a) => {
    const member = await meOf(ctx);
    const it = await ctx.store.get('items', a.id);
    if (!it || it.memberId !== member.id) refuse('assign', 'Not found, or this item is not yours.');
    if (it.status === 'Superseded') refuse('rule', 'Already replaced.');
    const sc = screenById(ITEM_TYPES[it.type].screen);
    const eng = await ctx.store.get('engagements', it.engagementId);
    const art = sc.artefact ? await E.currentArtefact(ctx, eng, sc.artefact) : null;
    if (art && art.status !== 'In progress') refuse('rule', 'Replace entries only while the work is In progress.');
    if (!String(a.reason || '').trim()) refuse('input', 'Say why this entry is being replaced.');
    await ctx.store.update('items', it.id, { status: 'Superseded', supersededReason: String(a.reason).trim() });
    await E.syncLedger(ctx, await ctx.store.get('items', it.id));
    for (const ch of (await E.activeItems(ctx, eng.id)).filter(x => x.type === 'statement' && x.data.interview === it.id)) { await ctx.store.update('items', ch.id, { status: 'Superseded' }); await E.syncLedger(ctx, await ctx.store.get('items', ch.id)); }
    await E.refreshGates(ctx, eng);
    return { ok: true };
  });

  def('lockItem', ['member'], async (ctx, a) => {
    const member = await meOf(ctx);
    const it = await ctx.store.get('items', a.id);
    if (!it || it.memberId !== member.id || it.status === 'Superseded') refuse('assign', 'Not found, or this item is not yours.');
    const d = ITEM_TYPES[it.type];
    if (!d.lockable) refuse('rule', 'This kind of entry is not locked by hand.');
    if (it.locked) return { ok: true };
    const eng = await ctx.store.get('engagements', it.engagementId);
    const items = await E.activeItems(ctx, eng.id);
    if (it.type === 'interview') {
      if (!it.data.consent) refuse('rule', 'Record consent before locking.');
      if (!items.some(s => s.type === 'statement' && s.data.interview === it.id)) refuse('rule', 'Log at least one verbatim sentence before locking.');
    }
    if (it.type === 'anchor') { const hits = bannedHits(it.data.phrase, ANCHOR_BANNED); if (hits.length) refuse('rule', 'The word check blocks the lock: remove ' + hits.join(', ') + '.'); }
    const at = E.nowIso(ctx);
    await ctx.store.update('items', it.id, { locked: true, lockedAt: at });
    await E.syncLedger(ctx, await ctx.store.get('items', it.id));
    if (it.type === 'interview') for (const s of items.filter(s => s.type === 'statement' && s.data.interview === it.id)) { await ctx.store.update('items', s.id, { locked: true, lockedAt: at }); await E.syncLedger(ctx, await ctx.store.get('items', s.id)); }
    await E.refreshGates(ctx, eng);
    return { ok: true, lockedAt: at };
  });

  // Correction notes: add-only, any time, by the member or their coach (Component 4 §2).
  def('addNote', ['member', 'coach'], async (ctx, a) => {
    const it = await ctx.store.get('items', a.itemId);
    if (!it) refuse('assign', 'Not found, or this member is not assigned to you.');
    await E.reach(ctx, it.memberId, ITEM_TYPES[it.type].tier, { quiet: true });
    const text = String(a.text || '').trim(); if (!text) refuse('input', 'Write the note.');
    const ledger = await E.ledgerFor(ctx, it);
    await ctx.store.insert('notes', { itemId: it.id, ledgerId: ledger ? ledger.id : null, engagementId: it.engagementId, text: text.slice(0, 1000), by: ctx.user.id, byName: ctx.user.name, at: E.nowIso(ctx) });
    return { ok: true };
  });

  def('submitArtefact', ['member'], async (ctx, a) => {
    const member = await meOf(ctx);
    let art = await ctx.store.get('artefacts', a.id);
    if (!art && a.screen) { const sc = screenById(a.screen); const eng = await stepEngagement(ctx, member.id, sc.step); art = await E.ensureArtefact(ctx, eng, sc.artefact); }
    if (!art || art.memberId !== member.id) refuse('assign', 'Not found, or this is not yours.');
    const next = await E.submitArtefact(ctx, art);
    await E.refreshGates(ctx, await ctx.store.get('engagements', art.engagementId));
    return { status: next.status };
  });
  def('withdrawArtefact', ['member'], async (ctx, a) => {
    const member = await meOf(ctx);
    const art = await ctx.store.get('artefacts', a.id);
    if (!art || art.memberId !== member.id) refuse('assign', 'Not found, or this is not yours.');
    const next = await E.withdrawArtefact(ctx, art);
    return { status: next.status };
  });

  def('uploadFile', ['member'], async (ctx, a) => {
    const member = await meOf(ctx);
    const bad = N.checkUpload(a);
    if (bad) refuse('input', bad);
    const eng = await E.currentEngagement(ctx, member.id);
    const f = await ctx.store.insert('files', { memberId: member.id, engagementId: eng.id, name: String(a.name).slice(0, 120), type: a.type, size: Number(a.size), tier: SCREEN_TIER(a.screen || ''), kind: 'Evidence', uploadedBy: ctx.user.id, at: E.nowIso(ctx) });
    await ctx.blobs.put(f.id, a.data);
    return { id: f.id, name: f.name, type: f.type, size: f.size };
  });

  def('openFile', ['member', 'coach', 'partner', 'admin'], async (ctx, a) => {
    const f = await ctx.store.get('files', a.id);
    if (!f || !f.memberId) refuse('assign', 'Not found, or this member is not assigned to you.');
    let coInterviewed = false;
    if (ctx.user.role === 'partner' && f.tier === 'raw') coInterviewed = (await ctx.store.find('items', { memberId: f.memberId })).some(i => i.partnerPresent && (i.files || []).includes(f.id));
    await E.reach(ctx, f.memberId, f.tier, { what: 'Opened file ' + f.name, ref: f.id, coInterviewed });
    if (ctx.user.role !== 'admin' && f.tier !== 'financial') await E.viewLog(ctx, f.memberId, 'Opened file ' + f.name, f.id);
    return { name: f.name, type: f.type, size: f.size, data: await ctx.blobs.get(f.id) };
  });

  /* ---------- Business NPR ---------- */
  def('npr', ['member', 'coach', 'admin'], async (ctx, a) => {
    const memberId = ctx.user.role === 'member' ? ctx.user.memberId : a.memberId;
    const { member } = await E.reach(ctx, memberId, 'financial', { what: 'Viewed Business NPR figures' });
    const v = await nprView(ctx, member.id);
    return Object.assign(v, { member: { id: member.id, name: member.name, business: member.business } });
  });
  def('saveReading', ['member'], async (ctx, a) => {
    const member = await meOf(ctx);
    const eng = await E.currentEngagement(ctx, member.id);
    const r = await N.saveReading(ctx, eng, a);
    if (Array.isArray(a.files)) {
      for (const id of a.files) { const f = await ctx.store.get('files', id); if (!f || f.memberId !== member.id) refuse('input', 'Attach your own uploaded files.'); await ctx.store.update('files', id, { tier: 'financial' }); }
      await ctx.store.update('readings', r.id, { files: a.files });
    }
    await E.refreshGates(ctx, eng);
    return { id: r.id };
  });
  def('submitReading', ['member'], async (ctx, a) => {
    const member = await meOf(ctx);
    const r = await ctx.store.get('readings', a.readingId);
    if (!r || r.memberId !== member.id) refuse('assign', 'Not found, or this is not yours.');
    const eng = await ctx.store.get('engagements', r.engagementId);
    const art = await E.ensureArtefact(ctx, eng, 'npr_reading', { readingId: r.id });
    const next = await E.submitArtefact(ctx, art);
    await ctx.store.update('readings', r.id, { submittedOn: E.today(ctx) });
    await E.refreshGates(ctx, eng);
    return { status: next.status };
  });

  /* ---------- this week ---------- */
  def('saveWeek', ['member'], async (ctx, a) => {
    const member = await meOf(ctx);
    const eng = await E.currentEngagement(ctx, member.id);
    if (eng.status !== 'Active') refuse('rule', 'This year is closed.');
    const w = await updateWeek(ctx, eng, a.part, a.value);
    return { habitCount: w.habitCount };
  });

  /* ---------- readiness check (P6) ---------- */
  def('runReadiness', ['member'], async (ctx) => {
    const member = await meOf(ctx);
    const eng = await stepEngagement(ctx, member.id, 'P6');
    const p = await readinessPreview(ctx, eng);
    if (p.recheckFrom) refuse('rule', 'The last check was NOT_READY. The re-check opens on ' + p.recheckFrom + '.');
    const result = p.ready ? 'READY' : 'NOT_READY';
    const item = await ctx.store.insert('items', { engagementId: eng.id, memberId: member.id, screen: 'readiness', type: 'readiness_check', data: { result, checks: p.checks }, files: [], eventDate: E.today(ctx),
      loggedAt: E.nowIso(ctx), loggedBy: ctx.user.id, late: false, lagHours: 0, locked: true, lockedAt: E.nowIso(ctx), status: 'Active', witness: null });
    await E.writeLedger(ctx, item);
    return { result };
  });

  /* ---------- board, profile, consent ---------- */
  def('board', ['member', 'coach', 'admin'], async (ctx, a) => {
    let year = Number(a.year) || null;
    if (ctx.user.role === 'member') { const eng = await E.currentEngagement(ctx, ctx.user.memberId); year = year || eng.year; }
    const years = [...new Set((await ctx.store.find('engagements', {})).map(e => e.year))].sort((x, y) => y - x);
    year = year || years[0];
    return Object.assign(await boardRows(ctx, year, { viewer: ctx.user.role, memberId: ctx.user.memberId }), { years });
  });
  def('profile', ['member'], async ctx => {
    const member = await meOf(ctx);
    const engs = await E.engagementsOf(ctx, member.id);
    const cur = engs[engs.length - 1];
    const coach = await ctx.store.get('users', cur.coachId), partner = await ctx.store.get('users', cur.partnerId);
    const cohort = await ctx.store.get('cohorts', member.cohortId);
    return { name: member.name, business: member.business, city: member.city, consent: member.consent, cohort: cohort ? cohort.name : '', coach: coach ? coach.name : '', partner: partner ? partner.name : '',
      engagements: engs.map(e => ({ label: ENG_LABEL(e), status: e.status, startDate: e.startDate, anchor: e.anchor || '', display: 'Member ' + e.displayNo })) };
  });
  def('setConsent', ['member'], async (ctx, a) => {
    const member = await meOf(ctx);
    if (!['Yes', 'No'].includes(a.answer)) refuse('input', 'Answer Yes or No.');
    await ctx.store.update('members', member.id, { consent: { leaderboard: a.answer, at: E.nowIso(ctx) } });
    await E.audit(ctx, 'Leaderboard consent', a.answer, member.id);
    return { consent: a.answer };
  });
}
export { SCREENS };
