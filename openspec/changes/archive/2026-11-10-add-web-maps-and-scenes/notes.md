# Notes

Browser checks ran on the dev server (`npm run dev`, with the key from `.env.local`; a second
server with `VITE_ARCGIS_API_KEY` set empty for the no-key checks), driven by throwaway
Playwright scripts in the session scratchpad, headed. Scratch apps were `public/apps/zz-*.json`
and were deleted afterwards.

## 1.1 Map validation

All ten error scenarios show the config error with the expected path and message, and no map
element is created: "Malformed id", "View set with an item", "Both set with an item", "Neither
set", "No basemap without an item", "Invalid view", "Ground in a 2D app", "Unknown ground",
"Out of range" (tilt 120), "Tilt in a 2D app". "Item alone is enough" shows no config error,
and "Minimal config" opens a 2D map.

## 1.2, 1.3 Layer and component view checks

"Scene layer in a 2D app" fails at `layers[0].type` with `The "scene" type needs "view":
"3d".`, "Scene layer with an item" passes validation, and "Print in a config-built scene" fails
at `components[0].type` with `The "print" component works only in 2D maps.`

## 1.4 Docs

The two messages quoted under "Error messages" still match `src/config/map.ts`.

## 2.1 Reading the item

What ArcGIS Online answers anonymously (checked with curl):
- `41281c51f9de45edaf1c8ed44bb10e30`: Web Map, public ("LA Parks and Trails Map (styled with
  popups)"). `579f97b2f3b94d4a8e48a5f140a6639b`: Web Scene, public.
- `00000000000000000000000000000000` is a real public Feature Service item, handy for "wrong
  type". `1111111111111111111111111111111a` doesn't exist: `{"error":{"code":400,"messageCode":
  "CONT_0001","message":"Item does not exist or is inaccessible."}}`.

Browser checks (each within about 1 s, no map element, no sign-in dialog):
- "Item shared only with an organization": no org-only item was at hand, so the item request was
  answered with ArcGIS Online's anonymous reply for one (`code 403`, `GWM_0003`) by request
  interception. Error names the id and says it must exist and be shared publicly.
- "No such item": same error, naming the id.
- "Other apps are still reachable": the Apps panel opens from the otherwise empty sidebar, and
  Open on Field Notes loads it.
- "Feature service item": `Item "000…0" is a "Feature Service", not a web map or web scene.`
- "Portal unreachable": item requests aborted; the "could not be reached" error shows in 0.8 s.

Seen, not fixed: with no map, the sidebar insets aren't tracked, so an open Apps panel covers
the left part of the item error. Closing the panel shows it whole.

## 2.2 Building the item's map (D2 probe)

**Probe result: the interceptor approach works, so D2's primary approach is used** (no
fallback). With `esriConfig.request.interceptors` answering the item URL and the data URL (exact
match, any query) from the JSON `readMapItem` already has, `new WebMap({ portalItem })` and
`new WebScene({ portalItem })` load from it: the network log has exactly one request each for
`/content/items/<id>` and `/content/items/<id>/data` (the viewer's own read), for both the web
map and the web scene.

Browser checks, with the key:
- "Public web map" (`41281c51…`): `arcgis-map`, 2D, opens on the web map's Malibu view, its four
  layers listed by title, and clicking a trailhead opens the web map's own "Trailhead" popup. No
  sign-in dialog.
- "Public web scene" (`579f97b2…`): `arcgis-scene`, 3D, camera tilt equal to the web scene's
  saved camera (49.1°), with the web scene's layers and ground. No sign-in dialog.

Found: the web map's basemap, "Outdoor (for Developers)", has its style on `www.arcgis.com`
but its tiles and service on `basemaps-api.arcgis.com`, whose service metadata answers `499
Token Required` without a key (tiles answer 200). So a host check on `styleUrl` alone misses it;
see 2.3.

## 2.3 Item basemaps without a key

Host list checked against Map Viewer's basemaps: the regular vector basemaps ("World
Topographic Map", "World Street Map") take tiles from `basemaps.arcgis.com`, which is public, so
they're kept without a key. The "for Developers" basemaps use `basemaps-api.arcgis.com` through
their style's sources, so detection reads the style (design D3, updated).

Two things found while checking, both fixed and written into design D3:
- Setting the element's `basemap` after handing it the item's map did nothing: the replacement
  basemap is now set on the WebMap itself, after it has loaded.
- A 401 on the item's basemap left the basemap `loaded` (only its layer failed), so no fallback
  happened: `createMap` now also watches the base layers' `loadStatus`.

Browser checks:
- "Web map on a styles basemap without a key" (no-key server, `41281c51…`): OpenStreetMap with
  the web map's four layers, no notice, no sign-in dialog, one console info naming "Outdoor (for
  Developers)", and no request to any of the three basemap API hosts.
- "Item basemap that needs no key" (no-key server, Esri's "Imagery" web map `86de95d4…`): its
  own `World_Imagery` basemap.
- "Key rejected for the item's basemap" (key server, the three hosts answered 401): OpenStreetMap
  with the web map's layers, no error notice, one console warning naming "Outdoor (for
  Developers)".
- "Basemap override" (`map.basemap: "light"` over `41281c51…`): Light gray with the web map's
  layers, and no request to the basemap API hosts.

## 2.4 Items from the configured portal

No Enterprise portal was available, so `portal.url` was set to the ArcGIS Online organization
URL `https://esri.maps.arcgis.com`. The item and data requests for `41281c51…` both went to
`esri.maps.arcgis.com`, none went to `www.arcgis.com`, and the web map opened with its four
layers (so the interceptors also match on an organization URL).

