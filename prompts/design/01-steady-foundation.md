# Steady 1: the foundation

**Goal:** every screen in both programmes wears Steady: the tokens, the two typefaces, the navy frame and restyled shared components. The home screens keep today's content and arrangement until session 2.

## Steps

1. **Tokens** (`apps/web/src/styles/app.css`): rewrite the `:root` tokens to `STEADY.md`'s colour table, light and dark.
   - Add coral, coral ink, coral soft and its line.
   - Point the `--gold-*` tokens at the coral values, so earned seals and certified work turn coral everywhere.
   - In the `.hk` block, move the flag tokens to amber.
   - Update the file's header comment.
2. **Type.** Add `@font-face` rules for Hanken Grotesk (variable, `100 900`, latin and latin-ext, from `assets/fonts`), beside Inter's.
   - Two stacks: a `--font-display` of Hanken Grotesk then Inter, and a `--font-body` of Inter.
   - Display goes on h1 to h3, buttons, nav labels, panel headings and stat figures; body goes on everything else.
   - Keep `font-variant-numeric: tabular-nums` wherever figures line up; those stay in Inter.
   - Apply the type scale.
3. **The frame** (`App.jsx`, `hackathon/HkApp.jsx`, and their CSS): build the navy sidebar, the phone's navy header and the white tab bar exactly as `STEADY.md` describes.
   - Use `<Logo onNavy />` in the sidebar and phone header in both themes.
   - The account menu, programme switch, sign-out and privacy links keep their behaviour.
4. **Shared components** (`components/ui.jsx` and the CSS), restyled to Steady with no change in behaviour:
   - buttons, with the coral variant for navy panels;
   - cards and card heads;
   - chips and status pills;
   - notes and boxes;
   - forms and fields;
   - tables and their phone cards;
   - dialogs (also trap Tab inside them, which is still open in `PROGRESS.md`);
   - toasts and skeletons.
   Add the focus ring of `STEADY.md` to every control.
5. **New building blocks** in a new `components/steady.jsx`, with no screen using them yet:
   - `NextStep` (the navy panel, with a ring slot);
   - `Ring`;
   - `SegBar`;
   - `CheckRow`;
   - `Rod` (vertical) and `RodDots` (horizontal);
   - `StatPair`;
   - `DoNow` (the callout).
   Each takes plain props, renders real elements (`<a>`, `<button>`, lists), and writes its state in words for screen readers.
6. **Docs.** Update `PRODUCT.md` (the brand section: Steady, coral's meaning, earned is coral, Hanken Grotesk with Inter) and `CLAUDE.md` (the design-system line).

## Done when

- Every route for every role shows the navy frame and the new tokens in light and dark, at 390 and 1280 px, with no layout break. Look at the walk's screenshots of each role's home and one form screen.
- No loose hex values in screens.
- The contrast pairs in `STEADY.md` hold.
- The dialog traps Tab.
- Tests are green, both builds pass and the walk has no errors.

Commit: `design: Steady foundation, tokens, type, navy frame and shared components`.
