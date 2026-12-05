# Tasks

## 1. Housekeeping

- [x] 1.1 Add `.gitattributes` (`* text=auto eol=lf`) and run `git add --renormalize .`; verify `git add -A` no longer prints LF/CRLF warnings
- [x] 1.2 Remove `@arcgis/charts-components`; verify `npm ls @arcgis/charts-components` reports it absent and `npm run build` succeeds
- [x] 1.3 Add `.env.example` with `VITE_ARCGIS_API_KEY=` empty; verify `git check-ignore .env.local` reports ignored and `.env.example` is tracked
- [x] 1.4 Set `build.chunkSizeWarningLimit` in `vite.config.ts` so expected SDK chunks don't warn; verify `npm run build` prints no chunk-size warning

## 2. Test harnesses

- [x] 2.1 Add Vitest with `test` and `check` (tsc + Vitest) scripts and one placeholder test; verify `npm test` passes
- [x] 2.2 Add `@playwright/test`, install Chromium only, and create `playwright.config.ts` that builds, serves `vite preview`, and loads `.env.local` via Vite `loadEnv`; add a `test:e2e` script; verify a smoke test that opens the page passes
- [x] 2.3 Add a shared Playwright helper `hasApiKey()` and a fixture that collects console messages and network requests; verify a test using `test.skip(!hasApiKey())` reports as skipped without a key

## 3. Config loading and validation (`viewer-config`)

- [x] 3.1 Define the config types and defaults (`app.title`, `portal.url`, `map.fallbackBasemap`); verify the "Minimal config" scenario with a Vitest test
- [x] 3.2 Implement `validateConfig` returning `{ config, errors, warnings }` with path-based messages; verify Vitest tests for out-of-range coordinate, wrong type, multiple problems, credential keys at any depth (value not echoed), reserved `layers`/`widgets`, unknown top-level key, and legacy basemap ID warning
- [x] 3.3 Implement `loadConfig` (fetch `config/viewer.json` relative to `import.meta.env.BASE_URL`, report HTTP status and JSON parse failures with the URL); verify Vitest tests with a mocked `fetch` for 404 and malformed JSON
- [x] 3.4 Add the default `public/config/viewer.json` from design.md; verify it passes `validateConfig` in a Vitest test
- [x] 3.5 Document every config setting, its type, default, and validation rule in `docs/configuration.md`; verify each setting in the validator appears in the doc

## 4. Credentials and basemap choice (`service-credentials`, `map-display`)

- [x] 4.1 Implement API-key reading from `VITE_ARCGIS_API_KEY` (blank or whitespace means none); verify the "Key provided" and "Blank key" scenarios with Vitest
- [x] 4.2 Implement `chooseBasemap(config, hasKey)` per design D4; verify Vitest tests for no key + `arcgis/streets`, key present, and `osm` configured
- [x] 4.3 Apply a present key only to `esriConfig.apiKeys.basemapStyles` and never set `esriConfig.apiKey`; verify with a Vitest test against the config module that `apiKey` stays unset
- [x] 4.4 Add API-key setup steps to the README (create a Location Platform key with the basemap styles privilege, restrict referrers, put it in `.env.local`), plus the OSM fallback caveat; verify the steps run as written

## 5. Map startup and display (`map-display`, `viewer-config`, `service-credentials`)

- [x] 5.1 Rewrite `index.html` to a `calcite-shell` with a notice region and no template content; rewrite `src/main.ts` to run load → validate → credentials → create map; verify that Playwright shows the config error and no `arcgis-map` element for an invalid config (route interception), for a 404, and for malformed JSON
- [x] 5.2 Create `arcgis-map` with `arcgis-zoom slot="top-left"` from config and set `document.title`; verify Playwright scenarios for the default view (center and zoom tolerance), custom title, zoom in, and keyboard zoom out
- [x] 5.3 Make the map fill the viewport; verify the Playwright scenario at 1280×800 and 375×667 with no document scroll
- [x] 5.4 Show the closable fallback notice when `chooseBasemap` falls back; verify the Playwright "No API key" scenario, including zero requests to the basemap styles service
- [x] 5.5 Implement failure detection per design D6; verify the Playwright "Basemap service unreachable" scenario with request blocking
- [x] 5.6 Confirm the basemap styles request host from a keyed run, then verify the Playwright "Requests to other hosts carry no key", "API key present", and "Key not echoed" scenarios (these skip without a key)
- [x] 5.7 Verify the resize scenario in Playwright (1280 → 800 px, center within 0.01° after `stationary`)
- [x] 5.8 Verify the "edit deployed config without rebuilding" scenario: Playwright changes `map.zoom` through the served config and reloads

## 6. Integration check

- [x] 6.1 Run `npm run check`, `npm run build`, and `npm run test:e2e` from a clean clone with and without `.env.local`; verify all pass, with key tests skipped in the keyless run
- [x] 6.2 Manually check the built app in a browser at phone and desktop widths, with and without a key; record the result in the change notes
- [x] 6.3 Verify no `@arcgis/core/widgets` import and no `view.ui` call exist (`git grep` returns nothing)

## 7. Initial view by scale (design D10)

- [x] 7.1 Add `map.scale` to the config types and `validateConfig` (exactly one of zoom/scale; scale > 0); verify Vitest tests for scale only, both, neither, and invalid scale
- [x] 7.2 Switch `public/config/viewer.json` to `"scale": 18489298`, set `scale` or `zoom` on `arcgis-map`, and document `map.scale` in `docs/configuration.md`; verify the shipped-config and docs tests
- [x] 7.3 Update the Playwright default-view (scale tolerance, both basemaps), zoom-in (N → N + 1), and deployed-config (edit `map.scale`) scenarios; verify keyless and keyed runs pass
- [x] 7.4 Re-check the keyed app at desktop width shows the continental US like the fallback; record it in the change notes

## Workflow follow-up

- Archive the change after review. This creates the `viewer-config`, `map-display`, and `service-credentials` main specs.
- Propose `port-config-engine` next.
