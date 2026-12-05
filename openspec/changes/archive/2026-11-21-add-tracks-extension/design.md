# Design

## Context

See proposal.md (Why) for motivation and `specs/tracks/spec.md` for behavior.

Constraints from the viewer and the existing extensions:
- An extension is one folder, and the type's name is the folder's name. Its files import only
  `"viewer"`, `@arcgis/`, `@esri/` and files in the folder.
- The viewer API (`src/components/api.ts`) offers `appStorageKey`, `findViewElement`, the panel
  events and `requestPanelOpen`. It has no notices API, so extensions show `calcite-notice`
  elements in their own panel, as `buffalo-river` does.
- A panel's component is created and connected whether or not its panel is open.
- `buffalo-river` sets the patterns this change follows: a `calcite-flow` with a home item and a
  detail item, client-side `FeatureLayer`s built from graphics, a generation counter around async
  work, and cleanup in `disconnectedCallback`.
- Every layer on the map shows in the layer list and the legend unless its `listMode` says
  otherwise. The layer list's `openGroups` option opens group rows (`src/components/layerList.ts`).
- Findings from the dropped Strava work that still apply (5.1, `SceneView`): `elevationInfo` is
  set per layer, not per graphic, and `goTo` and `view.camera` honor `view.padding`, so the map
  frames tracks beside the open sidebar.

## Goals / Non-Goals

**Goals:**
- Read GPX with no new dependency, in the browser, and never send the file anywhere.
- Keep the parser and the stats in plain modules that import neither the element nor the SDK, so
  GeoJSON, TCX or an elevation profile can be added later without reworking them.
- Keep the original file, so stats can be worked out again and the file downloaded unchanged.
- Use the viewer API unchanged, and write down any gap found along the way.

**Non-Goals:**
- Showing changes made in another open tab before a reload (see Risks).
- Asking the browser to make storage persistent. Firefox would prompt the user for it.
- Drawing tracks at their recorded elevations in 3D. GPS elevations are too noisy for that.
- Simplifying very long tracks before drawing them.

## Decisions

### D1. One folder, modules split by job

```
extensions/tracks/
  component.ts   manifest: panel only, both views, options { units }, defaults { units: "imperial" }
  index.ts       defines <viewer-tracks>
  Tracks.ts      the element: finds the map, owns state, renders the list (home flow item)
  details.ts     renders the detail flow item for one entry
  gpx.ts         GPX text -> { name, lines, waypoints }        (no SDK imports)
  stats.ts       lines -> distance, gain, loss, date, duration, moving time  (no SDK imports)
  format.ts      stats + units -> display strings (Intl.NumberFormat)
  library.ts     the IndexedDB store, with an in-memory fallback (D4)
  visibility.ts  which entries are on in this app, under appStorageKey("tracks")
  layers.ts      the "Tracks" group and one layer group per entry (D5, D6)
  palette.ts     the track colors and how new entries are given one
  hash.ts        a content hash for spotting duplicates (D3)
  README.md
```

The element is `<viewer-tracks>`. The panel heading is "Tracks". The icon is `walking-distance`,
to be checked in the browser beside the other panel icons. If it doesn't read well, `line` or
`gps-on` is the fallback.

### D2. A hand-written GPX parser on `DOMParser`

GPX 1.0 and 1.1 are small, fixed schemas. The parser reads `trk/trkseg/trkpt`, `rte/rtept` and
`wpt`, each with its `lat` and `lon` attributes and optional `ele`, `time` and `name` children. It
finds elements with `getElementsByTagNameNS("*", ...)`, so the file's namespace (1.0, 1.1 or none)
doesn't matter. A `parsererror` element in the result, or no `gpx` root, means the file isn't GPX.
Points with a missing or out-of-range `lat` or `lon` are skipped, and a track segment left with
fewer than two points is dropped. The name for the whole file is `metadata/name` (1.1), or `name`
directly under `gpx` (1.0).

Each `trkseg` becomes its own path, so a pause recorded as a new segment isn't drawn as a straight
jump across the map.

*Alternative:* `@tmcw/togeojson`. It handles more edge cases and KML, but it adds the project's
first dependency outside Esri, for about 100 lines of code this change can own.

### D3. A library entry keeps the original text, and duplicates are found by content

