# Design

## Context

- **Component stage** ([src/components/createComponents.ts](../../../src/components/createComponents.ts)):
  - It loads each type, creates its element, and applies the options, either one property per
    option or through the type's `configure` hook.
  - Then it places the element. A `panel` element gets `referenceElement` and goes to the
    sidebar. A `none` element is appended hidden. A corner element goes into that corner's
    stack, a `div.corner-stack` slotted into the map element
    ([src/map/cornerStack.ts](../../../src/map/cornerStack.ts)).
  - Corner styling in [src/style.css](../../../src/style.css) copies the shadow and panel width
    that the SDK gives components slotted straight into the map, for a fixed list of tags.
- **Validation** ([src/config/components.ts](../../../src/config/components.ts)):
  - `KNOWN_KEYS` lists the settings an entry may have.
  - `validatePanel` checks the `panel` setting and ignores it with a warning off `panel`
    placement. `expand` follows the same pattern.
  - Type limits come from the registry's `placements` and `views`.
- **Registry** ([src/components/registry.ts](../../../src/components/registry.ts)): each type
  has `panel: { heading, icon }`, used for its sidebar icon and heading.
- **Panel events** ([src/sidebar/panelEvents.ts](../../../src/sidebar/panelEvents.ts)):
  - The sidebar sends `viewer-panel-open` and `viewer-panel-close` to a panel's element.
  - A component sends `viewer-panel-request-open` (bubbling, composed) to ask for its panel.
  - `viewer-sketch` and the Apps panel use these events. Nothing listens in a corner today.
- **SDK 5.2 typings (checked in `node_modules`):**
  - `arcgis-expand` has `expandIcon`, `expandTooltip`, `collapseTooltip`, `label`,
    `expanded`, `group`, `mode` (`auto` | `floating` | `drawer`), `placement`,
    `autoCollapse` and `closeOnEscDisabled` (default false, so Escape closes it). It also has
    `expand()` and `collapse()`, and `arcgisPropertyChange` with `name: "expanded"`.
  - When `expandIcon` isn't set, it uses its content's `icon` property, then `chevrons-left`.
  - The four measurement components (`arcgis-distance-measurement-2d`,
    `arcgis-area-measurement-2d`, `arcgis-direct-line-measurement-3d`,
    `arcgis-area-measurement-3d`) share one shape:
    - `state`: `disabled` | `ready` | `measuring` | `measured` | `unsupported`.
    - `start()` and `clear()`, and `unit` (a system such as `imperial`, or a unit).
    - `arcgisPropertyChange` with `name: "state"`.
    - Their built-in buttons are New measurement and Reset units only. No clear, no cancel.
  - `arcgis-measurement-content` is internal, not a combined measuring component.
  - `arcgis-fullscreen.element` decides what goes fullscreen. Without it, the component uses
    the view container's parent.
  - `arcgis-scale-bar`: `unit` is `metric` | `imperial` | `dual`, `barStyle` is `line` |
    `ruler`, and it takes a MapView only.
  - `arcgis-bookmarks`: `bookmarks`, `showAddBookmarkButton`, `showEditBookmarkButton`,
    `showFilter`. It takes 2D and 3D views.
  - `arcgis-coordinate-conversion`:
    - Has `formats` (a Collection; default `basemap`, `dd`, `ddm`, `dms`, `mgrs`, `usng`,
      `utm`, `xy`), `conversions` and `mode` (`live` | `capture`).
    - Its `expanded` property is deprecated since 5.1, and `arcgis-coordinate-conversion-next`
      is beta.
    - Conversion runs through `@arcgis/core/geometry/coordinateFormatter`, in the browser,
      with no geometry service.
- **Sample web map:** the LA Trails web map (`41281c51…`) has no bookmarks, checked against its
  item data on ArcGIS Online.

## Goals / Non-Goals

**Goals:**
- An expanded component behaves like itself. The expand only wraps it, so options,
  `configure`, keyless and view limits all apply unchanged.
