# Rules as built

Each rule below comes from the Specification, the Development document (Chat 1 components) and the Chat 1 Change Log, as implemented in `packages/core`. Where the documents left a choice open, the **Interpretation** notes say what this build chose. Change these only with a Specification change: mid-cohort changes are rule changes.

## Access: the one door

- Every request runs three checks. Check 1 asks who the caller is (Catalyst Authentication, or a signed test session locally). Check 2 asks whether their role may call this function. Check 3 asks whether the record is theirs or assigned to them.
- Refusals of the three checks are written to the audit log.
- Visibility tiers:

  | Tier | Who sees it |
  |---|---|
  | Financial | The member, their coach, and Admin (logged) |
  | Private | The member and their coach |
  | Summary | Adds the Cluster partner, with no staff names or figures |
  | Raw | The member and their coach. A Cluster partner sees it only for an interview they co-ran |

- Coaches' opens of financial records are written to the view log.
- Admin sees everything. Admin's opens of financial, private and raw records are written to the view log. Admin cannot set a status, add a review or delete.
- No function deletes anything. Corrections are add-only notes, replacements, or new versions.

## The artefact ladder

- **In progress → Ready for review → Certified.** A replacement makes the old version **Superseded** and opens version n+1 In progress.
- **Submitting** requires every submission check to pass, and locks the source entries.
- **Withdrawing** works until the coach presses Start review.
- **A Not Yet result** sends the work back to In progress, adds a round, and requires a note. Rounds 1 and 2 are the free rounds. Round 3 and later wait in the coach's second queue.
- **The result is calculated** from four pass/fail checks: Traceable, Honest, Real and Plain. A fail needs a reason. All four passing gives Meets standard. All four passing with both Strong statements ticked gives Strong. The coach never picks the result.
- **Points:** Not Yet 0, Meets standard 10, Strong 15, each paid once per artefact per year. A replacement is not paid again.

## Gates and seals

| Seal | Step | Earliest date (end of programme month) |
|---|---|---|
| Number Declared | Orientation (year 1 only) | 3 |
| Anchor Locked | Find Your Anchor | 2 |
| Flow Frozen | Fix the Flow | 4 |
| Seats Certified | Seat the Authority | 6 |
| Number Explained | Know Your Number | 7 |
| Rhythm Running | Keep the Rhythm | 9 |
| Cycle Closed | Grow Without Breaking | 12 |

- **The checklist** is recalculated whenever work changes. When every condition is met, the gate shows as Ready for review in the coach's queue.
- **Blind call first** (Admin setting, on by default). The coach records READY or NOT_READY before the checklist is shown. The pilot report compares these calls with the system's answer.
- **Pass** is refused before the earliest date. *Interpretation:* Pass also requires every readiness condition to be met. The coach cannot pass a gate the system says is NOT_READY.
- **Not yet** needs a reason and opens a re-check 14 days later.
- **A seal** records what was checked and pays 25 points.
- **Passing Flow Frozen** generates the flow steps from the real workflow. **Passing Anchor Locked** copies the Anchor phrase to the year.
- **Years 2 and 3** have six gates. Gates not certified at renewal carry into the next year (`carriedInto`) with their original dates, and their step's work stays open.

## Evidence Ledger

- Saving an entry writes one ledger row. The row records the step, screen, event date, when it was logged, lag hours, the Late flag, evidence, the witness requirement and who confirmed it, consent, co-interviewer, tier, locked state, integrity status, spot-check result and the latest review result.
- **Late flag.** Overrides must be logged the same day; later entries are flagged Late and still count. Other entry types record their lag hours. *Interpretation:* the documents give a same-day rule only for overrides, so only overrides are flagged.
- **Spot-checks:** two rows per step are picked deterministically when work is submitted. A Concern opens an integrity concern.
- **Integrity concerns** hold the points on that lineage (Hold rows) and block the gate. Cleared adds Release rows. Falsified adds Withdrawn rows and goes to Admin, who decides about the NPR chain.

## Business NPR

- **Adjusted profit** = reported after-tax profit + (owner pay booked − agreed owner pay) + one-off losses − one-off gains.
- **NPR** = adjusted profit ÷ revenue excluding GST, in hundredths of a percent, cut toward zero by BigInt division.
- **Result words:**

  | Change on the previous reading | Word |
  |---|---|
  | +1.00 or more | Improved |
  | 0.00 to 0.99 | Held |
  | Below 0.00 | Declined |

- **Credit** for an Improved reading needs that year's Cycle Closed seal. An improvement without one resets the chain: that reading becomes the baseline of a new chain.
- **A CA statement** is required for the baseline, a reset baseline, the reading that would complete the chain, and any reading Admin flags.
  - No result posts until the statement is in and the coach has entered the CA-confirmed adjusted profit. That figure is the one that counts.
  - CA codes work once. The public upload page shows nothing about the business and slows repeated failures.
  - A statement with an unknown or used code is kept on the Admin holding list, and the CA is told so.
- **The agreed owner pay** is set by the coach before the baseline is certified. It is fixed once the chain is running.
- **Restatement** applies only to readings not yet posted. *Interpretation:* posted results are final. The old version is kept as Superseded, and the new version needs CA confirmation.
- **Guidance.** *Interpretation:* the member sees warnings, never blocks, when:
  - owner pay booked differs from the agreed figure;
  - an "Other" one-off is declared;
  - one-offs exceed 2% of revenue;
  - last year's excluded one-off kinds are not treated the same way (symmetry).
- **Witness Leader:** a completed chain (baseline plus three credited improvements), three Cycle Closed seals and no skipped renewal. Admin issues the certificate.

## Habit loop (Stage 6)

- **Monday:** three bandwidth questions give Clear, Stretched or Overloaded. Then an if-then plan against one of four barriers, with a suggested plan for the month's step.
- **Tuesday to Thursday:** one tiny action a day.
- **Friday:** evidence and two retrieval questions. The questions open Friday to Sunday. A wrong answer is information, never a gate.
- **Habit points:** one point each for bandwidth, plan, all three tiny actions, evidence, and both answers, capped at 5 a week. Weeks close on their own and write one Habit week points row.
- **Pause weeks:** three a year, each with a reason. *Interpretation:* a pause week earns the full 5 points, so a pause never penalises.
- **Coach alerts:** two missed weeks in a row, all three pauses used, three or more late logs in two weeks, open containment, a NO_BUFFER strain entry, and overdue CA statements.
- **Spaced retrieval** repeats each sealed step's questions at +7, +30 and +91 days after the seal.

## Points board

- One board per intake year. Ranks are calculated live, and ties share a rank.
- A member's real name shows only with their consent; otherwise "Member NN", a random number unique within the year. Coaches and Admin always see names.

## Placeholders (not in the supplied documents)

| What | Where | Status |
|---|---|---|
| The six structural absences (P1 manual) | Admin, Settings; default list in `config/reference.js` | PLACEHOLDER. Each has a default NPR direction and keywords so the system can suggest one. |
| Retrieval question bank | `config/habits.js` `RETRIEVAL` | DRAFT. Every answer is taken from the Specification so it can be checked. |
| Bandwidth question wording | `config/habits.js` `BANDWIDTH_QUESTIONS` | DRAFT |
| Public holidays in working-day counts | `lib/util.js` | Not modelled: Monday to Friday only |