```
LibraryEntry {
  id: string            crypto.randomUUID()
  fileName: string      as chosen, for the download
  text: string          the original file, unchanged
  hash: string          content hash, for duplicates
  name: string
  notes: string
  color: string         one of the palette's colors
  addedAt: number       ms since epoch; the list is newest first
  stats: Stats          worked out once on import
  statsVersion: number  raise it to recompute every entry's stats from `text` on load
}
```

The hash is cyrb53, a 53-bit string hash, combined with the text's length. It runs synchronously
and needs no secure context, which `crypto.subtle` does. A collision between two different GPX
files would only skip the second import, and with the length included it's very unlikely.

Stats are kept with the entry so the list opens without reparsing every file. Parsing happens when
an entry is first drawn (D5) or when `statsVersion` is out of date.

### D4. IndexedDB for the library, `localStorage` for each app's checkboxes

The library is one IndexedDB database, `viewer:tracks`, version 1, with one object store,
`entries`, keyed by `id`. The name is fixed, not built with `appStorageKey`, because the library is
shared by every app (see saving-state.md: a fixed key starts with `viewer:<type name>:`).
`library.ts` wraps the few requests it needs in promises: list all, put, delete.

Each app's checkboxes are `{ version: 1, on: string[] }` in `localStorage` under
`appStorageKey("tracks")`. Ids of entries that are gone are ignored and dropped on the next save.

If opening the database fails, or a write fails (for example, `QuotaExceededError`, or a blocked
private window), `library.ts` switches to an in-memory map for the rest of the visit, and the panel
shows a notice that files won't be kept. Entries already read from the database stay listed.

*Alternatives:* `localStorage` alone has a limit of about 5 MB for the whole site, which one long
ride can use up. The Origin Private File System would fit large files, but it's more than this
needs.

### D5. Layers: a "Tracks" group, with one hidden-children group per entry, built on first use

```
GroupLayer "Tracks"            id "tracks", added to the map when the first entry is turned on
  GroupLayer <entry name>      listMode "hide-children": one row in the layer list
    FeatureLayer "Waypoints"   points, only when the file has waypoints
    FeatureLayer "Lines"       polylines: tracks, or routes when there are no tracks
```

An entry's group is built the first time it's turned on in the session, from its parsed file, and
stays in "Tracks" while hidden, until the page is reloaded or the entry is deleted. New groups go
on top. Entries that have never been turned on have no layers, so a large library costs nothing
at startup.

`layer.visible` on the entry's group is the source of truth once the group exists. The panel
checkbox sets it, a `reactiveUtils.watch` on it updates the checkbox and saves the app's
checkboxes, and so the layer list stays in step both ways. Before the group exists, the checkbox
reflects the saved checkboxes.

Renaming sets the entry group's `title`. Changing color replaces each sublayer's renderer.
Deleting removes the entry's group, and the "Tracks" group is removed when it has no entries left.

*Alternative:* a `GraphicsLayer` per entry. It holds lines and points together, but it has no
legend entry, and its graphics don't take a renderer.

### D6. Symbols and placement in 3D

Lines have `elevationInfo: { mode: "on-the-ground" }`, so they're draped. Waypoints have
`{ mode: "relative-to-ground", offset: 0 }`: with no z in their geometry they sit at the ground's
height, but stand upright facing the camera. Draped, a marker lies flat and nearly vanishes when
the view is tilted, as the browser check showed. In 2D neither has any effect. Lines are a
`SimpleLineSymbol`, 3 px wide, in the entry's color. Waypoints are a `SimpleMarkerSymbol` circle,
10 px, in the entry's color with a 1.5 px white outline. Geometries are built without z values,
since the ground decides placement and elevations are only used for stats. Waypoints show their
`name` in a popup.

The palette has eight saturated mid-tone colors chosen to read on light basemaps, dark basemaps
and imagery. A new entry gets the palette color least used by the library, with ties broken in
palette order, so a batch of files gets different colors. The palette is checked in the browser
on OpenStreetMap, dark gray and imagery.

*Alternative:* a two-layer line with a light casing under the color. It reads on any basemap, but
CIM line symbols in a `SceneView` are a risk to verify. It's left for later if the palette alone
isn't enough.

### D7. Stats

- **Distance:** the haversine length of each path, summed. If the file has tracks, only tracks
  count. Otherwise routes count. This avoids counting a planned route and its recording together.
  Haversine is within about 0.5% of the ellipsoid at these scales, inside the spec's 3%.
- **Gain and loss:** elevations along each path, with a 3 m hysteresis. A climb or descent counts
  only once it passes 3 m from the last turning point, which filters GPS noise that would otherwise
  inflate gain. Left out when fewer than two points have `ele`.