- One event contract for "your container opened or closed", whether the container is a panel
  or an expand.
- The measure component handles closing like sketch does, without the SDK offering a cancel.

**Non-Goals:**
- Expand for `panel` or `none` entries.
- Sketch in an expand, and measuring inside the Sketch panel.
- A `-next` component variant. These are beta in 5.2.
- Changing which placements the existing button types accept.

## Decisions

### D1. `expand` is an entry setting next to `panel`
- `expand` sits on the entry, not under `options`. `options` are the component's own
  properties. `expand` describes the container, as `panel` does.
- `validateExpand` mirrors `validatePanel`:
  - `true` becomes `{}`, and `false` or absent becomes no expand.
  - An object's keys are checked: `icon` and `tooltip` (non-empty strings), `expanded`
    (boolean), `group` (non-empty string or `false`) and `mode` (`auto` | `floating` |
    `drawer`). Unknown keys get a warning. Any other value is an error.
  - A `panel` or `none` placement, stated or defaulted, gets one warning and the setting is
    dropped. This is checked before the type check, so `{ "type": "home", "expand": true }`
    with the default `panel` placement warns rather than fails.
- `ComponentConfig` gains `expand?: ExpandSettings`. Defaults aren't filled in at validation,
  because they depend on the type and placement. They are resolved at creation (D3).
- Rejected: a `placement: "top-right-expand"` style value. It doubles the placement list and
  leaves nowhere to put the icon or group.

### D2. Types opt in with `expandable: true`
- The registry gains `expandable?: true`. It is set on `legend`, `layer-list`,
  `basemap-gallery`, `print`, `search`, `bookmarks`, `coordinate-conversion`, `measure` and
  `hello-world`. A corner entry that turns expand on for any other type fails at its `expand`.
- Opt-in rather than default-on, so a type is accepted in an expand only after someone has seen
  it work there. A button inside an expand needs two clicks, and some content needs more room
  than a popover has.
- `directions` stays out for now: its stop list and turn-by-turn list need panel height.
  `sketch` stays out because it is panel-only. Adding a type later is a one-line change plus a
  check in the browser.
- Custom types use the same flag. That is how the custom-components requirement is met.

### D3. The corner branch wraps the element in `arcgis-expand`
- In `createComponents`, when a corner entry has `expand`, the stage loads `arcgis-expand`
  once, alongside the types. It then creates the expand, sets its properties, appends the
  component's element to it, and appends the expand to the corner stack in place of the
  element.
- The expand's properties:
  - `expandIcon`: `expand.icon`, else the type's `panel.icon`.
  - `expandTooltip`: `expand.tooltip`, else `panel.heading`. `label` is set to the same text.
  - `group`: `expand.group`, else the placement. With `false`, no group is set.
  - `mode`: `expand.mode`, else the type's `expandMode`, else `"auto"`. `measure` and
    `coordinate-conversion` set `expandMode: "floating"` (found during apply): on a map 544 px
    wide or less, `auto` opens a modal `calcite-sheet` whose scrim covers the map, so a tap on
    the map closes the sheet instead of adding a measuring point or capturing a coordinate.
    `floating` keeps a popover next to the button and the map takes taps. `modalDisabled` would
    also do it, but it is beta in 5.2 and changes at 6.0.
  - `expanded`: `expand.expanded`, else false.
- `expandIcon` is always set and the SDK's own icon lookup is never used. Custom elements have no
  `icon`, `layer-list` has no default icon, and the registry's icon is the one the sidebar
  shows. One source keeps the two the same.
- `referenceElement` is set on the inner element too, as for panels. The element stays a DOM
  child of the expand inside the map, so a `closest("arcgis-map")` lookup still works. Setting
  it costs nothing and doesn't depend on how the expand renders its content.
- `app.addComponent` still registers the inner element, so a lookup by `id` returns the
  component, not the wrapper.
- `panelSlot`'s heading and icon resolution is reused, so the sidebar and the expand can't
  disagree.

