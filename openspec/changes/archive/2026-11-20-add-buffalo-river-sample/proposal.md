# Proposal

## Why

The extension system shipped in add-drop-in-extensions has one example, `hello-world`, and it was
designed alongside the API, so it can't show what writing a real component against that API is
like. brokan.xyz/buffalo is a working 3D app for planning float trips on the Buffalo River in
Arkansas. It colours the river by estimated water level from live USGS gauges, steps through the
last 48 hours, and plans a trip between two access points. Its author has given permission to
reuse its code and data. The port works from a local copy, with source recovered from its
source maps.

Porting it as an extension and a sample app gives the viewer a full example to point to. It also
puts the extension contract under real load.

## What Changes

- **`buffalo-river` component type (new),** an extension in `extensions/buffalo-river/`, 3D only
  and placed in a sidebar panel. When it's added to a scene it:
  - adds the Buffalo River, coloured by estimated level (Very Low, Low, Moderate, High, Flood),
    along with its 28 access points, about 150 points of interest, the park boundary and the Upper Buffalo, Ponca and Lower Buffalo wilderness areas. The
    river's line comes from the USGS National Hydrography Dataset, which follows the channel more
    closely than Buffalo's path;
  - fetches the last 48 hours of discharge readings from five USGS gauges and shows the newest
    reading's time;
  - has a time slider with play and step buttons that recolours the river for each hourly
    reading;
  - shows each kind of point of interest (streams, bluffs, hollows, trails, bridges, other) as its
    own layer, from its own data set, grouped in the layer list with the river's live USGS gauges
    from ArcGIS Living Atlas;
  - plans a trip: clicking two access points on the map selects a put-in and a take-out, opens
    the panel, highlights the river between them, and shows the distance, the estimated time and
    the level;
  - has a trip details view in the panel: a date picker (Today, Tomorrow, the coming weekend,
    or any date), sunrise, sunset, the latest launch time, the number of days the trip takes,
    directions to each access point and for the shuttle, a minimap, and the points of interest
    along the way;
  - opens a point of interest's description in the scene's popup;
  - shows a one-time safety warning that the user must acknowledge, remembered per app;
  - shows a notice with Retry when the gauge readings can't be loaded, and the rest of the
    component keeps working.
- **Buffalo River sample app (new).** `public/apps/buffalo-river.json`, listed in
  `apps/index.json`: a 3D scene with OpenStreetMap on world elevation, opened at Buffalo's
  starting view. It has the `buffalo-river` panel, a layer list, a legend and basemaps. Its
  description credits the original app by its site, brokan.xyz/buffalo.
- **Built-ins replace parts of Buffalo.** Buffalo's own buttons for compass, basemap, legend and
  layer toggles aren't ported. The scene's navigation, the basemap gallery, the legend and the
  layer list do those jobs.
- **Not in this change: share links.** Buffalo puts the trip in the URL (`?tripFrom=&tripTo=&date=`).
  The viewer API has no URL state for components, so links are left for a separate upstream
  change. Buffalo's debug replay tools aren't ported either.
- **Developer docs.**
  - `docs/components/` points to `buffalo-river` as the full example after `hello-world`.
  - `viewer-api.md` and `sharing.md` are corrected to give the same rule for what an extension
    may import.

## Capabilities

### New Capabilities

- `buffalo-river`: the Buffalo River component type and its sample app. Covers the river and its
  points, gauge readings and their failure, the time slider, the points-of-interest and gauge layers, the park boundary, the wilderness areas, trip
  selection and trip details, point-of-interest popups, the safety warning, and cleaning up when
  the component is removed.

### Modified Capabilities

- `map-components`: the `layer-list` type gains an `openGroups` option that shows group layers
  opened, so the sample app's "Points of interest" group is open at first.
- `map-components`: a component opened from an expand button lines up with its button's outer
  edge, so in a bottom corner it no longer runs down to the map's edge.
- `map-components`: in a 3D scene, a bookmark the user adds or edits keeps the camera's tilt and
  heading, where the SDK kept only the extent.
- `custom-components`: the repository ships a full example extension next to the
  `hello-world` template, and the docs point to it and state one rule for what extension code
  may import.

## Impact

- **New:** `extensions/buffalo-river/`, holding:
  - the manifest and the element;
  - the access-point and point-of-interest data, ported from Buffalo, with one data set per kind
    of point of interest;
  - the river path, from the USGS National Hydrography Dataset;
  - the level model and trip calculations;
  - a small sun-times module;
  - the point-of-interest icons;
  - a README.

  Also new: `public/apps/buffalo-river.json`.
- **Changed:** `src/components/registry.ts` and the new `src/components/layerList.ts` (the
  layer list's `openGroups` option), `src/components/expand.ts` (where an expand opens), `src/components/bookmarks.ts` (a scene bookmark's camera), `docs/configuration.md`, `public/apps/index.json` (the new app), `docs/components/README.md`,
  `docs/components/viewer-api.md`, `docs/components/sharing.md`.
- **No change to `src/`.** The component uses only the existing viewer API. Any API gap found
  while porting is noted for a later upstream change, not fixed here.
- **Dependencies:** none added. Sunrise and sunset come from a module in the folder, not the
  `suncalc` package.
- **External services:** the browser calls the USGS Water Data OGC API
  (`api.waterdata.usgs.gov`) with no key. Directions are links to Google Maps, opened in a new
  tab.
- **Size:** about 250 KB of river and point data, loaded only by apps that use the type.
- **Users:** other apps are unchanged.
