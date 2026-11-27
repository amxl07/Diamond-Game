# Data model

The store has 28 tables. Every row has an `id`. Rows are never deleted: status fields and `supersedes` / `supersededBy` links record history. On Vercel all tables share one Postgres table, `diamond.rows` (table name, `id`, the row as JSON), with a GIN index for lookups (see `apps/api/src/stores/pg-store.js`).

| Table | One row per | Key fields |
|---|---|---|
| users | person who signs in | email, name, role (member, coach, partner, admin), memberId, active |
| cohorts | intake group | name, intakeYear, pilot |
| members | business owner | name, business, city, cohortId, status (Active, Left), consent.leaderboard |
| engagements | programme year | memberId, no (1–3), year, startDate, coachId, partnerId, status, displayNo, anchor, flowSteps, renewedFrom |
| assignmentLog | coach or partner change | memberId, engagementId, coachId, partnerId, from*, reason, by, at |
| items | logged entry (interview, cost, loop…) | engagementId, memberId, type, data, files, eventDate, loggedAt, late, lagHours, locked, status, witness |
| ledger | Evidence Ledger row, one per item and per CA statement | sourceTable, sourceId, step, screen, itemType, eventDate, loggedAt, late, evidence, witness*, tier, status, locked, integrity, spotCheck, reviewResult |
| notes | correction note (add-only) | itemId, ledgerId, text, by, at |
| files | uploaded file (bytes are in Supabase Storage or on disk) | memberId, engagementId, name, type, size, tier, kind |
| artefacts | reviewable piece of work, versioned | engagementId, type, status, round, result, coachNote, version, supersedes, lineage, readingId, history |
| reviews | coach review | artefactId, round, checks, strong, result, points, note, minutes, by |
| gates | gate per engagement | type, status, earliestDate, systemReady, checklist, round.blindCall, recheckOn, carriedInto |
| gateDecisions | Pass or Not yet | gateId, blindCall, systemReady, checklist, decision, reason, minutes, by |
| seals | earned seal | gateId, type, name, earnedOn, certifiedBy, checked |
| chains | Business NPR chain | memberId, no, status, baselineFy, baselineReadingId, baselineNpr, agreedOwnerPay, improvementsCredited, endedReason |
| readings | NPR reading, versioned | chainId, fy, role, version, status, revenue, reportedProfit, ownerPayBooked (paise), caRequired, caCode, caDue, caReceivedOn, caConfirmedAdj, result, changeH |
| caStatements | statement uploaded by a CA | readingId, codeEntered, fileId, basis, statementDate, membershipNo, caName, status (Unmatched, Accepted, Superseded) |
| points | add-only points entry | engagementId, type (Earned, Hold, Release, Withdrawn, Habit week), points, lineage, label |
| weeks | habit week | engagementId, weekStart, bandwidth, plan, tiny, evidence, retrieval, pause, habitCount, closed |
| council | council session actions | memberId, sessionDate, actions |
| integrity | integrity concern | memberId, targetTable, targetId, lineage, step, status, reason, history |
| certificates | Witness Leader | memberId, chainId, issuedOn, readings |
| viewLog | open of a protected record | userId, role, memberId, what, ref |
| audit | change or refusal | userId, role, action, detail, memberId |
| settings | pilot settings (one row, `main`) | blindCall, capacityHours |
| lists | reference list (`absences`) | values |
| throttle | CA upload and sign-in failures (`ca`, `login:<email>`) | fails, lockUntil |
| credentials | password per user (id = user id); never returned or exported | salt, iterations, hash, linkHash, linkUntil, setAt |

Money is in whole paise. NPR and the Flow Profit Ratio are in hundredths of a percent. Dates are IST calendar dates (`YYYY-MM-DD`); timestamps are ISO UTC.
