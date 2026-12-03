# Phase 7: add the next mission (template, use once per mission from 5 to 9)

**Use only when the client has sent the Mission N file and the matching deliverables.** Replace N below.

## Before you start

1. Put the client's new files in `spec/hackathon/source/` without editing them. Update `spec/hackathon/source/README.md`.
2. Read `docs/hackathon/MISSIONS-5-9.md` and the handover's open conflicts. List any conflict in the new files that is still open and stop to ask me.

## Build

1. Extend `scripts/hackathon/import-spec.mjs` to read the new records, coach record and rules. Run `npm run hk:import`; review the summary.
2. Add Mission N's special logic the generic engine does not cover, rule by rule, tests first, named by rule ID.
3. Mission N's coach record and its prerequisites: Mission N opens when Mission N-1's coach record is Confirmed.
4. If Mission N carries a checkpoint (6 or 9), switch on that scorecard stage; its limits are already built.
5. Mission 6 and 7 bring money: whole paise and `@diamond/core`'s money and ratio helpers; money is never sent anywhere outside the app (V4).
6. Mission 9: the award eligibility check (M9-L, HK-3) and Diamond interest (M9-M). The Diamond bridge needs my go-ahead.
7. Update the demo cohort with an owner in Mission N, `PROGRAMME.md` scope, the rule matrix and `PROGRESS.md`.

## Done when

Every blocking rule for Mission N has a test; a demo owner can go from Mission N-1 Confirmed through Mission N Confirmed in the browser; Diamond is green.

Commit: `hackathon: Mission N (Phase 7)` plus the rule IDs.
