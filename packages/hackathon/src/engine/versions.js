// Versions, pins, locks, freezes and reissues (A2, L6, L9, L12, L17). Nothing is overwritten: a version row's
// data never changes once written; only its markers (pinnedBy, lockedAt) are set when a test or a lock takes it.
//
//   hk_versions: { ownerId, cohortId, recordId, recordKey, instance, versionNo, data, rows, reason, on, by,
//                  createdAt, pinnedBy, lockedAt }
//
// A2 records (M2-F, M4-A) are versioned from their first save. Any other record becomes versioned when it is
// pinned or frozen, so a later change is a new version beside the one the test or the freeze took.
// lock(), freeze() and pin() are engine steps: the rules that allow them (L5, L11, P10) are checked by their
// callers, missions.lockAnchor, missions.freezeWorkflow and missions.guardTest.
import { refuse, istDate } from '@diamond/core/lib/util.js';
import { RECORDS, WORKFLOW, HANDOVER } from '../config/programme.js';
import { setting } from '../config/settings.js';
import { COPY } from '../config/copy.js';
import { filled } from './fields.js';
import { nowIso } from './access.js';
import { find, view, defFor, instanceOf } from './records.js';

export const versionRow = (ctx, rec, versionNo) => ctx.store.one('hk_versions', { recordKey: rec.id, versionNo });

async function snapshot(ctx, rec, { reason = null, pinnedBy = null, lockedAt = null } = {}) {
  const at = nowIso(ctx);
  return ctx.store.insert('hk_versions', {
    ownerId: rec.ownerId, cohortId: rec.cohortId, recordId: rec.recordId, recordKey: rec.id, instance: rec.instance,
    versionNo: rec.versionNo, data: rec.data, rows: rec.rows, flagsOpen: rec.flagsOpen || [], reason, on: istDate(ctx.now()), by: ctx.user.id, createdAt: at, pinnedBy, lockedAt,
  }); // F5: the open flags are kept with each version
}

// L15, D5-3: a submission takes the record's current version, making one if the record has none yet. Every later
// change is then a new version, and the submitted one stays as it was.
export async function ensureVersion(ctx, rec) {
  if (rec.versionNo != null) return versionRow(ctx, rec, rec.versionNo);
  rec.versionNo = 1;
  const v = await snapshot(ctx, rec);
  await ctx.store.update('hk_records', rec.id, { versionNo: 1 });
  return v;
}

// A2: called by records.write() when a versioned record changes. A decision after a lock is born locked.
export async function bump(ctx, rec, def, opts) {
  rec.versionNo = (rec.versionNo || 0) + 1;
  if (def.fields.some(f => f.name === 'version_no')) rec.data.version_no = rec.versionNo;
  let reason = opts.reason || null;
  if (!reason && rec.reissue && rec.reissue.versionNo == null) { // L17: the first version after a reissue says why
    reason = 'Reissue directed by your coach: ' + rec.reissue.reason;
    rec.reissue = { ...rec.reissue, versionNo: rec.versionNo };
  }
  return snapshot(ctx, rec, { reason, lockedAt: opts.decision ? nowIso(ctx) : null });
}

export function guardLock(rec, def, opts) {
  if (rec.lock?.kind === 'baseline') refuse('rule', 'L34 R9 ' + COPY.baselineFrozen); // never edited, not even by a dated decision
  if (rec.lock?.kind === 'initiative') refuse('rule', 'L46 Your sheet and card are locked. A change is a dated note on the number, never an edit. Your coach sees any attempted edit.'); // the refusal log keeps it (HK-54)
  if (opts.decision) { if (!rec.lock) refuse('rule', 'This record is not locked or frozen: save it as usual.'); return; }
  if (!rec.lock) return;
  if (rec.lock.kind === 'freeze') refuse('rule', 'L12 Your workflow is frozen. Once frozen, it is changed only by a deliberate decision with a reason, never by a quiet tweak.');
  if (rec.lock.kind === 'official') refuse('rule', `L22 Your Seat Card is Official. ${COPY.officialLocked} Record the change with your reason.`);
  refuse('rule', 'L6 Your Anchor is locked. A later change is a new, dated decision with a reason, never a quiet edit.');
}

