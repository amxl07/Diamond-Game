# Build plan

The plan follows the Mission 01 phases. It was rebuilt from the Specification, the Development document (Chat 1 components) and the Chat 1 Change Log.

| Phase | What | Status |
|---|---|---|
| 1. Rules | Steps, gates, artefacts, the 18 screens, rubric, points, item fields, habit loop as data (`packages/core/src/config`) | Done |
| 2. Engine | One door, three checks, tiers, Evidence Ledger, ladder, reviews, gates and seals, integrity, NPR chain, habit weeks | Done, 28 tests |
| 3. API | Express app; local file store with test sign-in; Catalyst adapters for Data Store, Stratus and Authentication | Done locally. Catalyst adapters written; items marked VERIFY need a live project |
| 4. Web app | Member, coach, Cluster partner and Admin screens, plus the public CA page. Phone and laptop layouts | Done, walked in headless Chrome at 390 and 1280 px |
| 5. Deploy | Function bundle, Slate or client hosting, cron, first admin | Steps written in `deploy-catalyst.md` |
| 6. Pilot readiness | Replace the placeholders; run the acceptance tests on the deployed project | Open, needs the P1 manual and the Hub's question bank |

## Screens by role

| Role | Screens |
|---|---|
| Member | Home: attention lines, year path, this week, next seal, NPR words, council actions, goal. Steps. The 18 programme screens. Business NPR. Points board. Profile and consent |
| Coach | Dashboard: two-tier review queue, gates ready, alerts, spot-checks, CA figures, load meter, cohort map. Review form. Gate decision. Members and gates table. Member file: overview, work, ledger, habit, points, council, integrity. NPR actions. Pilot measures |
| Cluster partner | Summary cards; runs and loop reviews to confirm |
| Admin | Overview and Witness Leader. People: enrol, staff, cohorts, reassign, renew, not renewed. CA holding list. Integrity cases. Settings and the absences list. Audit and export. Chain actions. Measures |
| Public | CA statement upload, sign-in |

## Design direction

The design follows a bound business ledger (khata):

- **Page:** ruled white paper, ink text, a red cloth-binding band across the top.
- **Colour:** brass is kept for what is earned. Red marks structure and anything that needs someone.
- **Type:** Marcellus for titles and seal names, Public Sans for reading and figures.
- **The one picture:** the year path. Twelve months at true scale, with each seal marked at the end of its month, and today marked on the line.
- **Restraint:** no animation and no badges.
- **Layout:** a side rail on laptops and bottom tabs on phones. Container queries adapt each page to its own width.
