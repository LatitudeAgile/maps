# Notes

Browser checks were run on the dev server (`npm run dev`) with a throwaway Playwright script
(headless Chromium with SwiftShader WebGL, 1280x800 unless stated). Screenshots were looked at,
not only the script's output.

## 1. Folder and ported modules

- **1.1, scaffolder:** `npm run new:component -- --name buffalo-river --heading "Buffalo River"
  --icon water-drop --placements panel --views 3d --follows --saves --yes` wrote a folder that
  passed `npm run check` and showed in a scratch 3D app's sidebar with the right heading and icon.
  - Friction: the Calcite icon set has no river, boat or kayak icon. The closest match is
    `water-drop`. The scaffolder checked the name, which helped.
  - Friction: the template's `calcite-block` repeats the panel heading ("Buffalo River" twice),
    because the template uses the heading for the block too. It's minor, but every panel-only
    component made with the scaffolder will need to delete it.
- **1.2, data:** 5,488 path points, 28 access points and 151 points of interest. None of the
  points of interest is a placeholder at 0,0.
  - The point-of-interest "SVGs" in `recovered-source/images/` turned out to be Create React
    App's generated React wrappers, not SVG. The real files were copied from the deployed
    build's `static/media/`. The PNGs there are identical to the recovered ones.
  - Only one point of interest has a description ("Named after artist Thomas Hart Benton.").
    None has a `source`, so no description in the current data is credited to the Ozark
    Society. Buffalo's code supports that credit, but its data never uses it.

## 2. The river on the map

- **2.1, camera:** center [-92.81, 36.0] at scale 600,000 shows the river from Dixon Ford to
  Norfork, with the sidebar open or closed.
- **2.2:** all 5,487 segments are drawn, Buffalo's undrawn last segment included.
- **Console, not from this change:** the basemap gallery logs 401s for basemaps that need a key,
  in a build with no key. `half-dome`, which has the same gallery, logs the same errors.
- **2.4:** `arcgis-layer-list` and `arcgis-legend`, with no `layerInfos`, picked up the three
  layers added at runtime. The legend shows the river's five bands under "Estimated level", the
  two access-point symbols and the six point types. The selection layer is in neither. So the
  panel needs no key of its own.

## 3. Levels and the time slider

- **3.1, the API version:** Buffalo calls `/ogcapi/v0`. The API answered that, but its own
  `rel: "next"` links point to `/ogcapi/v1`, which answers the same request with the same data
  and with `Access-Control-Allow-Origin: *`. The port uses v1. This lowers the pre-release risk
  in the design's risk list rather than removing it.
- **3.1, page size:** a 48-hour request returned 964 items in one page, 36 short of the 1,000
  limit. That confirms D5's reason for following `next` links. No rate-limit headers came back.
- **3.1, against the live site:** at the same reading (Nov 19, 2026) and the same
  camera, with the points hidden, both apps show Very Low from Dixon Ford to about the middle of
  the river and Low below, changing at the same place.
- **3.1, a missing reading:** checked by importing `levels.ts` in the page through the dev
  server and intercepting the response. Ponca's previous reading was set to 900 in every run.
  With Ponca's newest reading dropped, the scores were identical to those with that reading
  replaced by 900, and different from the unmodified data. All three runs offered 48 readings
  with the same newest time.
- **3.3, timing (headless Chromium, SwiftShader):**
  - Moving the slider to its left end: the river was redrawn 780 ms later, which is the 500 ms
    debounce plus about 280 ms of `applyEdits` on 5,487 features.
  - Playback: a median of 741 ms per step (edit plus the 400 ms pause), with a maximum of
    2,160 ms.

  That's fast enough, so D4's field-per-reading fallback wasn't needed. The spec's "about every
  half second" is closer to 0.75 s on this software renderer. That's still faster than Buffalo,
  which debounced every play step by 500 ms as well.