// L9, L21: a pinned record changes only when the owner confirms that the test restarts; the rescue definition (L9)
// and the override definition (L21) may be added to but not weakened.
const KEEPS = { 'M4-D': ['rescue_definition', 'L9 The rescue definition'], 'M5-E': ['override_definition', 'L21 The override definition'] };
export function guardPin(rec, def, before, opts) {
  if (!opts.confirmRestart) refuse('rule', HANDOVER.includes(def.record)
    ? 'L21 Your handover test is running on this version. A change saves a new version and restarts the test; the logs so far stay on record against this version. Confirm to go ahead.'
    : 'L9 Your test is running on this version. A change saves a new version and restarts the test; the runs so far stay on record against this version. Confirm to go ahead.');
  const [name, what] = KEEPS[def.record] || [];
  const was = name ? String(before.data[name] ?? '').trim() : '';
  if (was && !String(rec.data[name] ?? '').includes(was)) refuse('rule', `${what} may be added to, not weakened. Keep what it says and add to it.`);
}

// L9: a change to a pinned record restarts the test, once the owner confirms. The test's other pins end with it, so
// the next run starts the next test on the current versions (missions.guardTest). L13: a test that reads Did not hold
// has ended; a revised version asks for no confirmation and restarts nothing. Returns the test that restarted.
export async function restart(ctx, rec, def, before, opts, ended) {
  const testId = rec.pinnedBy;
  if (!ended) guardPin(rec, def, before, opts);
  for (const r of await ctx.store.find('hk_records', { ownerId: rec.ownerId, pinnedBy: testId })) if (r.id !== rec.id) await ctx.store.update('hk_records', r.id, { pinnedBy: null });
  rec.pinnedBy = null;
  return ended ? null : testId;
}

// L6, L12: a change after a lock or freeze is a new, dated decision with a reason. The lock moves to it.
// The record whose change_log field lists every decision after a freeze (M4-G) or an Official card (M5-C, L22).
const CHANGE_LOG = { freeze: 'M4-G', official: 'M5-C' };
export async function logDecision(ctx, rec, version, reason) {
  rec.lock = { ...rec.lock, versionNo: version.versionNo };
  rec.changeLog = [...(rec.changeLog || []), { versionNo: version.versionNo, on: version.on, reason, by: ctx.user.id, versionId: version.id }];
  const into = CHANGE_LOG[rec.lock.kind];
  if (!into) return;
  if (rec.recordId === into) { rec.data.change_log = [...(rec.data.change_log || []), version.id]; return; }
  const g = await find(ctx, rec.ownerId, into, null);
  if (g) await ctx.store.update('hk_records', g.id, { data: { ...g.data, change_log: [...(g.data.change_log || []), version.id] } });
}

// Take the record's current state as a version (pinned or locked), or mark the current version.
async function take(ctx, rec, marker) {
  if (rec.versionNo == null) { rec.versionNo = 1; await snapshot(ctx, rec, marker); return; }
  const v = await versionRow(ctx, rec, rec.versionNo);
  await ctx.store.update('hk_versions', v.id, marker);
}

// L9: the test starts on these versions (missions.guardTest, at its first run). Returns what was pinned; a record not
// written yet is not pinned.
export async function pin(ctx, ownerId, testId, recordIds) {
  const out = [];
  for (const recordId of recordIds) {
    const rec = await find(ctx, ownerId, recordId, null);
    if (!rec) continue;
    await take(ctx, rec, { pinnedBy: testId });
    await ctx.store.update('hk_records', rec.id, { versionNo: rec.versionNo, pinnedBy: testId });
    out.push({ recordId, versionNo: rec.versionNo });
  }
  return out;
}

// L6: lock the Anchor on its current version. (L5's conditions are the caller's; Phase 3.)
export async function lock(ctx, ownerId, { declaration }) {
  const rec = await find(ctx, ownerId, 'M2-F', null);
  if (!rec) refuse('input', 'Write your Anchor before you lock it.');
  if (rec.lock) refuse('rule', 'Your Anchor is locked already.');
  const at = nowIso(ctx);
  await take(ctx, rec, { lockedAt: at });
  rec.lock = { kind: 'lock', versionNo: rec.versionNo, at, by: ctx.user.id, declaration };
  rec.data = { ...rec.data, lock_status: 'Locked', locked_declaration: declaration, lock_timestamp: at };
  await ctx.store.update('hk_records', rec.id, rec);
  return view(ctx, rec, RECORDS['M2-F']);
}

