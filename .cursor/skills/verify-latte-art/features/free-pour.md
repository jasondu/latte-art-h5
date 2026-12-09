# Free pour practice

Free pour lets a user press and drag on the cup surface to deposit milk, raising the fill volume above the starting espresso and leaving visible foam on the cup.

## Sub-features

- `pour-press` starts a jet while the pointer is down on the cup.
- `pour-drag` moves the landing point and lays a continuous foam path.
- `pour-volume` increases `#volume` above the espresso baseline for the selected cup.
- `pour-replay-ready` enables in-cup replay after milk has been added in practice mode.

## How to get to it (user POV)

- Press and hold on the cup canvas, optionally drag, then release.
- With beginner mode, optionally hold `收缸` / Finish while pouring to lift and reduce flow.

## Driving it with Playwright

Preconditions:

- Healthy launch URL; baseline prep; `#guide` hidden; needle tool off (`#needle-tool` `aria-pressed="false"`).
- `#volume` shows `20 / 180 mL` (or `30 / 300 mL` if a cup-size recipe left the large cup selected — reset to 180 unless testing that size).
- Not inside a demo session.

- **Read baseline volume.** Playwright: `browser_evaluate` `() => document.getElementById('volume').textContent` → expect `20 / 180 mL`.
- **Pour on the cup.** Pointer-down near the cup center, drag a short path, hold briefly, pointer-up. Prefer Playwright drag on `#cup`, or `browser_run_code_unsafe` that dispatches `pointerdown` / `pointermove` / `pointerup` on `#cup` with coordinates inside the canvas client rect (center ± a few dozen CSS pixels). After release, wait a short settle (`browser_wait_for` ~0.5–1 s).
- **Confirm volume rose.** Re-read `#volume`. The leading milliliters must be **greater than 20** on a 180 mL cup (espresso start). Capture the before/after strings in `proof.md`.
- **Confirm replay affordance.** `#replay-open` becomes enabled after practice milk is present (not during an active demo). Assert `disabled` is false.
- **Proof.** Snapshot + screenshot under `artifacts/free-pour/` showing the cup chrome and a volume string above espresso. Include the pointer action description in `proof.md`.

## Gotchas

- Onboarding guide step 1 also requires a pour; if the guide is visible, dismiss or finish it before treating this as free practice.
- Needle mode (`#needle-tool`) remaps cup pointers to etching — turn it off for pour proof.
- A full cup (`volume` near capacity) ignores further pour; choose `再来一杯` / `#reset` first.
- Demo sessions do not enable the same practice replay path; finish or avoid demos for this feature.
- Synthetic clicks that never hold the pointer down may deposit too little milk; hold long enough for `#volume` to move.
