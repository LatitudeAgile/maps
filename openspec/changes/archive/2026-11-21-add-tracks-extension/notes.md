# Notes

What was checked, and anything that differs from the design. Browser checks ran on the dev server
with a headed Chromium driven by a script in the session's scratchpad, at 1280x800, with scratch
apps `scratch-tracks-2d`, `scratch-tracks-3d`, `scratch-tracks-metric`, `scratch-tracks-corner`
and `scratch-tracks-units` in `public/apps/` (deleted afterwards).

## 1. Folder and manifest

- `npm run new:component -- --name tracks --heading Tracks --icon walking-distance --placements
  panel --views both --option "units:oneOf(imperial|metric)=imperial" --follows --saves --yes`
  worked first time. No scaffolder friction. The scaffolded note and example rows were replaced.
- The icon `walking-distance` reads well beside the other panel icons. No fallback needed.
- An app without the type (`default`) requests only `extensions/tracks/component.ts`, the
  manifest, which the viewer loads for every app by design. None of the element's modules load.
- Corner placement and `units: "nautical"` each fail validation with the error at the expected
  path (`components[0].placement`, `components[0].options.units`).

## 2. Reading GPX and working out stats

The modules were imported from the dev server into the page and run on each check file:

- **Recorded hike** (`2026-10-12.gpx`): built as exactly 7.4 mi of 5 m steps at 1.3 m/s, with a
  10-minute stop jittering in place and a 20-minute pause recorded as a new segment 60 m away.
  The parser read two segments (1,728 and 714 points). The distance was 7.41 mi (+0.1%), and the
  60 m jump between segments added nothing. The duration was 3 h 3 min, and the moving time
  2 h 33 min, which matches the 2 h 32.7 min of walking: the stop and the pause are left out.
  Gain and loss were 733 / 668 ft for a 250–400 m wave with ±1 m noise, so the noise didn't
  inflate them.
- **Ponca to Kyles float** (made from `riverPath.json`): 10.7 mi. That's within 1% of the
  10.8 mi usually published for this stretch (from memory, not checked against a source).
- **Two tracks, one route and four waypoints**: three lines and four waypoints. The distance
  counted the two tracks only.
- **Planned route**: distance only, with no gain, loss, date, duration or moving time.
- **GPX 1.0 file**: read, and named from the `name` directly under `gpx`.
- **No name anywhere** (`lost-valley.gpx`): `name` and `firstLineName` were both unset, so the
  element falls back to the file name.
- **Errors**: `notes.gpx` (plain text) gave `not-gpx`, and `empty.gpx` gave `empty`.
- **Units**: imperial gave mi and ft (feet under 0.1 mi). Metric gave km and m (meters under 1 km).

## 3. The library and each app's checkboxes

- Entries in `viewer:tracks` > `entries` have every field from D3 (`id`, `fileName`, `text`,
  `hash`, `name`, `notes`, `color`, `addedAt`, `stats`, `statsVersion`), and are still listed
  after a reload, in the same order.
- Each app's checkboxes are under `viewer:tracks:<app>`, as `{ "version": 1, "on": [...] }`.
  `scratch-tracks-2d` and `scratch-tracks-3d` have separate keys. A hand-written bad value
  (`{not json`) under the 3D app's key didn't stop the panel: all entries were listed, none on.
- Three files opened at once got three different colors, in palette order.

## 4. The list and opening files

- One file: listed checked, with "7.41 mi · Oct 12, 2026", and drawn. Three files at once: all
  added, newest (last chosen) first. Names: "Ozark Highlands day 3" (from metadata),
  "Planned: Hemmed-in Hollow" (from the route), "lost-valley" (from the file name), "Old GPX 1.0
  file" (GPX 1.0).
- `notes.gpx` chosen with `old-format.gpx`: a notice named `notes.gpx` as not GPX, and the other
  file was added. `empty.gpx`: a notice said it has nothing to show. In the first full run this
  notice wasn't found. It showed in three later runs, so I took the first run's miss as a timing
  problem in the check script.
- `lost-valley.gpx` a second time: a notice said it's already in the library as "lost-valley",
  and no second entry was added.
- No request carried the file's contents while opening files (no request body contained `trkpt`
  or `rtept`).
- In another app, the same entries were listed, unchecked, with no "Tracks" group on the map.

## 5. Tracks on the map

- **Layer list:** "Tracks" lists one row per entry. `hide-children` hides "Lines" and
  "Waypoints". Clearing an entry there cleared its checkbox in the panel, and it was still off
  after a reload. In the 3D app, with six entries and two checked, the group listed just the two.
- **Legend:** shows "Tracks", then each checked entry by name, with a "Lines" symbol and, when it
  has waypoints, a "Waypoints" symbol, in the entry's color. That reads well, so D6's fallback
  (empty sublayer titles) wasn't applied. Entries that are off aren't in the legend.
