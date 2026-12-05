# Tasks

## 1. Corner stacks (`map-components`, design D1)

- [x] 1.1 Spike: in a scratch branch, put `arcgis-home`, `arcgis-locate` and `arcgis-zoom` inside one slotted `div` in `bottom-right` and in `top-left`, and take screenshots at 1280×800 and 375×667 next to the same components slotted directly. Record the gap, padding and shadow the stack needs to match in the change notes. Also record how `float-all` sizes the action bar and an open panel, and which design D8 mechanism makes both full height. Verify by the screenshots attached to the notes.
- [x] 1.2 Add the `cornerStack(mapEl, slot)` helper, which finds or creates one `div.corner-stack` per slot, and its CSS: a flex column, the spike's gap, aligned to the corner's side. Change `createComponents` to append corner components inside their stack in config order. Verify the existing Playwright "Corner placement" and "Order within a corner" scenarios still pass, and the new "Order within a bottom corner" scenario passes.
- [x] 1.3 Rewrite the "Placements" part of `docs/configuration.md`, and add a "Display order" section: the order of `components` sets sidebar icon order and each corner's stack, top to bottom, in every corner, and there is no separate order setting. Remove the "zoom buttons are always first in `top-left`" sentence. Verify `npm test` (the docs Vitest) passes.

## 2. Zoom component and the default layout (`map-components`, `map-display`, `sidebar`, design D2)

- [x] 2.1 Register `zoom` (`arcgis-zoom`, no options, panel default "Zoom" with the `magnifying-glass-plus` icon), and remove the zoom control from `createMap`. Verify with the Vitest "Unknown component type" list, which now includes `zoom`, and the Playwright "No zoom component" and "Zoom placed elsewhere" scenarios.
- [x] 2.2 Update `public/config/viewer.json`:
  - Remove the basemap toggle.
  - Place `home`, `locate` and `zoom` in `bottom-right`, in that order.
  - Give every panel entry `"placement": "panel"`.

  Verify the Vitest "Placement stated in the shipped config" scenario, and the Playwright "Default layout" (1280 and 375 px), "Zoom in", "Keyboard operable" and "Bottom controls stay clear on a phone" scenarios.
- [x] 2.3 Update the tests that relied on the old shipped layout. In `e2e/basemap-toggle.spec.ts`, "Toggle and back" adds its own `top-right` toggle, and "Default placement, with or without a key" now expects no toggle. Also update `e2e/basemap.spec.ts`, the comment in `e2e/components.spec.ts`, and the map and sidebar zoom tests: "Zoom buttons move with the sidebar" now uses a `top-left` zoom component. Verify the keyed and keyless Playwright suites pass.
- [x] 2.4 Document the `zoom` type, the new default config example, and the migration note ("add a `zoom` entry to keep zoom buttons") in `docs/configuration.md`. Verify the docs Vitest passes.

## 3. Title box and full-height sidebar (`branding`, `viewer-config`, `sidebar`, design D3, D7, D8)

- [x] 3.1 Add `app.titleVisible` to `ViewerConfig`, `DEFAULTS` and `validate.ts`. Verify the Vitest "Wrong type" (`app.titleVisible`) and "Minimal config" scenarios.
- [x] 3.2 Add `src/ui/titleBox.ts`, whose `createTitleBox` puts an `h1.title-box` first in the `top-left` stack. Call it from `main.ts` right after `createMap` when `titleVisible` is true. Add its CSS: Calcite font tokens, one line with an ellipsis, a `max-width` inside the map, and the shared `--viewer-chrome-radius` on the title box, the action bar and the shell panel. Verify these Playwright scenarios:
  - "Custom title on a wide screen"
  - "Title on a phone"
  - "Top-left components sit below the title"
  - "Title shown before layers settle"
  - "Long title on a phone"
  - "Hidden"
  - "Title box moves with the sidebar"
