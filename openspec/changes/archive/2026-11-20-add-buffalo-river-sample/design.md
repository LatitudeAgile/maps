# Design

## Context

See proposal.md (Why) for motivation and `specs/buffalo-river/spec.md` for behavior.

The source is the recovered Buffalo app (`recovered-source/` in the local copy), a Create React App
with React, MUI, `react-router` and `suncalc`. Its code falls into three layers:

```
data + model (plain TS)         buffaloDataHelper, tripHelper, riverPathProjection,
  ~1,000 lines                  dateHelper, mathStuff, data/*      -> ports almost as is
map layers (@arcgis/core)       buffaloArcGisHelper: 3 FeatureLayers + 1 GraphicsLayer,
  ~440 lines                    held in module singletons (map, view, riverLayer) -> reshaped
UI (React + MUI)                Buffalo.tsx and components/buffalo/* -> rewritten in Calcite
```

Constraints from the viewer:
- An extension is one folder. The type's name is the folder's name, and its files import only
  `"viewer"`, `@arcgis/`, `@esri/` and files in the folder.
- The UI uses Calcite components and tokens only.
- The sidebar starts collapsed. A panel's component is created and connected whether or
  not its panel is open.
- `hello-world` sets the pattern: find the map with `referenceElement` or `findViewElement`, and
  guard async starts with a generation counter.

## Goals / Non-Goals

**Goals:**
- Port Buffalo's behavior faithfully. Any change is a deliberate decision listed below.
- Keep the data and the level model in modules that don't import the element or the SDK's UI,
  so a later change can generalize them to other rivers.
- Use the existing viewer API unchanged, and write down any gap found while porting.

**Non-Goals:**
- Share links or any URL state (deferred, see proposal).
- Configurable rivers, gauges or level bands.
- A 2D version. The point symbols use `PointSymbol3D` with callouts and vertical offsets.
- Coordinating map clicks with Measure or Sketch. That would need a viewer-level API.

## Decisions

### D1. One folder, modules split by layer

```
extensions/buffalo-river/
  component.ts      manifest: panel only, views ["3d"], options {}
  index.ts          defines <viewer-buffalo-river>
  BuffaloRiver.ts   the element: finds the scene, owns state, renders the home view
  tripDetails.ts    renders the Trip details flow item from a trip and a date
  layers.ts         creates the four layers for one element; highlight and selection helpers
  levels.ts         USGS fetch, gap filling, level model, per-segment scores
  trip.ts           snapping to the path, river miles, ordering, duration, POIs along a trip
  minimap.ts        SVG projection of the river and a trip's stretch
  sun.ts            sunrise and sunset (D9)
  dates.ts          quick-pick dates, the coming weekend, day labels
  geo.ts            haversine distance, weighted average
  storage.ts        reads and writes { warningAcknowledged, poiTypes } under appStorageKey
  data/             riverPath.json, accessPoints.ts, pointsOfInterest.ts
  icons/            Buffalo's access-point PNGs and point-of-interest SVGs
  README.md
```

`levels.ts`, `trip.ts`, `minimap.ts`, `sun.ts`, `dates.ts` and `geo.ts` don't import the
element, and only `trip.ts` imports anything from `@arcgis/core`: the geodetic length operator
and `Polyline`. Icons are loaded with `new URL("./icons/x.svg", import.meta.url).href`, which Vite
bundles. This needs no `?url` import typing and works in both dev and build. JSON loads with the
`resolveJsonModule` the tsconfig already has.

*Alternative:* one module per Buffalo file, kept as is. That was rejected because Buffalo's
helper files mix the model and the map, for example `getFloatabilityCategory`, which lives next to
the layers.

### D2. Per-element state instead of module singletons

Buffalo stores `map`, `view` and `riverLayer` in module-level `let` bindings, and builds its layers
when the module is evaluated. Here `layers.ts` exports a `createRiverLayers(view)` that returns
the four layers and a `destroy()`. The element calls it once it has found the scene's view.

On disconnect, the element:
- removes the layers and highlights;
- removes its click handler;
- aborts the in-flight fetch through an `AbortController`;
- clears the debounce and playback timers;
- bumps the generation counter, so a late `await` returns early.

This also fixes a Buffalo leak: its two `view.on("click")` handlers were never removed.

### D3. Layers, ids and titles

