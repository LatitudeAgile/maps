# Tasks

Browser checks run on the dev server (`npm run dev`), at 1280x800 unless stated, in 3D in the
Buffalo River app and in 2D in a scratch app. Scratch app files used for checks go in
`public/apps/` and are deleted afterward, not committed. GPX files for checks are written to the
session's scratchpad, not the repository. They include: a recorded hike with elevations and
times, a pause recorded as a new segment, and a stop of several minutes; a planned route with no
elevations or times; a file with two tracks, a route and four waypoints; a float from Ponca to
Kyles Landing; a file with no name in it; a file of plain text named `.gpx`; an empty GPX file;
and one with about 100,000 points. Anything that differs from the design goes in `notes.md` in
this change.

## 1. Folder and manifest (design D1)

- [x] 1.1 Create `extensions/tracks/` with `npm run new:component`: heading "Tracks", placement `panel` only, both views, a `units` option `{ oneOf: ["imperial", "metric"] }` with default `"imperial"`, and the icon from D1. Note any scaffolder friction in `notes.md`. Verify with `npm run check`, and in the browser with scratch apps: the scenarios "Added to a 3D app", "Added to a 2D app" (panel present), "Placed in a map corner" and "Unknown units", and that an app without the type doesn't download the type's code (network tab).

## 2. Reading GPX and working out stats (`tracks`; design D2, D7)

- [x] 2.1 Add `gpx.ts`, with no SDK or element imports: GPX 1.0 and 1.1 in any namespace, tracks with one path per segment, routes, waypoints with names, the file's own name, invalid points skipped, and distinct errors for "not GPX" and "nothing to show". Verify with `npm run check`, and from the dev server's console on each scratch file: the counts of paths, points and waypoints match the file, and the plain-text and empty files give their two errors.
- [x] 2.2 Add `stats.ts` and `format.ts`, with no SDK or element imports: distance from tracks, or from routes when there are no tracks; gain and loss with 3 m hysteresis; date, duration and moving time. Each is left out when its data is missing. Verify with `npm run check`, and from the console: the hike's distance is within 3% of what its recording app reported; the hike's moving time is shorter than its duration by about the stop; the step between segments adds no distance; the planned route gives a distance and nothing else; and imperial and metric strings are right for both units.

## 3. The library and each app's checkboxes (`tracks`; design D3, D4)

- [x] 3.1 Add `hash.ts` (cyrb53 plus length) and `library.ts`: the `viewer:tracks` database with list, put and delete, and the in-memory fallback when opening or writing fails. Add `palette.ts` with eight colors and least-used assignment. Verify with `npm run check`, and in the browser's Application tab: entries written from the console are in `viewer:tracks` > `entries` with the fields from D3, and are still there after a reload.
- [x] 3.2 Add `visibility.ts`: `{ version: 1, on }` under `appStorageKey("tracks")`, with unreadable values treated as empty and ids of missing entries dropped on the next save. Verify with `npm run check`, and in the browser: the key differs between `?app=buffalo-river` and the 2D scratch app, and a hand-written bad value in it doesn't stop the panel from opening.

## 4. The list and opening files (`tracks`; design D8)