- [x] 3.3 Document `app.title`'s new on-map role and `app.titleVisible` in `docs/configuration.md`, and add them to the docs Vitest `SETTINGS` list. Verify the docs Vitest passes.
- [x] 3.4 Make the icon bar and open panels full height from 768 px, using the D8 mechanism the spike chose and scoping it to wide screens. Note in the "Width" bullet of `docs/configuration.md`'s Sidebar section that the sidebar spans the map's height and that taller panel content scrolls. Verify these Playwright scenarios:
  - "Collapsed"
  - "Panel open"
  - "Few icons"
  - "Short panel content"
  - "Tall panel content"
  - "Resized across the breakpoint"

  Also verify that "Phone layout", "Widths at each breakpoint" and "Notice beside an open panel" still pass.

## 4. Theme (`branding`, design D4, D5, D7)

- [x] 4.1 Add the pure helpers `parseHex`, `contrastRatio` and `resolveTextColor` in `src/ui/theme.ts`. Add `app.theme` validation: `color` required, `opacity` from 0 to 1 defaulting to 1, `textColor` optional, unknown keys warned, text color resolved, and a contrast warning below 4.5:1. Verify these Vitest scenarios:
  - "Valid theme"
  - "Color missing"
  - "Not a hex color"
  - "Opacity out of range"
  - "Unknown theme key"
  - "Dark color"
  - "Light color"
  - "White on light teal" (3.0:1)
  - "Sufficient contrast"
- [x] 4.2 Add `applyTheme(shell, theme)`, which sets the `themed` class and the `--viewer-theme-*` properties. Add the `.themed` CSS that maps them onto the Calcite action-bar and action tokens and the title box, including the pressed color for the open panel's icon. Call it from `main.ts`. Add a sample theme (`#1f6f8b`, opacity 0.85) to the shipped config. Verify these Playwright scenarios:
  - "Themed on a wide screen"
  - "Themed bottom bar on a phone"
  - "No theme"
  - "Open panel marked"
- [x] 4.3 Document `app.theme`, `app.theme.color`, `app.theme.opacity` and `app.theme.textColor` in `docs/configuration.md`. Cover the black-or-white default, the 4.5:1 warning, and the advice to use an opacity of 0.8 or more. Add them to the docs Vitest `SETTINGS` list. Verify the docs Vitest passes.

## 5. Notices (`notices`, design D6)

- [x] 5.1 Make every notice closable by removing the `closable` option from `notices.ts`, and update the doc comments that say "Not closable". Verify these Playwright scenarios: "Invalid config notice", "Map failure notice", "Layer warning" and "Close from the keyboard".
- [x] 5.2 Track the title box's bottom edge in `--title-inset-top` with a `ResizeObserver`. Use it as the `.notices` top offset at every width, and remove the old phone padding for the top-left zoom buttons. Verify these Playwright scenarios:
  - "Notice and title on a phone"
  - "Notice and title on a wide screen"
  - "Title hidden"
  - "Notice beside an open panel" (still passes)

## 6. Integration check

- [x] 6.1 Run `npm test`, typecheck, and the keyed and keyless Playwright suites. Compare the shipped viewer at 1280×800 and 375×667 with the reference screenshot: a themed translucent full-height bar, a title box beside it, and Home, Locate and Zoom stacked bottom-right. Record the screenshots and any differences in the change notes (named manual check).

## 7. Review follow-ups (`map-display`, `branding`, design D9, D10)

- [x] 7.1 In `createMap`, switch to `map.fallbackBasemap` when a keyed `provider/style` basemap fails to load, with one console warning and no notice. Hold back view errors and the ready timeout while the fallback loads, and call `onFailure` only if the fallback fails too. Document this in `docs/configuration.md` and the README's key section. Verify the Playwright "Key rejected" and "Fallback fails too" scenarios (keyed), and that "Basemap service unreachable" still passes.
- [x] 7.2 On wide screens, align the title box's top with the icon bar's (D10). Verify the updated Playwright "Custom title on a wide screen" scenario, and that "Top-left components sit below the title" still passes.

