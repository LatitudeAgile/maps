# Notes

Browser checks ran on the dev server (`npm run dev`, with the key from `.env.local` unless a
check says otherwise), driven by throwaway Playwright scripts in the session scratchpad, headed.
Scratch apps were `public/apps/zz-*.json` (a 2D OpenStreetMap app over Los Angeles with the
sample US cities layer) and were deleted afterwards.

## 1.2 Expand validation

All pass:
- "Invalid mode": `components[0].expand.mode: Expected one of: auto, floating, drawer.`
- "Invalid expand value": `components[0].expand: Expected true, false, or a settings object, such
  as { "icon": "print" }.`
- "Unknown expand setting": no config error, one console warning,
  `components[0].expand.colour: Unknown setting; it is ignored.`
- "Expand on a panel": one warning, `components[0].expand: Only used with a corner placement; it
  is ignored.`, and Legend is a sidebar icon with no expand on the map.
- "Button type": `components[0].expand: The "home" component can't open from an expand. These
  can: …` with the expandable types in registry order.
- "Expand turned off on a button type": Home is a plain button in the top-right stack.

## 1.3 `listOf`

Spec fix during apply: design D8 puts an unknown value's error at its index (`formats[0]`), as
"Invalid format" says, but "Invalid tools" put `["volume"]`'s error at `options.tools`. The
scenario is split: "Invalid tools" keeps the empty list and the duplicate (error at
`options.tools`), and a new "Unknown tool" puts `["volume"]` at `options.tools[0]`.

## 2.1 to 2.3 Expand on the map and the bridge

All pass, no console errors:
- "Print behind a button at the top right": the top-right stack is `arcgis-home, arcgis-expand,
  arcgis-expand`. Print isn't visible until its button is pressed, then the whole form shows in
  the popover next to the button (Layout, Map only, Exports tabs, Export button).
- "Default icon and tooltip": `print` / "Print"; the expand's `label` is "Print" too.
- "Own icon and tooltip": `information` / "Map key". "Custom type": `code` / "Hello", and the
  opened hello-world shows the map's center (`-118.25, 34.05`), so it finds the view.
- "Expand keeps its place in the corner": Home's top 16 px, the legend's button 100 px.
- "Close with Escape": closed, and focus is on the legend's expand (its inner `calcite-action`).
- `window.app.getComponent("print").element` is the `arcgis-print`, not the expand.
- "Open at startup", "Same corner", "Different corners", "No group".
- "Drawer mode": the legend opens in a `calcite-sheet`, not the popover. For a bottom-right
  expand the SDK puts the sheet along the bottom edge, with a scrim over the map and sidebar.
  The scenario said "along the side"; it now says "along an edge", and the guide says so.
- Events, recorded by wrapping `dispatchEvent` before the page loads:
  - "Open at startup is told": exactly one `open` for the `expanded: true` expand.
  - "Told on open and close" (expand): button, Escape, button, button gives open, close, open,
    close.
  - "Asking to open" (expand): with the legend open in the same corner, the request from
    hello-world opens its expand and closes the legend; the sidebar stays collapsed. The SDK
    sends the opening expand's change first, so the events came as `hello:open`,
    `legend:close`: the order across expands isn't promised (design D4).
  - Sidebar, unchanged: "Told on open and close" (open, close on a switch, then open, close),
    "Asking to open", and "Corner components aren't told".

## 2.4 Corner styling

The SDK 5.2 `::slotted` lists are in `@arcgis/map-components/dist/chunks/slots.js`. The shadow
list includes `arcgis-expand`, `arcgis-fullscreen`, `arcgis-bookmarks`,
`arcgis-coordinate-conversion`, `arcgis-print` and `arcgis-navigation-toggle` (the last two were
missing from `style.css`, and are added), and not `arcgis-scale-bar`. The panel-width list
includes `arcgis-print` and `arcgis-bookmarks`. `viewer-measure` gets both, like the legend.

At 1280×800 and 375×667, top-right and bottom-right: the expand's shadow equals Home's
(`rgba(0, 0, 0, 0.3) 0px 1px 2px 0px`), both are 32 px wide, and their right edges match (0 px).

## 2.5 Popover size and phones

Print and legend (legend over the sample USA map-image layer) in expands, top-right and
bottom-right:
- 1280×800: popovers next to the button, nothing cut off. Print is 507 px tall (top 1 to 508 in
  the top-right; 292 to 799 in the bottom-right); with Advanced options open it is 540 px and
  still fits. All three tabs (Layout, Map only, Exports) and the Export button show.
