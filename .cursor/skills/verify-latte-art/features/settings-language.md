# Settings language

Settings language lets a user change the UI locale from the settings sheet. Visible chrome labels update to the selected language and the choice persists in localStorage.

## Sub-features

- `settings-open` opens the settings dialog.
- `language-en` switches the UI to English.
- `language-zh` restores Simplified Chinese.
- `language-persist` keeps the choice after a reload in the same isolated context.

## How to get to it (user POV)

- Choose `设置` / Settings in the header, then change `界面语言` / Language in the select.

## Driving it with Playwright

Preconditions:

- Healthy launch URL; baseline prep with `latte-studio-language=zh-CN`.
- Header demos label shows Chinese `看示范` (or `#demo-label` text from zh).

- **Open settings.** Playwright: `browser_click` on `#settings-open`. Dialog `#settings` opens.
- **Switch to English.** Playwright: `browser_select_option` on `#language` with value `en` (or equivalent select tooling). Close settings via `#settings-close` if still open. `#demo-label` reads `Demos` (or English demos string); `document.documentElement.lang` is `en`.
- **Persist.** Reload the launch URL in the same isolated context without clearing storage. Language remains English until changed.
- **Restore zh-CN.** Open settings again, select `zh-CN`, confirm `#demo-label` returns to `看示范`.
- **Proof.** Snapshot + screenshot under `artifacts/settings-language/` while English chrome is visible. Record select values in `proof.md`.

## Gotchas

- The floating language tip button can appear on first runs; baseline sets `latte-studio-language-tip-seen`.
- Assert stable ids (`#demo-label`, `#language`) plus one visible translated string — do not rely on a single Chinese string after switching to English.
- Changing language does not clear the cup; volume and foam stay put.
