# Tasks

## 1. Option kinds, registry hooks, and Search (`map-components`, design D1–D3)

- [x] 1.1 Add the `url`, `basemap[]`, `{ oneOf }`, and `{ integer }` option kinds to `OptionKind` and `checkOption` (D1); verify Vitest cases for each kind's valid value, error path and message, and per-item legacy warnings in `basemap[]`
- [x] 1.2 Add the `configure` and `keyless` registry hooks (D2): the stage calls `configure` with the map, app model, and key when a type has it; `main.ts` applies `keyless` to every entry when no key is configured and warns once per left-out entry; move the basemap toggle's guard onto the hook and delete `leaveOutKeyedToggles`; verify the existing toggle Vitest and Playwright "Next basemap needs a key" tests still pass, plus Vitest tests that `configure` gets the key and that `keyless` trims or leaves out entries
- [x] 1.3 Register `search` (`arcgis-search`; options `geocoderUrl` url, `maxSuggestions` integer 1–10, `popupDisabled` boolean; default `geocoderUrl`; panel default from the component's own icon) with a `configure` that disables the default sources and sets one plain geocoder source (D3); verify the Vitest "Invalid geocoder URL" scenario and the "Unknown component type" list
- [x] 1.4 Probe whether the plain source object becomes a locator source in 5.2 (D3 Unverified; switch to the fallback if not); add the geocoder fixtures and a `serveGeocoder(page)` helper; verify the Playwright "Search and zoom" scenario in both suites, and the `@live` "Live geocoder without a key" scenario

## 2. Directions (`map-components`, `service-credentials`, design D4)

- [x] 2.1 Register `directions` (`arcgis-directions`; options `routeServiceUrl` url and `unit` oneOf; defaults: the world route URL and `miles`) with a `configure` that adds a `RouteLayer`, sets the unit, the stop geocoder, and hidden save/print buttons, and adds a URL-scoped key only for ArcGIS routing hosts, at most once per URL; and a `keyless` hook that leaves it out for ArcGIS routing hosts; verify Vitest tests for the host matcher, the "Invalid unit" scenario, the scope added once, and the hook
- [x] 2.2 Capture the route-service metadata and a two-stop solve from the San Diego sample service as fixtures (1.82 miles, used as captured), and add a `serveRoute(page, url)` helper; probe the network log to confirm the URL scope covers the metadata and solve requests (D4 Unverified; switch to the fallback if not); verify the Playwright "Route between two stops" (both suites), "Key goes only to ArcGIS routing" (keyed), "Public route service without a key" (keyless), and `@live` "World route service with a key" (keyed) scenarios

## 3. Layer list, free basemaps, and basemap gallery (`map-components`, `map-display`, design D5, D6)

- [x] 3.1 Register `layer-list` (`arcgis-layer-list`; options `visibilityAppearance` oneOf `checkbox`/`default` defaulting to `checkbox`, `showFilter` boolean; panel "Layers", `layers`); verify the Vitest "Checkbox by default" and "Invalid appearance" scenarios and the Playwright "Turn a layer off and on" scenario
- [x] 3.2 Add `satellite`, `light`, and `dark` to `freeBasemaps.ts` and remove `satellite` from `LEGACY_BASEMAP_IDS`; change the toggle's legacy test to `streets-vector`; verify the Vitest "Free basemap layers" and "Satellite is not a legacy ID" scenarios and the Playwright "Light gray without a key" scenario
- [x] 3.3 Register `basemap-gallery` (`arcgis-basemap-gallery`; option `basemaps` basemap[] with the D5 default list; panel "Basemaps", `basemap`) with a `configure` that builds a `LocalBasemapsSource` from resolved basemaps, and a `keyless` hook that drops style IDs and leaves the gallery out when none is left; probe style-basemap titles and thumbnails and the current-basemap marking (D5 Unverified); verify the Vitest "Empty basemap list" scenario and the Playwright "Choose a basemap" (both suites), "Gallery with a key" (keyed), and "Only keyed basemaps, without a key" (keyless) scenarios

## 4. Custom components and the hello-world template (`custom-components`, design D7)

- [x] 4.1 Add `src/components/custom/hello-world/` (`HelloWorld.ts`, `format.ts`, `index.ts`, `README.md`) and register `hello-world` (`viewer-hello-world`; `greeting` string, default "Hello, world"; panel "Hello", `code`); verify Vitest tests for `format.ts` and the "Custom type options are validated", "Unregistered custom type", and "Default greeting" (default value) scenarios
- [x] 4.2 Verify the Playwright "Custom type in a corner and in a panel", "Greeting from config", "Default greeting" (text), "Follows the map", and "Stops following when removed" scenarios
- [x] 4.3 Write `docs/custom-components.md` (copy, rename, register, options, `configure`, tests) and link it from the README; verify by following it to create `my-component` in a scratch branch, which builds, typechecks, and shows in a panel, and record the result in the change notes (manual check)

## 5. Default config, credentials, and docs (`map-components`, `service-credentials`, design D8)

- [x] 5.1 Add the `search`, `directions`, `layer-list`, and `basemap-gallery` panels to `public/config/viewer.json` in the D8 order; update the shipped-config Vitest test and the sidebar and default-layout Playwright tests that assume the old panel set; verify the Playwright "Default panels with a key", "Default panels without a key", "Default config without a key" (Directions left out), and "Gallery without a key" scenarios
- [x] 5.2 Update the credentials Playwright test to the modified "Requests to other hosts carry no key" scenario (default config plus a search); verify it passes keyed and skips keyless
- [x] 5.3 Update the README (key steps add the Routing privilege; panel list; keyless Search and Directions) and `docs/configuration.md` (five types, options, keyless behavior, free basemap IDs); verify `src/config/docs.test.ts` passes and the README matches `viewer.json`

## 6. Integration check

- [x] 6.1 Run typecheck, unit tests, and the production build; verify all pass
- [x] 6.2 Run the full Playwright suite with a key and without one (with `@live` tests included); verify every test passes or skips for a stated reason, and record the counts in the change notes
- [x] 6.3 Manual check:
  - keyed and keyless default at 1280 and 375 px: the icon bar's overflow, and each panel opening;
  - Directions with a Basemaps-only key: what the user sees when the solve fails;
  - Search and the gallery in a real browser.

  Record the results in the change notes.

## Workflow follow-up

- Archive the change with `/opsx:archive add-panel-components`.