| id | title | type | in layer list / legend |
|---|---|---|---|
| `buffalo-river-levels` | Buffalo River | client-side FeatureLayer, one feature per segment, `Floatability` field | yes / yes, with five labelled colour stops |
| `buffalo-river-access` | Access points | client-side FeatureLayer, `popupEnabled: false` | yes / yes |
| `buffalo-river-poi` | Points of interest | GroupLayer, `visibilityMode: "independent"`, holding the layers below | yes / its layers are |
| `buffalo-river-poi-<type>` | Streams, Bluffs, Hollows, Trails, Bridges, Other | client-side FeatureLayer per type, from that type's data set, with a `popupTemplate` | yes, in the group / yes |
| `buffalo-river-gauges` | River gauges | FeatureLayer on the Living Atlas Live Stream Gauges service, filtered (D14), listed first in the group | yes, in the group / yes |
| `buffalo-river-wilderness-lower`, `-ponca`, `-upper` | Lower Buffalo Wilderness, Ponca Wilderness, Upper Buffalo Wilderness | client-side FeatureLayers filled from the Wilderness Connect service when the element starts (D14), `popupEnabled: false`, above the park | yes / yes |
| `buffalo-river-park` | Buffalo National River boundary | FeatureLayer on the NPS boundary service, filtered (D14), `popupEnabled: false`, under everything | yes / yes |
| `buffalo-river-selection` | (none) | GraphicsLayer for the trip highlight, drawn under the river and wider, so it outlines the stretch | `listMode: "hide"` (graphics layers aren't in the legend) |

The ids are prefixed so they can't collide with a config layer.

Buffalo's renderers, symbols, labels and colours are copied over. The colour stops get `label`s
so the legend shows band names. Buffalo builds `length - 2` segment graphics for `length - 1`
scores, which leaves the last segment undrawn. The port draws every segment.

*Unverified:* that `arcgis-layer-list` and `arcgis-legend` with no `layerInfos` pick up layers
added at runtime. Task 2.4 checks it. If the legend doesn't, the panel gets its own five-band key,
as Buffalo had.

### D4. Redrawing the river per reading uses `applyEdits`, debounced

This is kept from Buffalo. Each slider move sets `Floatability` on every segment and calls
`applyEdits` 500 ms after the last move. Playback waits for each edit to finish before it moves
on, as Buffalo's does.

*Alternative considered:* one field per reading, switching the colour variable's `field` instead
of editing features. That avoids 5,643 edits per step, but the field set has to be fixed when the
layer is created, and the number of readings varies (about 49). It's kept as the fallback if
stepping proves slow in the browser (task 3.3).

### D5. Fetching the readings

The URL, gauges, parameter code (`00060`, discharge) and 48-hour window are Buffalo's.

Buffalo requests `limit=1000` and reads only the first page. Five gauges reporting every 15
minutes for 48 hours return about 965 items, close enough to the limit that a gauge reporting more
often would silently cut readings off. The port follows the response's `rel: "next"` link until
there are no more pages.

Gap filling, the hourly thinning plus the newest reading, and the 1-point-per-segment smoothing of
scores are ported unchanged. On any failure, `levels.ts` rejects. Buffalo swallows the error and
then never builds its map. The element shows the D7 failure state instead.

### D6. Map clicks

There is one `view.on("click")` handler per element. It runs `view.hitTest(event, { include:
[accessLayer] })`, so a click that misses an access point costs one filtered hit test and changes
nothing. The trip state machine is Buffalo's (first, second with downstream ordering, third starts
over). On the first point, if the panel is closed, the element calls `requestPanelOpen(this)`.

Points of interest use the SDK popup. The `popupTemplate` content is a function that looks up the
description and source by the feature's `Index`, because the descriptions are too long for an
attribute. Since the access-point layer has popups turned off, a click on an access point never
opens one.

Known gap: if an app also has Measure or Sketch in a sidebar panel, a click on an access point
while measuring switches the sidebar away. The README says so. The sample app has no Sketch, and
puts Measure in a map corner, where the gap doesn't arise.
This goes on the list of API gaps (D12).

### D7. Panel layout

```
calcite-flow
  calcite-flow-item (home, no heading: the sidebar panel has it)
    calcite-notice  (levels unavailable + Retry)       only on failure
    calcite-block "River levels"
      "as of <time>" + Refresh button, the estimate disclaimer
      [play/pause] [<] calcite-slider (ticks per reading) [>]
    calcite-block "Trip"
      prompt / put-in -> take-out, distance, time (+ info tooltip), level and guidance,
      calcite-notice for a primitive access, clear button, "Trip details" button
  calcite-flow-item "Trip details" (back returns to home, trip kept)
    date: calcite-segmented-control quick picks + calcite-input-date-picker
    level for today, or the "no forecast / no history" note
    sunrise, sunset, latest launch, days
    directions: calcite-link to Google Maps (put-in, take-out, shuttle), target _blank
    minimap: inline SVG, the whole river plus the zoomed stretch, coloured by tokens
    points of interest along the trip, with miles from the put-in and the side of the river
```

Panel icon: a Calcite icon chosen at implementation (D13). All colours come from tokens, except
the five level colours and the access-point colours, which are data and stay fixed in both modes.

