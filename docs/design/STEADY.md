# Steady: the design the client approved

On 7 December 2026 the client chose direction A, **Steady**, from three mockups. This file is the specification. The approved screens are in `docs/design/steady/`:

| File | What it is |
| --- | --- |
| `steady-overview.jpg` | The image the client approved: the Diamond member home on a laptop and the Hackathon owner home on a phone. |
| `member-home-laptop.png`, `owner-home-phone.png` | The two screens alone, at 2x. |
| `member-home-laptop.html`, `owner-home-phone.html` | Their markup, as static pages. Open them in a browser to measure spacing, sizes and colours. They are references, not code to copy: the app builds the same look from its own components and real data. |

The idea in one line: **a navy frame that holds still, one clear next step on every screen, and coral that shows movement** (what is done, where you are, and the one thing to do now). Brand words: Steady, Clear, Free.

## Colour: one meaning per colour

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| Navy | `#16223C` | page `#0E1628`, cards `#16223C` | The sidebar and phone header, next-step panels, ink, "done" ticks (a navy circle with a white tick). |
| Coral | `#F28C72` | `#F28C72` | Progress and "now": earned seals, confirmed missions, progress rings and bars, the marker of where you are, the active nav icon and dot, the avatar, and the main button inside a navy panel (navy text on coral). **Never text on white or ivory** (2.4:1). |
| Coral ink | `#A6442A` | `#F6A48F` | Coral-family text on light surfaces, such as "Earned 7 Aug". |
| Coral soft | `#FFF1EC`, line `#F6C3B4` | `#3A221B` | The "do this now" callout, the halo around the current marker, the active tab on phones. |
| Indigo | `#5457E7`, hover `#4245CF` | `#9B9DF6` | Every other action: buttons, links, selected chips, the focus ring. |
| Ivory, white, lines | page `#F8FAFD`, cards `#FFFFFF`, lines `#E3E7F0`, dividers `#EEF1F6` | page `#0E1628`, cards `#16223C`, next-step panel `#1C2A48`, sidebar `#0B1222` | Surfaces. In dark mode the next-step panel is lighter than the cards so it still stands out, and the sidebar is darker than the page so the frame still holds. |
| Status | green, red, amber as today | as today | Green = met or clear, red = needs someone, amber = waiting. |

Two changes to today's meanings, so that coral keeps one meaning:

- **Earned is coral, not gold.** Seals and certified work use coral and coral ink. Point the `--gold-*` tokens at the coral values (or rename them `--earned-*`), so there stays one source.
- **The Hackathon's flags move from coral to amber**, with their icon and words as today.

Checked contrast (all pass WCAG AA):

| Pair | Ratio |
| --- | --- |
| White on navy | 15.8 |
| Sidebar text `#C9CFE0` on navy | 10.2 |
| Navy on coral (the button in a navy panel) | 6.6 |
| Coral on navy (icons, rings) | 6.6 |
| Coral ink on white | 6.0 |
| Coral ink on coral soft | 5.5 |
| White on indigo | 5.4 |
| `#5A6480` (secondary text) on ivory | 5.6 |
| Coral ink (dark mode) `#F6A48F` on navy | 8.0 |
| Coral on the dark next-step panel `#1C2A48` | 5.9 |

## Type

- **Hanken Grotesk** (variable, self-hosted in `apps/web/src/assets/fonts`, SIL Open Font License) for headings, the next-step panel, nav labels, buttons and large single figures.
- **Inter** stays for body text, forms, tables, and every figure that must line up. Hanken Grotesk has no tabular figures and no rupee sign, so every Hanken stack ends with Inter: `"Hanken Grotesk", "Inter", system-ui, sans-serif`. A ₹ then comes from Inter.
- Scale: page title 36/1.15 bold (-0.02em); panel heading 28/1.2 bold; card heading 22 bold; body 16/1.55; secondary 15; dates and captions 13. Help text is never under 15.

## Shape and space

- Radius: next-step panel 22, cards 18, rows inside cards 14, buttons 12, chips 10 or fully round.
- Cards are white with a 1 px `#E3E7F0` line and no shadow. Next-step panels have no line. The only shadows are the phone's card that overlaps the navy header (`0 14px 32px -12px rgb(22 34 60 / .28)`) and dialogs.
- Space: 24 between blocks, 20 inside cards, card padding 28, panel padding 32 to 36.
- Every tap target is at least 44 px; buttons in a next-step panel are 48 px.
- Focus: a 3 px indigo ring with a 2 px offset, on every control, on every surface (on navy, use `#9B9DF6`).

## The frame

**Laptop (960 px and wider):** a navy sidebar, 248 px.

- The white logo, 158 px, centred, with the product's name under it ("Diamond Game" or "Be The Rod Hackathon") in `#C9CFE0`, 14 px semibold.
- Nav items: 16 px, radius 12, padding 12 by 14, icon 20 px. Active: background `rgb(255 255 255 / .09)`, white bold text, a coral icon and a 7 px coral dot at the right. Inactive: `#C9CFE0`.
- The Hackathon's privacy links sit above the footer, in `#C9CFE0`.
- Footer: a 1 px `rgb(255 255 255 / .12)` line, then a coral avatar circle with navy initials, the name and role, and the sign-out icon button.
- Content: ivory page, up to 1060 px wide, padding 40 by 52.

