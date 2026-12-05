# Design

## Context

- **Shell:** `index.html` has a `calcite-shell` holding a `#notices` region. `main.ts` appends
  `arcgis-map` to the shell's default slot.
- **Components:** `src/components/createComponents.ts` creates them after layers settle. It
  slots corner components into `arcgis-map`, attaches `none` components hidden, and skips
  `panel` components with one warning.
- **Validation:** `src/config/components.ts` requires `placement`. The registry has one type,
  `home`.
- **Styles:** `src/style.css` centers notices at the top and insets them by 60 px on phones to
  clear the zoom buttons.
- **Installed versions:** checked against Calcite 5.2.1 and map components 5.2 typings.
  Anything not confirmed there is marked **Unverified**.

## Goals / Non-Goals

**Goals:**
- One sidebar module that later changes feed by registering component types. Search and
  Directions only need registry entries.
- Layout and open/close state kept separate, so the state logic is testable in Vitest
  without a DOM.

**Non-Goals:**
- A config setting to start with a panel open, a resizable sidebar, or a sidebar on the end
  side. Each can be added later without changing these specs.
- Multiple panels open at once.
- Component types other than `legend` (`add-map-controls`, `add-location-services-auth`).

## Decisions

### D1. Shell structure: content behind a floating shell panel
- `calcite-shell` gets `content-behind`, so the map in its default slot fills the shell and the
  panels overlay it. This keeps the map full-window, so the map-display requirement doesn't
  change.
- One `calcite-shell-panel` holds:
  - a `calcite-action-bar` in its `action-bar` slot, with one `calcite-action` per panel
    component;
  - one `calcite-panel` per panel component, with `heading` and `closable` set and all but the
    open one `hidden`.
- **Display mode:** `float-all` floats both the bar and the panel over the map.
  **Unverified:** the exact visual result of `float-all` combined with `content-behind` in
  Calcite 5.2. If `float-all` leaves the action bar docked, use `float-content` and let
  padding (D4) cover the bar.
- The sidebar is created only when at least one panel component exists.
- *Alternative:* `dock` mode, where the map shrinks. Rejected (user decision); it would also
  change "Map fills the window".

### D2. Wide and narrow layouts are one panel that changes slot
A `matchMedia("(min-width: 768px)")` listener sets the shell panel to:

| Viewport | Slot | Layout | Action bar |
|---|---|---|---|
| Wide | `panel-start` | `vertical` | `vertical` |
| Narrow | `panel-bottom` | `horizontal` | `horizontal` |

Moving the same element keeps the open panel and the component inside it alive.
- **Wide widths:** CSS sets `--calcite-shell-panel-width` and `--calcite-shell-panel-max-width`
  per breakpoint. The values are 305, 390, and 460 px minus the action bar's width, so the
  total, icons included, is 305, 390 or 460 px.
- **Narrow height:** CSS caps the open panel at `60vh` (`--calcite-shell-panel-max-height`), so
  at least 40% of the map stays uncovered.
- **Unverified:** that `calcite-shell-panel` accepts a slot change at runtime without losing
  state. The fallback is two shell panels (start and bottom), with the panel contents moved
  between them.
- *Alternative:* two separate DOMs. Rejected, because components would be created twice.

### D3. Open/close state is a small pure controller
`SidebarState` holds `openId: string | undefined` and has three operations:
- `toggle(id)`: open the panel; if it is already open, close it.
- `close()`.
- `onChange(callback)`.

The view layer subscribes and does four things on each change:
- sets `active` on the matching action;
- unhides the matching panel and hides the others;
- updates each action's ARIA state (D5);
- re-measures padding (D4).

Vitest covers `toggle` and `close` without a DOM.

### D4. View padding from measured size
- A `ResizeObserver` on the shell panel's visible box (the action bar plus the open panel)
  sets `arcgis-map`'s `padding`:
  - **wide:** `{ left: <sidebar right edge> }`;
  - **narrow:** `{ bottom: <window height - sidebar top> }`.
- Measuring rather than computing from breakpoints follows Calcite's real sizes and the
  collapse animation.
- The same values are written to CSS custom properties `--sidebar-inset-start` and
  `--sidebar-inset-bottom` on the shell. The `#notices` region uses them to stay clear
  (`inset-inline-start`, plus the existing phone rule).
