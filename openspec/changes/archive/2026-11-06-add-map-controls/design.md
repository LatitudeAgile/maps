# Design

## Context

- **Component stage:** `src/components/createComponents.ts` creates components from the
  registry (`src/components/registry.ts`). Corner components are appended to `arcgis-map` with
  a `slot`, in config order. `createMap` appends `arcgis-zoom` to `top-left` first, so config
  components stack below it.
- **Option validation:** `src/config/components.ts` checks each option by its kind (`string`,
  `number`, `boolean`, `layer`, `layer[]`, `layer-info[]`). Its `checkOption` adds errors only;
  it has no warnings path, and the registry has no option defaults.
- **Basemap failure handling:** `src/map/createMap.ts` watches `map.basemap.loadStatus` and
  calls `onFailure` once. `main.ts` turns that into the non-closable `#map-error` notice. A
  failure at any time, startup or later, ends there.
- **Keyless rule:** `chooseBasemap` keeps the starting basemap off the basemap styles service
  without a key. `e2e/basemap.spec.ts` asserts that no request at all goes to that service in a
  keyless run. The default config is served to every test by the `offlineSampleLayer` fixture
  (`defaultConfig()`).
- **SDK 5.2 typings (confirmed in `node_modules/@arcgis/map-components`):**
  - `arcgis-locate` has `scale`, `icon`, `popupDisabled`, `goToLocationDisabled`, a
    `graphic`, the methods `locate()` and `cancelLocate()`, and the events `arcgisSuccess` and
    `arcgisError` (`{ error: GeolocationPositionError }`).
  - `arcgis-track` has `scale`, `icon`, `rotationDisabled`, a read-only `tracking`, the
    methods `start()` and `stop()`, and the events `arcgisComplete` and `arcgisError`.
  - `arcgis-basemap-toggle` has `nextBasemap` (a string or basemap properties), `showTitle`,
    a read-only `activeBasemap`, and `toggle()`.
  - All three have `referenceElement`.
- **Probe (task 3.1, before this design was revised):** the toggle loads its `nextBasemap`
  at startup, for its thumbnail. Without a key, a basemap styles style answers that load with
  401, and the SDK's IdentityManager opens a modal "Sign in" dialog over the map. A press sets
  `map.basemap` to the next basemap and swaps `nextBasemap` with the one that was active.
- **Free tile services:** Esri's original public tile services on `services.arcgisonline.com`
  need no key. This design builds keyless basemaps from them as `WebTileLayer`s.
- **Docs (MCP):** the Locate sample and the "Display your location" tutorial slot
  `arcgis-locate` in `top-left` under `arcgis-zoom`. They say only one geolocation component
  should be used at a time.

## Goals / Non-Goals

**Goals:**
- Registering a new map-control type stays a registry entry plus option kinds. No type gets
  special handling in the component stage beyond a declared capability, such as "reports
  location errors".
- The viewer works fully without an API key: the default config needs none and shows no
  notice about it.
- Free basemaps are defined once, so a later basemap gallery can offer the same set.

**Non-Goals:**
- `track` in the default config, a compass, a basemap gallery, or an Expand wrapper.
- Configuring `geolocationOptions`, custom location graphics, or `goToOverride`.
- Changing `nextBasemap` to accept full basemap objects. It is a string ID only.
- The `satellite`, `light`, and `dark` free basemaps. They come with the basemap gallery (D4
  records their services).
- Undoing a basemap switch that fails. Planned earlier for the keyless case, which no longer
  exists; see Risks.

## Decisions

### D1. Two new option kinds and per-type option defaults
- **`scale` kind:** a finite number greater than 0, with the error "Expected a number greater
  than 0.". This matches `map.scale`'s message. `locate` and `track` use it for `scale`.
- **`basemap` kind:** a non-empty string. A legacy ID gets the same warning text as
  `map.basemap`, from `LEGACY_BASEMAP_IDS`. To support that, `checkOption` gets a
  `warnings` argument.
- **Option defaults:** `ComponentTypeSchema` gets an optional `defaults` record. Validation
  fills a missing option from it, so the validated config is complete. That lets the Vitest
  scenario "Default next basemap" check the config, and the component stage stays dumb.
  `basemap-toggle` declares `defaults: { nextBasemap: "hybrid" }`.