- **3.3, ticks:** the slider has no tick marks. 48 ticks on a 290 px slider were unreadable, and
  Calcite 5.2 didn't recompute them when `max` changed (they bunched at the left). The "one stop
  for each hour" in the spec is the slider's step and snapping.
- **2.3:** with the USGS response held, the river is the grey "Level unavailable" line and the
  block shows its loading state. Once the response is released, the river switches to the level
  colours.
- **3.4:** with requests aborted, the panel shows the warning notice and "Unavailable", the
  river uses the grey renderer, the slider is disabled, and the access points still show.
  Retry, with the API reachable again, closed the notice, coloured the river and enabled the
  slider. The console shows the failed request and one `[buffalo-river]` warning with the cause,
  as intended.
- **3.5:** playback started from the left end, and the sidebar was collapsed at reading 5. Four
  seconds later the slider was still at 5. Reopening showed 5, with the Play button back.
- **3.6:** the element was removed from the console while a Refresh request was held. All four
  `buffalo-river-*` layers left the map at once, and nothing was logged when the response came
  or when the map was clicked afterwards.

## 4. Points of interest

- **4.1:** checked against what the layer view actually draws, not only the expression:
  - With local storage cleared, all six chips are selected and all six types are drawn.
  - Leaving only Bluffs gives `Type IN ('bluff')`, and only bluffs are drawn. After a reload,
    only Bluffs is selected and only bluffs are drawn.
  - Clearing Bluffs too hides the layer. Choosing Streams shows only streams.
  - The choice is stored as `viewer:buffalo-river:buffalo-river`. Nothing is stored for
    `?app=default`.
