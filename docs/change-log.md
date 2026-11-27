# Change log

## Rebuild from the full document set (this version)

- **The prototype is replaced.** The first single-file prototype was built from the B1L1 worksheet and Mission 01 only, and guessed at many rules. This version is a full project built from the Specification, the Development document and the Chat 1 Change Log. Those documents replace the guesses.
- **Rules engine** (`packages/core`):
  - The one door with three checks, and visibility tiers.
  - The add-only Evidence Ledger, the artefact ladder with calculated results, and free rounds with a second queue.
  - Seven gates with blind calls, time locks and 14-day re-checks. Carried gates in years 2 and 3.
  - The Business NPR chain, with CA codes, the holding list, restatement, chain reset and Witness Leader.
  - The habit loop, the points board, and integrity holds.
- **API** (`apps/api`): local file store and test sign-in for development, and adapters for the Catalyst Data Store, Stratus and Authentication.
- **Web app** (`apps/web`):
  - Screens for every role and a generated form for every item type.
  - The year path, phone and laptop layouts, and a public CA page.
  - A demo build that runs the engine in the browser.
- **Functions added for the web app:**
  - `me`: who is signed in.
  - `steps`: the member's steps overview.
  - Linked-field options on every screen (`lists.refs`).
  - File names and the CA statement on the NPR view.
- **Placeholders** are marked rather than invented: the six structural absences, the retrieval bank and the bandwidth questions.

## Carried from the Chat 1 Change Log

- Nothing is deleted. Corrections are notes and replacements.
- The financial wall: Cluster partners never see figures or financial files.
- The coach enters the CA-confirmed figure. Results post only after it.
- Points are add-only. Holds and releases are separate entries.
