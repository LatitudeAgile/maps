# Implementation notes

## Design points settled during implementation

- **D7: getter tracking (confirmed).** `reactiveUtils.watch(() => app.scale)` tracks through
  a plain getter over an Accessor (Vitest, against a real `Viewpoint`). No Accessor subclass
  was needed.
- **D3: popups (resolved differently than the design expected).**
  - Without extra setup, `arcgis-map` uses the Popup *widget*, deprecated since 5.2. The
    viewer sets `popupComponentEnabled` (beta in 5.x, the default at 6.0) and imports
    `arcgis-popup`. With per-component imports, the map creates an `<arcgis-popup>` that never
    upgrades unless the component is imported.
  - With the Popup component, the layer's `defaultPopupTemplateEnabled` is ignored on click
    (zero features fetched). So after each `feature`, `geojson`, or `imagery` layer loads, the
    viewer sets `popupTemplate = createPopupTemplate()`, unless popups are off or a template
    already exists. The behaviour matches the spec; only the mechanism differs from D3's text.
- **D5: settle clock.** The layer stage starts at `componentOnReady()`, once the map object
  exists, rather than at `viewOnReady()`. This measures the 15 s limit from close to page
  load, so "components within 20 s of page load" holds even when the view is slow to start.
  Layers also load alongside the view instead of after it.
- **D6: `arcgis-home` `label` (resolved: no effect).** In 5.2 the button's accessible name stays
  "Home" and `label` is unused. `home` now supports only `icon`. The map-components
  "Supported option" scenario and D6 were updated to match, as D6 and task 4.3 planned.
- **D6: headless components (confirmed).** A hidden, slot-less `arcgis-home` is created, attached,
  and found through the app model (Playwright "Headless component").
- **D9: proxy rules for GeoJSON (confirmed).** The worker-fetched GeoJSON request goes to
  `<proxyUrl>?<original URL>`, never directly to the service (Playwright "Proxy rule applied"),
  so the `feature` fallback wasn't needed.
- **Credential separation with layers.** In a keyed run, a GeoJSON layer on an external https
  host (`data.example.com`) received no key. The basemap key stays on basemap style requests.
- **`options` pass-through.** Confirmed in Node: the SDK accepts unknown constructor
  properties silently (for example `definitionExpression` on a `MapImageLayer`). This is the
  risk the design lists.

## Test infrastructure

- **`@timing` project.** Wall-clock scenarios such as "Layer never responds" run in a second
  Playwright project that depends on the main one, so they run after it with no competing
  workers. Alone, the report arrives at about 16 s. With four workers competing for software
  WebGL it took 20–21 s.
- **`vite preview` answers missing files with `index.html`** (HTTP 200), not 404. Tests that
  need a real 404 serve one by route interception. `docs/configuration.md` explains the
  "not valid JSON … `<!doctype`" symptom on hosts that do the same.
- **GeoJSON fixtures** are served with `page.context().route`, which also catches the
  layer's worker requests.
- **`ImageryLayer` in Vitest** needs `globalThis.self` defined. Its module reads `self` on
  import.

## Live services check (task 6.2, 2026-11-06, keyed build, Chromium)

One layer of each type, plus a portal item, in one config (`debug: true`, opacity 0.7):

| Type | Source | Result |
|---|---|---|
| `feature` | `https://services3.arcgis.com/GVgbJbqm8hXASVYi/arcgis/rest/services/Trailheads/FeatureServer/0` | Loaded. Has a scale range, so 0 features show at the national view; 320 draw at 1:72,000 over the Santa Monica Mountains |
| `map-image` | `https://sampleserver6.arcgisonline.com/arcgis/rest/services/USA/MapServer` | Loaded and drawn (cities, highways, counties) |
| `vector-tile` | `https://vectortileservices3.arcgis.com/GVgbJbqm8hXASVYi/arcgis/rest/services/Santa_Monica_Mountains_Parcels_VTL/VectorTileServer` | Loaded and drawn |
| `tile` | `https://services.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer` | Loaded and drawn |
| `geojson` | `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson` (USGS, not Esri) | Loaded; 49 features drawn |
| `imagery` | `https://sampleserver6.arcgisonline.com/arcgis/rest/services/NLCDLandCover2001/ImageServer` | Loaded and drawn |
| portal item (`feature`) | item `2b93b06dc0dc4e809d3c8db5cb96ba69`, World Countries Generalized, from `https://www.arcgis.com` | Loaded; 251 features drawn |

With all seven loaded, there was no layer notice and no `[viewer]` error. Draw order matched
config order: Trailheads on top of the parcels and the relief.

The first attempt used the tutorial URL
`https://tiles.arcgis.com/tiles/nGt4QxSblgDfeJn9/.../Santa_Monica_Mountains_Parcels_VTL/VectorTileServer`.
That service has been retired ("Requested Service not available"). The run then showed the
failure path working against a real service: a closable notice named `vector-tile`, debug
logged `layer:vector-tile`, and the other six layers and the Home component were unaffected.

## Manual check (task 6.3, 2026-11-06, keyed build, Chromium)

Config: one GeoJSON fixture layer (`sites`), one layer answering 404 (`broken`), and the
shipped Home component.

| Width | Result |
|---|---|
| 1280×800 | ArcGIS Streets at the default view. Three `sites` points drawn in Kansas and Missouri. Zoom buttons with Home below them, top-left. A closable warning names `broken`. No document scroll. |
| 375×667 | Same content. The warning is inset to clear the zoom and Home buttons. No document scroll. |

Fixed during the check: the single-layer notice said "works without them". It now says
"without it" for one layer and "without them" for several.
