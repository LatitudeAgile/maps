# Design

## Context

- **Startup today** ([src/main.ts](../../../src/main.ts)): load config → validate → key, proxy
  and keyless filters → catalog (awaited) → sidebar → `createMap` → `addLayers` →
  `createComponents` → fill the panels. The sidebar is built from config alone, before the map,
  so it never changes after first paint (show-sidebar-at-startup D1, add-app-selector D2).
- **Map creation** ([src/map/createMap.ts](../../../src/map/createMap.ts)) always makes
  `arcgis-map`, sets `basemap`, `center` and `zoom` or `scale`, and watches for failures. A
  basemap styles basemap that fails at runtime is replaced once by `map.fallbackBasemap`
  (D9 of that change). `chooseBasemap` makes the keyless choice before the map exists, so no
  request ever reaches the basemap styles service without a key.
- **Layer stage** ([src/layers/addLayers.ts](../../../src/layers/addLayers.ts)) creates config
  layers, adds them with `map.addMany` in reverse (first entry on top), and waits up to 15 s.
  `showLayerErrors` names failed layers by id.
- **Map element lookups** are typed `HTMLArcgisMapElement` and use `closest("arcgis-map")` in
  `hello-world`, the sketch panel, `locationMarker`, `popupDock`, `attribution` and
  `createComponents`. `AppModel.view` is a `MapView` shape.
- **SDK 5.2 typings (checked in `node_modules`):**
  - `arcgis-scene` has `itemId`, `map`, `basemap`, `ground` (a `Ground` or a string such as
    `"world-elevation"`), `center`, `scale`, `zoom`, `viewpoint`, `camera`, `cameraTilt`,
    `cameraHeading`, `viewingMode`, `padding` and `popupComponentEnabled`.
  - `arcgis-map` has `itemId`.
  - `arcgis-print` has a `sceneViewError` message: it doesn't print scenes.
  - `arcgis-navigation-toggle`'s doc says it works only in `arcgis-scene`.
  - `arcgis-directions` and `arcgis-sketch` accept a SceneView. Directions' route editing is
    2D only.
  - `esriRequest` options have `authMode: "anonymous" | "auto" | "immediate" | "no-prompt"`
    (since 5.0).
  - `SceneLayer`, `BuildingSceneLayer`, `PointCloudLayer`, `IntegratedMeshLayer` and
    `ElevationLayer` are all in `@arcgis/core/layers/`.

## Goals / Non-Goals

**Goals:**
- The viewer reads the item itself before any SDK class sees it, so that the "no sign-in
  dialog" and "no basemap styles request without a key" promises still hold.
- The sidebar is still built once, already knowing the view, so a component left out for its
  view never shows an icon.
- A 2D app built from config behaves exactly as before.

**Non-Goals:**
- A shared 2D/3D abstraction beyond finding the map element and typing the view. Code that is
  2D only (sketch, print) stays 2D only.
- Following an item's later edits while a page is open. The item is read once per page load.
- Web map features the viewer doesn't use yet: bookmarks, presentations or slides, time
  settings, and tables.

## Decisions

### D1. Read the item anonymously before startup goes on
- A new `src/map/portalItem.ts` exports `readMapItem(portalUrl, id)`. It sends two
  `esriRequest` calls with `authMode: "anonymous"` and a 15 s timeout:
  `<portal>/sharing/rest/content/items/<id>?f=json`, then the same URL with `/data`.
- The result is one of:
  - `{ ok: true, kind: "2d" | "3d", item, data, basemap }`, where `item.type` is
    `"Web Map"` (2D) or `"Web Scene"` (3D), and `basemap` comes from D3.
  - `{ ok: false, reason: "not-public" | "wrong-type" | "unreachable", ... }`.
- A portal error response (any HTTP or JSON error) maps to `not-public`, with one message for
  both a missing item and a private one ("…must exist and be shared publicly"). ArcGIS Online
  answers an anonymous request for a private item and for a missing item differently, but
  neither difference is useful to a user. Network failures and the timeout map to
  `unreachable`.
- `main.ts` starts `readMapItem` alongside `loadCatalog` and awaits both before building the
  sidebar.
