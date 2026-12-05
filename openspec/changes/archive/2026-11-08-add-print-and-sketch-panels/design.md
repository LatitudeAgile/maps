# Design

## Context

- **Component stage.** `createComponents` assigns each validated option to the element as a
  property, unless the type has a `configure` hook. Panel components get `referenceElement`
  set to the map element and are appended, hidden, to their `calcite-panel` when the sidebar
  is built. They stay connected for the life of the page.
- **Sidebar.** `createSidebar` owns a `SidebarState` (`openId`) and updates actions and panels
  in `state.onChange`. It closes the open panel on Escape in a capture-phase `keydown`
  listener on the shell panel, which runs before any element inside the panel sees the key.
  Panel components aren't told when their panel opens or closes.
- **Popup actions.** `locationMarker.ts` handles its own popup action by listening for
  `arcgisTriggerAction` on the map element, where the popup's composed event bubbles.
- **Config name.** `configName(location.search)` in `src/config/load.ts` returns the config
  name (`viewer` by default).
- **SDK 5.2 typings (confirmed in `node_modules`):**
  - `arcgis-print` has `printServiceUrl`. Its doc says that without it the component uses
    the ArcGIS Online print service, or the `portal` property's service when that is set.
  - `arcgis-sketch` has `layer`, `defaultGraphicsLayerDisabled`, `toolbarKind`,
    `creationMode`, `availableCreateTools`, `showCreateToolsFreehandPolyline`,
    `showCreateToolsFreehandPolygon`, `showCreateToolsText`, `hideCreateToolsMultipoint`,
    `updateOnGraphicClickDisabled`, `valueOptions`, `updateGraphics`, `activeTool` and
    `state`. Its methods include `cancel()`, `complete()` and `triggerUpdate()`. Its events
    include `arcgisCreate`, `arcgisUpdate`, `arcgisDelete`, `arcgisDuplicate`, `arcgisUndo`,
    `arcgisRedo` and `arcgisPropertyChange`.
- **Calcite 5.2.1** ships `calcite-swatch-group`, `calcite-swatch`, `calcite-color-picker`,
  `calcite-popover`, `calcite-dialog` and `calcite-slider`.

## Goals / Non-Goals

**Goals:**
- Print is a plain registry entry, with no hook.
- Sketch is a viewer element that wraps `arcgis-sketch`. The component stage and validation
  gain only generic features: `placements` and a `color[]` option kind.
- The sidebar's new panel contract is generic, and is documented for custom components.
- The pure parts of the port (symbols, descriptions, colors, storage) are plain functions with
  Vitest coverage, kept apart from the DOM.

**Non-Goals:**
- Configuring the print component beyond `printServiceUrl`: templates, formats, layouts, and
  a custom print area.
- Syncing sketches between tabs or devices, or exporting them as files.
- Sketches in map corners or headless. The sketch type is panel-only.
- Per-user sketches. That waits for optional sign-in.

## Decisions

### D1. Print is a registry entry with one option
- `print`: tag `arcgis-print`, options `{ printServiceUrl: "url" }`, no `defaults`, no
  `configure`, panel heading "Print" and icon `print`.
- With no `printServiceUrl` in config, the stage assigns nothing, so the component keeps its
  own default. The viewer neither sets `portal` nor reads `esriConfig.portalUrl` for printing.
- **Alternative:** default to the portal's print service from `portal.url`. Rejected: the user
  chose the component as it ships, and its default works without a key.
- The type allows every placement, as other types do.

### D2. Placement limits on a type
- `ComponentTypeSchema` gains `placements?: readonly ComponentPlacement[]`.
- `validateComponents` checks the placement after defaulting. On a mismatch it reports
  `The "sketch" component supports only: panel.` at `components[i].placement`.
- **Alternative:** let sketch work in a corner, always "open". Rejected: the toolbar, color
  strip and fill need panel room, and drawing that never stops breaks the selection and popup
  rules.

### D3. Panel open and close events
- The sidebar remembers the last `openId`. In `state.onChange`, it dispatches
  `viewer-panel-close` on the old panel's component element, then `viewer-panel-open` on the
  new one. Both are non-bubbling `Event`s.
- Close always comes before open on a switch, so Sketch has ended its edit before Print
  opens.