- **Date, duration, moving time:** from `time` on track points. Duration is the last time minus the
  first. Moving time sums the steps between points whose speed is at least 0.3 m/s and whose gap
  is under 5 minutes. Steps between segments don't count. The date is the first time, shown in the
  browser's locale. Left out when fewer than two points have `time`.

Values are kept in meters and seconds. `format.ts` converts them to the configured units.

### D8. Panel UI

```
home flow item "Tracks"                     detail flow item <name>  (back = list)
+-------------------------------------+     +-------------------------------------+
| [Open GPX files]                    |     | Name   [calcite-input-text        ] |
| (notices, closable)                 |     | Notes  [calcite-text-area         ] |
| calcite-list, selection "multiple"  |     | Color  o o o o o o o o              |
|  [v] * Ozark day 3      [zoom] [>]  |     | Distance, gain/loss, date, ...      |
|      14.2 mi  Oct 12               |     | [Zoom to] [Download] [Delete]       |
|  [ ] * Lost Valley loop [zoom] [>]  |     +-------------------------------------+
+-------------------------------------+       Delete -> calcite-dialog to confirm
```

- **Open** is a `calcite-button` that clicks a hidden `<input type="file" accept=".gpx"
  multiple>`. Files are read with `File.text()`. All the files chosen in one go are processed, then
  one notice lists any that were skipped and why, and the map goes to the union of the extents of
  the files added.
- **The list** is a `calcite-list` with `selection-mode="multiple"`. Selecting an item turns the
  entry on or off. Each item shows a color swatch, the name and a one-line summary, and has two
  actions at the end: zoom to it, and open its details. An empty library shows a short hint with
  the Open button.
- **Details:** the name is saved on `calciteInputTextChange` (when the field is left), and an empty
  name reverts. Notes are saved on change and when the panel closes. The color picker is a
  `calcite-segmented-control` or a row of `calcite-button`s with swatch styling, whichever is
  available and accessible in Calcite 5.1. Download builds a `Blob` from `text` and clicks an
  `<a download={fileName}>`.
- The flow keeps its current item when the panel closes, so reopening shows what the user left.

### D9. Going to tracks

`view.goTo()` is given the union of the extents of the entry groups being shown, expanded by 20%.
A file with a single waypoint goes to that point at 1:24,000. `goTo` honors the viewer's padding,
so the tracks are framed beside the open sidebar. An interrupted `goTo` (the user moves the map)
is caught and ignored.

### D10. Sample app

The sample-app requirement lives in the `buffalo-river` spec, so this change modifies it there
(`specs/buffalo-river/spec.md`) rather than repeating it in `tracks`.
`public/apps/buffalo-river.json` gets `{ "id": "tracks", "type": "tracks", "placement": "panel" }`
right after the `buffalo-river` entry, with no options, so units default to imperial. The
description gains a sentence pointing to Tracks for laying a recorded float over the river.

## Risks / Trade-offs

- **Two tabs open on the site:** a track added or deleted in one tab doesn't show in the other
  until it reloads, and a rename made in a stale tab can overwrite one made in another. → Accept
  for now. A `BroadcastChannel` refresh is a small later change if it matters.
- **Browsers can evict storage that isn't persistent** under disk pressure, which would empty the
  library. → The README says so. Exporting the whole library is already listed as a later change.
- **Unverified: legend for hidden-children groups.** How the legend shows a `hide-children` group's
  two sublayers ("Lines" and "Waypoints" under the entry's name) is unverified. → Check in the
  browser. If it lists sublayer titles awkwardly, give the sublayers empty titles, or set
  `legendEnabled: false` on the waypoints.
- **Hiding the "Tracks" group in the layer list** hides every track while their panel checkboxes
  stay checked. → Accept: it matches how the layer list treats any group. The group's own
  visibility isn't saved.
- **Large files:** a 10 MB GPX file with 100,000 points takes a few hundred milliseconds to parse on
  the main thread. → Parsing is done once on import and once when first drawn. A worker can come
  later if real files show it's needed.
- **GPS noise** still affects gain and loss. → The 3 m hysteresis matches common practice. Values
  may differ from the recording app's, which the spec allows for distance but doesn't pin for
  gain.

## Migration Plan

None. The type is new, and the sample app gains one panel. Removing the entry from
`buffalo-river.json` removes the panel. Libraries already saved stay in the browser, unused.
