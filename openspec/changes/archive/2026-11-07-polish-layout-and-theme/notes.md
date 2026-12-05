# Implementation notes

## Task 1.1 spike: corner stacks and sidebar height (2026-11-07)

The spike used the dev server (SDK 5.2.0, Calcite 5.2.1) with a throwaway Playwright script.
It moved the existing `arcgis-home`, `arcgis-locate` and `arcgis-zoom` from the `top-left`
slot into one `div` slotted `bottom-right`, and put a sample title `h1` in a `div` slotted
`top-left`. It compared screenshots of the controls slotted directly, the controls inside the
stack, and a panel open, at 1280×800 and 375×667. The screenshots aren't kept in the repo;
their findings are below.

### What a wrapper loses

`arcgis-map` styles its slotted children through `::slotted(...)` (`chunks/slots.js`). Inside a
wrapper, only the wrapper is slotted. **Inherited custom properties still reach the children**,
for example `--esri-widget-padding` and `--arcgis-internal-panel-width`. **Non-inherited
properties don't:**

| Property | Applies to | Value |
|---|---|---|
| `margin-bottom` between items | every slotted item | `var(--calcite-spacing-sm-plus)` (10 px) |
| `box-shadow` | SDK controls and panels (home, locate, zoom, track, legend, …) | `0 1px 2px` black at 30% (`--arcgis-internal-box-shadow`) |
| `width`, `overflow-y: auto`, `min-width`, `min-height` | panel-like components (legend, layer list, basemap gallery, directions, …) | `var(--arcgis-internal-panel-width)` (300 px) |

Without the shadow, the stacked buttons have no visible edge on a light map
(`spike-wide-stacked.png`).

**Decision for task 1.2:** the stack's CSS adds back what is lost:
- a `gap` of `var(--calcite-spacing-sm-plus)`, which matches the SDK's 10 px spacing;
- the same shadow on its children;
- for the panel-like types the registry offers (`arcgis-legend`, `arcgis-layer-list`,
  `arcgis-basemap-gallery`, `arcgis-directions`): `width:
  var(--arcgis-internal-panel-width, 300px)`, `overflow-y: auto`, and the same minimum size.

The stack itself still receives the slot's own `margin-bottom` and `pointer-events`.

### Alignment

The computed `direction` of a wrapper is `ltr` in every corner, including the right-hand ones.
With `align-items: flex-start`, a 120 px item and a 30 px item line up on their left edges in
both `top-right` and `bottom-right`. **Decision:** `*-left` and `*-start` stacks use
`align-items: flex-start`; `*-right` and `*-end` stacks use `flex-end`. `bottom-end` and
`bottom-right` are separate groups side by side, not one stack, so mixing them shows two
columns. This was already how the SDK behaves.

### Bottom-right stack positions

| Viewport | Home (top) | Locate (top) | Zoom (top–bottom) | Clearance |
|---|---|---|---|---|
| 1280×800 | 623 | 663 | 703–768 | Zoom ends above the attribution |
| 375×667 | 440 | 480 | 520–585 | Zoom ends 32 px above the bottom bar (top 617) |

The gap was 8 px in the spike. Task 1.2 uses 10 px.

### Sidebar height (design D8)

`float-all` already gives full height on wide screens:
- **Collapsed:** the icon bar is 784 px tall at 1280×800, with 8 px margins top and bottom.
- **A panel open:** the bar and the panel (Search, whose content is one input) are both
  784 px, from top 8 to bottom 792.

**Decision:** D8 needs no CSS. Task 3.4 only adds the Playwright scenarios that lock this in,
and the docs note. Should a Calcite upgrade change this, D8's mechanism 1 (the shell-panel
height tokens) is the fix.

## Implementation notes (2026-11-07)

- **Stack CSS (task 1.2).** Built as the spike decided: a `--calcite-spacing-sm-plus` gap,
  the SDK's control shadow on the types it shadows when slotted (home, locate, track, zoom,
  search, legend, layer list, basemap gallery, directions; not the basemap toggle, which the
  SDK doesn't shadow either), and the panel width for panel-like types.
  `createComponents` takes an injectable `cornerStack`, so its unit tests keep a fake map.
- **Selectors scoped to the sidebar's own bar.** The Directions panel contains a
  `calcite-action-bar` of its own. Sidebar-bar styles and tests use
  `calcite-shell-panel.sidebar > calcite-action-bar`, so the theme and the corner radius don't
  leak into Directions.
- **Active icon on a themed bar.** Calcite 5.2 draws an `[active]` action from
  `--calcite-action-background-color` in one of its rules, so setting that token to
  `transparent` for every icon would hide the open state. The theme sets it on
  `calcite-action[active]` to the darker "pressed" color as well. Measured: the open Legend
  icon is `color(srgb 0.09 0.33 0.41)` on a bar of `rgba(31, 111, 139, 0.85)`.
- **Tall panel content.** `arcgis-legend` sizes itself to the panel and scrolls inside, so the
  "Tall panel content" test checks that the last legend entry starts below the panel's bottom
  edge and comes into view after scrolling, rather than comparing the legend's height with
  the panel's.
- **Close label without network (observed).** In the "Map failure notice" test, every
  external request is blocked. The notice's close button then has no "Close" accessible name.
  The likely reason is that the component strings load from Esri's CDN by default:
  map-components' default asset path is `https://js.arcgis.com/5.2.0/map-components/`. The
  Calcite side of this is unverified. The test finds the button as the notice's only button.
  This doesn't come from this change; it only matters offline.
