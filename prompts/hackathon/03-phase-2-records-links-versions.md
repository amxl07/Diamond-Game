# Phase 2: records, links and versions

**Goal:** owners can save Mission records through the one door, with codes, links, row history and versions that never lose anything. Still no mission states.

## Read

- `ARCHITECTURE.md`: "Store", "Identity and sign-in", "One door", "Records and the worksheet engine".
- `app_rules_M1-M4.json` rules A1 to A4, L3, L6, L8, L9, L10, L12, V1, V2, V8, V11.
- Crosswalk gaps G3 (versioning), G6 (timestamps), G7 (links) and the `note` on each M1 to M4 record.
- `packages/core/src/backend.js` and `engine/core.js` in Diamond, for the one-door and `reach` pattern to copy.

## Build

1. **Backend.** `createHackathonBackend({ store, clock })` with `call(fn, userId, args)`, roles per function and the same refusal codes as Diamond. `me` returns the caller's Hackathon role and owner id. `hk_people` maps a user to a role.
2. **Access (`engine/access.js`).** Owner reads and writes only their own records; a coach reads only assigned owners, private fields included (V8); admin reads statuses, and opening content writes a view-log row. Refusals are audited.
3. **Records (`engine/records.js`).**
   - `saveRecord(owner, recordId, instance, values)` validates field kinds (Phase 1), stores `data` and `rows`, runs flags and stores `flagsOpen` with the save, and sets `createdAt` and `updatedAt` (A1).
   - Row tables: every row gets a permanent `rowId`; an edit keeps the earlier values in that row's `history` (L10); no row is ever removed. A row the owner no longer wants is marked `withdrawn`, with a reason, and stays visible to the coach.
   - Codes (`engine/codes.js`): Pain Scan entries `S{scan}-{nn}`, contradictions `C{n}`, structural issues `SI{n}`, events `O{order}-E{n}`, failure groups `G{n}`, runs `R{n}`. Splitting an entry or restoring its words keeps the original and assigns the next code (L3).
   - Links: link fields store the target's id and are checked to exist and to belong to the same owner (A4, G7). Show linked values by reading the target, never by copying.
   - Timestamps: test log entries store a system `entryTimestamp`; an entry saved on a later day than its `log_date` is marked `backDated` for the coach (A3).
4. **Versions (`engine/versions.js`).** For M2-F (Anchor) and M4-A (Version B), every save writes a new `hk_versions` row (A2). Version B line 1 is copied from the Bottleneck Note; an edit to line 1 saves a version and raises a coach flag (L8). `pin(testId, recordIds)` freezes current versions (L9). After a lock or freeze the record is read-only; a change is a new dated decision with a reason in a change log (L6, L12). A coach-directed reissue keeps version 1 visible beside version 2 with the reason (L17, D5-2).
5. **Owner functions.** `getMission(missionId)`, `getRecord`, `saveRecord`, `addRow`, `editRow`, `withdrawRow`, `splitEntry`, `confirmEntry` (DEC-4, per entry), `listVersions`.

## Tests

V1, V8 (access), A1, A3, A4, L3, L6, L8, L9 (pin, then edit makes a new version), L10 (history kept, nothing removed), L12, A2. Run them on `MemoryStore` and through `npm run test:pg` on Postgres.

## Done when

The tests pass on both stores; Diamond is green; the rule matrix shows the IDs above covered.

Commit: `hackathon: records, links, versions (Phase 2) A1-A4 L3 L6 L8 L9 L10 L12 V1 V8`.
