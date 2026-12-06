// The coach's functions. Coaches read their assigned owners' records through owner.js's readers and never write an
// owner's record (V8). They write the coach confirmation records (K4, L16).
import * as V from '../engine/versions.js';
import * as C from '../engine/coach.js';
import * as SC from '../engine/scorecard.js';
import { reach } from '../engine/access.js';
import * as N from '../notify/notices.js';

export function register(def) {
  // L17, D5-2: a lock or freeze the evidence does not support is reissued; version 1 stays beside version 2.
  def('directReissue', ['coach'], async (ctx, a) => V.reissue(ctx, await reach(ctx, a.ownerId, { content: true, what: 'Directed a reissue of ' + a.recordId }), a));

  def('queue', ['coach'], async ctx => C.queue(ctx));   // HK-2: oldest first, against the 3-working-day target
  def('owners', ['coach', 'admin'], async ctx => C.owners(ctx));
  def('ownerFile', ['coach', 'admin'], async (ctx, a) => C.ownerFile(ctx, await reach(ctx, a.ownerId, { content: true, what: 'Opened the owner file' })));
  def('reviewView', ['coach'], async (ctx, a) => { const { sub, owner } = await C.submissionFor(ctx, a.submissionId, 'Opened a submission for review'); return C.reviewView(ctx, owner, sub); }); // K10
  def('startReview', ['coach'], async (ctx, a) => { const { sub, owner } = await C.submissionFor(ctx, a.submissionId, 'Started a review'); return C.startReview(ctx, owner, sub); });
  // K1 to K7. A saved status tells the owner (HK-5): their feedback is ready, or the next mission is open.
  def('saveCoachRecord', ['coach'], async (ctx, a) => {
    const { sub, owner } = await C.submissionFor(ctx, a.submissionId, 'Saved a coach record');
    const cr = await C.saveCoachRecord(ctx, owner, sub, a);
    if (a.status != null) await N.reviewed(ctx, owner, sub, cr.status);
    return cr;
  });
  def('patterns', ['coach', 'admin'], async (ctx, a) => C.patterns(ctx, a)); // K9, V9: counts only
  def('scoreScorecard', ['coach'], async (ctx, a) => SC.score(ctx, await reach(ctx, a.ownerId, { content: true, what: 'Scored the ' + a.stage + ' scorecard' }), a)); // SC-S5, SC-S7
}
