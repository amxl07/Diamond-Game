# Phase 3: missions, submissions and coach records

**Goal:** the full mission lifecycle works through the one door: Locked, Open, Submitted, Confirmed, Needs resubmission, Resubmitted, with coach confirmation records, one resubmission, standby weeks and the patterns view.

## Read

- `docs/hackathon/PROGRAMME.md`: "How a mission moves".
- `app_rules_M1-M4.json`: `mission_states`, `prerequisite_matrix`, rules P1 to P14, L1, L2, L4, L5, L11, L13 to L17, R1 to R7, S1 to S9, F5, F9, F11, and the corrections X1 and X2.
- `coach_confirmation_records_M1-M4.json`: `common_fields`, `submission_interface`, `rules` K1 to K11, all four `records`.
- `DECISIONS.md`: D4-1 to D4-4, D5-1 to D5-3, S9, HK-2.

## Build

1. **State machine (`engine/missions.js`).** The six states and their guards exactly as `mission_states` lists them. Only this module writes `hk_missions.state`. Enrolment opens Mission 1 (P1); Missions 2 to 9 start Locked. A mission opens only when the previous coach record is Confirmed (P3, P7, P9, P13). Dates never open or close anything.
2. **Submit.** `submitMission(missionId, { ownerNote })` runs every record's blocking check for that mission plus the mission's `submit_requires` (P4, P5, P8, P10, P11, P14), records `hk_submissions` with the record versions submitted, and makes the mission's records read-only (L15, D5-3). Each refusal names what is missing, with the rule ID.
3. **Coach records (`engine/coach.js`).** `startReview`, `saveCoachRecord(submissionId, { checks, status, coachFeedback, lockVerified, minutes })`. Every check answered before a status (K1); Confirmed only with no fix, a flag allowed (K2); Needs resubmission needs a fix or flag and feedback (K3, R5); only the assigned coach writes it (K4, L16); `resubmissionCount` is system-managed (K5); an honest result is not a fix by itself (K7). Show the coach each check's criterion, the evidence fields, the open flags and the system prompts beside it (K10, F9, F11). Record review minutes for the pilot measures.
4. **Resubmission.** One per mission (R1), within `resubmission.windowDays` of the feedback (R2, D4-1). It is submission 2 with its own coach record (R3). The owner may change only records with a check marked fix or flag; locked items stay locked and test-log rows are not removed (R7). After a second Needs resubmission, the owner cannot resubmit and the next mission stays locked (R4, D4-2); list such owners for Admin.
5. **Locks that need the coach.** The Anchor locks only when the coach's four checks `four_question_test_q1` to `q4` on the current Mission 2 submission are all pass and the owner's readiness checks pass (L5, DEC-3); show "you stop adding scans and looking for other Anchors" at lock (L7). Mission 3 submission needs `lock_status = locked`, not the coach's `lock_verified` tick (P8, correction X1). Freeze only on Held with a complete chain and the typed declaration (L11). A Failure Note is always allowed on Did not hold (L13).
6. **Standby (`engine/standby.js`).** Missions 3 and 4 only, once per mission, 7 days, the owner's note required (S1 to S3, S2); in Mission 4 it moves the practice window end, never restarts the test or edits `test_length_days` (S4); never lowers the 3-run minimum (S5); visible to the coach, never a penalty (S6); separate from the 7 to 10 day test length (S7); allows a "Too few runs to say" submission with a note (S8); does not extend the resubmission window (S9 default).
7. **Patterns (K9, V9).** `coachPatterns(cohortId, missionId)`: per check, counts of fix and flag across the cohort. No owner names, no private fields.
8. **Coach and owner functions.** Coach: `queue` (oldest first, mission, round, days waiting, against the 3-working-day target), `reviewView`, `saveCoachRecord`, `patterns`, `owners`. Owner: `home` data (current mission, next action, missing items, latest feedback), `submitMission`, `resubmitMission`, `requestStandby`.

## Tests

One test per blocking rule ID above, plus: no sequence of calls reaches Mission N+1 Open without Mission N Confirmed; an owner cannot write a coach record; a coach cannot change owner records; the patterns view contains no names.

## Done when

The rule matrix shows every P, L, R, S and K rule for Missions 1 to 4 covered (or marked `show`/`view` with a note). Diamond is green.

Commit: `hackathon: missions and coach records (Phase 3) P* L* R* S* K*`.