- 375×667, `mode: "auto"`: the SDK uses a sheet when the view's `widthBreakpoint` is `xsmall`
  (544 px or less; read in `arcgis-expand`'s `_displaySheet`). The sheet rises from the bottom
  over the sidebar's bottom bar (bar 617 to 667, sheet down to 667) with a scrim and a close
  button, until closed. The whole print form shows (top 160); with Advanced options open the
  sheet is 583 px and the Export button is reached by scrolling inside it.
- 375×667, `mode: "floating"`: print opens next to its button (x 74 to 374, y 55 to 475) and
  scrolls inside the popover; the bottom bar stays visible.
- No height cap was needed: nothing was out of reach at either size. The phone note (sheet over
  the bar; `floating` to keep it in view) is in the configuration guide's expand section.

## 2.6 Guide

Followed `docs/custom-components.md` with a scratch copy of `hello-world` as `my-component`
(registered with `expandable: true`, open and close listeners as in section 6 writing to an
attribute): placed `top-right` with `"expand": true`, its button opens it showing the map's
center, Escape closes it, and its listeners ran open then close. The same type in a panel was
told open. Then the copy and its registry entry were deleted. The guide's Escape note about a
component's own dialog or popover still speaks of panels only: that case wasn't checked in an
expand.

## 3.1 to 3.3 The measure component (2D)

Checked in a scratch 2D app (Los Angeles, OpenStreetMap, sample cities layer), `measure` as a
panel, and as a top-right expand. Points are clicks on the map; the last is a double-click.
- Validation: "Invalid tools" (`[]`: `components[0].options.tools: Expected a list of
  distance, area, each at most once, such as ["distance"].`; `["area", "area"]`: the same
  start, then `"area" is listed at [0] and [1].`), "Unknown tool"
  (`components[0].options.tools[0]: Expected one of: distance, area.`), "Invalid unit"
  (`components[0].options.unit: Expected one of: imperial, metric.`).
- "Both tools by default" (Distance, Area switch), "One tool" (`["area"]`: no switch, only the
  area tool; `["distance"]` likewise), "Measure a distance" (`1.58 mi`), "Measure an area"
  (`Area 27.79 mi²`, `Perimeter 21.22 mi`).
- Units: the SDK picks the unit within the system by size. With `metric`, a 2.5 km line shows
  `2,535.94 m` and a 5 km line `5.08 km`; with `imperial`, 5 km shows `3.15 mi`. The scenarios
  said "about 2 km"; they now say "about 5 km". "Imperial by default" and "Metric" pass at 5 km.
- Clear: "Nothing to clear" (disabled on open), enabled once measured, "Clear both tools"
  (both `measured` to `ready`), "Clear a finished measurement" (disabled after), "Measure again
  after clearing".
- Hidden tool: after switching to Area, the finished distance stays drawn on the map (its line
  and label show beside the area in the screenshot), and its state stays `measured`. `hidden` on
  the inactive element is enough; the design's fallback isn't needed.
- "Close with a finished measurement" (panel): the line stays while the panel is closed, and
  the reopened panel shows its length with Clear enabled.
- "Switching tools stops a measurement in progress": the distance in progress goes from
  `measuring` to `ready`, the finished area stays `measured`.
- "Close during a measurement" (corner expand): `measuring`, then `ready` once the expand is
  closed, still `ready` after two map clicks, and a click on a city opens its popup ("Cities:
  Lennox"). After `clear()` the tool takes no clicks, so the `interactionDisabled` fallback isn't
  needed.
- No console errors.

Layout: the SDK tool has no side padding outside the map, so the switch and Clear now share one
padding with it (`.measure` padded, not its parts). In an expand the SDK sizes only its own
components, so `viewer-measure` gets `min-width` of the panel width there (min, not width, so a
sheet stays full width).

**Phones, found during apply:** with `mode: "auto"` at 375×667, the expand opens a modal sheet,
and a tap on the map lands on its scrim: the sheet closes (and the measurement in progress is
stopped) instead of a point being added. With `floating`, the tap adds the point. So the
registry gained `expandMode`, the expand mode when the entry doesn't set one, set to
`floating` for `measure` (and for `coordinate-conversion` in 4.4, whose capture mode needs map
taps too). Spec ("Expand settings are checked", new scenario "Measure floats on a phone"),
design D3 and the configuration guide say so. "Measure floats on a phone" passes: with
`"expand": true` the tap moves the tool on (`measuring` stays, the expand stays open), and with
`"mode": "auto"` the old behavior is still there for anyone who asks for it.

## 3.4 Measuring in 3D

- "Distance in a scene": a copy of City Scene with a `measure` panel. With `hitTest`, a pixel on
  a San Francisco building and one on the ground beside it were measured: `Direct 476.27 ft`,
  `Horizontal 473.85 ft`, `Vertical 47.92 ft` (labels in 5.2 are Direct, Horizontal and
  Vertical). The area tool in the same scene: `Area 0.19 mi²`, `Perimeter 1.78 mi`.
- "Measure in a web scene": the public web scene `579f97b2f3b94d4a8e48a5f140a6639b` with a
  `measure` panel. Validation passes, the sidebar has the Measure icon, the panel holds
  `arcgis-direct-line-measurement-3d` and `arcgis-area-measurement-3d`, and both tools reach
  `measured`. No console errors.
- The City Scene copy logged 401s and "Failed to load basemap" for basemaps `…-basemap-9` to
  `-13`. The shipped City Scene logs the same ten errors with no measure entry, so they aren't
  from this change (noted for 6.1).

## 4.1 Fullscreen

- "Invalid target": `components[0].options.target: Expected one of: app, map.`
- "Fullscreen in a panel": `components[0].placement: The "fullscreen" component supports only:
  top-left, …, bottom-end, none.`
- "App fullscreen": with the Legend panel open, pressing it makes `calcite-shell` the
  fullscreen element; the icon bar shows and the Legend panel stays open.
- "Map only": `target: "map"` makes `arcgis-map` the fullscreen element, without the sidebar.
- "Leave fullscreen": **Escape couldn't be driven.** A key event sent by Playwright (through the
  DevTools protocol) reaches the page, not the browser's own fullscreen handling, so it didn't
  leave fullscreen. Pressing the button again did (`document.fullscreenElement` back to null).
  Leaving fullscreen on Escape is the browser's own behavior under the Fullscreen API, not the
  viewer's; a person pressing Escape is the check left.
- No fullscreen support (`document.fullscreenEnabled` forced false and `requestFullscreen`
  removed before load): the component's state is `unsupported`, pressing it does nothing, and
  no error is logged.

## 4.2 Scale bar

- "Scale bar with placement omitted": `components[0].placement: The "scale-bar" component
  supports only: top-left, …, bottom-end.` "Scale bar in a config-built scene":
  `components[0].type: The "scale-bar" component works only in 2D maps.`
- "Imperial by default": the bottom-left stack holds the scale bar, labeled `5 mi`.
- "Updates on zoom": two levels in, `5 mi` becomes `5,000 ft`.
- "Both units": `dual` shows `5 km` and `5 mi`. No console errors.

## 4.3 Bookmarks

Web map with bookmarks for the check: **`aa1d3f80270146208328cf66d022e09c`**, "City of Redlands
Parks", public, owned by `jsapi_team`, with 10 bookmarks (Smiley Park first). Found with an
anonymous ArcGIS Online search and checked against its item data.
- "Go to a bookmark": an app with that item and a `bookmarks` panel lists its bookmarks;
  choosing Smiley Park puts the view's center on the bookmark's (-117.1842, 34.0533).
- "Add a bookmark" (config-built app, no options): the add and edit buttons are both on
  (`showEditBookmarkButton` follows `showAddBookmarkButton`). Added "Trailhead", moved the map
  about 1.25° east, chose "Trailhead": back to the starting center (-118.250).
- "Gone after a reload": after a reload the list is empty.
- "No bookmarks": with `showAddBookmarkButton: false`, it shows "No bookmarks. Add bookmarks
  to your map and they will appear here.", no add button, and no console error.

## 4.4 Coordinate conversion

Reading the 5.2 view model (`CoordinateConversionViewModel.js`) showed the design's
`Conversion` import isn't needed: removing a format from `formats` removes its conversions and
adds a default one (`xy` if offered, else the first) when none is left, and restoring stored
state adds a conversion only for a format that is offered. The hook only sets `mode` and trims
`formats` once the component is ready. Design D7 and its storage risk are updated; nothing in
the change imports from `widgets/`.

- "Invalid format": `components[0].options.formats[0]: Expected one of: xy, dd, ddm, dms, mgrs,
  usng, utm, basemap.`
- "Live coordinates": the XY conversion follows the pointer (`-118.2960°, 34.1069°`, then
  `-118.0900°, 34.0215°`).
- "Capture a point": a click shows `-118.2273°, 34.0784°` and adds one graphic, the marker.
- "Limited formats": `formats` is `dd, mgrs`, the input format list offers DD and MGRS only, and
  the starting conversion is DD.
- "Go to typed coordinates": **the scenario's input changed.** Typed as `39.74 -104.99`, the
  SDK's DD parser dropped the sign and went to 104.99° E. Typed in its own form,
  `39.74N 104.99W`, with Go to location checked, the map centered on -104.9900, 39.7400. The
  scenario now uses `39.74N 104.99W`.
- Stored conversions: with all formats, MGRS and UTM conversions were added; a reload restored
  `xy, mgrs, utm` (session storage). With `formats: ["dd", "utm"]` in the config and another
  reload of the same tab, only `utm` was left: the stored MGRS and XY conversions were dropped.
- "No service requests" (second dev server with `VITE_ARCGIS_API_KEY` empty): in capture mode
  with MGRS, USNG and UTM conversions added, a click shows `11S LT 86758 71533` (MGRS and
  USNG) and `11S 386758 3771533` (UTM). The only hosts requested during the whole session were
  js.arcgis.com (SDK assets), the sample layer's server and the OpenStreetMap tiles; no
  geometry service, and nothing but local modules after the click.
- No console errors.

## 4.5 Icons, the type list and both views

- Icons in `@esri/calcite-ui-icons`: `measure`, `full-screen`, `actual-size`, `bookmark` and
  `coordinate-system` all exist. The last four are the SDK components' own defaults where they
  have one (`arcgis-scale-bar` uses `actual-size`, bookmarks `bookmark`, coordinate conversion
  `coordinate-system`); `arcgis-fullscreen` has none, so `full-screen`.
- "Unknown component type": the error lists all twenty types, `measure` and
  `coordinate-conversion` among them. "Button type" now lists the nine expandable types.
- "Both views" (modified): a config-built scene (`"view": "3d"`) with home, zoom, fullscreen,
  measure (expand), coordinate-conversion, search, legend, layer-list, basemap-gallery and
  bookmarks passes validation and creates all of them. Measure holds the 3D tools, both
  `ready`; coordinates follow the pointer (`-122.39244°, 37.78800°`); fullscreen and bookmarks
  are `ready`.
- Console: the only errors are 401s from `basemapstyles-api.arcgis.com` for the basemap
  gallery's `arcgis/*` styles. The shipped `default` and `city-scene` apps get the same 401s,
  so the key in `.env.local` is being refused by the basemap styles service (expired, or
  without that privilege). Not from this change; it means "with a key" checks here ran with a
  refused key.

## 5.1, 5.2 Sample apps

Checked on both dev servers, with the key and without it:
- LA Trails: top-right holds fullscreen, then the print, measure and coordinates expands;
  bottom-left the scale bar (`5,000 ft`); bottom-right home, locate, zoom as before. The
  sidebar has no Print icon. With measure open, opening print closes measure. Export from the
  corner print (Layout, PDF) lists `untitled.pdf` under Exports, with and without the key. (The
  check script looked for an `<a>` link and missed it; the screenshots show the file listed.)
- City Scene: top-right reads compass, navigation, then the measure expand. Measure opens next
  to its button and a two-point distance in the scene reaches `measured`.
- No console errors without the key. With the key, the only errors are the basemap gallery's
  401s from `basemapstyles-api.arcgis.com/…/styles/v2/webmaps/arcgis/*` (see 4.5); the web
  map's own basemap loads with the key.

## 6.1 Integration

`npm run check` and `npm run build` pass. The build's one warning (`WebMap.js` dynamically
imported by `src/map/itemMap.ts` but also statically by `arcgis-map`) is about a file this
change doesn't touch.

Every shipped app (`default`, `field-notes`, `web-map`, `city-scene`) at 1280×800 and 375×667,
on the dev server with the key and on a second one with `VITE_ARCGIS_API_KEY` empty: all 16
load with no config error and a map.
- "Default layout": bottom-right reads home, locate, zoom, top to bottom, right edges equal
  (0 px), and top-left holds only the title box, at both sizes and with and without the key.
- "Default panels with a key": Search, Directions, Layers, Legend, Basemaps, Sketch, Print.
  "Default panels without a key": Search, Layers, Legend, Basemaps, Sketch, Print.
- Console: no errors without the key. With the key, the only errors are the basemap gallery's
  401s from the basemap styles service (2 to 12 per app; see 4.5), which happen without this
  change too.