### D4. The expand passes on open and close as panel events
- The stage listens for `arcgisPropertyChange` on the expand. For `name === "expanded"`, it
  sends `viewer-panel-open` or `viewer-panel-close` on the inner element.
- An expand created with `expanded: true` sends `viewer-panel-open` once the element is on the
  page. This is the same rule as a component put into a panel that is already open.
- The stage also listens for `viewer-panel-request-open` on the expand, which bubbles up from
  the inner element. The handler calls `expand.expand()` and stops the event there.
- Closing because another expand in the group opened comes through the same
  `arcgisPropertyChange`, so there is no separate path. The order across two expands
  (close-then-open) is whatever the SDK does. Unlike sidebar panels, it isn't promised.
- `panelEvents.ts` gains one helper, `notifyOpen(element, open)`, used by the sidebar's
  `notifyPanels` and the expand bridge. The event names stay as they are: renaming them would
  break custom components for no gain. The guide says "container" where it said "panel".

### D5. `measure` is a viewer component wrapping the SDK's measuring components
- A new `src/components/measure/` folder defines `viewer-measure`, registered as type
  `measure`. Its options:
  - `tools`: a new option kind, a non-empty list of unique values from a fixed set. The
    default is `["distance", "area"]`.
  - `unit`: `oneOf: ["imperial", "metric"]`, default `imperial`.
- It is a viewer component because Clear can't be added inside an SDK component's UI. Owning
  the element also lets it handle closing (D6), and lets it pick the 2D or 3D element. So the
  registry keeps one `tag` per type.
- Layout, top to bottom:
  - a `calcite-segmented-control` with Distance and Area, shown only with two tools;
  - one SDK measuring element per configured tool, only the active one visible;
  - a `calcite-button` labeled Clear.
- The SDK element is chosen from the map element's tag: in `arcgis-map`,
  `arcgis-distance-measurement-2d` and `arcgis-area-measurement-2d`; in `arcgis-scene`,
  `arcgis-direct-line-measurement-3d` and `arcgis-area-measurement-3d`.
- Both tools' elements stay on the page, so each keeps its finished measurement on the map
  while the other is in use.
- Clear calls `clear()` on every tool's element. It is enabled while any element's `state` is
  `measuring` or `measured`, tracked through `arcgisPropertyChange` (`name: "state"`).
- `unit` is set on each element. The SDK's own unit picker and Reset units stay, so a user can
  still change units.
- Registry entry: heading "Measure", icon `measure`, `placements` `panel` plus the corners,
  `expandable: true`, both views.
- Rejected: two types, `measure-distance` and `measure-area`. That would need two corner
  buttons and two Clear buttons for one job, and a tag per view in the registry.

### D6. Closing stops a measurement in progress through `clear()`
- On `viewer-panel-close` and on a tool switch, an element whose `state` is `measuring` gets
  `clear()`. That is the only way the SDK offers to stop one. An element in `measured` is
  left alone.
- This matches sketch: an unfinished drawing is thrown away, a finished one stays.
- Once `clear()` runs, the tool no longer takes map clicks, so popups work again while the
  component is closed.
- `viewer-panel-open` needs no action: the finished measurement is still in the element.

### D7. The SDK-backed types and their `configure` hooks
- **`fullscreen`:**
  - `target`: `oneOf: ["app", "map"]`, default `app`. A `configure` hook sets `element` to the
    page's `calcite-shell` for `app`, or to the map element for `map`.
  - Not left to the SDK default, the view container's parent. Where that sits in this viewer's
    DOM is unverified, and if it is inside the map element, the sidebar would disappear.
    Setting the element explicitly removes the question.
  - `placements`: corners and `none`.
- **`scale-bar`:**
  - `unit`: `oneOf` `imperial` | `metric` | `dual`, default `imperial`, matching measure and
    sketch.
  - `barStyle`: `line` | `ruler`, default `line`.
  - `placements`: corners. `views`: `["2d"]`.
