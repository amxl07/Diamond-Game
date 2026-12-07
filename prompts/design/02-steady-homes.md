# Steady 2: the two home screens

**Goal:** the Diamond member home and the Hackathon owner home look and work like the approved screens, on laptop and phone, built from session 1's `components/steady.jsx` and the data each screen already loads. Needs session 1 on `main`.

## Diamond member home (`screens/member/Home.jsx`)

Target: `docs/design/steady/member-home-laptop.png` (laptop). On a phone, the same blocks in one column under the navy header.

1. **Greeting:** as today.
2. **Next step.** A `NextStep` panel from today's "Up next" logic.
   - If something needs the member, its words become the heading and its action the coral button.
   - If nothing does, the heading names what opens next and when, from the year's gates (for example "Seats Certified opens on 7 December"). The line under it is that step's one-line description, and the button opens the step.
   - The second button links to what the seal needs (the step's gate page).
   - The ring shows this week's habit points, with "Habit points this week" and, when one is left, the day it comes from.
3. **This week:** today's weekly block, rebuilt with `SegBar` and `CheckRow`. The if-then plan is quoted, day chips are selected in indigo soft, and Friday's open item carries its own indigo button. Every input and change link works as today.
4. **Right column:**
   - a `StatPair` of points (with the intake rank line) and seals (with "Next: …");
   - "Your year on the rod": the Anchor line, then `Rod` with the seven seals and their dates in order.
   - The month strip leaves the home.
5. **Phone:** the navy header grows to hold the greeting; the next-step panel starts over its lower edge; then This week, the stat pair and the rod.

## Hackathon owner home (`hackathon/Owner.jsx`)

Target: `docs/design/steady/owner-home-phone.png` (phone). On a laptop, the same grid as Diamond's.

1. **Header:** the business name, and the month's name from the programme calendar ("Month 2: building what holds").
2. **Mission card:** the current mission's number and name, and its status pill.
   - Open: "N thing(s) left before you submit", one row per unfinished record linking to it, a coral "Continue Mission N", and the standby or resubmission date line.
   - Submitted: no coral button, and "Your coach reviews within 3 working days" (read the target from settings).
   - Needs resubmission: the checks to fix and "Resubmit by {date}".
   - On a phone it is a white card overlapping the navy header; on a laptop it is a `NextStep` panel.
3. **Check-in.** The four-field form moves to its own screen (a new route under `#/hk/checkin`), with the same fields, rules and save.
   - On the home: when this week's check-in is missing, a `DoNow` with the gap in words ("1 week without a check-in") and "Check in".
   - When it is done: the line "Checked in this week".
4. **The Rod:**
   - Phone: `RodDots` with nine numbered dots (confirmed coral, current navy with a coral ring, later grey), "N of 9 confirmed", and "Next: …" (the next mission or checkpoint).
   - Laptop: `Rod` in the right column, with the three month headings and the checkpoints between the missions.
5. **Tests:** update the web-function and walk expectations that the check-in move changes. Add the check-in route to the walk.

## Done when

- Both homes match their reference at its width: the same blocks, order, colours, type and spacing, with real data.
- Every state renders correctly, in light and dark, at 320 px and at 200% zoom:
  - Diamond: nothing needs you, something needs you, the week complete;
  - Hackathon: open, submitted, needs resubmission, check-in missing or done, a mission locked.
- Every action on the old homes is still reachable.
- Tests are green, both builds pass, the walk has no errors, and the screenshots in `docs/hackathon/screens/` are retaken.

Commit: `design: Steady home screens for Diamond members and Hackathon owners`.
