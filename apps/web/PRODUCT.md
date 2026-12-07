# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Members:** owner-operators of small businesses (textiles, bakeries, clinics, trading) on a twelve-month programme, in Kerala and nearby (Kochi and similar). They open the site **on their phones**, in short moments during the working day. Comfort varies: some are busy or less confident with apps and English, so every screen has to say plainly what it is and what to do next.
- **Coaches:** work **on laptops**, each with about five members. They clear a review queue, decide gates, run spot-checks and keep watch on alerts.
- **Cluster partners:** on laptops; see a summary of their members and confirm witnessed runs.
- **Community admin:** on a laptop; enrols people, assigns coaches and partners, files CA statements, handles integrity cases, settings and the audit log.
- **Chartered accountants:** reach one public page with a single-use code to upload a signed statement. No account.

## Product Purpose

The Diamond Game (The Freedom Sequence) takes an owner-operator from being the only person who can run the business to a business that runs while they are away. Members work through seven steps across twelve months, log evidence as it happens, and earn seven seals at gates their coach decides. Success is a member who sees each week what to do next, does it, and earns the seals on time; and a coach who sees at a glance who needs them.

## Positioning

Progress is proved, not claimed: an Evidence Ledger nothing can delete, seals that cannot be earned before their month ends, results the system calculates (Not Yet, Meets standard, Strong), and a Business NPR chain that only counts figures a CA has confirmed.

## Operating Context

- A weekly habit loop: Monday bandwidth check and if-then plan, one tiny action Tuesday to Thursday, Friday evidence and two retrieval questions, optional pause weeks.
- Monthly council sessions with actions; a coach review per piece of work; gates decided by the coach with a blind call; CA statements once a year.
- Members log interviews, flows, decision cards, loops and deviations as items with files (photos of registers, WhatsApp screenshots, PDFs up to 3 MB).
- Points and a leaderboard (Board) with consent for real names.

## Capabilities and Constraints

- Roles and screens: member (Home, Steps, step screens, NPR, Board, Profile), coach (Dashboard, Members, Measures, Board, reviews, gates, member file), partner (Members, To confirm), admin (Overview, People, CA statements, Integrity, Settings, Audit, Measures, Board), public (sign-in, set password, CA upload).
- Terminology is fixed by the programme Specification: steps, seals, gates, artefacts, ladder (In progress, Ready for review, Certified, Superseded), Not Yet / Meets standard / Strong, NPR, CA, Cluster partner, Hub.
- Rules in CLAUDE.md are binding: nothing is deleted, statuses are never set by hand, results are calculated, money is whole paise, dates are IST calendar dates, visibility tiers per item type.
- Hash routes; React 18 and Vite; one shared core engine; hosted on Vercel with Supabase. Item forms are generated from field definitions in `config/items.js`.
- English only today; a local-language version is undecided.

## Brand Commitments

- Names: "Diamond Game" and "The Freedom Sequence". The seven seal names and step names are fixed.
- Voice: plain, sentence case, in the member's terms. A button says what it does and its toast uses the same verb.
- Brand (given by the client, 6 Dec 2026): **The Freedom Sequence** logo, in two versions (navy for light surfaces, white for the navy frame, the sign-in panel and dark mode), kept in `apps/web/src/assets/brand` with their backgrounds removed. Never redraw or recolour it.
- Design direction: **Steady**, chosen by the client on 7 Dec 2026 (`docs/design/STEADY.md`, reference screens in `docs/design/steady/`). A navy frame that holds still, one clear next step on every screen, and coral that shows movement.
- Colours, one meaning each: Deep Navy `#16223C` (the sidebar and phone header, next-step panels, ink, "done" ticks); Warm Coral `#F28C72` (progress and "now": earned seals, confirmed missions, rings and bars, where you are, the active nav icon, the avatar, the main button inside a navy panel; never text on white or ivory, where coral ink `#A6442A` carries it); Royal Indigo `#5457E7` (every other action and the focus ring); Ivory `#F8FAFD` (page). **Earned is coral**, not gold. Green = met or clear, red = needs someone, amber = waiting (the Hackathon's flags are amber). Status is always in words as well as colour.
- Type: **Hanken Grotesk** (headings, the next-step panel, nav, buttons, big single figures) with **Inter** (body, forms, tables, every figure that lines up, and the rupee sign, which Hanken Grotesk lacks). Brand words: Steady, Clear, Free. Motif: a straight vertical rod with a widening spiral; the rod carries the year's seals and the Hackathon's nine missions.
- Every role's home follows one pattern: a greeting (Diamond) or the page's name (the Hackathon's coach and admin), then one next-step panel holding that role's most useful action (the member's next step, the owner's mission, the coach's oldest review, the partner's next run or review to confirm, the admin's one thing waiting or "Nothing is waiting"), then cards. One main button per screen; counts and spreads are neutral ink, never coral; a long form says how far it is ("4 of 7 answered"); codes stay out of owner and member headings; an error stays on screen until it is closed.
- Standing preference (chosen 28 Nov 2026): the category standard, a clean modern app, played straight. The quality bar is the Indian finance apps members already use: Groww, Zerodha Kite and Razorpay.

## Evidence on Hand

- Sample data for seven members, two coaches, two partners and an admin (`packages/core/src/seed`). No real testimonials, photography or member stories exist; do not invent them.

## Product Principles

1. **The next step is always obvious.** Every member screen leads with what to do now and why.
2. **Proof over praise.** Show what is evidenced, certified or confirmed; never celebrate what is not yet earned.
3. **Calm under pressure.** Members are busy and some are unsure; reduce reading, keep wording plain, make mistakes recoverable.
4. **Attention goes where someone is needed.** Alerts, overdue items and waiting reviews stand out; everything else stays quiet.
5. **Earned things feel earned.** Seals and certificates are the one place for ceremony.

## Accessibility & Inclusion

Members include people less confident with apps and English: large touch targets, high contrast, plain words, no meaning carried by colour alone, works on low-end Android phones and slow connections.