- To ask for its panel, a component dispatches a bubbling, composed `viewer-panel-request-open`
  event from itself. Each `calcite-panel` listens for it and opens its panel, which is the same
  as activating its icon while closed. The event doesn't toggle, so a request for an open
  panel does nothing.
- A corner component's request bubbles to the map element, where nothing listens. That's the
  "Corner components aren't told" scenario.
- **Alternative:** a `panelOpen` property set by the sidebar. Rejected: events need no typed
  contract on arbitrary elements, and a component can ignore them.
- The event names are exported constants in `src/sidebar/panelEvents.ts`, and
  `docs/custom-components.md` documents them.

### D4. Escape inside a panel's popup
- The capture-phase Escape handler skips a key event whose `composedPath()` includes an open
  `calcite-dialog` or `calcite-popover`. The dialog or popover then handles Escape itself.
- **Alternative:** move the Sketch dialogs and popovers out of the panel, to `document.body`.
  Rejected: every panel component with a popup would hit the same trap, and the composed-path
  check fixes it once in the sidebar.

### D5. The sketch element and its modules
`src/components/sketch/`:
- `palette.ts`: `normalizeHex`, the default five colors, and the custom-color rules (at most
  six, no duplicates).
- `symbols.ts`: `sketchSymbol`, `styleSketch`, `sketchKind`, `areaFillOpacity` and
  `describeSketch`, with the D8 symbols.
- `storage.ts`: loading and saving sketches, and the remembered color, custom colors and fill
  (D9). It's written against a `Storage`-like interface, so Vitest can pass a fake that throws.
- `popup.ts`: the popup template and the Edit sketch action ID.
- `SketchPanel.ts`: the `viewer-sketch` custom element. Like `hello-world`, it is a plain
  `HTMLElement`, with Calcite components and design tokens in its shadow root. A small state
  object holds the chosen color, custom colors, fill, selection and note dialog. Each change
  re-renders only the affected part: swatches, the fill label, or the contextual buttons.
- `index.ts`: defines the element.
- Registry entry: tag `viewer-sketch`. Options are `colors` (`color[]`), `fillPercent`
  (`{ integer: [0, 100] }`) and `unit` (`{ oneOf: ["imperial", "metric"] }`). Defaults are the
  five colors, 0 and `imperial`. `placements: ["panel"]`. Panel heading "Sketch", icon
  `pencil`.
- The `color[]` kind takes a list of 1 to 12 `{ name, color }` entries. `name` is a non-empty
  string. `color` is `#rrggbb`, normalized to lowercase. Colors are unique, and errors are
  reported at `…colors[i].name` or `…colors[i].color`.
- It lives in `src/components/sketch/`, not `custom/`: it is a built-in type, and `custom/`
  is for deployers' own.

### D6. Layer and toolbar setup
- On first connect, after `mapElement.viewOnReady()`, the element creates
  `GraphicsLayer({ id: "viewer-sketches", title: "Sketches" })` and adds it to the map. The
  stage runs after configured layers settle, so the sketch layer is on top.
- The layer's `graphics.on("after-add")` gives every graphic the sketch popup template:
  loaded, drawn, duplicated or undone.
- The element renders one `arcgis-sketch` with:
  - `referenceElement` set to the map element, `layer` set to the sketch layer,
    `defaultGraphicsLayerDisabled`, and `toolbarKind="docked"`.
  - `creationMode="single"`.
  - `availableCreateTools` set to `point`, `polyline`, `freehandPolyline`, `polygon`,
    `freehandPolygon`, `rectangle`, `circle` and `text`. The freehand and text tools are
    shown, and multipoint is hidden.
  - Rectangle selection and the labels toggle hidden, and snapping limited to self-snapping.
  - `updateOnGraphicClickDisabled` true while closed.
- Below it come the color strip (`calcite-swatch-group` for the configured colors, plus one
  wrapped swatch with a remove button per added color, and Add a color with a popover color
  picker), Area fill (a `calcite-action` with a popover holding the slider and presets), and
  the contextual actions: Clear selection, Edit note, Clear all.
- **Slider:** the project allows Calcite only, so the fill slider is `calcite-slider` (min 0, max 100, step 5, `label-handles`), which supports arrow
  keys. Presets are `calcite-button`s.
- **Toolbar actions:** Clear selection, Clear all and Close sit in the panel, which has its
  own room, rather than in the toolbar's shadow DOM through the internal `customActions`.