### D8. The safety warning lives on `document.body`

The panel's element is connected while the sidebar is still collapsed. A dialog inside the
element's shadow root would sit in a hidden panel. So on the first connect in an app where
`warningAcknowledged` isn't set, the element appends a `calcite-dialog` to `document.body`, with
these set:
- `modal`;
- `closeDisabled`, `escapeDisabled` and `outsideCloseDisabled`;
- one Acknowledge button;
- Buffalo's two paragraphs.

Acknowledging stores the flag and removes the dialog. So does disconnecting. Calcite follows the
`calcite-mode-*` class on `<html>`, so the dialog matches the app's mode.

Storing the flag per app (`appStorageKey("buffalo-river")`) is a change from Buffalo's global
`ack` key, decided in exploration.

*Alternative:* show the warning the first time the panel opens. That was rejected because the
coloured river, which is what the warning is about, shows on the map before the panel is opened.

### D9. Sun times from a module in the folder

`sun.ts` implements NOAA's sunrise and sunset equations (solar declination and equation of time,
with the -0.833° horizon for refraction and the sun's disc). That's about 60 lines, so the viewer
gains no dependency. It returns `null` for polar day and night, which can't happen on the Buffalo
but keeps the function honest. Task 6.1 checks it against NOAA's calculator.

*Alternative:* vendoring `suncalc` (BSD-2) with its notice. That was rejected as several hundred
lines for two numbers.

### D10. A layer per kind of point of interest

Each kind of point of interest is its own client-side layer, built from its own data set in
`data/pointsOfInterest/` (`streams.ts`, `bluffs.ts` and so on). The six layers and the gauges sit
in one `GroupLayer`, so the layer list shows them under "Points of interest" and turns each on and
off. The panel has no filter of its own, and `storage.ts` keeps only the warning flag.

`data/pointsOfInterest.ts` joins the data sets into one `pointsOfInterest` list for the trip and
popup code. A point's index in that list identifies it, as before, and each layer uses it for
`ObjectID` and `Index`.

Every point of interest layer, River gauges among them, starts off (`visible: false`), as does
the park boundary, so the app opens on the river and its access points; the layer list turns them
on. The group itself stays on, so checking one of its layers shows it. The group opens in the layer list through the layer list's `openGroups` option
(D11), since only the layer list's `listItemCreatedFunction` can open an item, and an extension
doesn't own the layer list.

*Superseded:* the first version had one layer, filtered by `definitionExpression` from a chip group
in the panel, with the choice stored per app, as Buffalo did. Review asked for the kinds to be
layers in the layer list instead.

### D11. The sample app

`public/apps/buffalo-river.json`:
- `map`: `"view": "3d"`, `"basemap": "osm"`, world elevation by default, tilt 0, heading 0. The
  first version used `satellite`; review asked for OpenStreetMap.
  The center is about [-92.86, 35.90], converted from Buffalo's Web Mercator camera, and the scale
  shows the whole river from Dixon Ford to Norfork. Both are tuned in the browser.
  After review, the scale is 1:300,000 and the center [-92.95, 36.0], the river's midpoint, so the
  whole river still fits at 1280x800.
- `components`: `buffalo-river`, `layer-list` (with `openGroups: true`), `legend`,
  `basemap-gallery` (all in `panel`). `openGroups` is a new viewer option: the layer list's
  `configure` hook sets the SDK options as properties, and with `openGroups` it sets a
  `listItemCreatedFunction` that opens group layers' rows. A `layer[]` option couldn't name the
  group, because those resolve only to layers from the config.
- After review, `measure` in the `bottom-left` corner with `expand: true`, as other apps place it.
  In a corner, a click on an access point while measuring doesn't switch the sidebar (D6). No
  Sketch.
- After review, also `fullscreen` (top right, above the compass), `locate` (bottom right, between
  Home and Zoom, at 1:24,000), and `bookmarks` in the sidebar with the river's sections: Upper
  (Boxley Bridge to Pruitt), Ponca Bridge to Kyles Landing, Middle (Pruitt to Tyler Bend, and
  Tyler Bend to Highway 14) and Lower (Highway 14 to the White River). Each section's center and
  scale come from the river path between its access points, sized to fit beside the open sidebar
  at 1280x800. `print` can't be added: it's 2D only.
  The sections set no tilt, so choosing one keeps the current tilt and heading. A bookmark the
  user added while tilted came back looking straight down: the SDK's Bookmarks captures only the
  extent, rotation and scale, even in a scene. In a 3D view, `configureBookmarks`
  (`src/components/bookmarks.ts`) now swaps a newly captured viewpoint (on add, or on an edit,
  which the SDK recaptures) for the view's own, which has the camera; it is saved with it.
  Opened there, Measure ran down to the map's bottom edge. The SDK picks a floating expand's side
  from the expand's own slot, and the viewer's expands sit in a corner stack that holds the slot,
  so every corner got `auto`, which slides the popover until it meets an edge. `wrapInExpand`
  (`src/components/expand.ts`) now sets the placement the SDK would have chosen for the corner
  (`right-end` for bottom-left, `left-start` for top-right, and so on), for every expand.