- **4.2, the spec was narrowed (with the user's agreement):** no point in Buffalo's data has a
  `source`, and only Benton Bluff has a description. So the "Credited description" scenario
  became "Point without a description". The popup still credits a source when the data names
  one, so text from the handbook added later would be credited. Checked in light and dark mode:
  - Benton Bluff shows "Bluff · River left" and its one sentence.
  - Beech Creek shows "Stream · River left" and "No description available."

## 5. Selecting a trip

- **5.1:**
  - With the panel closed, a click on Kyles Landing opened the panel showing it as the first
    point, with no stretch drawn.
  - A click on Ponca Bridge then made Ponca Bridge the put-in and Kyles Landing the take-out.
    Both ends were highlighted and the stretch was drawn.
  - Erbie started a new trip. A click on the river between access points changed nothing.
    Clear removed the stretch and the highlights.
  - No popup opened for any access point.
  - Clicking the same point twice is ignored, which Buffalo didn't do: it made a zero-length
    trip.
- **5.1, the stretch's look:** Buffalo draws its dashed selection under the river line and wider.
  In 3D that reads as a solid cyan outline on both sides of the level colours, not dashes over
  them. The port keeps Buffalo's look, and the spec scenario and design D3 were reworded to
  describe it.
- **5.1, SDK deprecations:** `geodeticLengthOperator`'s `isLoaded`, `load` and `execute`, which
  Buffalo used, log deprecation warnings in SDK 5.1. The port uses `geodeticLengthIsLoaded`,
  `geodeticLengthLoad` and `geodeticLengthExecute`.
- **5.2:**
  - Ponca Bridge to Kyles Landing shows 10.42 miles and 4 hr 10 min, the same as Buffalo's own
    trip page (`?tripFrom=Ponca Bridge&tripTo=Kyles Landing`).
  - Dixon Ford to Boxley Bridge shows the primitive-access warning naming Dixon Ford.
  - With the slider moved to its left end, the trip's level stayed at the newest reading's
    (Very Low).
  - With the USGS requests blocked, a trip shows its distance and time, with the level as
    "Unavailable".

## 6. Trip details

- **6.1, sun times at Ponca Bridge (36.0209, -93.3553), against NOAA's calculator:** NOAA's own
  `getJD` and `calcSunriseSet` were called on gml.noaa.gov/grad/solcalc/ in the browser, in UTC,
  and `sun.ts` was imported through the dev server.

  | Date | Sunrise, `sun.ts` / NOAA | Sunset, `sun.ts` / NOAA |
  |---|---|---|
  | 2026-03-20 | 12:16.8Z / 12:16.8Z | 00:25.3Z (+1 day) / 00:25.3Z |
  | 2026-06-21 | 10:57.0Z / 10:57.0Z | 01:33.6Z (+1 day) / 01:33.6Z |
  | 2026-12-21 | 13:20.3Z / 13:20.3Z | 23:02.9Z / 23:02.9Z |

  Every difference is under 0.01 minutes; the spec allows 5.
- **6.2** (browser time zone America/Chicago; today was Thursday 2026-11-19):
  - Trip details opened for Ponca Bridge to Kyles Landing with Sat, 11/21 chosen. With the clock
    fixed to Wednesday 2026-11-18, it was also Sat, 11/21.
  - Today shows "Very Low", its guidance, and the reading time.
  - Sat, 11/21 and Dec 21 say there's no forecast. Nov 10 says there's no history. Each adds
    the current level.
  - Sat, 11/21: daylight 6:56 AM to 5:02 PM, launch by 12:52 PM, which is sunset minus 4 hr 10 min.
  - Dec 21: 7:20 AM to 5:02 PM. NOAA gives a sunset of 5:02.9 PM; minutes are truncated, as
    `toLocaleTimeString` does.
  - Ponca Bridge to Buffalo Point: 92.86 miles, 37 hr 9 min, "plan for 5 days".
  - Back returns to the home page with the trip still selected.
- **6.2, scroll position:** the panel kept its scroll position from the Trip block, so the page
  opened with its header and Back button out of view. It now scrolls the flow to its top when it
  opens.
- **6.3:**
  - The put-in's directions link opened
    `https://www.google.com/maps/dir/?api=1&destination=36.0209…,-93.3552…` in a new tab, and the
    viewer stayed on its page.
  - Ponca Bridge to Kyles Landing lists 20 points of interest in downstream order. The first six
    are shown until "Show all 20". Ponca Creek and Leatherwood Creek are "At the put-in".
  - Each row shows the side of the river, the miles and the paddling time from the put-in. The
    spec asks for miles; Buffalo showed the time.
  - The minimap is checked in light mode at 1280x800 and in dark mode at 375x667.

## 7. The safety warning

- **7.1:** with local storage cleared, the warning showed on load while the sidebar was still
  collapsed.
  - It stayed open after Escape and after a click outside it, and it has no close button.
  - Acknowledge removed it and stored `{"warningAcknowledged":true}` under
    `viewer:buffalo-river:buffalo-river`, and it didn't show again after a reload.
  - A scratch app with the same type asked again.
  - It follows dark mode.
  - It's removed if the element is removed first, so a left-over dialog can't block the page.

## 8. Documentation

- **8.1:** the README's config entry is the one `scratch-br.json` uses (a 3D app with
  `{ "id": "river", "type": "buffalo-river" }`), which showed the panel in the 1.1 and 7.1 checks.
- **8.2:**
  - `docs/components/README.md` lists `buffalo-river/` in the folder sketch, and adds a fourth
    "Where to start" step that links to it after `hello-world`.
  - `viewer-api.md` and `sharing.md` now both name the same three sources (`"viewer"`, `@arcgis/`
    and `@esri/` packages, files in the folder). Both say that any other package has to be added
    to the viewer's `package.json`, after which the folder works only where that package is.
  - A grep of every import in `extensions/buffalo-river/` found no other source.

## 9. Integration

- **9.1:** `npm run check` and `npm run build` pass.
  - The component builds as one lazy chunk, `buffalo-river-*.js` (268 kB, 100 kB gzipped,
    data included), plus the two access-point PNGs. The point-of-interest SVGs are inlined as
    data URIs.
  - The build's dynamic-import warning is about `src/map/itemMap.ts`, which this change doesn't
    touch.
