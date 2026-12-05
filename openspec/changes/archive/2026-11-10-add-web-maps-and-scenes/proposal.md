# Proposal

## Why

Today an app describes its map piece by piece: a basemap, a starting view, and a list of
layers. Organizations already build their maps in Map Viewer and Scene Viewer, where a web map
or web scene holds all of that, with styling and popups, in one portal item. Deployers should be
able to point an app at that item instead of rebuilding it in JSON. The viewer is also 2D only,
so 3D content can't be shown, whether it comes from a web scene or from layers in the config.

## What Changes

- **Web maps and web scenes from the portal (new).**
  - `map.item.id` names a web map or web scene on `portal.url`.
  - The item's type picks the view: a web map opens in 2D, a web scene in 3D.
  - With an item, `map.basemap`, `map.center`, `map.zoom` or `map.scale`, and `layers` are all
    optional. Each one that is set overrides the item or adds to it.
  - Config layers draw above the item's layers. Item layers keep their own styling and popups.
    The settle wait and the failed-layer notice cover them too, naming them by title.
  - Only items shared with everyone (public) are supported. An item that can't be read without
    signing in, or that isn't a web map or web scene, gets an error message in the page and
    never a sign-in dialog. Signing in to open private items is left to a later change.
  - Without an API key, an item basemap that needs one is replaced by `map.fallbackBasemap`
    before the map is shown, so no request goes to the basemap styles service.
- **3D scenes (new).**
  - `map.view: "3d"` builds a scene from the config: the basemap, the layers, a ground
    (`map.ground`, `world-elevation` by default, or `none`), and a starting `tilt` and
    `heading` on top of `center` with `zoom` or `scale`.
  - `tilt`, `heading` and `ground` also override a web scene item's starting view and ground.
  - New 3D layer types: `scene`, `building-scene`, `point-cloud`, `integrated-mesh` and
    `elevation`. An `elevation` layer adds to the ground instead of the layer list. In a 2D
    config, 3D-only layer types fail validation.
  - Global scenes only for config-built scenes. A web scene item keeps its own viewing mode.
  - One app is always 2D or 3D. There is no 2D/3D switch inside an app. Users move between
    a 2D app and a 3D app in the Apps panel.
- **Components and views (modifies map-components).**
  - A component type can say which views it supports. In a config-built app, a component that
    doesn't support the app's view fails validation. In an app opened from an item, it is left
    out with a console warning, the same way components that need a key are left out today.
  - `print` and `sketch` are 2D only in this version.
  - Two new types: `compass` (2D and 3D) and `navigation-toggle` (3D only, switches between
    panning and rotating).
  - The legend's `layerInfos` still accepts only config layer IDs. Item layers can't be
    referenced in this version, but they show in the legend and layer list like any other layer.
- **Config (modifies viewer-config).** `map.basemap` and the starting view are required only
  when there is no `map.item`. With an item, `zoom` or `scale` may be set without `center`, and
  the other way round.
- **Custom components (modifies custom-components).** `hello-world` finds and follows its map in
  a 3D app as well as a 2D one, so a copy starts out working in both.
- **Samples and docs.** The shipped catalog gains two sample apps: `web-map` (a public web map
  plus one config layer on top) and `city-scene` (a config-built 3D scene). The default app
  doesn't change. `docs/configuration.md` covers items, scenes, the new layer and component
  types, and which components work in which view.

## Capabilities

### New Capabilities

- `web-maps`: opening an app's map from a portal web map or web scene item: item checks and
  their error messages, overrides from the config, item layers next to config layers, item
  basemaps without a key, and public items only.
- `map-scenes`: 3D maps: config-built scenes, the ground, the starting tilt and heading, the
  3D-only layer types, and how the map controls behave in 3D.

### Modified Capabilities

- `map-display`: "Map opens at the configured view" also covers maps opened from an item, and
  3D.
- `viewer-config`: the starting view and `map.basemap` are required only without `map.item`.
  The minimal-config scenario adds the item case.
- `map-layers`:
  - The supported layer types gain the five 3D types.
  - Config layers draw above item layers.
  - The failed-layer notice and the settle wait cover item layers.
  - `scene` layers get the default popup.
- `map-components`:
  - The registered types grow to fifteen with `compass` and `navigation-toggle`, and the
    unknown-type scenario uses a different name.
  - A new requirement lets a type limit the views it supports.
- `custom-components`: `hello-world` works in 3D apps as well as 2D.

## Impact

- **Code:**
  - `src/config/`: `validate.ts` (the `map` section: `item`, `view`, `ground`, `tilt`,
    `heading`, and the optional parts with an item), `types.ts`, `layers.ts` (3D types and the
    2D check), `components.ts` (view limits).
  - `src/map/`: a new item check before startup (`portalItem.ts`), choosing between
    `arcgis-map` and `arcgis-scene`, item basemaps without a key, and one module for finding
    the map element from either tag.
  - `src/layers/`: loaders for the 3D types, elevation layers added to the ground, and item
    layers in the settle wait and the notice.
  - `src/components/`: `views` in the registry, `compass` and `navigation-toggle`, leaving out
    components that don't support the view, and the map-element lookups in `createComponents`,
    `locationMarker`, the sketch panel and `hello-world`.
  - `src/main.ts`: the item check runs alongside the catalog load, before the sidebar is built.
  - `src/app/AppModel.ts`: the view can be a 2D or a 3D view.
  - `public/apps/`: `web-map.json`, `city-scene.json`, and `index.json`.
- **Docs:** `docs/configuration.md`, `docs/custom-components.md`, and the README's sample apps.
- **Dependencies:** none new. `arcgis-scene`, `arcgis-compass` and `arcgis-navigation-toggle`
  ship in `@arcgis/map-components`, and the 3D layer classes in `@arcgis/core`.
- **Network:** an app with `map.item` makes two anonymous portal requests (the item and its
  data) before the map is created. The ground's default elevation service is requested in 3D.
- **Not in this change:** signing in for private items, a 2D/3D switch inside an app,
  referring to item layers from component options, local (projected) config-built scenes,
  printing and sketching in 3D, and using an item's thumbnail in the Apps panel.
