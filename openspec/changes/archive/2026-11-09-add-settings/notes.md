# Notes

Checks run on the dev server (Vite, `localhost:5173`) and, where noted, on the build
(`npm run preview`, `localhost:4173`), with Playwright driving Chromium and color-scheme
emulation for the system mode. Temporary configs and catalogs were served by route overrides,
so nothing was written to `public/apps/`. Stored choices were set by the UI, or seeded into
`localStorage` before the page's own scripts ran.

## Group 1: stored choice and pre-paint

| Check | Result |
|---|---|
| Stored choice beats app.mode | Pass. Stored `light`, `app.mode` `"dark"`: page `rgb(247, 247, 247)`. |
| Stored System choice overrides a forced app | Pass. Light system, stored `auto`, `app.mode` `"dark"`: light. |
| Unrecognized stored value | Pass. Stored `sepia`, `app.mode` `"dark"`: dark, the control shows Dark, no reset link. |
| Stored choice before the config loads (build) | Pass. Stored `dark`, light system, config 3 s late: every frame from the first had a dark page; `<html>` was `calcite-mode-dark` at `DOMContentLoaded`. |
| Stored choice before the config loads (dev) | `<html>` is `calcite-mode-dark` at `DOMContentLoaded`, but the first frame has no styles at all (transparent page), because the dev server injects CSS from JavaScript after the module graph loads. That happens with or without a stored choice and isn't part of the build, where the CSS is a render-blocking `<link>`. |
| Built `index.html` | The inline script is in the built `<head>` unchanged. |
| 1.3 Same key | Pass. Choosing Dark at `/` stores `arcgis-sidebar-viewer:mode:/`; `/?app=field-notes` has the same single key, and its `<html>` is `calcite-mode-dark` at `DOMContentLoaded`, so the inline script reads that key. |

## Group 2: the button

All at 1280×800 unless noted.

| Check | Result |
|---|---|
| Apps button on a wide screen | Pass. Three panel icons, then `apps` / "Apps and settings" in `actions-end`, at the bottom of the bar. |
| Apps button on a phone (375×667) | Pass. The button is leftmost; Search, the first panel icon, is rightmost. |
| Only the current app listed | Pass. `gear` / "Settings". |
| No catalog (404) | Pass. `gear` / "Settings", no list, no catalog warning. |
| Current app not in the catalog (`?app=kiosk`) | Pass. "Apps and settings"; default and parks listed, neither marked Current. |
| Malformed catalog | Pass. `gear`, no list, one warning naming `apps/index.json` and "not valid JSON". |
| Button hidden (`selectorVisible: false`) | Pass. `gear` / "Settings", Settings section, no list. |
| Settings hidden (`settingsVisible: false`) | Pass. `apps` / "Apps", list, no Settings section. |
| Both hidden | Pass. No button after the panel icons. |
| Settings hidden with no other apps | Pass. No button. |
| No panel components (sidebar) | Pass. No sidebar. |
| Only the Settings button / Only the Apps button | Pass, after design D8. The bar holds the one button; the map view's left padding and the corner components are clear of it. Before D8, `trackSidebarInsets` applied the insets one frame after the bar was laid out, so one painted frame showed the title box under the bar: in every one of 6 startups (Settings-only and the shipped default), checked with Chrome's screencast of painted frames. With the insets applied in the `ResizeObserver` callback: 0 such frames in 9 startups (Settings-only, Apps-only, shipped default), and no console errors. |
| Open and switch | Pass. Panel headed "Apps and settings"; the Legend icon replaces it. |
| Escape | Pass. Sidebar collapses; focus on the button. |
| Keyboard | Pass. From Search, the 7th Down reaches the button; it is named "Apps and settings" with `aria-expanded="false"`; Enter opens its panel and sets `aria-expanded="true"`. |
| Settings only | Pass. Panel headed "Settings", Settings section without its own heading, no list. |
| Wrong type for settings (`0`) | Pass. `app.settingsVisible: Expected true or false.` |

## Group 3: the Settings section

- **Accessible name (3.1):** Calcite 5.2.1's `labelText` shows "Appearance" but leaves the radio
  group unnamed, and each item's `aria-label` is set to its `value` on every render. So the
  control also gets `aria-label="Appearance"`, and each item's value is its label (System,
  Light, Dark), mapped to `auto` / `light` / `dark` in code. Accessibility tree:
  `radiogroup "Appearance"` with radios "System", "Light", "Dark". The reset link is
  `button "Use each app's default"`, reachable with Tab and activated with Enter.

| Check | Result |
|---|---|
| Nothing stored | Pass. System selected, no reset link. |
| App default shown | Pass. `app.mode` `"dark"`: Dark selected. |
| Keyboard (Appearance) | Pass. Dark system, System focused, Right arrow: Light selected, page light. |
| Dark | Pass. Light system, panel open, Dark: page `rgb(33, 33, 33)`, panel header `rgb(43, 43, 43)`, panel still open, stored `dark`. |
| System | Pass. Dark system: Light gives light, System gives dark, then the system switching to light gives light. Stored `auto`. |
| Filter with settings | Pass. 8-app catalog, "zzz": "No apps match", Settings section and control still shown. |
| Reset | Pass. `app.mode` `"dark"`, Light picked, then reset: dark, control shows Dark, link hidden, key removed. Focus moves to the selected choice. |
| Reset applies to every app | Pass. Dark picked in default, reset in parks, default opened again: light (system). |
| Across apps and reloads | Pass. Dark picked in default; parks dark, and dark after a reload. |
| Storage blocked | Pass. A Chromium profile with site data blocked for every site (`localStorage` throws): Dark applies at once, the reset link shows, no notice, no console error; after a reload, light (the default). |
| Map fails | Pass. Chromium with WebGL off (the SDK's "WebGL2 support is required" notice): the panel lists both apps, Dark turns the page dark, and Open loads Parks. |

Screenshots in light and dark at 1280×800 and 375×667, for the combined and the Settings-only
panels, looked right: the section sits below the list with a rule, Calcite's colors in both
modes.

## 4.2 Integration

- `npm run check` and `npm run build` pass.
- **Nothing else changed:** each shipped app (default, field-notes) was opened in light and dark
  mode with no stored choice, and every panel was screenshotted. The same was done with
  `app.settingsVisible: false` added, which is the old Apps button exactly. Pixel diffs (0.1
  anti-aliasing threshold): every panel identical; only the Apps panel differs, in its heading
  and the Settings section's area. The button's icon is `apps` in both; its label is
  "Apps and settings" instead of "Apps".

## D8 regression check

The inset change affects every layout. At 1280×800: title box at 66 px with the sidebar closed,
beside the open Legend panel (477 px, panel edge 469), back to 66 px when closed. At 375×667:
the zoom control above the bottom bar, and above the open Legend panel, back down after Escape.
Back to 1280×800: as at the start. No console errors.
