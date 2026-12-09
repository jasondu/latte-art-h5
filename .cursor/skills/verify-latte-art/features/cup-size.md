# Cup size

Cup size lets a user switch between the standard 180 mL cup and the large 300 mL cup. Switching starts a new cup and updates the footer volume readout.

## Sub-features

- `cup-size-open` opens the cup size sheet from the footer.
- `cup-size-300` selects the large cup and resets to `30 / 300 mL`.
- `cup-size-180` selects the standard cup and resets to `20 / 180 mL`.
- `cup-size-archive` archives the current practice cup when milk was poured before switching.

## How to get to it (user POV)

- Choose the footer volume control (`#cup-size`), then choose `标准杯` / `180 mL` or `大杯` / `300 mL`.

## Driving it with Playwright

Preconditions:

- Healthy launch URL; baseline prep; standard cup showing `20 / 180 mL`.
- Prefer an empty espresso-only cup so archive side effects stay out of the proof unless testing `cup-size-archive`.

- **Open sheet.** Choose the footer cup control. Playwright: `browser_click` on `#cup-size`. Dialog `#cup-sizes` opens.
- **Select large.** Choose the 300 mL option. Playwright: `browser_click` on `#cup-sizes [data-capacity="300"]`. Dialog closes; `#volume` reads `30 / 300 mL`; that option has `aria-pressed="true"`.
- **Select standard.** Re-open `#cup-size` and choose `[data-capacity="180"]`. `#volume` returns to `20 / 180 mL`.
- **Proof.** Snapshot + screenshot under `artifacts/cup-size/` while the large cup is selected, with `#volume` visible as `30 / 300 mL`. Note both entry clicks in `proof.md`.

## Gotchas

- Switching capacity always starts a new cup via `replaceCup`; unsaved practice above espresso is archived first.
- `aria-pressed` on the options is refreshed when opening the sheet — assert after the selection commits, not only inside a stale open dialog.
- Do not set `localStorage latte-studio-cup-size` alone as proof; the user path is the footer control.
