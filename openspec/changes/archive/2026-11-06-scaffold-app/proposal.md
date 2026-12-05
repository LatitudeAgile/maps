# Proposal

## Why

The repository currently contains Esri's unmodified Vite template: a hard-coded demo web map, a
chart, and sample graphics. None of that is this viewer. Before the config engine, sidebar, and
widgets can be built, the app needs its own foundation:

- a config file that drives the map;
- a credential path for basemaps;
- a test harness that every later change can extend.

## What Changes

- Replace the template demo content (web map item, chart, sample graphic, Search/Legend/Expand
  markup) with a full-window map whose basemap, center, and zoom or scale come from a runtime
  JSON config file. Zoom levels depend on the basemap's tiling scheme,
  so the view can also be set by map scale; the default config uses scale so it opens at
  the same view on every basemap.
- Add a zoom control. Rely on the map component's
  built-in resize handling.
- Introduce the config file format for the `app`, `map`, `portal`, and `services` sections and
  validate it at startup. Show a readable error instead of a broken map when the config is
  missing or invalid. The `layers` and `widgets` sections are reserved for
  `port-config-engine`.
- Read an optional ArcGIS API key at build time and apply it only to the basemap styles service.
  Without a key, fall back to a basemap that needs no credential so the demo still runs.
- Add Vitest (unit) and Playwright (browser) test harnesses, a `.env.example`, and
  line-ending normalization.
- Remove the unused `@arcgis/charts-components` dependency.

## Capabilities

### New Capabilities

- `viewer-config`: how the viewer finds, validates, and reports problems with its runtime
  configuration.
- `map-display`: the main map: initial view from config, basemap selection and fallback, zoom
  control, and resize behavior.
- `service-credentials`: how the viewer obtains ArcGIS credentials and which requests they are
  applied to.

### Modified Capabilities

None. There are no existing specs.

## Impact

- **Code:** `index.html` and `src/main.ts` are rewritten. New `src/config/` module. New
  `public/config/viewer.json` default config. `src/auth/configureOAuth.ts` is kept unused for
  `add-location-services-auth`.
- **Dependencies:** adds `vitest` and `@playwright/test` (dev); removes
  `@arcgis/charts-components`.
- **Developer setup:** basemap styles need `VITE_ARCGIS_API_KEY` in `.env.local` (gitignored).
  Without it, the app runs on the fallback basemap.
- **Later changes:** `port-config-engine` extends `viewer-config` with layers, widgets, debug,
  and proxy. `add-location-services-auth` extends `service-credentials` with Search,
  Directions, and OAuth sign-in.