- [x] 4.1 Write `Tracks.ts`: find the map as `buffalo-river` does, render the home flow item with Open and the `calcite-list` (swatch, name, one-line summary, zoom and details actions, newest first), the empty-library hint, and the generation guard. Verify with `npm run check`, and in the browser in light and dark mode: an empty library shows the hint, and entries added from the console are listed newest first after a reload.
- [x] 4.2 Wire Open: read every chosen file, parse it, skip duplicates by hash, name it (file's name, then first track or route, then file name), give it a color, save it, turn it on in this app, and show one closable notice listing any files skipped and why. Verify the scenarios "Open one file", "Open several files at once", "Named in the file", "No name in the file", "Not a GPX file", "An empty GPX file", "Opened twice", "New entries get different colors" and "Nothing is uploaded", and "After a reload" and "In another app" for the library.

## 5. Tracks on the map (`tracks`; design D5, D6, D9)

- [x] 5.1 Add `layers.ts`: the "Tracks" group, one `hide-children` group per entry with "Lines" and, when there are waypoints, "Waypoints", built on first use, on-the-ground, with the D6 symbols and a waypoint popup. Wire the list's selection to `visible`, and the `reactiveUtils.watch` back to the checkboxes and saved state. Verify with `npm run check`, and in the browser: the scenarios "A file with several tracks and waypoints", "Several at once", "Remembered after a reload" and "Not carried to another app", in both 3D and 2D.
- [x] 5.2 Check 3D placement and the palette. Verify the scenarios "Elevations below the terrain" (edit the hike's scratch file to put a stretch 30 m under the ground) and "Waypoints in 3D". Verify "On a dark basemap" on OpenStreetMap, dark gray and imagery, in 2D and 3D. Adjust palette colors that don't read, and note the changes in `notes.md`.
- [x] 5.3 Check the layer list and legend. Verify the scenarios "Turned off in the layer list", "Never turned on" and "In the legend". If the legend shows the sublayers awkwardly, apply the D6 fallback (empty sublayer titles or `legendEnabled: false` on waypoints), and note what was done in `notes.md`.
- [x] 5.4 Add going to tracks (D9): after Open, from the list's zoom action, turning an entry on first when it's off. Handle a lone waypoint at 1:24,000, and ignore interrupted `goTo`. Verify the scenarios "Open a file far away" and "Zoom to an entry that's off", with the sidebar open, in 3D and 2D.

## 6. Details (`tracks`; design D8)

- [x] 6.1 Add `details.ts`: the detail flow item with back, the name field (revert when empty), notes, the color picker (whichever Calcite control D8 settles on, checked for keyboard use), the stats block, and Zoom to. Changes update the list, the layer title and the renderer, and are saved. Verify with `npm run check`, and in the browser: the scenarios "Rename", "Name cleared", "Notes", "Change color", "A recorded hike", "A planned route", "Close to a known length" and "Metric".
- [x] 6.2 Add Download and Delete, with a `calcite-dialog` to confirm delete. Delete removes the entry from the library, this app's checkboxes, its layer group, and the "Tracks" group when it was the last. Verify the scenarios "Download" (compare the saved file's bytes with the original), "Delete" and "Cancel".
- [x] 6.3 Keep the flow's current item across panel close and save notes on `PANEL_CLOSE`. Verify the scenario "Close and reopen", and that notes typed just before closing the panel are kept after a reload.

## 7. Failures and cleanup (`tracks`; design D4)

- [x] 7.1 Show the "won't be kept" notice when the library falls back to memory. Verify the scenario "Storage blocked", in a browser profile with site data blocked and in a Firefox private window, and that the console has no uncaught errors.
- [x] 7.2 Remove the "Tracks" group and every entry group on disconnect, and drop results of reads that finish afterward. Verify the scenario "Removed while a file is read" with the 100,000-point file, by removing the element from the console during the read. Also record that file's time to parse and draw in `notes.md`.
- [x] 7.3 Write `extensions/tracks/README.md` in the `hello-world` README's form: what it does, the `units` option, a config entry, where the library is kept and that browsers may evict it, and the files table. Add `tracks/` to the folder sketch in `docs/components/README.md`. Verify that the README's config entry, pasted into a scratch app, works as written, and that its links resolve.

## 8. Sample app (`buffalo-river`; design D10)

- [x] 8.1 Add the Tracks entry to `public/apps/buffalo-river.json` after `buffalo-river`, and the sentence to its description. Verify the `buffalo-river` scenarios "Open from the catalog" (Tracks second in the sidebar) and "Lay a float over the river", and that "Points of interest open in the layer list" still holds with a track on the map.

## 9. Integration

- [x] 9.1 Run `npm run check` and `npm run build`. Then, on the dev server, open the Buffalo River app and the 2D scratch app in turn, with the same library. Confirm each keeps its own checkboxes, renames show in both, and neither has console errors. Delete the scratch app files.

## Workflow follow-up

- Archive this change after review, syncing its `tracks` and `buffalo-river` specs.