**Phone (under 960 px):**

- A navy header: the white logo at 62 px, the short product name ("Diamond Game" or "Be The Rod"), and a coral avatar button at the right.
- On the two home screens the navy header grows to hold the greeting, and the first card overlaps it by 60 px.
- The bottom tab bar is white. The active tab has a coral-soft pill behind a coral-ink icon, with a navy bold label.

## Components

Build these once and use them in both programmes.

1. **Next-step panel.** Navy. A heading that says the next thing in plain words, one line on why, a coral main button and a secondary button outlined in `rgb(255 255 255 / .28)`. It has an optional slot on the right for a progress ring. At most one per screen.
2. **Progress ring.** SVG, 132 px, 12 px stroke. The track is `rgb(255 255 255 / .14)` on navy or `#E3E7F0` on white, with a coral arc with round ends. A large figure in the middle, "of N" under it, and a label beside it. It carries `role="img"` and an `aria-label` that says the figures.
3. **Segmented bar.** One 8 px segment per point: coral when done, `#E3E7F0` when not, 6 px apart.
4. **Check rows.** A 26 px state circle: done = navy circle with a white tick; open now = coral ring on coral soft; later = `#C5CCDC` ring. Rows are split by `#EEF1F6` lines. The state is also written in words for screen readers.
5. **The rod.** A vertical track: 22 px nodes on a 4 px line.
   - Earned or confirmed: filled coral.
   - Current: white with a 4 px coral border and a 5 px coral-soft halo.
   - Later: a `#C5CCDC` ring.
   - The line is coral up to the current node and `#E3E7F0` after it.
   - The date on the right is coral ink and bold when earned, navy and bold when current, and `#5A6480` when later.
   - Used for Diamond's seals and for the Hackathon's nine missions with their checkpoints. On phones the Hackathon's rod is a horizontal row of nine numbered dots.
6. **Stat pair.** Two figures in one card, split by a 1 px line, each with a label and one line of context.
7. **"Do this now" callout.** Coral soft, a coral-ink icon, a short bold line, one line of context and a navy button. Only for something the person should do now, never for an error.
8. **Buttons.** Main: indigo. Inside a navy panel: coral. Secondary: outlined. Quiet: text only.
9. **Everything else** (tables, forms, dialogs, toasts, notes, chips, status pills, skeletons) takes the new tokens, radius and type, with no change in behaviour.

## The two home screens

Every block maps to data the app already has. Nothing new is stored.

**Diamond member home** (`member-home-laptop.png`):

- The greeting, with business, year and month: as today.
- **Next-step panel.** The first "Up next" item becomes the heading and its button. When nothing needs the member, it says what opens next, such as "Seats Certified opens on 7 December", from the year's gates, with the step's one-line description and its button. The ring shows this week's habit points.
- **This week.** Today's weekly habit block, restyled: a segmented bar, check rows, the if-then plan quoted, day chips, and Friday's action with its button.
- **On the right:** a stat pair (points with the intake rank line; seals with the next seal), then **Your year on the rod**: today's year progress as the rod, with the Anchor line above it. The month strip leaves the home; the rod carries the dates.
- On a phone: the navy header holds the greeting, the next-step panel follows, then This week, the stat pair and the rod.

**Hackathon owner home** (`owner-home-phone.png`):

- The header holds the business name and the month's name ("Month 2: building what holds").
- **The mission card**, with the mission's name and status pill:
  - Open: "N things left before you submit", the to-do rows linking to each record, a coral "Continue Mission N", and the standby or resubmission date.
  - Submitted: no coral button, and "Your coach reviews within 3 working days" (the target from settings).
  - Needs resubmission: what to fix and "Resubmit by {date}".
- **Check-in.** The four-field form leaves the home. When this week's check-in is missing, a "do this now" callout with the gap in words ("1 week without a check-in") and a "Check in" button opens today's form on its own screen. When it is done: one quiet line, "Checked in this week".
- **The Rod.** On a laptop: the vertical rod with the three month headings and the checkpoints, in the right column. On a phone: nine numbered dots, then "Next: …".
- **On a laptop:** the same grid as Diamond's. The mission card is a next-step panel, and the right column holds the rod.

## What does not change

- No rule, function, stored data or client wording. This is look and layout, plus the arrangement of the two home screens.
- Status is always in words as well as colour.
- The logo is the client's artwork and is never redrawn.
- New words are only those in this file.

## Done when

- Every screen for every role (member, partner, coach and admin in Diamond; owner, coach and admin in the Hackathon; the sign-in and public pages) uses the frame and the tokens, in light and dark.
- The walk passes at 390 and 1280 px with no errors, and its screenshots are retaken.
- The contrast table above still holds, and focus is visible on every control.
- The two home screens hold at 320 px and at 200% zoom.
- `PRODUCT.md` and `CLAUDE.md` describe Steady.