- **Alternative:** give the element `item-id` and let the SDK load it. Rejected: the SDK's
  default authentication would show a sign-in dialog for a private item, and it would request
  a keyed basemap before the viewer could replace it.

### D2. Build the WebMap or WebScene from the data the viewer already has
- Make `new WebMap({ portalItem: { id } })` or `new WebScene(...)`, and assign it to the
  element's `map` property, never to `item-id`.
- A request interceptor (`esriConfig.request.interceptors`), limited to that item's URL and its
  `/data` URL, has a `before` that returns the JSON from D1. The `/data` JSON has its `baseMap`
  replaced when D3 says to.
  - The SDK then never sees the keyed basemap.
  - The item isn't fetched twice.
  - The map keeps its `portalItem`, which print and later features can use.
- **Unverified:** that `PortalItem` and `WebMap.load()` read their JSON through interceptors.
  Task 2.2 probes this. If they don't, the fallback is to load the WebMap, set
  `map.basemap` before assigning it to the element, and confirm in the network panel that
  `load()` sends no basemap request. The task records which one is used in the change notes.

### D3. Decide the item basemap before the map exists
- `src/map/itemBasemap.ts` exports `readItemBasemap(baseMapJson, portalUrl)`, run right after
  D1 unless `map.basemap` replaces the item's basemap. A basemap needs a key when any
  `baseMap.baseMapLayers` entry:
  - has a `url` or `styleUrl` on a host in `BASEMAP_STYLES_HOSTS` (`basemapstyles-api`,
    `basemaps-api` and `ibasemaps-api.arcgis.com`, kept in `basemapIds.ts`), or
  - is a `VectorTileLayer` whose style (its `styleUrl`, or the item's
    `resources/styles/root.json`) has a source `url` or `tiles` entry on one of those hosts. The
    style is fetched anonymously. A style that can't be read counts as needing a key.
- The style check is needed because Map Viewer's "for Developers" basemaps keep their style on
  the portal but load tiles and metadata from `basemaps-api.arcgis.com`. That host's metadata
  answers `499 Token Required` without a key (found in task 2.2). The regular Map Viewer
  basemaps use `basemaps.arcgis.com`, which is public.
- `chooseBasemap` becomes the single decision point for all of these:

  | Situation | Basemap shown |
  |---|---|
  | `map.basemap` set | It wins, with today's keyless rule |
  | No `map.basemap`, item basemap needs a key, no key | `fallbackBasemap`, with a console info line naming the item's basemap title |
  | No `map.basemap`, otherwise | The item's own basemap |

- When the item's basemap is replaced, either way:
  - the data served to the SDK has an empty `baseMap`, so the item's basemap is never
    requested;
  - `createItemMap` loads the WebMap before returning, and the chosen basemap is then set on
    the WebMap itself. The element doesn't pass its `basemap` on to a map it is given, and a
    basemap set before `load()` is overwritten when the map reads its JSON.
- The runtime fallback in `createMap` changes its `canFallBack` from "the configured ID is a
  styles ID" to "the basemap shown needs a key" (`choice.needsKey`), so a refused item basemap
  falls back the same way. A basemap read from an item's JSON stays `loaded` when its layer
  fails, so `createMap` also watches the base layers' `loadStatus`.

### D4. Starting view and Home
- **Config-built 2D:** unchanged. `center` and `zoom` or `scale` go on the element.
- **Config-built 3D:** the same, then `tilt` and `heading` once the view is ready.
- **Item (2D or 3D):** the element starts at the item's own view, and every override the config
  sets (`center`, `scale` or `zoom`, and for a web scene `tilt` and `heading`) is applied once the
  view is ready. Merging into `initialViewProperties.viewpoint` first was dropped: the LA web map
  saves an extent with no scale, so "center only" can't be merged before the view knows its size.
