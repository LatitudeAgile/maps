# Proposal

## Why

The map needs a full set of controls: zoom, Home and Locate on the left, plus a basemap
toggle on the right. The viewer has zoom and Home but not Locate or the toggle. This change
completes that set, the last map controls before Search and Directions (add-location-services-auth).

## What Changes

- **`locate` component type.** A button that finds the device's location with the
  browser's geolocation, shows it on the map, and zooms to it.
  - Options: `scale` (the scale to zoom to), `icon`, and `popupDisabled`.
  - Works in any placement, like `home`.
- **`track` component type .** The SDK puts continuous tracking in its own
  component. `track` is a toggle button that keeps the map centered on the device as it moves.
  - Options: `scale`, `icon`, and `rotationDisabled`.
  - It isn't in the default config.
- **Location errors are shown.** When location access is denied, times out, or isn't
  available, a closable warning notice explains why. This applies to `locate` and `track`.
- **`basemap-toggle` component type.** A button that switches between the map's basemap
  and a second one.
  - Options: `nextBasemap` and `showTitle`. `nextBasemap` defaults to `hybrid`.
  - A legacy ID in `nextBasemap` gets the same warning as one in `map.basemap`.
  - Without an API key, a toggle whose `nextBasemap` is a basemap styles style is left out,
    with a console warning. Otherwise the SDK would ask the user to sign in at startup.
- **A built-in `hybrid` basemap that needs no key (modifies map-display).** Imagery with roads
  and place names from Esri's public tile services (`services.arcgisonline.com`). It works as
  `map.basemap`, `map.fallbackBasemap`, or `nextBasemap`, and is no longer a legacy ID. The
  default toggle switches OpenStreetMap and hybrid without a key, and ArcGIS Streets and hybrid
  with one. The legacy `satellite` ID and the other free basemaps (light and dark gray) come
  with the basemap gallery.
- **Default config layout.** It adds `locate` under Home at top left
  (after the zoom buttons) and `basemap-toggle` at top right.
- **Running without a key is a supported configuration (modifies map-display).** The
  "Fallback basemap in use" notice is removed. Without a key the viewer still falls back to
  `map.fallbackBasemap`, silently, and still sends no request to the basemap styles service.
  The sidebar's notice-placement test uses the layer-error notice instead (modifies sidebar).
- **Docs.** `docs/configuration.md` documents the three types, their options, and that
  geolocation needs HTTPS.

## Capabilities

### New Capabilities

None. The new types belong to `map-components`.

### Modified Capabilities

- `map-components`:
  - The registered-types requirement lists five types.
  - New requirements cover Locate, Track, location errors, and Basemap toggle.
- `map-display`:
  - The fallback rule shows no notice, and its no-request guarantee covers the whole app.
  - A new requirement defines the built-in `hybrid` basemap.
- `sidebar`:
  - The notice-placement scenario uses the layer-error notice, since the fallback notice is
    gone.

## Impact

- **Code:**
  - `src/components/registry.ts`: three types, a `basemap` option kind, and option defaults.
  - `src/config/components.ts`: checks the `basemap` kind and applies option defaults.
  - `src/components/createComponents.ts`: location error events.
  - `src/map/freeBasemaps.ts` (new): the `hybrid` basemap; `createMap` and the component stage
    resolve basemap IDs through it.
  - `src/ui/notices.ts`: the location notice; the fallback notice is removed.
  - `src/main.ts`: no fallback notice; a keyless toggle with a style next basemap is left out.
  - `public/config/viewer.json`.
- **Tests:**
  - Vitest for validation and defaults.
  - Playwright with fake geolocation for Locate and Track. The toggle test runs with and
    without a key.
  - Updates to the shipped-config, keyless-basemap, credentials, sidebar-notice and
    corner-order tests.
- **Docs:** `docs/configuration.md` and the README (component list, no-key behavior).
- **Dependencies:** none new. `arcgis-locate`, `arcgis-track` and `arcgis-basemap-toggle` ship
  in `@arcgis/map-components` 5.2.
- **Deployment:** Locate and Track need a secure context (HTTPS, or `localhost` in development).
