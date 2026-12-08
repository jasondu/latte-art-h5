# Solid heart demo

The solid heart demo lets a user watch a scripted beginner pour that lays a white heart and cuts through the center, then offers a finished-cup result card.

## Sub-features

- `demo-open` opens the lessons sheet from the header demos control.
- `demo-heart-start` starts the solid heart script on a fresh cup.
- `demo-heart-finish` reaches a finished demo surface and offers the result card.
- `demo-stop` stops an in-progress demo from the header control.

## How to get to it (user POV)

- Choose `看示范` / `Demos` in the header, then choose `▷　大白心 · 入门` / `▷ Solid heart · Beginner`.
- From the end of the onboarding guide, choose the heart demo action (`#guide-demo`) when that guide step is visible.

## Driving it with Playwright

Preconditions:

- Pour Studio is healthy at the launch URL for this `RUN_ID`.
- Baseline storage applied; `#guide` hidden; standard cup `20 / 180 mL`.
- No other `dialog[open]` blocking the demos sheet.
- `control-latte-art doctor "$RUN_ID"` passes.

- **Open demos.** Choose the header demos button. Playwright: `browser_click` on `#demo`. Dialog `#lessons` opens with title from `lessons` (zh: `拉花示范`).
- **Start heart.** Choose the solid heart lesson. Playwright: `browser_click` on `#heart-lesson` (or `[data-lesson="heart"]`). The lessons dialog closes, `#demo-label` shows the stop-demo label, and the cup begins the scripted pour.
- **Wait for finish.** Wait until the scripted pour ends (~6.4 s) plus settle. Playwright: `browser_wait_for` for the zh result title `这杯完成了` (i18n `resultTitle`) or poll until `#card.open` is true and `#photo` has a `data:image/png` src, up to ~15 s. `#demo-label` returns to `看示范` when playing stops.
- **Optional stop path.** On a fresh cup, start the heart demo, then quickly choose the header demos control again while `#demo-label` still shows stop. Playwright: `browser_click` on `#demo`. Playing stops without requiring the full duration.
- **Proof.** Save snapshot and screenshot under `artifacts/heart-demo/`. Confirm the result card image or a visibly poured foam pattern on `#cup`, and record that entry point `demo-open` → `demo-heart-start` was used.

## Gotchas

- First visit shows `#guide`; baseline prep must mark `latte-studio-guide-v1=seen` or the guide steals pointer focus.
- Starting a demo calls `replaceCup`; a half-finished practice cup is archived first when volume is above espresso — expect history side effects if you skipped baseline.
- The result card may wait while another dialog is open; close settings/history first.
- Do not prove the heart by calling `replaceCup('heart')` from `browser_evaluate`.
- English UI changes visible labels; prefer `#heart-lesson` / `data-lesson` over translated text when asserting clicks.