- Both cases apply the overrides with one non-animated `goTo` (`src/map/startingView.ts`). In 3D,
  when tilt or heading is set, the `goTo` also carries the intended center and scale (configured,
  or the view's current ones). `goTo({ tilt, heading })` alone moved the configured center by
  0.06° (task 5.1).
- The settled viewpoint becomes the *starting viewpoint*. The component stage sets it as the
  `viewpoint` of every `home` component, so Home returns to the view the config describes.
  Config-built 2D maps keep Home's own default, as before.
- Scales still snap to the basemap's zoom levels, as for config-built maps
  ("Zoom or scale" in the docs).
- **Alternative:** set `cameraTilt` and `cameraHeading` on the element together with `center`.
  Rejected: the order in which the element applies these isn't documented. The `goTo` gives a
  single result, and its cost is one frame at the item's own view.

### D5. Config-built scenes
- `map.view: "3d"` creates `arcgis-scene` with `basemap`, `center`, `scale` or `zoom`, and
  `ground`. The scene is global: `viewingMode` is left at its default.
- `ground: "world-elevation"` passes the string. `ground: "none"` passes `new Ground()`.
- `elevation` layer entries are added to `map.ground.layers` instead of `map.layers`, in reverse
  config order, as other layers are, so the first entry is on top.
- **Unverified:** the ground's precedence between overlapping elevation layers. This only
  matters with two or more elevation layers, and is left as an open question.

### D6. One place that knows about both map elements
- `src/map/viewElement.ts` exports:
  - `type ViewElement = HTMLArcgisMapElement | HTMLArcgisSceneElement`
  - `VIEW_ELEMENT_SELECTOR = "arcgis-map, arcgis-scene"`
  - `findViewElement(from: Element)`
- `createMap` becomes `createView({ ..., view: "2d" | "3d", map? })`. It picks the tag and
  sets `popupComponentEnabled` on both. Failure handling stays the same.
- `createView` is async and imports `arcgis-scene` and `Ground` only for a 3D view. A static
  import put the 3D engine in the main chunk, which grew from 1.43 MB to 2.65 MB for every app
  (task 6.3). Loaded on demand, the main chunk is 1.42 MB and `arcgis-scene` is its own chunk.
- `hello-world`, `locationMarker`, `popupDock`, `attribution`, `cornerStack`, `insets` and
  `createComponents` take a `ViewElement`. The sketch panel keeps `HTMLArcgisMapElement`,
  because it is 2D only.
- `AppModel.view` is typed `MapView | SceneView`, since both have `extent`, `center`, `zoom`
  and `scale`.
- **Unverified:** that `arcgis-scene`'s shadow DOM has the same attribution part that
  `attribution.ts` styles, and the same corner slots. Task 3.3 checks this. A difference is
  handled in `attribution.ts` alone.

### D7. Layer stage with an item
- With an item, `main.ts` awaits `map.load()` before `addLayers`. Then `addMany` puts the config
  layers above the item's layers, without depending on how `load()` treats layers added before
  it finishes.
- `addLayers` gains an `itemLayers` input. These are `map.allLayers` at that point, minus group
  layers. They are loaded together with the config layers, under the same 15 s limit.
- A failed item layer is reported with the source `item-layer:<title>` and named by title in
  `showLayerErrors`, which now takes display names.
- In a web map app, a config entry of a 3D-only type is not created. It goes straight to
  `failed`, with the message "needs a 3D scene".
- `scene` joins `DEFAULT_POPUP_TYPES`. **Unverified:** that `SceneLayer.createPopupTemplate()`
  gives an attribute list, as `FeatureLayer`'s does. Task 4.3 checks this.

### D8. Validation knows the view when the config does
- `validate.ts` works out `view`:
  - `"2d"` or `"3d"` from `map.view` when there's no item;
  - `undefined` with an item.
- It passes `view` to `validateLayers` and `validateComponents`.
- `LAYER_TYPES` becomes a table with a `views` entry for each type. A 3D type fails only when
  `view === "2d"`.
- `ComponentTypeSchema` gains `views?: readonly ("2d" | "3d")[]`, alongside `placements`.
  - `print: ["2d"]`, `sketch: ["2d"]`, `navigation-toggle: ["3d"]`.
  - When `view` is known and not included, validation fails at `components[i].type`.
- With an item, a new `applyView(components, kind)` runs right after D1, next to
  `applyKeyless`, and returns `kept` and `leftOut`. Each left-out component gets one console
  warning.
- With a web map item, `tilt`, `heading` and `ground` get one console warning each at the same
  point.

### D9. Startup order
```
 config --> validate --> key/proxy/keyless
                |
                +--> loadCatalog -------------------+
                +--> readMapItem (only with item) --+--> applyView, chooseBasemap
                                                    |
                                                    v
                                     sidebar (final set of panels)
                                                    |
                                                    v
                         createView (2d/3d) <-- WebMap/WebScene (D2) or config map
                                                    |
                         map.load() (item) --> addLayers(config + item layers)
                                                    |
                         starting view (D4) --> createComponents --> fill panels
```
- When `readMapItem` fails, the page shows the item error, and the sidebar is built with only
  the Apps and settings button, so the user can switch apps. No map is created. This follows
  how `main.ts` already keeps the Apps panel working when the map can't be created.

### D10. New component types
- `compass`: `arcgis-compass`, both views, every placement, no options. Panel default:
  "Compass", icon `compass`.
- `navigation-toggle`: `arcgis-navigation-toggle`, `views: ["3d"]`, every placement, option
  `layout` (`{ oneOf: ["vertical", "horizontal"] }`). Panel default: "Navigation", icon `move`.
- **Unverified:** the Calcite icon names. They are checked against `@esri/calcite-ui-icons`
  when registering, with the nearest existing icon used if a name is missing.

### D11. Samples
- `public/apps/web-map.json` opens a public web map, adds one config layer on top, and has the
  default panels. Candidate item: `41281c51f9de45edaf1c8ed44bb10e30`, the "LA Trails and Parks"
  web map from Esri's tutorials.
- `public/apps/city-scene.json` is a config-built 3D scene: `satellite`, world elevation, a
  public building `scene` layer, `tilt` 65, and the 3D-safe panels plus `compass` and
  `navigation-toggle`.
- Both are added to `index.json`. The web scene path (for example the public "LA Trails and
  Parks" web scene, `579f97b2f3b94d4a8e48a5f140a6639b`) is checked with an app file that is not
  committed.
- **Unverified:** that these items are still public. Task 6.1 confirms this anonymously before
  writing the files.

## Risks / Trade-offs

- **A public web map with a secured or premium layer may still prompt for sign-in** when the
  SDK loads that layer. Task 4.2 confirmed it does: the public LA web scene, opened without a
  key, brought up the SDK's Sign in dialog for its "Outdoor (for Developers)" layer. →
  `neverPromptForSignIn()` (`src/map/itemMap.ts`) adds a request interceptor that sets
  `authMode: "no-prompt"` on every request. It is installed only in apps opened from an item,
  so config-only apps behave as before. Such a layer fails ("Token Required") and is listed in
  the layer notice like any failed layer. Credentials the viewer has, such as the API key, are
  still used. This replaces the `dialog-create` idea, which would have let the dialog open
  first.
- **Two extra requests before the sidebar appears** in item apps. → They run in parallel with
  the catalog fetch, and the 15 s timeout bounds them. Apps without an item make no extra
  request.
- **The basemap host list (D3) can go stale** if Esri adds a host. → It lives in one module.
  A missed host only means one styles request and a refusal, which the runtime fallback already
  handles. The cost is a console warning, not a broken map.
- **One frame at the item's own view before the `goTo` (D4)** in 3D, or with a zoom override.
  → The `goTo` is non-animated and runs at view ready. This is accepted.
- **3D on low-end phones or without WebGL2.** → The existing `rendering-error` handling shows
  the map error message. Nothing new is added.
- **The interceptor approach (D2) depends on how the SDK loads portal items**, which isn't
  documented. → It is probed first, with a documented fallback.

## Migration Plan

Existing configs don't change: no `map.item` and no `map.view` means a 2D map built as today.
The default app is unchanged. Rollback is a revert.

## Open Questions

None left. The ground-precedence question (D5) was answered in task 4.1: a configured elevation
layer comes before the world elevation layer in `ground.layers`, and wins where it has data.
