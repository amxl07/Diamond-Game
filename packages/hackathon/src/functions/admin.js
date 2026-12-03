// The administrator's functions (D5-4: statuses and counts; content only through a logged view).
import * as C from '../engine/coach.js';

export function register(def) {
  def('resubmissionCases', ['admin'], async ctx => C.resubmissionCases(ctx)); // R2, R4, D4-2
}
