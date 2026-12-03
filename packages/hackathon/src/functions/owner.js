// The owner's record functions (Phase 2). Reads are open to the owner, their coach and the admin (access.js
// decides how far); writes are the owner's own (V1). Every function names the rule it serves.
import * as R from '../engine/records.js';
import * as V from '../engine/versions.js';
import { own, ownerFor, seesPrivate } from '../engine/access.js';

const READERS = ['owner', 'coach', 'admin'];

export function register(def) {
  def('getMission', READERS, async (ctx, a) => R.mission(ctx, await ownerFor(ctx, a), a.missionId));
  def('getRecord', READERS, async (ctx, a) => R.getRecord(ctx, a));
  def('listVersions', READERS, async (ctx, a) => V.listVersions(ctx, await ownerFor(ctx, a, { content: true, what: 'Opened the versions of ' + a.recordId }), a, seesPrivate(ctx)));

  def('saveRecord', ['owner'], async (ctx, a) => R.saveRecord(ctx, await own(ctx, a), a));
  def('addRow', ['owner'], async (ctx, a) => R.addRow(ctx, await own(ctx, a), a));
  def('editRow', ['owner'], async (ctx, a) => R.editRow(ctx, await own(ctx, a), a));
  def('withdrawRow', ['owner'], async (ctx, a) => R.withdrawRow(ctx, await own(ctx, a), a));
  def('splitEntry', ['owner'], async (ctx, a) => R.splitEntry(ctx, await own(ctx, a), a));     // L3
  def('restoreEntry', ['owner'], async (ctx, a) => R.restoreEntry(ctx, await own(ctx, a), a)); // L3
  def('confirmEntry', ['owner'], async (ctx, a) => R.confirmEntry(ctx, await own(ctx, a), a)); // DEC-4
  def('recordChange', ['owner'], async (ctx, a) => R.recordChange(ctx, await own(ctx, a), a)); // L6, L12
}
