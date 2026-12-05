# Tasks

Requires `add-color-mode` applied and archived first. No automated tests are written, updated
or run in this change. Each group is verified with a typecheck (`npm run check`) and the named
checks from this change's spec deltas, on the dev server. Set the system mode with the
browser's color-scheme emulation, and clear site data between checks where a check says
"no choice is stored".

## 1. Stored choice and pre-paint (`branding`: "The user's choice is remembered for the whole viewer site", "The page is in the chosen or system mode before the config loads"; design D1–D3)

- [x] 1.1 Add `src/settings/modeChoice.ts` with `readChoice`, `storeChoice` and `forgetChoice`, keyed and validated as in D1, every storage call in `try/catch`. In `src/main.ts`, apply `readChoice() ?? config.app.mode`. Verify: `npm run check` passes. With a value set by hand in DevTools storage, "Stored choice beats app.mode", "Stored System choice overrides a forced app" and "Unrecognized stored value" hold.
- [x] 1.2 Add the classic inline script to `<head>` in `index.html` (D2), with a comment naming `modeChoice.ts`. Add the matching comment there. Verify "Stored choice before the config loads", using a throttled network, in `npm run dev` and in `npm run build` + `npm run preview`. Check that the built `index.html` still has the script unchanged.
- [x] 1.3 Open the same deployment as `/` and as `/?app=field-notes`, and verify both use the same key in DevTools storage. Check that the key is the same one the inline script reads.

## 2. The button and `app.settingsVisible` (`app-selector`: "The Apps and settings button is shown in every app", "A missing or unreadable catalog changes nothing else", "An app can hide the apps list or the settings", "The Apps panel behaves like a sidebar panel"; `sidebar`: "The sidebar lists panel components"; design D4, D7)

- [x] 2.1 Add `app.settingsVisible` to `src/config/types.ts` (`DEFAULTS.app`, `ViewerConfig.app`) and validate it in `validateConfig` like `app.selectorVisible`. Verify: `npm run check` passes, and "Wrong type for settings" shows the error notice.
- [x] 2.2 Replace `showSelector` with `endButton` (D4) and use it in `src/main.ts` to set the `end` panel's icon, heading and content. Create `AppDirectory` only when the apps list is shown. Verify: `npm run check` passes, and on the dev server, with temporary local configs and catalogs (not committed), each of these holds:
  - "Apps button on a wide screen" (1280×800) and "Apps button on a phone" (375×667)
  - "Only the current app listed", "No catalog", "Current app not in the catalog", "Malformed catalog"
  - "Button hidden", "Settings hidden", "Both hidden", "Settings hidden with no other apps"
  - "Only the Settings button", "Only the Apps button", "No panel components" (sidebar)
  - "Open and switch", "Escape", "Keyboard", "Settings only"
- [x] 2.3 Update `docs/configuration.md`:
  - Apps section: no-catalog and unreadable-catalog bullets (lines ~53–54), and "Hide the button in an app" (line ~83).
  - Settings table: `app.selectorVisible` now hides the apps list; new `app.settingsVisible` row.
  - "No sidebar" bullet (line ~389).

  Verify that every statement about the button matches what 2.2 showed on the dev server.

## 3. The Settings section (`app-selector`: "The Settings section offers an Appearance choice", "Choosing an appearance applies it at once", "The user can return to each app's default", "Settings work without browser storage", "The filter box narrows only the apps list", "The Apps panel works when the map fails"; `branding`: the remembered choice; design D5, D6)

- [x] 3.1 Add `src/settings/SettingsSection.ts`: the Appearance `calcite-segmented-control` (System, Light, Dark) and the "Use each app's default" `calcite-link`, wired as in D6. First check how Calcite 5.2.1's segmented control takes an accessible name, and use that. Verify: `npm run check` passes, and a screen reader (or the DevTools accessibility tree) names the control "Appearance".
- [x] 3.2 Change `createAppsPanel` to take `{ directory?, settings? }` and append the section after the list, outside it, with a "Settings" heading only in the combined panel (D5). Add its spacing in `src/style.css` using Calcite spacing tokens. Verify in both modes at 1280×800 and 375×667:
  - "Nothing stored", "App default shown", "Keyboard" (Appearance)
  - "Dark" and "System" (choosing applies at once)
  - "Filter with settings", with a temporary 8-app catalog
- [x] 3.3 Verify "Reset", "Reset applies to every app", "Across apps and reloads", and "Storage blocked" (site data blocked in the browser's settings for the dev server's origin).
- [x] 3.4 Verify "Map fails" with a temporary config whose map can't be created (as for the existing app-selector check). Then add a "Settings" section to `docs/configuration.md`: what Appearance does, that the user's choice beats `app.mode` and is shared by every app on the site, and the reset link. In the `app.mode` section from `add-color-mode`, say it is the starting mode. Verify the docs match the behavior just checked.

## 4. Integration

- [x] 4.1 Run `npm run check` and `npm run build`, and verify both pass. Then, with the shipped configs and site data cleared, open each shipped app in light and dark system mode, and confirm the only visible differences from before this change are the button's label or icon and the Settings section.

## Workflow follow-up

- When archiving, update the `## Purpose` of `openspec/specs/app-selector/spec.md` to mention the Settings section.