### D7. Open, close, selection and popups
- **On `viewer-panel-open`:** drawing turns on, the sketch layer turns visible, and
  `updateOnGraphicClickDisabled` becomes false.
- **On `viewer-panel-close`:** if the sketch is creating, `cancel()`, which discards the
  unfinished sketch. If it is updating, `complete()`, which keeps the edit and ends the
  selection. Then click selection is disabled, popups come back on, and the panel state is
  reset. **Unverified:** whether `cancel()` during an update reverts the edit. That's why
  close uses `complete()` for updates. A probe in tasks confirms which call ends a selection
  without changing geometry.
- **Popups while drawing:** on `arcgisPropertyChange` with `activeTool`, the map element's
  `popupDisabled` is set while a create tool is active, closing any open popup first.
- **Selecting a sketch over a feature:** on `arcgisUpdate` with state `start`, the element
  closes the popup and records the time. For one second after that, a popup that opens is
  closed again. Otherwise the select click opens the popup of what lies underneath.
- **Edit sketch:** the element listens for `arcgisTriggerAction` on the map element, for the
  action ID `viewer-edit-sketch`. It takes the popup's `selectedFeature`, closes the popup,
  and dispatches `viewer-panel-request-open`. On the next `viewer-panel-open` it calls
  `triggerUpdate(graphic)`.
- **Popup order:** the sketch layer is the topmost operational layer, so its graphic comes
  first in the popup's feature list. A Playwright scenario checks this over a configured
  layer.

### D8. Symbols that print
- Areas use `SimpleFillSymbol`: color at the fill opacity (0 is transparent, not `none`) and
  a 2.5 px outline in the color.
- Lines use `SimpleLineSymbol`: solid, 2.5 px, round caps and joins.
- Points use `SimpleMarkerSymbol`: a 12 px circle with a 1.5 px white outline.
- Notes use `TextSymbol`: the color, a 1.5 px white halo, 12 pt, with no `font.family`, so the
  SDK default is used.
- **Why not CIM:** cased lines (a two-layer `CIMSymbol`) and a bundled font such as Noto Sans
  were considered. The print service renders the web map on the server, where support for CIM
  line symbols and that font is unknown.
- **Unverified:** that the default print service renders a fill at 0 opacity as invisible and
  prints the halo. That's the manual "Printed output" check.
- Attributes keep `sketchColor` and, for areas, `sketchFillOpacity`. Descriptions look the
  color's name up in the configured colors. A color not among them, whether added by the user
  or removed from config since, reads "in a custom color".

### D9. Storage
- Sketches are kept in `localStorage["viewer:sketches:<configName>"]` as
  `{ v: 1, graphics: [...] }`. Each graphic is `graphic.toJSON()` without its popup template.
- Saving is debounced to 300 ms after each change, and flushed on `pagehide`. An empty layer
  removes the key.
- Restoring reads entries one at a time: an entry that won't parse is skipped, and so is an
  empty note.
- Preferences are per browser, shared by all configs: `viewer:sketch:color`,
  `viewer:sketch:customColors` and `viewer:sketch:fillPercent`. The remembered color falls
  back to the first configured color when it isn't on the strip. The remembered fill wins over
  `fillPercent` once the user has changed it.
- Every storage call is in `try`/`catch`. A failed save sets the panel's "not saved" notice
  until a save works. A failed read starts empty.
- **Alternative:** IndexedDB. Rejected: the data is small, and synchronous `localStorage`
  keeps restore simple.
- `beforeunload` isn't used, because it can stop the back/forward cache, and `pagehide`
  covers the flush.

### D10. Measurements
- `valueOptions.displayUnits` is set to `{ length, area, verticalLength }`, all `imperial` or
  all `metric`.
- **Unverified:** that setting it through the component (rather than the widget) takes effect in 5.2. A probe in tasks covers it. If it doesn't work, the
  element sets it on the component's view model in one place, noted in code.

### D11. Printing sketches
- No print code knows about sketches. The sketch layer is an operational layer, so
  `arcgis-print` serializes it into the web map JSON when it is visible. A hidden layer is
  skipped.
- Because panels are exclusive, opening Print closes Sketch first (D3), so no edit is active
  when the user exports. The scenarios read the `Web_Map_as_JSON` request parameter from the
  request fixture.
- **Print fixtures:** captured once from the default service's task metadata and its
  `execute` response. The fixture handler returns a link to a small fixture image, so tests
  need no live service. One `@live` test hits the default service without a key.

