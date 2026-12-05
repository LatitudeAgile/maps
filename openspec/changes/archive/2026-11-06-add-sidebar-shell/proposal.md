# Proposal

## Why

The viewer is named for its sidebar, but it doesn't have one. Components placed in `panel` are
accepted and then hidden with a console warning. The sidebar is meant to be a
collapsible icon bar whose panes hold tools such as the legend. This change builds it, so
panel components become usable and later changes (Search, Directions) have somewhere to go.

## What Changes

- **Sidebar shell.** When any component is placed in `panel`, the
  viewer shows a Calcite action bar with one icon per panel component, in config order.
  - Clicking an icon opens that component's panel. Clicking it again, or the panel's close
    button, collapses the sidebar. Clicking another icon switches panels.
  - The sidebar starts collapsed.
  - Each panel's heading and icon come from the component entry's new `panel` settings, with
    a default for each component type.
- **The map stays full-window.** The sidebar floats over the map.
  - The map view is padded by the sidebar's footprint, so centering, Home, and zoom-to
    target the visible area.
  - Corner components and in-page notices stay clear of the sidebar, open or collapsed.
- **Responsive layout.**
  - **From 768 px:** the open sidebar is 305, 390, or 460 px wide at the
    breakpoints 768, 992 and 1200 px.
  - **Below 768 px:** the icons move to a bar along the bottom, and an open panel rises above
    it over the lower part of the map.
- **Keyboard and screen readers.**
  - Every icon can be reached with Tab and activated with Enter or Space.
  - Each icon is named by its panel heading and announces whether its panel is open.
  - Escape closes the open panel and returns focus to its icon.
- **`legend` component (brought forward from `add-map-controls`).**
  - It registers `arcgis-legend`, the natural first panel component.
  - Its `layerInfos` option takes layer `id`s with optional titles. Those ids are resolved to the configured layers.
- **Placement default.** A component entry's `placement` becomes optional and
  defaults to `panel`. Existing configs all set it, so none
  change meaning.
- **Shipped config:** gains a Legend panel and one public sample layer, so the default viewer
  shows a working sidebar. (Assumption: the layer is a public Esri sample service; deployers
  replace it.)

## Capabilities

### New Capabilities

- `sidebar`: the collapsible sidebar of panel components. Covers its icons and panels, the
  open, switch, and close behaviour, how the map and its controls make room for it, the
  responsive layout, and keyboard and screen-reader access.

### Modified Capabilities

- `map-components`:
  - "Components are created from config" now registers `legend` beside `home`.
  - "Components are placed by their placement setting" makes `placement` optional, with
    default `panel`.
  - "Panel components wait for the sidebar" is removed, because panels now render.
  - A new requirement covers the legend's layer list.

## Impact

- **Code:**
  - New `src/sidebar/` (the shell panel, actions, panels, and their open/close state).
  - `src/components/` registers `legend`, adds a `layer-info[]` option kind, gives panel
    components a reference to the map, and defaults the placement.
  - `src/main.ts` builds the sidebar after the components.
  - `src/style.css` adds the breakpoint widths and the notice inset.
  - `index.html` lets the map sit behind the shell panels.
- **Config:** a new optional `panel` object on component entries (`heading`, `icon`), and
  `placement` may be omitted. No other schema change.
- **Docs:** `docs/configuration.md` covers panels, the legend, and the new default.
- **Dependencies:** none. Calcite's shell panel, action bar, action, and panel components
  are already installed.
- **Later changes:**
  - `add-map-controls` registers Locate and BasemapToggle; Legend is already done.
  - `add-location-services-auth` puts Search and Directions in panels.