- **Alternative rejected: defaults in the component stage.** Leaving the default to the
  component stage would hide it from validation and from `window.app` inspection.
- **Alternative rejected: making `nextBasemap` required.** A config could always set
  it, but a sensible default is friendlier.

### D2. Registry entries

| Type | Tag | Options (kind) | Panel default |
|---|---|---|---|
| `locate` | `arcgis-locate` | `scale` (scale), `icon` (string), `popupDisabled` (boolean) | "Locate", `gps-off` |
| `track` | `arcgis-track` | `scale` (scale), `icon` (string), `rotationDisabled` (boolean) | "Track", `compass-north-circle` |
| `basemap-toggle` | `arcgis-basemap-toggle` | `nextBasemap` (basemap), `showTitle` (boolean) | "Basemap", `layer-basemap` |

- **Panel icons:** each panel default uses the SDK component's own default icon, so the icon
  is known to exist in Calcite.
- **Unrestricted placement:** any placement is allowed, as for `home`. A button in a sidebar
  panel is unusual but harmless.

### D3. Location errors go through a declared capability
- **Declaring the capability:** registry entries can set `reportsLocationErrors: true`.
- **Listening:** for those types, `createComponents` adds an `arcgisError` listener. The
  listener reports to the app model's error channel with source `component:<id>`, then calls a
  new `onLocationError(code)` option.
- **Showing the notice:** `main.ts` wires `onLocationError` to `showLocationError(code)` in
  `notices.ts`. That shows a closable warning with id `location-error`. `showNotice` already
  replaces a notice with the same id, which covers "Repeated failure".
- **Messages by `GeolocationPositionError.code`:**
  - **1, access denied:** "Location access was denied. Allow location access for this site in
    your browser's settings, then try again."
  - **2, position unavailable:** "Your device couldn't determine its location."
  - **3, timeout:** "Finding your location took too long. Try again."
  - **Any other code:** treated as code 2.
- **Why a callback:** passing a callback keeps `createComponents` free of notice code and
  testable in Vitest with fake elements.
- **Unverified:** whether `arcgis-locate` emits `arcgisError` when permission is denied.
  Task 2.1 probes it. If it doesn't, listen to the `state` property change for `"error"` (or the
  `error` property on `arcgis-track`) instead. That changes only the listener.

### D4. Free basemaps are resolved from one module
- **`src/map/freeBasemaps.ts`:** `FREE_BASEMAP_IDS` and `freeBasemap(id)`, which returns a new
  `Basemap` for a known ID or `undefined`. A new instance each time, because a `Basemap` can be
  on only one map or toggle at a time.
- **`hybrid`:** title "Satellite + roads", id `hybrid`.
  - Base layer: `WebTileLayer` `…/World_Imagery/MapServer/tile/{level}/{row}/{col}`, copyright
    "Esri, Maxar, Earthstar Geographics, and the GIS User Community".
  - Reference layers: `…/Reference/World_Transportation/…` and
    `…/Reference/World_Boundaries_and_Places/…`, copyright "Esri".
  - Thumbnail: `…/World_Imagery/MapServer/tile/4/6/3`.
  - `…` is `https://services.arcgisonline.com/ArcGIS/rest/services`.
- **`WebTileLayer`, not `TileLayer`:** a URL template needs no service metadata request, so
  the basemap loads without a round trip.
- **Resolving IDs:** `resolveBasemap(id)` returns `freeBasemap(id) ?? id`.
  - `createMap` uses it for the starting basemap.
  - `createComponents`' `resolveOption` uses it for the `basemap` option kind.
  - `osm` stays the SDK's own ID. The keyless suite already shows it makes no basemap styles
    requests.
- **Legacy IDs:** `hybrid` is removed from `LEGACY_BASEMAP_IDS`. In 3.x it named these same
  services. `satellite` stays legacy until the gallery adds the free `satellite`.
- **For the gallery, not built now:**
  - `satellite`: `World_Imagery` only.
  - `light`: `Canvas/World_Light_Gray_Base` with `Canvas/World_Light_Gray_Reference`.
  - `dark`: `Canvas/World_Dark_Gray_Base` with `Canvas/World_Dark_Gray_Reference`.
  - Canvas copyright: "Esri, HERE, Garmin, © OpenStreetMap contributors, and the GIS user
    community". Thumbnails use the base service's `tile/4/6/3`.