- **9.1, keyless build:** the scenarios were run against a build made with
  `VITE_ARCGIS_API_KEY=` (the key from `.env.local` doesn't appear in its output), served by
  `vite preview`:
  - `?app=default` requested nothing of the component: no chunk, PNGs or USGS request.
  - Apps panel, then Buffalo River: the page shows the description with the brokan.xyz/buffalo
    credit, and "Open app" opened it. The warning showed, and the sidebar has Buffalo River,
    Layers, Legend and Basemaps (plus Apps and settings).
  - Only then were the chunk, the two PNGs and the USGS request loaded. No sign-in dialog, and
    all three layers loaded and showed.
  - Close during playback, with a trip from Ponca Bridge to Kyles Landing: the slider stayed at
    reading 5 and the stretch stayed drawn. Reopening showed the same reading and trip.
  - Light and dark mode at 1280x800. At 375x667, the warning fills the screen with Acknowledge at
    the bottom, the panel sits above the bottom bar, and the document doesn't scroll.
  - No console errors besides the basemap gallery's 401s (see section 2).
  - Three warnings, none from this change:
    - Directions being left out without a key, in `?app=default`;
    - Calcite's `collapsible` deprecation;
    - Calcite's "The specified value "undefined" cannot be parsed", which a separate run showed
      is logged while `?app=default` loads, before the Apps panel is opened.

## API gaps found while porting (D12)

None of these was fixed here. Each says where it showed up and what the port did instead.

1. **URL state.** Buffalo puts the trip and date in the URL (`?tripFrom=&tripTo=&date=`) so a
   trip can be shared. The viewer API has no way for a component to read or write its own URL
   parameters next to `?app=`. The port has no share links, a scope decision in the proposal. A
   later change could add per-component URL state under a prefix, such as
   `?buffalo-river.trip=...`.
2. **Map-click coordination.** The trip picker listens to every map click and ignores those that
   miss an access point (D6, task 5.1). Nothing tells it that Measure or Sketch is using the map,
   so a click on an access point while measuring also picks a trip. And because of
   `requestPanelOpen`, it switches a sidebar Measure or Sketch panel away. The README warns about
   this, and the sample app has neither tool. A later change could add a "map tool is active"
   signal, or a way to claim map clicks.
3. **An app-level dialog.** The safety warning has to show before the panel is ever opened, and a
   panel's element is created while the sidebar is collapsed (task 7.1). The viewer API has no
   way to show a modal over the app, so the port appends a `calcite-dialog` to `document.body`
   and removes it itself. It works, but the API doesn't cover it. Escape in the viewer's sidebar
   isn't affected, because the warning can't be closed by Escape.
4. **Scrolling the panel.** When the panel shows a second page (Trip details, task 6.2), the
   sidebar panel keeps its scroll position, so the new page opened scrolled down. The port calls
   `scrollIntoView` on its own `calcite-flow`. A panel-level "scroll to top", or resetting the
   scroll when a component swaps its content, would be cleaner.

Not API gaps, but upstream fixes that came up:

- **The scaffolder** repeats the panel heading as the template block's heading (task 1.1).
- **`appStorageKey` and stored objects:** `JSON.stringify` drops a key whose value is `undefined`,
  so `poiTypes` disappears from storage until it's set. That's harmless here because unset means
  every type, but it's worth a line in `guides/saving-state.md`. (`poiTypes` itself went in 10.2; the
  point about `undefined` still stands.)
 In local time that's 7:17 AM to
  7:25 PM on Mar 20 (CDT), 5:57 AM to 8:34 PM on Jun 21 (CDT), and 7:20 AM to 5:03 PM on Dec 21
  (CST).

## Changes after review (section 10)

Checked on the dev server, with no API key, on 2026-11-19.

- **Basemap (10.1):** the app opens on OpenStreetMap. The only console errors are the basemap
  gallery's 401s for keyed thumbnails, which were there before.
