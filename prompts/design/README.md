# Steady: the redesign, in three sessions

The client approved direction A, Steady, on 7 December 2026. The specification is `docs/design/STEADY.md` and the approved screens are in `docs/design/steady/`.

Run each session in Claude Code on `main` (there are no real users yet, HK-39), one after the other, with `/clear` between them. Start each with:

```
Read docs/design/STEADY.md and prompts/design/README.md, then do prompts/design/<file>.
```

| Order | File | What it does |
| --- | --- | --- |
| 1 | `01-steady-foundation.md` | Tokens, the two typefaces, the frame (navy sidebar, phone header and tab bar) and every shared component. Every screen gets the new look. |
| 2 | `02-steady-homes.md` | The two home screens as approved: Diamond's member home and the Hackathon's owner home, on laptop and phone. |
| 3 | `03-steady-everyone-else.md` | The coach, admin and partner homes, the sign-in pages, and a pass over every other screen. |

## Rules for every session

- **Look and layout only.** No rule, function, stored data or client wording changes. New words are only those in `STEADY.md`.
- **Read the reference.** Open `docs/design/steady/*.png` to see the target, and the `.html` files beside them to measure it. Build the look from the app's own components and real data; never paste the reference markup in.
- **One source per value.** Colours, radii and type go in the tokens at the top of `apps/web/src/styles/app.css`, never as loose hex values in screens.
- **Both programmes, both themes, both widths.** Check Diamond and the Hackathon, light and dark, at 390 and 1280 px.
- **Approved in advance:** the visible Diamond changes that Steady describes, the Hanken Grotesk font files already in `apps/web/src/assets/fonts`, and moving the walk's screenshots. No new npm package.
- **Before you commit:**
  1. `npm test` must stay green.
  2. Run `npm run build && npm run build:demo`.
  3. Run the walk (`scripts/hackathon/walk.mjs --flows`) on a fresh dev server: no errors at either width.
  4. Retake its screenshots and look at them.
  5. Add a line to `PROGRESS.md`.
- **Then commit and push to `main`.** Vercel deploys it. Say what to check on the live site.
