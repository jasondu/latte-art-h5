# Save artwork

Save artwork lets a user open a card with a rendered PNG of the current cup, then share, copy a link, or return to practice.

## Sub-features

- `save-open` opens the artwork card from the save control.
- `save-photo` shows a non-empty image for the current cup surface.
- `save-auto-offer` auto-opens the result card when a demo or full cup session completes.
- `save-return` closes the card and returns to the studio.

## How to get to it (user POV)

- Choose `保存` / Save in the pitcher panel tool stack.
- Finish a demo or fill the cup to capacity and wait for the automatic result offer.
- From the card, choose share / copy link / return actions as needed.

## Driving it with Playwright

Preconditions:

- Healthy launch URL; baseline prep.
- Prefer a cup that already has foam: either complete [heart-demo](./heart-demo.md) first, or complete a short [free-pour](./free-pour.md) so the artwork is not an empty espresso disk. If proving `save-open` alone, an empty cup still opens the card — note that weaker visual proof in `Gotchas`.

- **Open save card.** Playwright: `browser_click` on `#save`. Dialog `#card` opens; `#photo` has a `src` starting with `data:image/png`.
- **Confirm identity.** Card title uses artwork copy (`artworkReady` or `resultTitle` depending on completion). App title branding appears on the rendered image canvas path (image itself).
- **Return.** Playwright: `browser_click` on `#card-back` or `#card-close`. Card closes; studio controls remain usable.
- **Proof.** Snapshot + screenshot under `artifacts/save-artwork/` with `#card` open and `#photo` visible. In `proof.md`, note whether the cup was empty, practiced, or demo-finished.

## Gotchas

- Auto-offer is suppressed while `#guide` is active or another dialog is open.
- Share / download behavior depends on browser capabilities; for verification, proving `#photo` data URL presence is enough unless the task specifically covers share.
- Facebook share opens an external URL — do not treat that navigation as a studio failure; return to the launch URL afterward.
- Cleanup must not delete `artifacts/save-artwork/`.
