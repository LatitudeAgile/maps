# Tasks

Browser checks run on the dev server, with and without `VITE_ARCGIS_API_KEY` where a scenario
says so. Scratch app files for checks go in `public/apps/` and are not committed.

## 1. Config and validation (`viewer-config`, `web-maps`, `map-scenes`, `map-layers`, `map-components`; design D8)

- [x] 1.1 Extend `ViewerConfig.map` in `types.ts` with `item`, `view`, `ground`, `tilt` and `heading`, and rewrite the `map` section of `validate.ts`: basemap and starting view required only without an item, zoom or scale never both, `view` not allowed with `item`, and `ground`, `tilt` and `heading` only in 3D or with an item. Verify with `npm run check`, then open scratch apps in the browser and confirm the page error for the scenarios "Malformed id", "View set with an item", "Both set with an item", "Neither set", "No basemap without an item", "Invalid view", "Ground in a 2D app", "Unknown ground", "Out of range" and "Tilt in a 2D app". Also confirm that "Item alone is enough" and "Minimal config" start with no error.
- [x] 1.2 Turn `LAYER_TYPES` into a table with each type's views, add the five 3D types, and fail a 3D-only type when the view is `"2d"`. Verify with `npm run check`, and in the browser confirm the "Scene layer in a 2D app" error and that "Scene layer with an item" passes validation.
- [x] 1.3 Add `views` to `ComponentTypeSchema`, set `print` and `sketch` to `["2d"]`, and check it in `validateComponents` when the view is known. Verify with `npm run check`, and in the browser confirm the "Print in a config-built scene" error.
- [x] 1.4 Update `docs/configuration.md`: the `map` settings table (`item`, `view`, `ground`, `tilt`, `heading`, and which settings are required without an item), the defaults list, and "Zoom or scale". Verify that each error message quoted in the doc matches the text `validate.ts` produces.

## 2. Opening web maps and web scenes (`web-maps`; design D1, D2, D3, D9)

- [x] 2.1 Add `src/map/portalItem.ts` (`readMapItem`: two anonymous requests with a 15 s timeout, mapped to `ok`, `not-public`, `wrong-type` or `unreachable`). Start it in `main.ts` alongside `loadCatalog`. On failure, show the item error and build the sidebar with only the Apps and settings button. Verify with `npm run check`, and in the browser confirm the scenarios "Item shared only with an organization", "No such item", "Other apps are still reachable", "Feature service item" and "Portal unreachable" (portal requests blocked in the browser), each with no sign-in dialog.
- [x] 2.2 Build `WebMap` or `WebScene` from the item, with a request interceptor that serves the JSON `readMapItem` already has, and assign it to the element's `map` (D2). First probe whether `PortalItem` and `WebMap.load()` go through the interceptor. If they don't, switch to the D2 fallback, and record which approach is used in the change notes. Verify the "Public web map" and "Public web scene" scenarios in the browser, and in the network panel confirm that the item and its data are each requested once.
- [x] 2.3 Add `itemBasemapNeedsKey` and `BASEMAP_STYLES_HOSTS` to `basemapIds.ts`, make `chooseBasemap` decide for item basemaps, and widen `createMap`'s runtime fallback to "the basemap shown needs a key". Check the host list against web maps saved in Map Viewer on its default basemaps. Verify in the browser the scenarios "Web map on a styles basemap without a key" (no request to the styles hosts), "Item basemap that needs no key", "Key rejected for the item's basemap" (styles requests answered 401) and "Basemap override".
- [x] 2.4 Verify the "Items come from the configured portal" scenario in the browser, with `portal.url` set to an Enterprise portal, or, if none is available, to an ArcGIS Online organization URL: every item and data request goes to that host. Note which portal was used in the change notes.
- [x] 2.5 Add a "Web maps and web scenes" section to `docs/configuration.md`: public items only and the error messages, what the config can override, config layers above item layers, item basemaps without a key, `layerInfos` taking config layers only, and the two extra requests. Verify that the documented messages match `portalItem.ts`.

## 3. One map element for 2D and 3D (`map-display`, `map-scenes`, `custom-components`; design D5, D6)

- [x] 3.1 Add `src/map/viewElement.ts` (`ViewElement`, `VIEW_ELEMENT_SELECTOR`, `findViewElement`), turn `createMap` into `createView` (picking `arcgis-map` or `arcgis-scene`, with `popupComponentEnabled` on both), type `AppModel.view` as `MapView | SceneView`, and move `locationMarker`, `popupDock`, `cornerStack`, `insets` and `createComponents` to `ViewElement`. Verify with `npm run check`, and in the browser confirm that the shipped default app still meets "Default configuration" and "Default configuration is 2D".
- [x] 3.2 Build config-built scenes (D5): basemap, center, scale or zoom, and ground as `"world-elevation"` or an empty `Ground`. Verify in the browser the scenarios "Config-built scene", "2D by default", "Terrain by default" (without a key, no sign-in dialog) and "Flat ground" (no request to the elevation service).
- [x] 3.3 In a config-built scene at 1280×800 and 375×667, check the title box, corner stacks, sidebar insets, attribution, and popup docking. Fix any `arcgis-scene` difference in `attribution.ts` or the module concerned. Verify by seeing that the layout matches the 2D default app at both sizes, and that the map fills the window with no page scroll.
- [x] 3.4 Make `hello-world` find its map with `findViewElement`, and update `docs/custom-components.md` to say components may live in `arcgis-map` or `arcgis-scene`. Verify in the browser the "Follows a scene" and "Follows the map" scenarios, and confirm that the doc's code matches `HelloWorld.ts`.