### D5. No key: silent fallback, and no toggle that needs a key
- **Fallback notice removed:** `showFallbackNotice` and `#fallback-notice` go. `main.ts` still
  calls `chooseBasemap`; when it falls back, one `console.info` line says which basemap was
  replaced and why, so a deployer can find out.
- **Toggle guard:** without a key, `main.ts` drops `basemap-toggle` entries whose `nextBasemap`
  is a basemap styles style (`isBasemapStyleId`) before `createComponents`, and writes one
  `console.warn` naming the entry and the basemap. Dropping it before it is created is the only
  way to stop the startup thumbnail load that opens the sign-in dialog.
- **Why in `main.ts`:** the key is known only at runtime, so validation can't do it, and
  `createComponents` stays free of credential logic.
- **The keyless request test:** "No API key" uses the shipped default config, toggle included,
  and keeps asserting zero `BASEMAP_STYLES_HOSTS` requests. It also asserts no
  `.esri-identity-modal` and no notice.
- **Sidebar test:** "Notice beside an open panel" blocks one layer to show the layer-error
  notice, so it runs with or without a key.

### D6. Fake geolocation in Playwright
- **Success paths:** `context.grantPermissions(["geolocation"])` plus
  `context.setGeolocation({ longitude, latitude })`. Calling `setGeolocation` again moves the
  position for "Position changes while tracking". **Unverified** in headless Chromium:
  Playwright documents that watchers receive the update. Task 2.3 confirms it.
- **Fallback if the update doesn't reach `watchPosition`:** an init-script stub whose watchers
  the test can push positions to.
- **Error paths:** a `page.addInitScript` stub replaces `navigator.geolocation.getCurrentPosition`
  and `watchPosition` with versions that call the error callback with a given code. A
  permission denial that depends on how headless Chromium treats an ungranted prompt is not
  deterministic, so the stub replaces it.
- **Where the helpers live:** `fakePosition(page, lon, lat)` and `failGeolocation(page, code)`
  go in `e2e/helpers.ts`.

### D7. Default config and layout
- **`public/config/viewer.json`:**
  - `{ "id": "locate", "type": "locate", "placement": "top-left" }` after `home`;
  - `{ "id": "basemap-toggle", "type": "basemap-toggle", "placement": "top-right", "options": { "nextBasemap": "hybrid" } }`.
    `nextBasemap` is written out even though it is the default, so the shipped file shows the
    setting to deployers.
- **Resulting order:** top-left reads zoom, then Home, then Locate, and the basemap toggle
  sits at top right.
- **Insets:** no change. The sidebar is on the start side, and narrow layouts inset only the
  bottom corners.

## Risks / Trade-offs

- **[Esri's public tile services are legacy]** They are free and keyless today, but Esri
  could retire them. Mitigation: they are defined in one module (D4), and any basemap styles ID
  still works with a key.
- **[A failed switch with a key]** If the toggle's next basemap is a basemap styles style and
  that service is down, a press puts a failed basemap on the map and the non-closable map
  error appears. The default toggle uses `hybrid`, so this needs a custom config and an outage.
  Undoing the switch is left for later.
- **[Tile errors on a free basemap aren't reported]** `WebTileLayer` loads without a request,
  so blocked tiles leave the map blank without an error, as with `osm` today.
- **[Geolocation needs a secure context]** Over plain HTTP, browsers reject the request,
  usually as a permission error. Mitigation: the docs state the HTTPS requirement, and the
  denied-access message tells the user what to do.
- **[Only one geolocation component should be active]** (SDK docs) Mitigation: `track` isn't
  in the default config. The docs repeat the SDK advice not to place `locate` and `track`
  together.

## Migration Plan

- **Additive:** existing configs keep working, since the new types are opt-in.
- **Default config:** gains two components. Deployments that copied the old default are
  unaffected.
- **No-key deployments:** the "Fallback basemap in use" notice no longer appears.
- **`hybrid` in configs:** it used to warn and mean the key-requiring ArcGIS imagery hybrid. It
  now means the free hybrid, with no warning.
- **Rollback:** revert the commit.