- [x] 7.3 Round the icon bar's and the open panel's outer corners to the title box's radius on wide screens (D11). Draw Calcite's 1 px light-gray edge around the bar in the bar's own color. Verify the Playwright "Collapsed corners", "No frame around the bar" and "Open corners" scenarios, and that "Widths at each breakpoint" and the full-height scenarios still pass.

- [x] 7.4 Make the phone bottom bar start from the right (D12). Update the "Phones" and "Display order" docs. Swap Left and Right on the phone bar so the arrow keys follow the screen. Verify the Playwright "Icons start from the right on a phone" (keyed and keyless), "Arrow keys follow the screen on a phone" and "Back to the top-to-bottom order on a wide screen" scenarios, and that "Phone layout" and "resizing across 768 px keeps the open panel open" still pass.

- [x] 7.5 Rewrite the sidebar's keyboard requirement for Calcite's single Tab stop with arrow keys (D13). Update the "Keyboard" docs bullet and the keyboard Playwright test, and add "One Tab stop". Verify the Playwright "Keyboard only", "One Tab stop" and "Name and state exposed" scenarios.

- [x] 7.6 Give the title box the bar's spacing at every width (D10, revised): -8 px on the top-left stack when it holds the title. Verify the Playwright "Spacing on a wide screen" and "Spacing on a phone" scenarios, and that "Top-left components sit below the title", "Title box moves with the sidebar" and the notice scenarios still pass.

- [x] 7.7 Replace the location marker's broken built-in remove action with a "Remove" action of our own, handled through the popup's `arcgisTriggerAction` (D14), for `locate` and `track`. Verify the Playwright "Remove the location marker" and "Locate again after removing" scenarios.

- [x] 7.8 Add `showSublayers` and `hideSublayers` to `map-image` layer entries: validation in `src/config/layers.ts`, applied in the layer stage by `src/layers/sublayers.ts` (D15). Document them in `docs/configuration.md` and the docs test's settings list. Verify the Vitest scenarios of the two new map-layers requirements.
- [x] 7.9 Make Directions' stop search use only the keyless geocoder (`includeDefaultSources: false` through `directionsSearchProperties()`). Verify its unit test, and that the Directions Playwright scenarios still pass in both suites.
- [x] 7.10 Start the shipped config's `usa` sample layer hidden (`"visible": false`), with the docs example and note updated. Verify the shipped-config Vitest test.

- [x] 7.11 Add the top-level `geocoding` section: validation (`src/config/geocoding.ts`), `KNOWN_SECTIONS`, `ViewerConfig`, and the docs test's settings list. Verify the Vitest "Geocoding settings are validated" scenarios and the viewer-config "Unknown setting" scenario.
- [x] 7.12 Build the shared source list (`buildSearchSources`) and use it in the `search` and `directions` configure hooks, with `searchAllEnabled`. Verify the Vitest source-list tests and "One world geocoder for stops", and the Playwright "Two geocoders", "Directions uses the same sources", "One source only" and "Key not sent to an additional geocoder" scenarios.
- [x] 7.13 Add the Places source (`src/components/placesSource.ts`, D16): near-point queries at the view's center, radius and categories from config, key on each request, rationed suggestions. Leave it out without a key, with one warning. Verify the Vitest rationing scenarios ("Short term", "Fast typing", "Repeated term"), and the Playwright "Suggest and choose a place", "Places requests carry the key" (keyed) and "Keyless build with Places configured" (keyless) scenarios.
- [x] 7.14 Document the `geocoding` section in `docs/configuration.md`, including the Places limits (key with the Places privilege, near the map's center only, billing). Add the Places privilege to the README's key steps. Verify the docs Vitest.

## Workflow follow-up

- Archive the change after review.