## 4. Layers with items and in 3D (`map-layers`, `web-maps`, `map-scenes`; design D5, D7)

- [x] 4.1 Add loaders for `scene`, `building-scene`, `point-cloud`, `integrated-mesh` and `elevation`, and add elevation entries to `map.ground.layers` in config order. Verify in the browser the scenarios "3D types in a scene" (public Esri sample services), "Local elevation on top of world elevation" and "Elevation layer fails".
- [x] 4.2 With an item, await `map.load()` before `addLayers`. Pass the item's layers in so they count toward the settle wait. Name failed item layers by title in `showLayerErrors`, and fail 3D-only config layers in a web map app. Probe a public web map that has a secured layer: if a sign-in dialog appears, apply the risk mitigation in the design, and record what was seen and done in the change notes. Verify in the browser the scenarios "Config layers over an item's layers", "Item layer fails", "Slow item layer" (delayed response), "Scene layer over a web map", "Item popups" and "Item layer hidden in the item".
- [x] 4.3 Add `scene` to `DEFAULT_POPUP_TYPES`, and check that `createPopupTemplate()` lists attributes for a scene layer. Verify the "Scene layer popup" scenario in the browser.
- [x] 4.4 Update the layers section of `docs/configuration.md`: the five 3D types (needing `"view": "3d"` or an item), elevation layers going into the ground, and draw order with an item. Verify that the type list in the doc matches `LAYER_TYPES`.

## 5. Starting view and components (`web-maps`, `map-scenes`, `map-components`; design D4, D8, D10)

- [x] 5.1 Apply the starting view per D4: merge `center` and `scale` into an item web map's initial viewpoint, and use one non-animated `goTo` after ready for `zoom` with an item and for every 3D override. Warn once for each of `tilt`, `heading` and `ground` with a web map item. Verify in the browser the scenarios "No overrides", "Scale only", "Tilted and turned", "Tilt over a web scene" and "Tilt over a web map".
- [x] 5.2 Set each `home` component's `viewpoint` to the settled starting viewpoint. Verify in the browser the scenarios "Home returns to the starting view" (item), "Home after rotating" (3D), and the existing "Home component returns to the initial view" (2D default app).
- [x] 5.3 Add `applyView` for item apps, next to `applyKeyless`, so left-out components get one console warning and no sidebar icon. Verify in the browser the scenarios "Print with a web scene" and "Print with a web map".
- [x] 5.4 Register `compass` (both views) and `navigation-toggle` (`views: ["3d"]`, `layout` option), checking the panel icon names against `@esri/calcite-ui-icons`. Verify with `npm run check`, and in the browser confirm the scenarios "Reset the heading in a scene", "Rotate by dragging", "Navigation toggle in a 2D app" and "Unknown component type".
- [x] 5.5 In a config-built scene, check the both-view components: verify in the browser the scenarios "Both views" and "Zoom in a scene", and spot-check that Locate, Search and Directions move the scene. Directions only needs to solve a route; route editing is 2D only in the SDK.
- [x] 5.6 Update the components section of `docs/configuration.md`: which types work in 2D, 3D or both, `compass` and `navigation-toggle` with their options, and what happens to a component that doesn't support an item's view. Verify that the doc's type list matches the registry.

## 6. Samples and README (design D11)

- [x] 6.1 Confirm anonymously that the candidate web map and web scene items are public, picking others if they aren't. Then add `public/apps/web-map.json` (the web map, one config layer, and the default panels) and `public/apps/city-scene.json` (config-built 3D with buildings, `tilt` 65, 3D-safe panels, `compass` and `navigation-toggle`), and list both in `index.json`. Verify in the browser that both open from the Apps panel, with and without a key, with no error notice and no sign-in dialog. Also check the web scene item with an uncommitted app file.
- [x] 6.2 Describe the two new sample apps in the README. Verify that the links resolve.
- [x] 6.3 Integration check: run `npm run check` and `npm run build`, then on the dev server open `default` and `field-notes` with and without a key and confirm they behave as before this change: the same panels, starting view, basemap choice, no new console warnings, and no item requests.

## Workflow follow-up

- Archive the change once the browser checks pass and the change notes record the D2, 2.4 and 4.2 probe results.