// L12: freeze the workflow (Version B, Five Questions, Handover Checks, Test Rules) and the Freeze Record.
// (L11's conditions are the caller's: missions.freezeWorkflow.)
export async function freeze(ctx, ownerId) {
  const g = await find(ctx, ownerId, 'M4-G', null), b = await find(ctx, ownerId, 'M4-A', null);
  if (!g || !b) refuse('input', 'Write Version B and type the declaration before you freeze.');
  if (g.lock) refuse('rule', 'Your workflow is frozen already.');
  const at = nowIso(ctx);
  g.data = { ...g.data, status: 'Frozen', freeze_timestamp: at, frozen_version_no: b.versionNo };
  for (const rec of [...(await Promise.all(WORKFLOW.map(id => find(ctx, ownerId, id, null)))).filter(Boolean), g]) {
    await take(ctx, rec, { lockedAt: at });
    rec.lock = { kind: 'freeze', versionNo: rec.versionNo, at, by: ctx.user.id };
    await ctx.store.update('hk_records', rec.id, rec);
  }
  return view(ctx, g, RECORDS['M4-G']);
}

// L22: making a card Official locks the Seat Cards and the result that supports them (missions.makeCardOfficial
// checks the rule first).
export async function makeOfficial(ctx, ownerId, at) {
  const recs = (await Promise.all(['M5-C', 'M5-H'].map(id => find(ctx, ownerId, id, null)))).filter(Boolean);
  for (const rec of recs) {
    await take(ctx, rec, { lockedAt: at });
    rec.lock = { kind: 'official', versionNo: rec.versionNo, at, by: ctx.user.id };
    await ctx.store.update('hk_records', rec.id, rec);
  }
  return view(ctx, recs.find(r => r.recordId === 'M5-H'), RECORDS['M5-H']);
}

// L33: freezing the baseline makes the number and the records behind it read-only: Mission 7's records and the
// Mission 6 records the number reads (the timeline, the moment, the hidden costs, the commercial decisions). Each
// is taken as a version, and the snapshot lists them. (missions.freezeBaseline checks L32 and L33 first and writes
// M7-H's freeze fields.)
export const BASELINE = ['M7-A', 'M7-B', 'M7-C', 'M7-D', 'M7-E', 'M7-F', 'M7-G', 'M7-H', 'M6-C', 'M6-D', 'M6-E', 'M6-F', 'M6-H'];
export async function freezeBaseline(ctx, ownerId, at) {
  const recs = (await ctx.store.find('hk_records', { ownerId })).filter(r => BASELINE.includes(r.recordId))
    .sort((a, b) => BASELINE.indexOf(a.recordId) - BASELINE.indexOf(b.recordId) || (a.instance ?? 0) - (b.instance ?? 0));
  const snapshot = [];
  for (const rec of recs) {
    await take(ctx, rec, { lockedAt: at });
    snapshot.push({ recordId: rec.recordId, instance: rec.instance, versionNo: rec.versionNo, versionId: (await versionRow(ctx, rec, rec.versionNo)).id });
    rec.lock = { kind: 'baseline', versionNo: rec.versionNo, at, by: ctx.user.id };
  }
  const h = recs.find(r => r.recordId === 'M7-H');
  h.lock = { ...h.lock, baselineNo: h.data.baseline_version_no, npr: h.data.verified_npr, snapshot };
  for (const rec of recs) await ctx.store.update('hk_records', rec.id, rec);
  return view(ctx, h, RECORDS['M7-H']);
}

