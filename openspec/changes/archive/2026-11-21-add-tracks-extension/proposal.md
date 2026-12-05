# Proposal

## Why

People record hikes, floats and rides as GPX files on their phones and GPS units, and want to see
them on the map they're planning with. The viewer has no way to open a local file. The idea came
from the dropped Strava integration: Strava's API now needs a paid subscription, and a local GPX
file needs no sign-in and no backend. A track library also pairs well with the Buffalo River
sample, where a float someone recorded can be laid over the river.

## What Changes

- **`tracks` component type (new),** an extension in `extensions/tracks/`. It goes in a sidebar
  panel and works in 2D and 3D. It:
  - opens one or more `.gpx` files the user picks, and adds each to a library;
  - keeps the library in the browser, shared by every app, so a track opened in one app is listed
    in all of them. Nothing is uploaded;
  - lists the library with a checkbox for each track. Several tracks can be on the map at once,
    and each app remembers which of its tracks were on;
  - draws each track's lines and its waypoints in the track's color. In 3D they're draped on the
    ground, so the terrain never hides them, whatever elevations the file recorded;
  - puts the tracks that are on the map in a "Tracks" group in the layer list and the legend.
    Turning a track on or off in either the panel or the layer list changes both;
  - has a detail view for each track: its name and notes, which the user can edit, a color chosen
    from a palette, and stats worked out from the file: distance, elevation gain and loss, and,
    when the file has times, the date, duration and moving time;
  - can zoom to a track, download the original file, and delete a track after asking;
  - skips a file that's already in the library, and says so;
  - says when a file can't be read or the browser has no room to keep it, and keeps working.
- **Buffalo River sample app (changed).** `public/apps/buffalo-river.json` gets a Tracks panel.
- **Not in this change:** GeoJSON files, an elevation profile, a waypoint list in the detail view,
  exporting or importing the whole library, dropping files on the map, TCX and FIT files, and
  replaying a track. Each can be a later change.

## Capabilities

### New Capabilities

- `tracks`: the `tracks` component type. Covers opening GPX files, the shared library and what it
  keeps, which tracks are on the map in each app, how tracks are drawn in 2D and 3D, the layer
  list group, the detail view and its stats, zoom, download and delete, duplicates, and the errors
  it reports.

### Modified Capabilities

- `buffalo-river`: the Buffalo River sample app gains a Tracks panel after its Buffalo River
  panel, in imperial units. Its other panels and map controls are unchanged.

## Impact

- **New:** `extensions/tracks/`, holding the manifest and the element, a GPX parser, the stats
  calculations, the library store, the layers, and a README.
- **Changed:** `public/apps/buffalo-river.json` (adds the Tracks panel).
- **No change to `src/`.** Any gap in the viewer API found along the way is noted for a later
  upstream change, not fixed here.
- **Browser storage:** the library is the first use of IndexedDB in the project. Which tracks are
  on in each app is a small value in `localStorage` under `appStorageKey("tracks")`.
- **Dependencies:** none added. GPX is read with the browser's `DOMParser`.
- **External services:** none. Files are read in the browser and never sent anywhere.
- **Users:** apps that don't add the type are unchanged and don't download it.