- **Docs.** `components[].type` in the settings table said "`home` or `legend`", which was out
  of date. It now points to the types list. The README status line and its keyless paragraph
  no longer mention a default basemap toggle.

## Task 6.1 integration check (2026-11-07)

- `npm run check` (typecheck and Vitest): 20 files, 330 tests passed.
- Playwright, built with the key from `.env.local`: **132 passed, 7 skipped**. The skipped
  tests are the keyless-only scenarios.
- Playwright, built with `VITE_ARCGIS_API_KEY=` (no key): **128 passed, 11 skipped**. The
  skipped tests are the key-only scenarios.
- **Comparison with the reference screenshot (named manual check).** Screenshots of the viewer
  at 1280×800 (collapsed, and with a panel open) and 375×667 were compared with the reference.
  They aren't kept in the repo. They were taken from the dev server on the free `hybrid`
  basemap, which is closest to the reference imagery. The review follow-ups later changed the
  title spacing, the rounded corners and the search padding, and each of those was checked the
  same way on the dev server.
  - **Matches:**
    - A translucent teal icon bar, full height, with rounded corners and 8 px from the edges.
    - The title box in the same color, beside the bar, with the same radius.
    - An open panel full height, in Calcite's colors.
    - On phones, the title at the top and the themed bar at the bottom.
  - **Differences, all intended:**
    - The basemap toggle under the title in the reference is gone. The Basemaps panel covers it.
    - The reference's single locate button at bottom right is now Home, Locate and Zoom,
      stacked.
    - The reference's icons are Font Awesome and look bolder; the viewer uses Calcite icons.
    - The title uses the Calcite font at 18 px.
- The dev server's key answered 401 for ArcGIS basemap styles during the screenshots, so they
  use `hybrid`. The keyed Playwright suite, run against a production build, passed the
  "API key present" scenario.

## Review follow-ups, tasks 7.1–7.2 (2026-11-07)

- **Basemap fallback when the key is refused (D9).** On the dev server, the key in
  `.env.local` gets 401 from the basemap styles service, which left an empty map. The viewer
  now falls back to `map.fallbackBasemap`. The "Key rejected" test answers every basemap
  styles request with a 401 and checks that OpenStreetMap is shown with one console warning
  and no notice. The "Fallback fails too" scenario was changed to block every external host:
  the free basemaps never report a load failure when only their tiles are blocked (see the
  design's risks).
- **Title top aligned with the bar (D10).** On wide screens the title box's top is within 1 px
  of the icon bar's top.
- **Rerun after these changes:**
  - `npm run check`: 330 tests passed.
  - Playwright with a key: 134 passed, 7 skipped.
  - Playwright without a key: 128 passed, 13 skipped. Every skipped test is a key-only scenario.

## Bug fix found in review: Directions listed the world geocoder twice (2026-11-07)

`configureDirections` set `searchProperties.includeDefaultSourcesDisabled`. That is the Search
*component's* property. Directions' `searchProperties` takes the core Search properties, where
the switch is `includeDefaultSources: false` (confirmed in the SDK 5.2 typings). The setting
was ignored, so Directions kept the portal's default World geocoder (`geocode-api.arcgis.com`,
which needs a key) alongside the keyless `geocode.arcgis.com` source, and the user saw two
"ArcGIS World Geocoding Service" entries. This breaks the existing map-components requirement
that stops are found with the same keyless geocoder as Search. It dates from add-panel-components.

The fix is `directionsSearchProperties()` in `src/components/directions.ts`, typed so the
property name is checked, with a unit test. It also restates Directions' documented defaults,
`popupEnabled: false` and `resultGraphicEnabled: false`, because setting `searchProperties`
replaces them. The Search component was not affected: on that component,
`includeDefaultSourcesDisabled` is the correct property.

## Final test run (2026-11-07)

- `npm run check`: 24 files, 376 tests passed.
- **Playwright without a key:** 143 passed, 16 skipped (key-only scenarios).
- **Playwright with a key:** the first full run had three failures in new tests. All three were
  test timing, not app behavior:
  - **"Suggest and choose a place".** The Places suggestion appeared, but a mouse click on it
    is intercepted by the search input in Playwright, as noted in add-panel-components. It now
    chooses with the arrow keys and Enter.
  - **"Places requests carry the key".** It was too strict: the basemap keeps loading while
    the user types, and basemap style resources (`cdn.arcgis.com/.../resources/`) are allowed
    the key. It now excludes basemap-style requests, and reports hosts only, so a failure
    can't print the key.
  - **The location-marker popup tests.** Under parallel load, the view sometimes hadn't drawn
    the marker when the test clicked it, so no popup opened. Diagnosed with a temporary test:
    when the popup did open, the "Remove" action was always present. The test now waits for
    the zoom to finish, and retries the click (up to 5 times) until the popup opens. 8 of 8
    runs passed under 4 workers.

  A second full run then failed only "Directions uses the same sources". It passed 3 of 3 on
  its own. The test now waits for Directions to be `ready` before typing, and allows 15 s for
  the suggestion requests. 18 of 18 runs passed under 6 workers.
- **Final full runs after those fixes:** Playwright with a key, 151 passed and 8 skipped
  (keyless-only scenarios). Without a key, 143 passed and 16 skipped, from the run just
  before; that run already included every fix except the Directions wait, which only matters
  with a key.
