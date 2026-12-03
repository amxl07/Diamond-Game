// The coach's functions. Coaches read their assigned owners' records through owner.js's readers; they never
// write an owner's record (V8). Phase 3 adds the queue and the coach confirmation records.
import * as V from '../engine/versions.js';
import { reach } from '../engine/access.js';

export function register(def) {
  // L17, D5-2: a lock or freeze the evidence does not support is reissued; version 1 stays beside version 2.
  def('directReissue', ['coach'], async (ctx, a) => V.reissue(ctx, await reach(ctx, a.ownerId, { content: true, what: 'Directed a reissue of ' + a.recordId }), a));
}
