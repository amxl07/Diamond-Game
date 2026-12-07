# Steady 3: everyone else

**Goal:** the other roles' homes follow the same pattern as the owner and member homes, and every remaining screen gets a final pass. Needs sessions 1 and 2 on `main`.

## The pattern

One `NextStep` panel per home, holding that role's most useful action. Everything else goes in cards below it. Coral only for progress and "now". Status in words.

## Homes

1. **Diamond coach** (`screens/coach/CoachHome.jsx`):
   - The panel names the oldest waiting review ("Varma Textiles' Interview logs, waiting 4 days") with a coral "Review it".
   - Alerts below in cards, written-out dates instead of raw ones ("since 7 September").
   - Spot-check buttons say "Confirm", not "Confirmed".
   - When nothing waits, the panel says so and offers the members list.
2. **Hackathon coach** (`hackathon/Coach.jsx`):
   - The panel names the oldest submission with its working days against the target of 3, and a coral "Review it". A past-target count shows in red with its words.
   - The queue table below.
   - On the review screen, add a "Go to the checks" link at the top on phones.
3. **Admins** (Diamond `screens/admin/Admin.jsx`, Hackathon `hackathon/Admin.jsx`):
   - The overview counts as `StatPair`s or a row of stat cards.
   - The panel holds the one thing waiting for the admin (erasure requests due, CA statements to file, integrity cases), or "Nothing is waiting".
4. **Cluster partner** (`screens/partner/PartnerHome.jsx`): the panel holds the next interview to confirm.

## A pass over every other screen

Go route by route through the walk's list in both programmes. Fix whatever session 1's tokens left looking out of place:

- headings in the display face;
- one main button per screen;
- coral only where `STEADY.md` allows it;
- empty states that say what will appear and what to do now;
- long forms with the record's progress ("4 of 7 answered") where the screen already knows it;
- codes (M1-B, P1) out of owner and member headings where a plain name exists;
- errors that stay on screen until read.

Leave the sign-in and set-password pages' navy panel as it is. Use the Hanken heading, Steady's focus ring and an indigo button.

## Done when

- Every role's home has one panel and follows the pattern.
- The walk passes with no errors, and its screenshots of every role's home at both widths, in light and dark, look like one product.
- `PROGRESS.md` lists anything left.

Commit: `design: Steady for coaches, admins, partners and every other screen`.
