# Implementation notes

## Design points settled during implementation

- **D3: location errors (confirmed).** `arcgis-locate` and `arcgis-track` both emit
  `arcgisError` with `detail.error.code` (1 = denied) and move to state `"error"`. The
  `state` fallback wasn't needed.
- **D6: fake geolocation (confirmed).** A repeated `context.setGeolocation` reaches
  `watchPosition`, so Track follows the new position. The init-script stub is used only for
  the error paths.
- **Locate scale snaps outward.** The map snaps a goTo scale to the basemap's zoom levels,
  rounding out: `scale: 10000` settles at about 1:18,056 on ArcGIS and OpenStreetMap basemaps.
  The "Locate" scenario uses 1:18,000 (within 1%), and `docs/configuration.md` notes the
  snapping.
- **Keyless toggle opened a sign-in dialog (design revised).** The first plan showed the toggle
  without a key and let a press fail. A probe showed the toggle loads its next basemap at
  startup for its thumbnail; without a key, `arcgis/imagery/standard` answered
  `/styles/v2/webmaps/arcgis/imagery/standard` with 401, and the SDK's IdentityManager opened
  a modal "Sign in" dialog over the map. With the user, the plan was revised (`/opsx:update`):
  - a built-in `hybrid` basemap from Esri's public tile services, needing no key, is the
    toggle's default next basemap (D4);
  - the "Fallback basemap in use" notice is removed, since running without a key is supported;
  - without a key, a toggle whose next basemap is a basemap styles style is left out with a
    console warning (D5);
  - the planned switch-failure undo and its notice were dropped.
- **`hybrid` as `WebTileLayer`s.** The layers use URL templates, so the basemap loads with no
  metadata request; tiles are the only requests, all to `services.arcgisonline.com`. A new
  `Basemap` is built per use, because the map and the toggle can't share one instance.
- **Toggle swap (confirmed).** A press sets `map.basemap` to the next basemap and swaps
  `nextBasemap` with the one that was active, so "Toggle and back" returns to the starting
  basemap in both suites.

## Test runs (2026-11-06)

- Typecheck (`tsc`), 249 Vitest tests, and the production build pass. The project has no lint
  script.
- **Playwright, with a key:** 87 passed, 2 skipped. The two skips need a keyless build: "No API
  key" and "Next basemap needs a key".
- **Playwright, without a key** (`VITE_ARCGIS_API_KEY=" "`): 82 passed, 7 skipped. The skips
  need a key: five credentials tests, the harness key check, and "Default scale is the same on
  arcgis/streets".

## Manual check (task 5.3)

Screenshots from the production build in headless Chromium:

- **Keyless default, 1280×800:** OpenStreetMap, no notice, no sign-in dialog. The toggle at
  top right shows the imagery thumbnail. Pressing it shows the hybrid basemap with roads and
  place names, and the thumbnail changes to OpenStreetMap.
- **Keyed default:**
  - At 1280×800: ArcGIS Streets, then hybrid after a press. The toggle thumbnail changes to
    Streets.
  - At 800×900 with the Legend open: zoom, Home and Locate are in one column right of the
    panel, and the toggle is at top right.
  - At 375×740 with the Legend open: the controls are at top left, the toggle at top right,
    the panel above the bottom bar, and the attribution above the panel.
- **Locate in a real browser on `localhost`:** the user confirmed it works as expected.
- **Dev server (`npm run dev`, keyed), driven with Playwright Chromium:**
  - It opens on ArcGIS Streets at 1:18,489,298 with no notice and no sign-in dialog.
  - Zoom, Home and Locate sit at x 74, one under the other. The toggle is at top right.
  - The toggle switches to hybrid and back to Streets, keeping the view.
  - Locate, with the location set to -105, 40, centers there at the SDK's default scale
    (about 1:4,514) and draws the location dot. The sample `usa` layer tints the map at that
    scale.
  - The only console warning from the app is Calcite's deprecation of `action-bar`
    `expandDisabled`, which comes from the sidebar (add-sidebar-shell), not this change. The
    aborted requests were vector tiles cancelled by the Locate zoom.
- **Dev server without a key (`VITE_ARCGIS_API_KEY=" " npm run dev`), driven the same way:**
  - It opens on OpenStreetMap with no notice and no sign-in dialog. The console has the one
    `[viewer] No API key is configured…` info line.
  - The toggle switches to hybrid (imagery, roads, place names, with the sample layer on top)
    and back to OpenStreetMap. Locate centers on -105, 40 at about 1:4,520 and draws the dot.
  - Requests by host:
    - `tile.openstreetmap.org` (a, b, c)
    - `services.arcgisonline.com`
    - `js.arcgis.com`
    - the sample layer's `sampleserver6.arcgisonline.com`
    - none to `basemapstyles-api`, `basemaps-api`, or `ibasemaps-api`.
  - The aborted `services.arcgisonline.com` requests were imagery tiles cancelled by
    switching back to OpenStreetMap.
