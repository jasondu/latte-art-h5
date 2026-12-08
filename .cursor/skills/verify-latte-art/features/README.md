# Pour Studio verification map

This directory is the maintained source for verifying user-facing behavior of latte-art-h5 (Pour Studio). Read this index before driving the app, then use the matching feature file as the recipe.

## Baseline preconditions

- Launch with `./.cursor/skills/verify-latte-art/bin/control-latte-art launch "$RUN_ID"`.
- Open the printed URL in a Playwright tab whose `isolatedContext` is unique to this `RUN_ID`.
- Apply baseline localStorage (guide seen, install dismissed, language tip seen, `zh-CN`, beginner mode) and reload so `#guide` is hidden and `#volume` reads `20 / 180 mL`.
- Run `control-latte-art doctor "$RUN_ID"` and require a healthy URL for this run.
- Never drive an instance that was not started by this verification run.
- Concurrent runs may share the host only if each uses its own port, `RUN_ID`, and isolated browser context. Do not share IndexedDB/localStorage across proofs.

## Driving conventions

- Start every recipe from the baseline state unless its preconditions say otherwise.
- Prefer element ids and i18n-backed accessible names over CSS position or screenshot coordinates.
- Treat button labels as locale-dependent; assert via `#id` or `data-lesson` / `data-capacity` when labels vary.
- Drive the browser through Playwright MCP tools named in each feature file.
- Restore a fresh cup with `#reset` after a mutation when the next step needs an empty standard cup. Do not remove proof artifacts during cleanup.

## Proof and skip reporting

- Capture the user action and the resulting state, not only the final screen.
- UI proof includes a page snapshot (or ARIA-rich snapshot) and a screenshot with the studio chrome visible.
- Mutation proof includes a second observable (volume text, dialog open, `#photo` data URL, replay enabled).
- Record the feature ID and entry point in `artifacts/<feature-id>/proof.md`.
- Report an unreachable path with the attempted step and the unmet precondition.
- Do not report a skipped entry point as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order.

1. `Sub-features`
2. `How to get to it (user POV)`
3. `Driving it with Playwright`
4. `Gotchas`

## Features

- [Solid heart demo](./heart-demo.md) covers opening demos and running the beginner heart script through to a finished cup / result card.
- [Free pour practice](./free-pour.md) covers pressing the cup to raise milk volume above espresso.
- [Cup size](./cup-size.md) covers switching 180 mL ↔ 300 mL and confirming a new cup.
- [Settings language](./settings-language.md) covers changing the UI language from Settings.
- [Save artwork](./save-artwork.md) covers opening the save card with a rendered cup image after practice or demo content exists.