## 2.5 Docs

The two item error messages quoted in "Web maps and web scenes" match `src/map/portalItem.ts`.

## 3.1 One map element

`createMap` is now `createView` (same file), picking `arcgis-map` or `arcgis-scene`. The shipped
default app still meets "Default configuration" and opens as `arcgis-map` in 2D, with the
key (ArcGIS Topographic) and without (OpenStreetMap). `locationMarker`, `popupDock`, `cornerStack`
and the component stage already took structural types that both elements satisfy, so they needed
no change; `insets.ts` and `AppModel` now take either.

## 3.2 Config-built scenes

- "Config-built scene" (key): `arcgis-scene`, 3D, centered within 0.01° of -122.40, 37.79, the
  `satellite` basemap, and the `scene` buildings layer loaded and drawing. The San Francisco
  buildings service first tried (`tiles.arcgis.com/tiles/V6ZHFr6zdgNZuVG0/…`) is gone (404); the
  live one is `tiles.arcgis.com/tiles/z2tnIkrLQ2BRzr6P/arcgis/rest/services/SanFrancisco_Bldgs/
  SceneServer/layers/0`.
- "Terrain by default" (no key, Mount Rainier): the ground has the world elevation layer, the
  summit queries at 4387 m and the valley to the south-west at 570 m, elevation tiles come from
  `elevation3d.arcgis.com`, no sign-in dialog. Seen tilted 70°: the mountain stands out.
- "Flat ground" (`"ground": "none"`): no ground layers and no request to `elevation3d.arcgis.com`.

The no-key dev server needed its own Vite dependency cache (scratch config with `cacheDir`): two
servers sharing `node_modules/.vite` broke the second with "504 Outdated Optimize Dep" once the
first re-optimized for the new SDK imports.

## 3.3 Scene layout

A config-built scene and an otherwise identical 2D app (Home, Locate and Zoom bottom-right;
Layers and Legend panels) compared at 1280×800 and 375×667: the scene fills the window with no
page scroll, and the title box position, the view padding and `--arcgis-layout-overlay-space-*`
insets, the bottom-right stack, the full-width attribution (`.esri-attribution` at x 0, full
width, and the same `--attribution-height`), and the popup starting undocked are all identical
to 2D. `arcgis-scene`'s shadow DOM has the same `.esri-attribution`, so `attribution.ts` needed no
change.

## 3.4 hello-world in scenes

`hello-world` finds its map with `findViewElement`. "Follows a scene": in a config-built scene,
after a `goTo` to -122.42, 37.77, both the corner and the open-panel copy show "-122.42, 37.77".
"Follows the map": in 2D, both show "-104.99, 39.74". The guide's section 4 now names
`findViewElement`, `arcgis-scene` and `views`, matching `HelloWorld.ts`.

## 4.1 3D layer types and elevation