- `app.description`: what the app does, the estimate disclaimer in one sentence, and the credit to
  brokan.xyz/buffalo. The credit names the site only, not the author, as the author asked.

It's added to `apps/index.json` after `half-dome`.

### D12. API gaps are written down, not fixed

While porting, any viewer API gap goes in the change's `notes.md` with what the port did instead.
Two are already known: URL state (share links) and map-click coordination (D6). A later upstream
change picks these up.

### D14. Live layers and the river path from public services

Four things come from public services rather than Buffalo's data. None needs a key.

- **River gauges:** the Live Stream Gauges service in ArcGIS Living Atlas, filtered with
  `org = 'USGS' AND name LIKE 'Buffalo River%, AR'`. Without the state, the filter also matches
  Buffalo Rivers in Tennessee, Minnesota and Mississippi. The six gauges include Carver, which the
  service lists but which hasn't reported for months. The layer uses the points-of-interest symbol
  style with its own icon (`icons/poi-gauge.svg`), and an Arcade label that shortens "Buffalo
  River near Boxley, AR" to "Boxley gauge".
- **Buffalo National River boundary:** the NPS Land Resources Division boundary service, layer 2, filtered with
  `UNIT_CODE = 'BUFF'`.
- **Wilderness areas:** Wilderness Connect's National Wilderness Preservation System service,
  queried once for `WID IN (85, 621)`. 621 is the Forest Service's Upper Buffalo Wilderness. 85 is
  Buffalo National River Wilderness, one feature with five parts: the Park Service's part of the
  Upper Buffalo (next to 621), Ponca, and the Lower Buffalo's four pieces. A layer on the service
  URL can't split a feature, so `layers.ts` splits 85's rings by longitude, unions the western one
  with 621 into one outline, and adds each of the three areas (Upper Buffalo, Ponca, Lower
  Buffalo) to its own client-side layer.
- **River path:** the USGS National Hydrography Dataset's large-scale flowlines named Buffalo River
  (GNIS 00081847). The 363 flowlines form one chain from the same headwater point as Buffalo's
  path to the White River. They're joined and resampled every 42.5 m into
  `data/riverPath.json` (5,644 points), not read live. The spacing matches Buffalo's path, so the
  level model's smoothing (at most one point of score per segment) behaves as before. The
  gauges' places along the path are now worked out from the path in `levels.ts`, where Buffalo
  had them as constants.

Buffalo's path strays from NHD by 9 m at the median and up to 174 m, mostly by cutting across
bends. Trip distances grow by a few percent: Ponca Bridge to Kyles Landing is 10.69 miles, where
brokan.xyz/buffalo says 10.42.

### D13. Small choices left to implementation

- The panel icon. It must exist in the Calcite icon set the viewer ships; check before using it.
- The neutral river colour when levels are unavailable. Swap in a simple renderer with a
  "Level unavailable" legend label, rather than relying on how a colour variable draws a null
  field.

## Risks / Trade-offs

- [The USGS API is at `/ogcapi/v0`, a pre-release version, and may change] → All the URL
  building is in `levels.ts`, and a failure degrades to the D5/D7 state with Retry, not a broken
  app.
- [Anonymous USGS rate limits are unverified] → One fetch per app open plus manual refresh. No
  polling.
- [`applyEdits` on 5,643 features per step may be slow in 3D] → Debounced as in Buffalo, timed
  in task 3.3, with the field-per-reading fallback from D4.
- [Runtime layers might not show in the layer list or legend] → Checked in task 2.4, with a
  panel key as the fallback.
- [The dialog on `document.body` is outside the element's shadow DOM] → It's removed on
  acknowledge and on disconnect, so nothing is left behind.
- [Times show in the browser's time zone, not the river's (Central)] → Accepted. It matches
  Buffalo and the spec.
- [Access-point clicks can clash with Measure or Sketch in other apps] → README note, and the API
  gap is logged (D12).
- [About 250 KB of data in the folder] → Loaded only through `load()`, so other apps don't pay
  for it.
- [The gauge, park and wilderness services are hosted by others and may move or go down] → Each
  feeds its own layers; if one fails to load, the rest of the component keeps working. The URLs are constants in
  `layers.ts`.

## Migration Plan

The change is additive. Rollback is deleting `extensions/buffalo-river/`, removing
`public/apps/buffalo-river.json` and its catalog entry, and reverting the docs.
