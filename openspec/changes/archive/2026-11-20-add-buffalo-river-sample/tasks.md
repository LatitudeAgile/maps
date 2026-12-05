# Tasks

Browser checks run on the dev server (`npm run dev`), at 1280x800 unless stated. Scratch app
files used for checks go in `public/apps/` and are deleted afterward, not committed. Network
failures and gaps in the USGS data are simulated by intercepting requests in the browser, not by
changing the component. Source to port is in the local copy's `recovered-source/`. API gaps and
anything that differs from the design go in `notes.md` in this change (D12).

## 1. Folder and ported modules (design D1)

- [x] 1.1 Create `extensions/buffalo-river/` with `npm run new:component`: heading "Buffalo River", placement `panel` only, views 3D only, follows its container, saves data per app, no options. Choose a Calcite icon that exists in the shipped icon set (D13). Note any scaffolder friction in `notes.md`. Verify with `npm run check`, and that a scratch 3D app with the type shows a Buffalo River panel.
- [x] 1.2 Port the data into `data/`: `riverPath.json` (5,488 points), `accessPoints.ts` (28 points) and `pointsOfInterest.ts`. Copy the access-point PNGs and point-of-interest SVGs into `icons/`. Verify with `npm run check`, and that the counts match the source.
- [x] 1.3 Port `geo.ts`, `dates.ts`, `trip.ts` and `minimap.ts` from `mathStuff`, `dateHelper`, `tripHelper` and `riverPathProjection`, with no React, MUI or element imports. Only `trip.ts` imports `@arcgis/core`. Verify with `npm run check`, and that none of these files imports the element.

## 2. The river on the map (`buffalo-river`; design D2, D3, D11)

- [x] 2.1 Add `public/apps/buffalo-river.json` as in D11, and add it to `apps/index.json` after `half-dome`. Verify in the browser: the scene opens in 3D with satellite imagery on terrain, the whole river from Dixon Ford to Norfork is in view (tune `center` and `scale`), and the sidebar has Buffalo River, Layers, Legend and Basemaps. With scratch apps, verify the scenarios "In a corner" and "In a 2D app".
- [x] 2.2 Add `layers.ts` with `createRiverLayers(view)`. It returns the four layers from D3, with Buffalo's renderers, symbols, labels and colours, labelled colour stops, every segment drawn, and a `destroy()`. In `BuffaloRiver.ts`, find the scene (as `hello-world` does), wait for its view, add the layers, and remove them on disconnect, with the generation guard. Verify with `npm run check`, and in the browser: the river line, the access points with names and the points of interest all show, and the scenario "Primitive access" holds.
- [x] 2.3 Add the neutral renderer for "level unavailable" (D13), used until readings load. Verify in the browser: the river draws in a colour that isn't one of the five bands before any reading arrives (throttle the USGS request).
- [x] 2.4 Check that the layer list and legend pick up the runtime layers. Verify the scenarios "Access points in the layer list" and "Legend shows the bands", and that the selection layer is in neither. If the legend doesn't list the river, add a five-band key to the panel instead, and note it in `notes.md`.

## 3. Levels and the time slider (`buffalo-river`; design D4, D5)

- [x] 3.1 Port `levels.ts` from `buffaloDataHelper`, with the same gauges, ranges, window, gap filling, hourly thinning and smoothing. Follow `rel: "next"` pages, take an `AbortSignal`, and reject on failure. Wire it to the river layer on connect. Verify in the browser:
  - the scenarios "Readings fetched on start" and "River drawn at the newest reading";
  - the river's colours match brokan.xyz/buffalo at the same reading (compare screenshots of the same stretch);
  - the scenario "A gauge is missing a reading", with one gauge's reading removed from an intercepted response.
- [x] 3.2 Add the "River levels" block: the "as of" time in the browser's locale, the estimate disclaimer, and Refresh. Verify the scenarios "Time of the newest reading" and "Refresh".
- [x] 3.3 Add the slider, Play/Pause and the step buttons, with the debounced `applyEdits` redraw and playback that waits for each edit (D4). Time how long one step's redraw takes, and record it in `notes.md`. If it's too slow for playback, switch to the field-per-reading fallback and say so there. Verify the scenarios "Move back in time", "Play", "Play from the end" and "Step buttons at the ends".
- [x] 3.4 Add the failure state: a notice with Retry, the neutral renderer, and a disabled slider. Verify the scenarios "USGS unreachable" and "Retry succeeds", with requests to `api.waterdata.usgs.gov` blocked and then allowed.
- [x] 3.5 Pause playback on `PANEL_CLOSE`, keeping the slider position. Verify in the browser: start playback, close the panel, and confirm the river stops changing colour; reopen the panel and confirm the slider is where it stopped.
- [x] 3.6 Abort the fetch and clear the timers on disconnect. Verify the scenario "Removed while readings load" by removing the element from the console while the USGS request is throttled, and confirm no console errors.

