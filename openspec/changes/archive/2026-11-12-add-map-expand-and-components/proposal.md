# Proposal

## Why

A component placed in a map corner is always fully open. That works for buttons such as Home,
but a larger component such as Print would cover part of the map all the time. So today the
only practical place for one is a sidebar panel. Deployers want the usual ArcGIS pattern
instead: a small button in a corner, with the print icon, that opens the component over the
map. The viewer also registers only some of the components that SDK 5.2 includes. Measuring, a
scale bar, fullscreen, bookmarks and coordinates are common requests.

## What Changes

- **Expand for corner components (new).**
  - A corner entry can set `"expand": true` or an `expand` object. The component then sits
    behind a button in that corner, and the button opens it over the map (`arcgis-expand`).
  - The button's icon and tooltip default to the type's own icon and heading, the same ones
    its sidebar panel uses. So `{ "type": "print", "placement": "top-right", "expand": true }`
    shows a print icon with no further settings.
  - The `expand` object can set `icon`, `tooltip`, `expanded` (open at startup), `group` and
    `mode`. Expands in the same corner are grouped by default, so opening one closes the
    others in that corner.
  - Only types that are marked as working in an expand accept it. An `expand` on any other
    type fails validation. An `expand` on a `panel` or `none` entry is ignored with a warning,
    the same way `panel` settings on a corner entry are.
  - The expand passes on its opening and closing as the same `viewer-panel-open` and
    `viewer-panel-close` events a sidebar panel sends. A component's
    `viewer-panel-request-open` opens its expand. So a component that follows its panel, such
    as a custom one, works the same in an expand.
- **Measuring (new).** A `measure` component measures distances and areas on the map, in
  2D maps and 3D scenes. Its `tools` option picks distance, area or both; with both, a switch
  chooses between them. Its `unit` option sets the units, imperial by default. A **Clear**
  button removes its measurements. Closing its panel or expand stops a measurement in progress
  but keeps a finished one on the map, the same way sketch handles closing.
- **Fullscreen (new).** A `fullscreen` button shows the whole viewer fullscreen, sidebar
  included, or with `"target": "map"` just the map. It goes in corners or `none` only.
- **Scale bar (new).** A `scale-bar` in a corner shows the map scale in imperial,
  metric or both units, as a line or a ruler. It is for 2D maps only, and goes in corners only.
- **Bookmarks (new).** A `bookmarks` component lists a web map's bookmarks and goes to
  the one chosen. Users can add bookmarks of their own, which last until the page is reloaded.
  Bookmarks defined in the config are left to a later change.
- **Coordinate conversion (new).** A `coordinate-conversion` component shows the
  coordinates of the pointer or of a clicked point in formats such as decimal degrees, DMS,
  UTM, MGRS and USNG, and goes to coordinates that are typed in. Conversion happens in the
  browser, so it needs no key and no geometry service.
- **Sample apps.** The LA Trails sample shows the new pieces in corners: Print, Measure and
  Coordinates behind expand buttons at the top right, fullscreen, and a scale bar. The City
  Scene sample gets Measure in a corner expand, to show measuring in 3D. The default app
  doesn't change.

## Capabilities

### New Capabilities

- `map-measurements`: the `measure` component: its tools in 2D and 3D, the units, the Clear
  button, and what happens to measurements when its panel or expand closes.

### Modified Capabilities

- `map-components`:
  - The registered types grow from fifteen to twenty: `measure`, `fullscreen`, `scale-bar`,
    `bookmarks` and `coordinate-conversion`.
  - New requirements for expand on corner entries: icon and tooltip defaults, grouping, which
    types accept it, and the open and close events.
  - `fullscreen` and `scale-bar` support only corners (and `none` for fullscreen).
  - `scale-bar` is 2D only, which adds it to the view-limits requirement.
  - One requirement per new SDK type for its behavior and options.
- `custom-components`: a registered custom type can also be marked as working in an expand. It
  then gets the same open and close events there as in a panel.

## Impact

- **Code:**
  - `src/config/`: `components.ts` (the `expand` entry setting and its checks), `types.ts`
    (`ExpandSettings` on `ComponentConfig`).
  - `src/components/`:
    - `registry.ts`: the five new types, and a flag for the types that accept expand.
    - `createComponents.ts`: wraps corner entries in `arcgis-expand` and passes on its open
      and close events.
    - A new `measure/` folder: the `viewer-measure` element.
  - `src/sidebar/panelEvents.ts`: one helper shared by the sidebar and the expand for sending
    open and close.
  - `public/apps/web-map.json`, `public/apps/city-scene.json`.
- **Docs:**
  - `docs/configuration.md`: `expand`, and the new types.
  - `docs/custom-components.md`: an expand opens and closes a component like a panel does.
- **Dependencies:** none new. `arcgis-expand`, `arcgis-fullscreen`, `arcgis-scale-bar`,
  `arcgis-bookmarks`, `arcgis-coordinate-conversion` and the four measurement components ship
  in `@arcgis/map-components` 5.2.
- **Network:** none of the new types needs a key or calls a service. The one exception is
  bookmarks: it loads the thumbnail images that a web map's bookmarks name. A bookmark a user
  adds gets its thumbnail from a screenshot taken in the browser.
- **Compatibility:** existing configs keep working.
  - The existing button types (`home`, `zoom`, `locate`, `track`, `compass`,
    `navigation-toggle`, `basemap-toggle`) still accept every placement.
  - `expand` is a new optional setting.
- **Not in this change:**
  - Sketch in a corner expand. Sketch stays panel-only.
  - Limiting the existing button types to corners.
  - Bookmarks defined in the config, and keeping user-added bookmarks after a reload.
  - The other SDK components in the inventory: editor, feature table, swipe, time slider,
    elevation profile, floor filter, 3D analysis.
