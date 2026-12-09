---
name: verify-latte-art
description: "Drive the Pour Studio / latte-art-h5 browser latte art simulator the way a user does — launch the static page, exercise pours, demos, settings, and export, and keep proof artifacts. Use when verifying UI behavior for this repo, after studio changes, or when asked to prove a latte-art feature works."
---

# Verify latte-art-h5 (Pour Studio)

This skill is for agents. It drives the real static web app in a browser. Read `features/` before proving a change; the map is the maintained source of user paths.

## Surface

- **Primary:** browser UI at the local static URL (canvas pour, demos, settings, history, save card).
- **Not in scope as a second surface:** there is no CLI, API server, or package build. GitHub Pages is the same static tree.

## Launch

From the repository root:

```bash
RUN_ID="$(date -u +%Y%m%dT%H%M%SZ)-$$"
./.cursor/skills/verify-latte-art/bin/control-latte-art launch "$RUN_ID"
```

The helper binds `python3 -m http.server` to `127.0.0.1` on a free port, writes state under `/tmp/latte-art-verify/$RUN_ID/`, and refuses to start a second server for the same `RUN_ID` while the first pid is live. Ready means `GET /` returns the page that contains `id="cup"` and identifies Pour Studio / Latte Art Studio — not merely that a process answers.

Record the printed `URL` and `RUN_ID`. Open the app only in an **isolated Playwright browser context** named after the run, for example `latte-art-$RUN_ID`, so localStorage and IndexedDB do not collide with other tabs:

- Playwright MCP: `browser_tabs` action `new` with `url` set to the launch URL and `isolatedContext` set to `latte-art-$RUN_ID`.

### Baseline page prep (every drive)

After the first load in that isolated context, dismiss first-run overlays by setting storage, then reload so the cup starts empty and usable:

```js
() => {
  localStorage.setItem('latte-studio-guide-v1', 'seen');
  localStorage.setItem('latte-studio-install-dismissed', String(Date.now()));
  localStorage.setItem('latte-studio-language-tip-seen', '1');
  localStorage.setItem('latte-studio-language', 'zh-CN');
  localStorage.setItem('latte-studio-control-mode', 'beginner');
}
```

Use Playwright `browser_evaluate` with that function, then navigate again to the same URL (or reload). Confirm `#guide` is hidden and `#volume` shows `20 / 180 mL` for the standard cup.

Do **not** drive a shared/default browser context that already has the user's history, and do **not** reuse another run's `RUN_ID` server.

## Doctor

Whenever anything looks off, before asserting a feature failure:

```bash
./.cursor/skills/verify-latte-art/bin/control-latte-art doctor "$RUN_ID"
```

Doctor is read-only. It checks: pid alive, port listening, `GET` 200, cup markup present, studio identity strings present, and the serving tree still contains `index.html` + `studio.js`. Exit non-zero on failure.

Print the URL any time with:

```bash
./.cursor/skills/verify-latte-art/bin/control-latte-art url "$RUN_ID"
```

## Drive

Harness: **Playwright MCP** against the launch URL in the isolated context above.

Stable handles (prefer these over coordinates):

| Control | Handle |
| --- | --- |
| Cup surface | `#cup` / ARIA name from `cupLabel` (zh: 互动咖啡杯面…) |
| Demos | `#demo` button (zh label `看示范`, en `Demos`) |
| Demo list dialog | `#lessons` / title from `lessons` |
| Solid heart demo | `#heart-lesson` or `[data-lesson="heart"]` |
| Layered / tulip | `[data-lesson="layered"]`, `[data-lesson="tulip"]` |
| History | `#history-open` → `#history` |
| Settings | `#settings-open` → `#settings`; language `#language` |
| New cup | `#reset` |
| Save artwork | `#save` → `#card` with `#photo` |
| Cup size | `#cup-size` → `#cup-sizes` buttons `[data-capacity="180|300"]` |
| Finish (beginner) | `#finish-button` |
| Advanced stick | `#mode-switch` then `#pour-pad` |
| Replay | `#replay-open` (enabled after a practice pour) |
| Volume readout | `#volume` |

Pointer pours must go through the real cup (`#cup`): `pointerdown` / move / `pointerup` (Playwright click/drag or `browser_run_code_unsafe` with Pointer Events). Do not call internal JS setters such as `startCup`, `replaceCup`, or fluid helpers to fake a completed pour for proof.

Read the matching file under `features/` for the journey. One proof drives one mapped feature entry point unless the map says otherwise.

## Evidence

Store proof under the skill, never under `/tmp` launch state:

`.cursor/skills/verify-latte-art/artifacts/<feature-id>/`

When saving Playwright screenshots or snapshots, pass an **absolute** path into that directory (the MCP workspace root may not be the git repo root).

Required for a passing proof:

1. Exercise the real user path from the feature map.
2. Capture the **action** and the **resulting state** (not only a final pretty screen). Typical pair: ARIA/page snapshot + screenshot, plus a readout such as `#volume`, dialog title, or `#photo` src present.
3. For demos, wait until the scripted pour finishes and the result card (`#card`) opens or `#demo-label` returns to the demos label — heart demo duration is about **6.4 s** of pour plus short settle; budget ~15 s.
4. Side effects: history entries live in IndexedDB; after a real practice pour that raises volume above espresso, `#replay-open` enables. Artwork export shows `#photo` with a data URL inside `#card`.
5. Name the feature id and entry point in a short `proof.md` next to the screenshots.

Mocks: do not stub the fluid/GPU path. Network analytics (`umami`) may 404 offline; ignore that. Do not treat a dry-run name as proof — this app has no dry-run mode.

## Cleanup

```bash
./.cursor/skills/verify-latte-art/bin/control-latte-art cleanup "$RUN_ID"
```

Kills **only** the pid recorded for that run, then deletes `/tmp/latte-art-verify/$RUN_ID/`. Close the isolated Playwright tab/context for that run. **Do not** delete `.cursor/skills/verify-latte-art/artifacts/` — proof must still exist after cleanup. Never `killall python` or match by process name.

## Helpers

Executable helper (invocation above):

`.cursor/skills/verify-latte-art/bin/control-latte-art`

Commands: `launch [RUN_ID]`, `doctor RUN_ID`, `url RUN_ID`, `state-dir RUN_ID`, `cleanup RUN_ID`.

## Feature map

See [features/README.md](features/README.md).
