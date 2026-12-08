// @diamond/hackathon: the Be The Rod Hackathon (Silver). See docs/hackathon/ARCHITECTURE.md.
export { SETTINGS, setting } from './config/settings.js';

// The Hackathon's tables in the shared store. Every row lives in diamond.rows under its own tbl value, so no
// migration is needed. All add-only: there is no delete anywhere. Construct a store with [...TABLES, ...HK_TABLES].
export const HK_TABLES = ['hk_people', 'hk_cohorts', 'hk_owners', 'hk_missions', 'hk_records', 'hk_versions', 'hk_submissions',
  'hk_coach_records', 'hk_scorecards', 'hk_checkins', 'hk_standby', 'hk_awards', 'hk_day1',
  // Phase 6: the Hackathon's own audit and view logs (HK-36), privacy acknowledgements (HK-40) and erasures (HK-42).
  'hk_audit', 'hk_view_log', 'hk_privacy', 'hk_erasure',
  // Phase 6b: every email, before and after it is sent (HK-5).
  'hk_outbox',
  // The pilot: where the app stopped someone, as content-free facts (HK-54).
  'hk_refusals'];
export { createHackathonBackend } from './backend.js';