Services used (all public; checked live):
- `scene`: `tiles.arcgis.com/tiles/z2tnIkrLQ2BRzr6P/…/SanFrancisco_Bldgs/SceneServer/layers/0`
- `building-scene`: `tiles.arcgis.com/tiles/V6ZHFr6zdgNZuVG0/…/BSL__4326__US_Redlands__EsriAdminBldg_PublicDemo/SceneServer/layers/0`
- `point-cloud`: `tiles.arcgis.com/tiles/wDLeIqfs18hKdUWd/…/Lafayette_County_Building_Point_Cloud/SceneServer/layers/0`
  (not an Esri sample: no public Esri point cloud turned up; this one is a county's, in WGS84)
- `integrated-mesh`: `tiles.arcgis.com/tiles/z2tnIkrLQ2BRzr6P/…/2021_02_04_Frankfurt/SceneServer/layers/0`
- `elevation`: `elevation3d.arcgis.com/…/WorldElevation3D/TopoBathy3D/ImageServer`

Checks:
- "3D types in a scene": all four load, each gets a layer view, no error notice, and the layer
  list lists all four by title.
- "Local elevation on top of world elevation": the ground holds `topobathy` and the world
  elevation layer, the map's layers are empty, the layer list lists nothing, and the ground
  answers -1771 m off the coast of San Francisco, where only TopoBathy has data below sea level.
  This also settles the design's open question: the configured elevation layer ends up before
  the world elevation layer in `ground.layers` and wins where it has data.
- "Elevation layer fails": a 404 elevation URL gives the scene, plus the layer notice naming
  `bad-elevation`.

Found: a point cloud in a projected coordinate system (Tallinn, EPSG:3301) loads, but its layer
view fails in a global scene. It is listed in the layer list but never drawn, and no notice
appears, because the layer itself loaded. Global scenes need 3D data in WGS84 or Web Mercator;
the docs say so (4.4).

## 4.2 Item layers in the layer stage

Browser checks (key server; web map `41281c51…`):
- "Config layers over an item's layers": the layer list reads Roads, Parcels, then Trailheads,
  Trails, Trails for Bikes, Parks and Open Space (the web map's own order).
- "Item layer fails": the Parks_and_Open_Space service answered 404 by interception. The other
  three layers loaded, the Home component appeared, and the notice names "Parks and Open Space".
- "Slow item layer": Trailheads responses were held for 2 s; components appeared about 120 ms
  after the first held response was released, not before.
- "Scene layer over a web map": the map stays 2D with the web map's four layers, and the notice
  names `buildings`.
- "Item popups": a trailhead opens the web map's own "Trailhead" template.
- "Item layer hidden in the item": with the data served with Trails hidden, the layer list shows
  Trails unchecked and its layer view is not visible.

**Secured-layer probe (design risk):** without a key, the public LA web scene `579f97b2…`
opened the SDK's Sign in dialog ("Please sign in to access the item on ArcGIS Online"), caused
by its operational layer "Outdoor (for Developers)", and the map then timed out behind it.
Fixed with a request interceptor that sets `authMode: "no-prompt"` on every request, installed
only in apps opened from an item (design risk entry updated). After the fix: no dialog, the
scene is ready, and one notice names "Outdoor (for Developers)" (failed with "Token Required.").
With the key, all five layers load and there is no notice.

## 4.3 Scene layer popups

`createPopupTemplate()` gives a `SceneLayer` an attribute-list template, as for feature layers.
"Scene layer popup": clicking a San Francisco building opens a popup listing its attributes
(OBJECTID, NAME).

## 4.4 Layer docs

The `layers[].type` row lists the same eleven types as `LAYER_TYPE_VIEWS`. The Layers section
now covers 3D layers (with the WGS84 / Web Mercator note from 4.1), elevation layers, and draw
order over an item. The design's open question is closed (answered in 4.1).

## 5.1 Starting view

Browser checks (key server):
- "No overrides": the LA web map opens at its own view (-118.80, 34.03, 1:72,224) with its own
  basemap.
- "Scale only": center unchanged, 1:144,448. **Spec scenario changed:** it used 1:50,000, which
  snaps to the zoom-13 scale 1:72,224, exactly as config-built maps do ("Zoom or scale" in the
  docs). "Scale only" and "Home returns to the starting view" now use 144448, a zoom-level scale.
- "Tilted and turned": tilt 65°, heading 90°, center exactly -122.40, 37.79. The first version
  moved the center by 0.06° (`goTo` with tilt and heading only); the `goTo` now also carries the
  intended center and scale (design D4 updated).
- "Tilt over a web scene": tilt 30°, center within 0.002° of the web scene's own.
- "Tilt over a web map": 2D at the web map's view, and one console warning naming `map.tilt`.

## 5.2 Home

- "Home returns to the starting view" (web map, `scale` 144448): after moving to -118.6, 34.1 at
  1:18,056, Home returns to -118.8008, 34.0328 at 1:144,448.
- "Home after rotating" (config-built scene, tilt 65, heading 90): after tilt 30, heading 200 and
  a pan, Home returns to tilt 65°, heading 90°, center -122.40, 37.79.
- "Home component returns to the initial view" (2D default app): unchanged; back to the default
  center and 1:18,489,298.

## 5.3 Components left out for an item's view

- "Print with a web scene": the sidebar has Legend (and Apps) but no Print icon, and one console
  warning names the `print` component.
- "Print with a web map": the Print icon is there, and pressing Export sends a
  `Web_Map_as_JSON` whose operational layers are the web map's (Parks and Open Space, Trails for
  Bikes, Trails, Trailheads, plus its "Outdoor (for Developers)" basemap layer).

## 5.4 Compass and navigation toggle

Panel icons `compass` and `move-and-rotate` both exist in `@esri/calcite-ui-icons` (`move-and-rotate`
fits a pan/rotate toggle better than the design's `move`).
- "Reset the heading in a scene": heading 90° → 0° after pressing the compass; tilt and center
  unchanged.
- "Rotate by dragging": after "Activate rotation mode", the toggle's `navigationMode` is `rotate`,
  and a sideways drag turned the heading by 49° with the center within 0.002°.
- "Navigation toggle in a 2D app": `components[0].type: The "navigation-toggle" component works
  only in 3D scenes.`
- "Unknown component type": the list now ends `…, print, sketch, compass, navigation-toggle,
  hello-world.`

## 5.5 Both-view components in a scene

In a config-built scene (key server): Home, Locate, Zoom, Search, Directions, Layers, Legend and
Basemaps are all bound to the 3D view. "Zoom in a scene": 1:50,497 → 1:25,257. Layers and Legend
list the config layer; the gallery switches the scene to Light gray; Search for "Denver, CO"
moves the scene to Denver; Locate (mocked position -105, 40) moves it there; Directions solved a
two-stop route in Denver (3.3 km, 9 direction lines). No page errors.

## 5.6 Component docs

The types table lists the same fifteen types as the registry, in the same order, with `print` and
`sketch` marked 2D only, the new `compass` and `navigation-toggle` (its `layout` default,
`vertical`, checked in the typings), and a "2D and 3D" paragraph on validation errors and
left-out components.

## 6.1 Sample apps

Both candidate items were confirmed public anonymously in 2.1 (`access: public`). New samples:
`web-map` ("LA Trails": web map `41281c51…` plus a US cities feature layer on top, with the
default panels) and `city-scene` ("City Scene": config-built 3D, satellite over world terrain,
San Francisco buildings, tilt 65, heading 30, compass and navigation toggle). Both are listed in
`index.json`.

Opened from the default app's Apps panel, with and without the key: no notice, no sign-in
dialog, every layer loaded. Without a key, LA Trails shows OpenStreetMap instead of its
developer basemap, and has no Directions icon (left out as before). City Scene opens tilted 65°
with the buildings. The web scene item (`579f97b2…`) was checked with uncommitted scratch apps
in 2.2 and 4.2.

## 6.2 README

The README lists the three sample apps, linking `#web-maps-and-web-scenes` and `#3d-scenes`, which
match the new headings in `docs/configuration.md`.

## 6.3 Integration

`npm run check` and `npm run build` pass.

**Bundle size found and fixed:** the first build warned of a chunk over 2000 kB. Compared with a
build of the last commit, the main chunk had grown from 1.43 MB to 2.65 MB, because
`createMap.ts` imported `arcgis-scene` statically, so every 2D app loaded the 3D engine.
`createView` now imports `arcgis-scene` and `Ground` only for a 3D view: the main chunk is
1.42 MB, `arcgis-scene` is a separate 1.18 MB chunk, and the warning is gone (design D6 updated).

**Incident:** comparing against the last commit used a scratch git worktree with a junction to
the repo's `node_modules`. `git worktree remove --force` followed the junction and deleted part
of the real `node_modules` (`@arcgis`, `.bin`). The user ran `npm ci` to restore it. Don't link
`node_modules` into scratch worktrees; install there, or compare builds another way.

Browser checks (`default` and `field-notes`, with and without the key, after the fix): both open
as `arcgis-map` in 2D at the default center and 1:18,489,298, with ArcGIS Topographic (key) or
OpenStreetMap (no key), the same sidebar icons as before (Directions left out without a key,
with its usual warning), no notice, no new console warning, no sign-in dialog, and no item
read (`/content/items/<id>` or `/data`). Requests under `/content/items/` for the basemap
style's sprites and the gallery's thumbnails are basemap assets, as before. One cold first load
right after the reinstall showed a layer notice, probably the sample USA service timing out; it
didn't come back in three later runs. The two sample apps were rechecked after the fix: both
open, with and without a key, City Scene tilted 65°.