- **Map UI (resolved during implementation):** the view's `padding` alone doesn't move
  `arcgis-map`'s corner UI or attribution. The documented way is the
  `--arcgis-layout-overlay-space-{top,right,bottom,left}` CSS properties on `arcgis-map`
  (SDK "Building your UI" guide and "Map padding" sample, confirmed in the installed 5.2 CSS).
  They pad the layout slots and attribution, and also feed the popup's overlay space. The
  viewer sets `-left` and `-bottom` from the same measured insets as `padding`.
  - An interim shadow-DOM stylesheet that targeted internal class names was replaced by these
    properties after a documentation check.

### D5. Accessibility comes from Calcite, checked rather than assumed
- `calcite-action` gets `text` (the heading) and `label`, which give the accessible name.
  `active` shows the selected state.
- For screen readers, each action gets `aria: { expanded, controlsElements: [panel] }`, which
  the typings list. **Unverified:** that Calcite renders `aria-expanded` on its inner button.
  The "Name and state exposed" scenario checks the accessibility tree; if needed, use
  `pressed`.
- **Escape:** a `keydown` listener on the shell panel calls `close()` and focuses the action
  (`calcite-action.setFocus()`).
- **NVDA:** a named manual check covers the real announcement.

### D6. Panel components bind to the map by reference
- Components outside `arcgis-map` don't find the view on their own. For `panel` placement,
  `createComponents` sets each element's `referenceElement` to the `arcgis-map` element (all
  map components have it; confirmed for `arcgis-home` and `arcgis-legend` in the typings) and
  returns it for the sidebar to put in its `calcite-panel`.
- The component is created at startup, after layers settle, not on first open, so the legend
  is already up to date when shown.
- `createComponents` stops warning about panels. Its unit test changes accordingly.

### D7. Registry: `legend`, panel defaults, and a `layer-info[]` option kind
- Each registry entry gains `panel: { heading, icon }` defaults:
  - `home`: "Home", `home`;
  - `legend`: "Legend", `legend`.
- New entry `legend → arcgis-legend`, with options:
  - `layerInfos` (`layer-info[]`);
  - `basemapLegendVisible` (`boolean`);
  - `hideLayersNotInCurrentView` (`boolean`).

  The typings confirm all three properties.
- **`layer-info[]`:** an array of `{ layer: <id>, title?: string }`.
  - Validation reports unknown ids at `...layerInfos[i].layer` and a non-string `title` at
    `...layerInfos[i].title`.
  - Creation resolves each `layer` to the layer object. That matches the SDK's
    `LayerInfo { layer, title }` (`@arcgis/core/legend/types.d.ts`).
- **Validation of `panel`:** a component entry's `panel` is validated as `{ heading?, icon? }`.
  Icon names aren't checked against Calcite's set: an unknown name renders no glyph rather
  than failing.
- **Placement default:** `placement` defaults to `"panel"` in `validateComponents`.

### D8. Shipped config
The default config adds:
- a public sample layer, `https://sampleserver6.arcgisonline.com/arcgis/rest/services/USA/MapServer`
  (`map-image`). It loaded and drew in the port-config-engine live check.
- a `legend` component with `placement` omitted, so it defaults to `panel`.

This shows the sidebar working out of the box.
- *Risk:* the default viewer now depends on that service. Deployers replace it, and the layer
  failure path keeps the viewer working if it's down.

## Risks / Trade-offs

- **[Four Calcite and SDK behaviours are unverified (D1, D2, D4, D5)]** → Each has a named
  scenario that settles it in the first task touching it, and a stated fallback. None of the
  fallbacks changes the specs.
- **[Floating panels can cover map content the user wants]** → Padding keeps navigation
  targeting the visible area. A panel closes with one click or Escape.
- **[The bottom bar covers bottom-corner UI and attribution on phones]** → Padding plus the
  D4 insets keep them above the bar. A scenario checks this.
- **[Breakpoint widths include Calcite's action bar (about 48 px)]** → The total width is what the spec fixes; the panel gets the
  remainder.
- **[The default config now loads an external sample service]** → Documented in the README
  and config docs as a demo layer to replace.

## Migration Plan

Configs from the previous version keep their meaning. Every entry there sets `placement`, and
`panel` entries now render instead of warning. Nothing is deployed yet, so there is nothing to
roll back.

## Open Questions

- Should a config be able to open a panel at startup, for example `sidebar.open: "legend"`?
  It starts collapsed for now. Adding it later is a new optional setting and
  doesn't change these specs.
