# Tasks

## 1. Option kinds, defaults, and registry (`map-components`, design D1, D2)

- [x] 1.1 Add the `scale` option kind (finite number > 0, "Expected a number greater than 0.") and the `basemap` option kind (non-empty string; legacy IDs warn with the `map.basemap` text), giving `checkOption` a `warnings` argument; verify the Vitest "Invalid scale", "Legacy next basemap", and "Empty next basemap" scenarios
- [x] 1.2 Add optional `defaults` to `ComponentTypeSchema` and fill missing options from it in `validateComponents`; verify the Vitest "Default next basemap" scenario and that an explicit value overrides the default
- [x] 1.3 Register `locate`, `track`, and `basemap-toggle` with the D2 tags, options, and panel defaults; document the three types, their options, the HTTPS requirement, and the one-geolocation-component advice in `docs/configuration.md` (replacing "Later versions add more types…"); verify the "Unknown component type" error lists five types and `src/config/docs.test.ts` passes

## 2. Locate, Track, and location errors (`map-components`, design D3, D6)

- [x] 2.1 Probe whether `arcgis-locate` and `arcgis-track` emit `arcgisError` when geolocation fails (D3 Unverified; switch to the `state`/`error` fallback if not), then add `reportsLocationErrors` to the registry and the `arcgisError` listener plus `onLocationError(code)` option in `createComponents`; verify Vitest tests with fake elements that a location error is reported to the error channel and passed to the callback, and that other types get no listener
- [x] 2.2 Add `showLocationError(code)` (closable warning `location-error`, D3 messages) and wire it in `main.ts`; add the `failGeolocation(page, code)` helper; verify the Playwright "Permission denied", "Timed out", and "Repeated failure" scenarios
- [x] 2.3 Add the `fakePosition(page, lon, lat)` helper and confirm that a repeated `setGeolocation` reaches `watchPosition` (D6 Unverified; switch to the init-script stub if not); verify the Playwright "Locate", "Start tracking", "Position changes while tracking", and "Stop tracking" scenarios

## 3. Free basemaps, no-key behavior, and the toggle (`map-display`, `map-components`, `sidebar`, design D4, D5)

- [x] 3.1 Add `src/map/freeBasemaps.ts` with the D4 `hybrid` basemap and `resolveBasemap(id)`; use it in `createMap` and for the `basemap` option kind in `createComponents`; remove `hybrid` from `LEGACY_BASEMAP_IDS`; change the `basemap-toggle` default to `hybrid`; verify the Vitest "Hybrid layers", "Hybrid is not a legacy ID", and "Default next basemap" scenarios, and the Playwright "Hybrid without a key" scenario
- [x] 3.2 Remove the fallback notice (`showFallbackNotice`, `#fallback-notice`) and log the fallback with one `console.info`; add the D5 keyless toggle guard in `main.ts`; update the basemap and credentials Playwright tests and switch the sidebar "Notice beside an open panel" test to the layer-error notice; verify the Playwright "No API key", "API key present", "Configured basemap needs no credential", "Next basemap needs a key", and "Notice beside an open panel" scenarios
- [x] 3.3 Verify the Playwright "Toggle and back" scenario in both the keyed and keyless suites, including that the hybrid tiles come from `services.arcgisonline.com`

## 4. Default config (`map-components`, design D7)

- [x] 4.1 Add `locate` (top-left, after `home`) and `basemap-toggle` (top-right, `nextBasemap` `hybrid`) to `public/config/viewer.json`; update the shipped-config Vitest test; verify the Playwright "Default layout" and "Default placement, with or without a key" scenarios and that the existing Home, corner, and sidebar tests still pass
- [x] 4.2 Update the README component list and no-key section, and the `docs/configuration.md` example, toggle and no-key text, and `hybrid` basemap ID, to match; verify `src/config/docs.test.ts` passes and that the README matches `viewer.json`

## 5. Integration check

- [x] 5.1 Run typecheck, lint, unit tests, and the production build; verify all pass
- [x] 5.2 Run the full Playwright suite with a key and without one; verify every test passes or skips for a stated reason, and record the counts in the change notes
- [x] 5.3 Manual check: keyless default (no notice, no sign-in dialog, the toggle's hybrid thumbnail, and OSM ↔ hybrid), keyed default at 1280, 800, and 375 px (toggle and Locate positions, sidebar clearance), and Locate in a real browser on `localhost`; record the results in the change notes

## Workflow follow-up

- Archive the change with `/opsx:archive add-map-controls`.