## 4. Points of interest (`buffalo-river`; design D6, D10)

- [x] 4.1 (Replaced by 10.2.) Add `storage.ts` (`{ warningAcknowledged, poiTypes }` under `appStorageKey("buffalo-river")`, with unreadable values treated as unset). Add the "Points of interest" chip group, driving the layer's `definitionExpression` as in D10. Verify the scenarios "Show only bluffs", "Choice kept" and "Nothing chosen", and that `?app=default` doesn't see the stored value.
- [x] 4.2 Add the points-of-interest `popupTemplate`: name, type, side, and the description split into paragraphs (or a note that there's none), with a credit under the description when the point's data names a source. No point in Buffalo's data has a source, so the credit isn't checked in the app. Verify the scenarios "Point with a description" and "Point without a description", in light and dark mode.

## 5. Selecting a trip (`buffalo-river`; design D6, D7)

- [x] 5.1 Add the click handler: a filtered `hitTest`, Buffalo's state machine with downstream ordering, the access-point highlight, the dashed selection, `requestPanelOpen` on the first point, and removal on disconnect. Verify the scenarios "Pick a trip with the panel closed", "Selection on the map", "Waiting for the second point", "Start over", "Clear" and "Click on the river", and that clicking an access point opens no popup.
- [x] 5.2 Add the "Trip" block: put-in and take-out, distance, estimated time with the 2.5 mph note, the level band and its guidance at the newest reading, and a notice for a primitive access. Verify:
  - the scenarios "Trip summary", "Primitive access warning", "Level doesn't follow the slider" and "Trip without levels";
  - that Ponca Bridge to Kyles Landing shows the same distance as brokan.xyz/buffalo.

## 6. Trip details (`buffalo-river`; design D7, D9)

- [x] 6.1 Add `sun.ts` (D9). Verify sunrise and sunset at Ponca Bridge for 2026-03-20, 2026-06-21 and 2026-12-21 against NOAA's solar calculator: each must be within 5 minutes. Record the values in `notes.md`.
- [x] 6.2 Add the "Trip details" flow item: back keeps the trip, the date quick picks and a date picker (the coming weekend by default), the level for today or the "no forecast / no history" note, sunrise, sunset, latest launch, and days at 8 hours a day. Verify the scenarios "Open and go back", "Default date", "Sun times", "Latest launch", "Multi-day trip" and "Level only for today".
- [x] 6.3 Add the directions links (put-in, take-out, shuttle), the minimap (the whole river and the zoomed stretch, coloured with tokens), and the points of interest along the trip with miles from the put-in. Verify the scenarios "Directions" and "Points along the trip", and that the minimap reads well in light and dark mode and at 375x667.

## 7. The safety warning (`buffalo-river`; design D8)

- [x] 7.1 Add the `calcite-dialog` on `document.body` with Buffalo's two paragraphs and Acknowledge. It can't be closed by Escape, by clicking outside, or by a close button, and it's removed on acknowledge and on disconnect. Verify:
  - the scenarios "First visit" and "Return visit";
  - that it shows while the sidebar is collapsed, matches dark mode, and doesn't come back in this app after acknowledging;
  - that another app with `buffalo-river` asks again.

## 8. Documentation (`custom-components`; design D12)

- [x] 8.1 Write `extensions/buffalo-river/README.md`:
  - what it does and the data sources (the USGS gauges by id, and the path, access points and points of interest from brokan.xyz/buffalo);
  - the credit to brokan.xyz/buffalo, by its site only;
  - that it has no options, with a config entry to paste;
  - the note about Measure or Sketch in the sidebar (D6).

  Verify that pasting its config entry into a scratch 3D app shows the panel.
- [x] 8.2 In `docs/components/README.md`, link `extensions/buffalo-river/` as the full example after `hello-world`. Make the import rule in `viewer-api.md` and `sharing.md` the same, as in the spec. Verify the scenarios "Docs point to it" and "Same rule on each page", and the scenario "Uses only the viewer API" by grepping the folder's imports.
- [x] 8.3 List the API gaps found in `notes.md` (at least URL state and map-click coordination), each with what the port did instead. Verify that each gap names the spec scenario or task where it showed up.

## 9. Integration

- [x] 9.1 Run a full pass. Verify:
  - `npm run check` and `npm run build` pass;
  - in `npm run preview`, an app that doesn't use `buffalo-river` requests none of its chunks or data;
  - the scenarios "Without an API key", "Open from the catalog", "Credit" and "Close during playback";
  - light and dark mode, and 375x667 with the bottom bar;
  - no console errors besides the Calcite deprecation warnings that were there before.

## 10. Changes after review (`buffalo-river`; design D3, D10, D11, D14)

- [x] 10.1 Set the sample app's basemap to `osm`. Verify that the app opens on OpenStreetMap with no API key.
- [x] 10.2 Split the points of interest into one data set per kind in `data/pointsOfInterest/`, each shown as its own layer in a "Points of interest" group. Remove the chip filter and the stored `poiTypes`. Verify the scenarios "Show only bluffs", "Group off" and "Kinds in the legend", that the counts per kind add up to 151, and the scenario "Point with a description".
- [x] 10.3 Add the River gauges layer from the Living Atlas Live Stream Gauges service, filtered to the Buffalo River in Arkansas, with its own icon, label and popup. Verify the scenarios "Gauges on the map" and "Gauge popup".
- [x] 10.4 Replace `data/riverPath.json` with the NHD flowlines, joined and resampled every 42.5 m, and work out the gauges' places along the path from the path. Verify the scenario "The line follows the channel" against Buffalo's path at several stretches, that every segment gets a level, and that a trip, Trip details and the minimap still work.
- [x] 10.5 Add the Park boundary layer from the NPS boundary service. Verify the scenario "Park on the map", that it has no popup, and that removing the element removes it with the other layers.
- [x] 10.6 Update `README.md`, the app's description and these artifacts. Verify with `npm run check` and `npm run build`.
- [x] 10.7 Start the sample app at 1:300,000, centered on the river. Verify the scenario "Open from the catalog" at 1280x800.
- [x] 10.8 Start every point of interest layer (River gauges too) and the park boundary off, with the river and access points on. Verify the scenarios "Only the river at first", "Show only bluffs", "Gauges on the map" and "Park on the map".
- [x] 10.9 Add the layer list's `openGroups` option (`src/components/layerList.ts`, as the type's `configure`) and set it in the sample app. Document it in `docs/configuration.md`. Verify the scenarios "Points of interest open in the layer list", "Groups opened" and "Groups closed by default", and that the default checkbox appearance still applies.
- [x] 10.10 Add the Upper and Lower Buffalo Wilderness layers, filled from the Wilderness Connect service, off at first. Update `README.md`, the app's description and these artifacts. Verify the scenario "Wilderness on the map", that removing the element removes them with the other layers, and `npm run check` and `npm run build`.
- [x] 10.11 Add the Ponca Wilderness layer, and rename "Park boundary" to "Buffalo National River boundary". Update `README.md` and these artifacts. Verify the scenarios "Wilderness on the map" and "Park on the map", and that removing the element removes the new layer.
- [x] 10.12 Add Measure to the sample app in the bottom-left corner, expanded from a button. Update the README's map-clicks note and these artifacts. Verify the scenarios "Open from the catalog" and "Measure a stretch".
- [x] 10.13 Open every expand on the side the SDK would choose for its corner (`src/components/expand.ts`), so a bottom corner's component doesn't run to the map's edge. Verify the scenario "Bottom corner component clear of the map's edge", and Measure at the top right in half-dome.
- [x] 10.14 Add Fullscreen, Locate and Bookmarks (the river's sections) to the sample app. Verify the scenarios "Open from the catalog" and "Go to a section", each bookmark at 1280x800 with the sidebar open, and Locate at a simulated position.
- [x] 10.15 In a 3D scene, keep the camera on a bookmark the user adds or edits (`src/components/bookmarks.ts`). Update `docs/configuration.md`. Verify the scenario "Add a bookmark in a scene", after a reload too, and that a 2D app's added bookmark is unchanged.