- **3D draping:** a copy of the float with every elevation set to 200 m, about 90 m under the
  river (stricter than the spec's 30 m), draped along the river and showed in full in a view
  tilted 75°.
- **Change: waypoints stand upright in 3D.** With `on-the-ground`, a 3D scene drapes markers
  flat on the terrain, and at 60–75° of tilt they shrank to faint slivers. The waypoints layer now
  uses `relative-to-ground` with offset 0. With no z in the geometry they sit at the ground's
  height, but stand upright facing the camera, and read clearly. Lines stay draped. Design D6 is
  updated.
- **Palette:** checked on OpenStreetMap, topographic, dark gray and imagery, in 2D and 3D. Purple
  (`#9c27b0`) was dim on imagery over dark forest, so it was changed to `#b44dff`. The other
  seven read clearly on all four basemaps.
- **Going to tracks:**
  - A Colorado hike opened while the map showed Arkansas was framed fully in view, right of the
    sidebar (2D: x 647–1102 with the sidebar ending at 477; 3D: x 552–941).
  - Zooming to an entry that was off checked it and framed it (2D and 3D).
  - A lone waypoint settled at 1:24,104 in 3D. In 2D it went to 1:36,112, the nearest zoom level
    of the tiled basemap.
  - Dragging the map during a `goTo` logged no error.

## 6. Details

- **Hike:** showed Distance 7.41 mi, Elevation gain 733 ft, Elevation loss 668 ft, Date
  Oct 12, 2026, Duration 3 hr 3 min, Moving time 2 hr 33 min, Lines 2 (the pause made a second
  segment). In the metric app: 11.9 km, 223 m, 204 m.
- **Planned route:** showed Distance 3.28 mi and Line 1 only.
- **Rename:** "Day 3: Hurricane Creek" showed in the list, the detail heading and the layer
  group's title (so the layer list and legend too). It was kept after a reload and in another
  app. Clearing the name and leaving the field put the previous name back.
- **Notes:** kept after a reload. Notes typed and then the panel closed straight away were also
  kept: closing saves them.
- **Color:** choosing Teal redrew the line `#00a896`, and the list swatch matched.
- **Download:** the browser saved `planned-route.gpx`, byte for byte the original file.
- **Delete:** Cancel left the entry and its details open. Delete removed it from the list, the
  map and the "Tracks" group, and returned to the list.
- **Close and reopen:** with details open, closing and reopening the panel showed the same
  entry's details.
- **Delete dialog:** its message first went in the header's description, which left an empty
  band in the body. It's now a paragraph in the body.
- **Dark mode:** checked the empty panel, the list with a notice, the details and the delete
  dialog. All use Calcite tokens and read correctly.

## 7. Failures and cleanup

- **Site data blocked** (a Chromium profile with cookies and site data blocked; `localStorage`
  threw `SecurityError`): IndexedDB refused ("The user denied permission"). Opening a file still
  listed and drew it, and the notice "Tracks won't be kept" showed. The console had only the
  component's own warning, and no uncaught errors.
- **Storage full** (simulated by making `put` throw `QuotaExceededError` after the first file):
  the second file was still listed, the notice showed, and after a reload only the first file,
  saved before the failure, was listed.
- **Firefox private window** (Playwright's Firefox 159 with private browsing on): IndexedDB works
  there for as long as the window is open. Files opened, drew, and were still listed after a
  reload. No notice shows, because the browser accepts the writes. Firefox drops them when the
  private window closes, which the page can't detect. The README says private windows clear the
  library on close.
- **Removed while a file is read** (file reads slowed to 2 s, then the element removed during
  `big-ride.gpx`'s read): the "Tracks" group, with the track already on the map, was gone. Only
  the basemap's layers remained, and no error was reported.
- **100,000 points** (`big-ride.gpx`, 10.4 MB): 1.6 s from choosing the file to its layer being
  on the map (read, parse, hash, IndexedDB write, build), and 2.8 s until the map had finished
  drawing it. No worker is needed for now.

## 8. Sample app

- Buffalo River's sidebar is Buffalo River, Tracks, Layers, Legend, Bookmarks, Basemaps. The
  corner controls are unchanged.
- The Ponca to Kyles float draped along the river, with 10.7 mi in the list. In Layers, "Points of
  interest" still opens first time with its seven layers, below an open "Tracks" group.
- **Observation:** a float lies right on the river, which this app colors by level. When the
  float's color is close to the level color, as with blue, the two are hard to tell apart where
  they overlap. The user can recolor the track. A future change could skip palette colors near
  the level colors in this app, but nothing in the spec requires it.

## 9. Integration

- `npm run check` and `npm run build` pass. The type is its own chunk (`tracks-*.js`, 40 KB).
- With one library: three files opened in Buffalo River, one turned off there; in the 2D scratch
  app a different one turned on and one renamed. Back in Buffalo River the rename showed, and
  each app kept its own checkboxes. No console errors in either.
- Scratch app files were deleted from `public/apps/`.

## Environment note

Installing Playwright's Firefox (for the private-window check) let Playwright delete cached
browser builds that no installed copy of Playwright still referenced, including `chromium-1254`
in `%LOCALAPPDATA%\ms-playwright`. The builds still referenced elsewhere on this machine
(`chromium-1228`, `chromium-1243`) were kept, and later checks ran on `chromium-1243`.
