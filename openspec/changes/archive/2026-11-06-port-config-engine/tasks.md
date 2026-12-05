# Tasks

## 1. App model and error channel (`app-model`, design D7)

- [x] 1.1 Implement `AppModel` with the `view` getters (`extent`, `center`, `zoom`, `scale`), `watch(name, callback)`, `getLayer(id)`, and `getComponent(id)`; verify with Vitest that unknown IDs return `undefined` without throwing, and that `reactiveUtils` tracks a getter over a real `Accessor` (D7 unverified point)
- [x] 1.2 Implement the error channel (`report`, `subscribe`, unsubscribe) with API-key redaction; verify with Vitest that subscribers get `{ source, message }`, that unsubscribe works, and that a message containing the key reaches subscribers as `[redacted]`
- [x] 1.3 Create the model in `src/main.ts` before the map and attach the view once the map exists; verify `npm run check` and the existing Playwright suite still pass

## 2. Top-level config: recognized settings, debug, `?config=`, request (`viewer-config`)

- [x] 2.1 Recognize `debug` and `request` as top-level settings and validate `debug` as a boolean defaulting to `false`; replace the "reserved sections" Vitest and Playwright tests with the "All recognized settings present", "Unknown setting", and "Wrong type" (`debug: "yes"`) scenarios
- [x] 2.2 Implement `?config=<name>` in `loadConfig` (D8): name pattern, no fetch for a rejected value, and the loaded config's URL kept on the result; verify Vitest tests for a valid name, `../secrets`, an absolute URL, and an over-long name, plus Playwright "Named config", "Path or URL rejected", and "Named config missing"
- [x] 2.3 Validate the `request` section (`proxyUrl`, `proxyRules[].urlPrefix`, `proxyRules[].proxyUrl`) and apply it before map creation (D9); verify the Vitest "Invalid proxy URL" scenario and Vitest tests for a relative proxy path and a missing `urlPrefix`
- [x] 2.4 Document `debug`, `request`, and `?config=` in `docs/configuration.md`, and add them to the docs test's settings list; verify the docs test passes

## 3. Layers from config (`map-layers`, design D3–D5)

- [x] 3.1 Implement layer-entry validation: `id` pattern and uniqueness, `type`, exactly one of `url`/`portalItem.id`, https URLs (relative allowed for `geojson`), `visible`, `opacity`, `popupEnabled`, hook names, and unknown entry keys warning; verify the Vitest "Duplicate ID", "Unknown type", "Source missing or doubled", "Insecure URL", "Relative GeoJSON URL", "Out-of-range opacity", and "Unknown hook name" scenarios
- [x] 3.2 Implement the layer factory with lazily imported classes, the config `id` as the layer id, relative GeoJSON URLs resolved against the config URL, `options` pass-through, and popup settings; verify the Vitest "Every type is created from its source" and "Definition expression applied" scenarios
- [x] 3.3 Add layers in reverse so the first entry draws on top; add GeoJSON fixtures under `e2e/fixtures/`; verify the Playwright "GeoJSON layer from config is shown" and "Two overlapping layers" scenarios
- [x] 3.4 Implement the hook registry (`src/extensions/hooks.ts`, shipped empty), `preLoad` before add, `onLoad` after load, and thrown hooks reported on the error channel; verify the Vitest "Hooks run in order" and "Hook throws" scenarios with an injected registry
- [x] 3.5 Implement settling (all `load()` calls or 15 s), failures and timeouts reported on the error channel, and the closable `layer-errors` warning notice listing failed IDs; verify the Vitest "Layer failure reported" scenario and the Playwright "Layer service returns 404" and "Layer never responds" scenarios
- [x] 3.6 Confirm the default popup opens for `geojson` layers (D3 unverified point, adding a component setting if needed); verify the Playwright "Default popup" and "Popup turned off" scenarios
- [x] 3.7 Document the `layers` section (each type, sources, `options` pass-through and its no-validation caveat, draw order, popups, hooks) in `docs/configuration.md`, and write `docs/extensions.md` on adding a hook; add the new settings to the docs test; verify the docs test passes and the hook example in `docs/extensions.md` type-checks when pasted into `src/extensions/hooks.ts`

## 4. Components from config (`map-components`, design D6)

- [x] 4.1 Implement the component registry with `home` (`arcgis-home`; options `label`, `icon`) and component-entry validation (`id`, `type`, `placement`, option kinds, layer references against configured layer IDs); verify the Vitest "Unknown component type", "Duplicate component ID", "Invalid placement", and "Unknown layer reference" scenarios
- [x] 4.2 Implement component creation after layers settle: corner slots in config order with `data-component-id`, `none` appended hidden, `panel` skipped with one warning, supported options applied, unsupported options warned and dropped, and layer references resolved; verify the Vitest "Unsupported option" and "Reference resolved" scenarios with a test component type
- [x] 4.3 Register created components in the app model and add a `home` component at `top-left` to `public/config/viewer.json`; verify the Playwright "Home component returns to the initial view", "Corner placement", "Order within a corner", "Panel component before the sidebar exists", "Headless component", and "Supported option" scenarios (falling back to `icon` if `label` doesn't set the accessible name, per D6), plus "Slow layer" from `map-layers`
- [x] 4.4 Re-run the existing map-display Playwright scenarios with the Home button now in `top-left` (keyboard zoom-out, layout, resize); verify they pass unchanged or adjust only the Tab-count bound
- [x] 4.5 Document the `components` section (types and their options, placements, `panel` and `none` behaviour, layer references) in `docs/configuration.md`, and add the settings to the docs test; verify the docs test passes

## 5. Debug mode and proxy in the running app (`app-model`, `viewer-config`)

- [x] 5.1 With `debug: true`, assign `window.app` and log error-channel reports to the console; verify the Playwright "Debug on", "Debug off", "Values follow the map", "Change notification", and "Layer lookup" scenarios
- [x] 5.2 Verify the Playwright "Debug output carries no key" scenario (skips cleanly without a key) and the existing credential scenarios with a layer and the Home component configured
- [x] 5.3 Verify the Playwright "Proxy rule applied" scenario; if GeoJSON requests don't honour proxy rules (D9 unverified point), use a `feature` layer with stubbed service JSON

## 6. Integration check

- [x] 6.1 Run `npm run check`, `npm run build`, and `npm run test:e2e` with and without `.env.local`; verify all pass, with key tests skipped in the keyless run
- [x] 6.2 Run the "Live services" manual check: one layer of each type against public Esri sample services, plus a portal item layer; record each URL and result in the change notes
- [x] 6.3 Manually check the built app at phone and desktop widths with a layer, the Home component, and a failing layer configured; record the result in the change notes
- [x] 6.4 Verify no `@arcgis/core/widgets` import and no `view.ui` call exist (`git grep` returns nothing)

## Workflow follow-up

- Archive the change after review. This creates the `map-layers`, `map-components`, and `app-model` main specs and updates `viewer-config`.
- Propose `add-sidebar-shell` next.