- **`bookmarks`:**
  - `showAddBookmarkButton`: boolean, default true. A `configure` hook sets it, and
    `showEditBookmarkButton` to the same value, so a user who can add bookmarks can rename and
    delete them.
  - `showFilter`: boolean.
  - Bookmarks come from the web map, through the component's own default. User-added ones live
    in the map's collection until reload. Nothing is stored.
- **`coordinate-conversion`:**
  - `formats`: a new list kind over the eight SDK names. A `configure` hook removes the other
    formats from `element.formats` once the component is ready.
  - Nothing more is needed (found during apply, reading the 5.2 view model): removing a format
    removes its conversions and adds a default conversion (`xy` if offered, else the first
    format) when none is left, and restoring stored state skips formats that aren't offered.
    So the `Conversion` class under `widgets/` that this design first planned to import isn't
    used, and the change imports nothing from `widgets/`.
  - `mode`: `live` | `capture`, default `live`.
  - The deprecated `expanded` and `hideExpandButton` are not exposed.

### D8. One new option kind covers `tools` and `formats`
- `{ listOf: readonly string[] }`: a non-empty array of unique strings from the list.
- An error on a value names its index, such as `options.formats[0]`. An empty list or a
  duplicate is an error at the option.

### D9. Sample apps
- **LA Trails** (`web-map.json`):
  - top-right, from the top: `fullscreen`, then `print`, `measure` and `coordinate-conversion`,
    each with `"expand": true`;
  - bottom-left: `scale-bar`.
  - The Print panel leaves the sidebar, because Print now lives in the corner. That shows the
    pattern the change was asked for.
- **City Scene** (`city-scene.json`): `measure` with `"expand": true` at top-right, below
  `compass` and `navigation`.
- The default app is unchanged, so its layout scenarios still hold.
- No sample gets `bookmarks`, because the LA Trails web map has none. The configuration guide
  shows it with an item that has bookmarks.

## Risks / Trade-offs

- **[A tall component in a popover]** Print's form and export list, or measure in 3D with three
  distances, may be taller than the space below a top corner.
  → Check in the browser at 1280×800 and 375×667. If needed, cap the popover's content
  height with a scroll, in the corner-stack styles.
- **[Corner styling list]** `style.css` copies the SDK's `::slotted` shadow and width for a
  fixed tag list. `arcgis-expand` and the new types aren't in it.
  → Read the SDK 5.2 `arcgis-map` styles for which tags get a shadow. Add `arcgis-expand`,
  `arcgis-fullscreen`, `arcgis-scale-bar` and `arcgis-coordinate-conversion` as the SDK does.
  Give `viewer-measure` a corner panel width like the legend's.
- **[Hidden tool element]** Hiding the inactive measuring element might hide its measurement on
  the map, if the SDK ties the drawing to the element being shown.
  → Check in the browser. If it does, keep both elements visible inside a collapsed container
  instead of using `hidden`.
- **[`clear()` while closing]** `clear()` on a measurement in progress may leave the tool ready
  to take clicks, rather than idle.
  → Check that map clicks open popups after closing. If not, also set `interactionDisabled`
  while closed and turn it back off on open.
- **[Expand on phones]** `mode: "auto"` switches to a sheet on small screens. The sidebar is a
  bottom bar there, so they may overlap.
  → Check at 375×667. If they overlap, the viewer can't move the SDK's sheet, so it is noted
  in the guide and `mode: "floating"` is recommended for phones.
- **[Bookmarks with no bookmarks]** In most apps the list starts empty.
  → `showAddBookmarkButton` defaults to true, so it is usable. Bookmarks defined in the config
  are a later change.
- **[Coordinate conversion's own storage]** The SDK component remembers the user's chosen
  conversions in the browser. A later `formats` change in config may meet stored conversions
  in formats no longer offered.
  → The SDK drops them: a stored conversion is restored only in an offered format, and one
  in a removed format is removed with it. Checked in the browser (task 4.4).

## Migration Plan

Nothing to migrate. `expand` and the new types are additions. Configs without them behave as
before, and the default app is unchanged.