- **Points of interest (10.2):** the split gives Streams 67, Bluffs 43, Hollows 24, Trails 2,
  Bridges 6 and Other 9, which is 151. Section comments from Buffalo's file (BOXLEY, PONCA and so
  on) are kept in each data set. The layer list shows Access points, Points of interest (River
  gauges, Streams, Bluffs, Hollows, Trails, Bridges, Other), Buffalo River and Park boundary.
  Clearing a layer hides its points. Benton Bluff's popup is unchanged. The panel now has only
  River levels and Trip.
- **Gauges (10.3):** `name LIKE 'Buffalo River%'` alone also returned five gauges in Tennessee,
  Minnesota and Mississippi, so the filter adds `, AR`. Six gauges show, labelled "Boxley gauge"
  to "Harriet gauge" and "Carver Access near Hasty gauge". Carver's last reading in the service is
  4,320 hours old; it's shown anyway, and its popup has no flow. The Boxley popup showed 12.4 cfs,
  1.92 ft and the reading time, with the USGS link.
- **River path (10.4):** NHD's 363 Buffalo River flowlines chain cleanly (one start, one end, no
  divergences), 239.8 km against Buffalo's 233.6 km. Buffalo's path strays from NHD by 9 m at the
  median, 32 m at the 90th percentile and 174 m at most. Over satellite imagery at Benton Bluff,
  Ponca, Hasty and Buffalo Point, the NHD line sits on the channel where Buffalo's cuts corners.
  OpenStreetMap's own river line differs from both in places, so it isn't a reference. All 5,643
  segments get a level. Gauge places along the path, worked out from the path, came within 100 m
  of Buffalo's constants on Buffalo's own path (Pruitt 234 m). Ponca Bridge to Kyles Landing is
  now 10.69 miles and 4 hr 17 min (10.42 miles on brokan.xyz/buffalo). Trip details and its
  minimap render as before.
- **Park boundary (10.5):** one feature, Buffalo National River, draws as a faint green fill under
  the river with no popup. Removing the element removes all twelve of its layers, the group's
  children included, with no console errors.

Second round (10.7 to 10.9), same day:

- At 1:300,000 the old center, [-92.81, 36.0], cut off the river above Boxley. Centered at
  [-92.95, 36.0], the whole river fits at 1280x800, from Dixon Ford to the White River.
- At start, only River gauges is visible in the group; the access points, river and park boundary
  stay on. The layer list opens "Points of interest" with all seven layers listed, and its
  appearance is still `checkbox`. In redlands-parks, which has a layer list with no options, the
  groups stay closed and the appearance is unchanged.
- Opening a group isn't something an extension can do: only the layer list's
  `listItemCreatedFunction` can, so it's a layer list option rather than part of the extension.
- After review, River gauges and the park boundary start off too: the app opens on the river and
  its access points only.
- Wilderness areas (10.10): the Upper Buffalo comes back as one ring after the union, spanning
  -93.471 to -93.384; the Lower Buffalo has four rings, -92.562 to -92.400. Both line up with
  OpenStreetMap's own wilderness labels, including its "Upper Buffalo Wilderness (NPS)".
- Ponca Wilderness (10.11) is feature 85's one part between -93.38 and -92.8 longitude. The park
  boundary layer is now titled "Buffalo National River boundary".

Bookmarks in a scene (10.15), 2026-11-20:

- Before: added at tilt 70, heading 120, the saved viewpoint was an extent with rotation 240 and
  no camera; going back gave tilt 0.5, heading 120. After: the viewpoint has the camera, and going
  back, before and after a reload, gives tilt 70, heading 120, at the same camera position.
- The river sections set no tilt, so they keep the current tilt and heading (65 and 40 stayed
  65 and 40 at Ponca to Kyles).
- In redlands-parks (2D), an added bookmark is still an extent with no camera, and going back
  works.