### D12. Default config and docs
- `viewer.json` appends `{ "id": "sketch", "type": "sketch", "placement": "panel" }` and
  `{ "id": "print", "type": "print", "placement": "panel" }` after Basemaps.
- **Phone bar:** seven icons at 48 px each is 336 px, which fits in 375 px. The phone scenario
  checks they are all within the window.

### D13. A solid icon bar while a panel is open
- Added during implementation, at the user's request: a translucent bar beside an opaque panel
  looked unfinished.
- `applyTheme` also sets `--viewer-theme-solid`, the theme color with no alpha. The sidebar
  toggles a `panel-open` class on its shell panel in `state.onChange`.
- `style.css` gives `.panel-open > calcite-action-bar` the solid color, and the bar's edge
  (`--calcite-shell-panel-border-color` and the action bar's `border-color`) follows, so no
  translucent frame shows.
- The title box keeps `--viewer-theme-background`, at the theme's opacity, at all times.
- **Alternative:** key the CSS off `calcite-shell-panel:not([collapsed])`. Rejected: whether
  Calcite reflects `collapsed` as an attribute isn't part of its documented API, and a class
  the viewer owns is.

### D14. Popups open undocked, and dock at the top on phones
- Added during implementation, at the user's request: on a phone, a docked popup was under the
  bottom icon bar. The user also asked that popups open undocked at every width.
- **Undocked by default:** `dockOptions.breakpoint` is set to `false`, so the SDK never docks
  automatically on small screens. `dockEnabled` is also set to `false` once at startup: on a
  phone, the SDK had already docked the popup by the time the view was ready (probed).
  Crossing the breakpoint later keeps whatever the user chose.
- **Cause (from the SDK 5.2 popup's styles):** a docked popup normally keeps clear of
  `--arcgis-layout-overlay-space-bottom`, which the viewer sets to the sidebar's height. But at
  the xsmall width breakpoint (544 px and below), the SDK makes the bottom dock a full-width
  sheet and resets that margin to 0. View padding doesn't move it either (both probed).
- **Docking by the user:** below 768 px, `followPopupDocking` (`src/map/popupDock.ts`) sets the
  popup element's `dockOptions.position` to `top-center`, a public property, and follows the
  layout across the breakpoint. Wide screens keep `auto`. It is applied once the view is ready.
- **Trade-off, chosen by the user:** a popup docked at the top covers the title box while it
  is open.
- **Undocked near the right edge:** on a phone, the SDK's floating popup can run past the
  screen's right edge and over the corner controls. That is the SDK's own placement, and it is
  left as it is.
- **Alternatives considered:**
  - Restore the margin with a stylesheet added to the popup's shadow root. Rejected: it relies
    on SDK internals.
  - Lower the view's xsmall breakpoint so phones count as small screens. Rejected: other SDK
    components would also switch to their small-screen layouts.

## Risks / Trade-offs

- **Print service availability or limits.** The default service may be slow, rate-limited or
  changed. → Tests use fixtures. Only one `@live` test touches it, and it can be skipped
  offline.
- **Sketch data in print requests.** Note text reaches Esri's service. → The spec and
  `docs/configuration.md` say so. Deployers who need otherwise can point `printServiceUrl` at
  their own service.
- **Two tabs on one config.** Each tab saves its own copy, and the last save wins. → Accepted,
  and noted in the docs. Syncing is a non-goal.
- **The SDK's sketch internals change.** The port relies on public properties only: no
  `customActions`, and no reaching into the widget or the shadow DOM. → D10's fallback is the
  only internal touch, and it is isolated.
- **Escape skip rule too broad.** A panel component's own non-modal popover could swallow
  Escape the user meant for the panel. → One extra Escape closes the panel, which is the
  expected order for nested UI.
- **Server-side symbol rendering differs from the map.** → The symbols are kept to simple
  types (D8), and the manual check confirms the result.
- **The Layers list grows a Sketches row in every config with a sketch panel.** → That's the
  intended toggle. Configs without a sketch component are unchanged.

## Migration Plan

- These are additive types, so existing configs are unchanged.
- The shipped default config gains two panels. Deployers with their own config opt in by
  adding entries.
- **Rollback:** remove the two entries from `viewer.json`. Saved sketches stay in users'
  browsers, unused and harmless.