// L45: the sheet and card lock together, with the statement and the gate they rest on (missions.lockInitiative checks
// P24, L43 and L45 first and writes the sheet's lock fields).
export const INITIATIVE = ['M9-B', 'M9-C', 'M9-D', 'M9-E'];
export async function lockInitiative(ctx, ownerId, at) {
  const recs = (await Promise.all(INITIATIVE.map(id => find(ctx, ownerId, id, null)))).filter(Boolean);
  for (const rec of recs) {
    await take(ctx, rec, { lockedAt: at });
    rec.lock = { kind: 'initiative', versionNo: rec.versionNo, at, by: ctx.user.id };
    await ctx.store.update('hk_records', rec.id, rec);
  }
  return view(ctx, recs.find(r => r.recordId === 'M9-D'), RECORDS['M9-D']);
}

// L17, DR3, D5-2: the coach directs a reissue of an unsupported lock, freeze or Official card. The locked version
// stays as it was; the owner's next save is version n + 1, carrying the coach's reason.
export async function reissue(ctx, owner, a) {
  if (!setting('reissue.enabled')) refuse('rule', 'D5-2 Reissue is switched off for this programme.');
  const def = defFor(a.recordId), instance = instanceOf(def, a.instance);
  if (!filled(a.reason)) refuse('input', 'Say why it needs a reissue. The owner sees your reason beside both versions.');
  const rec = await find(ctx, owner.id, def.record, instance);
  if (rec?.lock?.kind === 'initiative') refuse('rule', 'R9 The locked sheet and card change only by a dated note.');
  if (!rec?.lock) refuse('rule', 'L17 DR3 L34 Only a locked Anchor, a frozen workflow, an Official Seat Card or a frozen baseline can be reissued.');
  const at = nowIso(ctx), reason = String(a.reason).trim();
  const all = rec.lock.kind === 'lock' ? [rec] : (await ctx.store.find('hk_records', { ownerId: owner.id })).filter(r => r.lock?.kind === rec.lock.kind);
  for (const r of all) {
    r.locks = [...(r.locks || []), { ...r.lock, reissuedAt: at, reissueReason: reason }]; // L34: version 1 stays beside version 2, with the reason
    r.lock = null;
    r.reissue = { reason, by: ctx.user.id, at, fromVersionNo: r.versionNo, versionNo: null };
    if (r.recordId === 'M2-F') { const { lock_timestamp, locked_declaration, ...d } = r.data; r.data = { ...d, lock_status: 'Draft' }; }
    if (r.recordId === 'M4-G') { const { status, freeze_timestamp, ...d } = r.data; r.data = d; }
    if (r.recordId === 'M5-H') { const { card_status, official_declaration, official_timestamp, ...d } = r.data; r.data = d; } // the owner decides again
    if (r.recordId === 'M7-H') { // the owner freezes again: baseline version 2 (L34)
      const { freeze_declaration, freeze_timestamp, status, verified_npr, evidence_snapshot_id, ...d } = r.data;
      r.data = { ...d, coach_directed_reissue: true };
    }
    await ctx.store.update('hk_records', r.id, r);
  }
  return view(ctx, all.find(r => r.id === rec.id), def);
}

const strip = (recordId, data, keep) => {
  if (keep || !data) return data;
  const priv = new Set(RECORDS[recordId].fields.filter(f => f.private).map(f => f.name));
  return Object.fromEntries(Object.entries(data).filter(([k]) => !priv.has(k)));
};
export const present = (v, keepPrivate) => ({
  id: v.id, recordId: v.recordId, instance: v.instance, versionNo: v.versionNo, reason: v.reason, on: v.on, by: v.by,
  createdAt: v.createdAt, pinnedBy: v.pinnedBy, lockedAt: v.lockedAt, flagsOpen: v.flagsOpen || [], data: strip(v.recordId, v.data, keepPrivate),
  rows: Object.fromEntries(Object.entries(v.rows || {}).map(([t, list]) => [t, list.map(r => ({ ...r, data: strip(v.recordId, r.data, keepPrivate),
    history: (r.history || []).map(h => ({ ...h, data: strip(v.recordId, h.data, keepPrivate) })) }))])),
});

export async function listVersions(ctx, owner, a, keepPrivate) {
  const def = defFor(a.recordId), instance = instanceOf(def, a.instance);
  const rows = await ctx.store.find('hk_versions', { ownerId: owner.id, recordId: def.record, instance });
  return rows.sort((x, y) => x.versionNo - y.versionNo).map(v => present(v, keepPrivate));
}
