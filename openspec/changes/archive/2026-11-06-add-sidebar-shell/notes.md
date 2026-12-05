# Implementation notes

## Design points settled during implementation

- **D1: display mode (confirmed).** `calcite-shell` `content-behind` with
  `calcite-shell-panel` `display-mode="float-all"` floats the icon bar and the open panel over
  a map that still fills the window. At 1280×800 the bar is at x 9–58 and the panel at
  58–314. No fallback was needed.
- **D4: map UI offset (resolved: documented CSS properties).**
  - The view's `padding` alone leaves corner UI (zoom at x=16) and attribution in place.
  - First pass, user-approved at the time: a stylesheet in `arcgis-map`'s shadow root that
    targeted the internal `.arcgis-map-container-ui` and `.esri-view-attribution` classes.
  - A later check of the SDK docs (user asked to use the ArcGIS skills and docs MCP) found the
    documented `--arcgis-layout-overlay-space-*` properties ("Building your UI" guide, "Map
    padding" sample). They're present in the installed 5.2 CSS but not listed in the typings.
  - The viewer now sets `--arcgis-layout-overlay-space-left` and `-bottom` instead. The
    internal-class stylesheet and `src/sidebar/mapUiInsets.ts` are gone.
  - All clearance scenarios (zoom, `bottom-left` component, attribution, phone bottom
    corner) pass unchanged.
- **View padding and `view.extent`.** With padding set, `view.extent` covers only the padded
  area. A test helper that projected the extent across the full width was off by half the
  sidebar (157 px). The helper now projects into the padded box. The viewer itself was correct.
- **`ViewPadding` serializes as `{}`**: its values are accessors. Read `padding.left`, not
  `JSON.stringify(padding)`.
- **`calcite-panel` `heading` is not reflected to an attribute.** Tests read the property.
- **D2: runtime slot change (confirmed).** Moving the one `calcite-shell-panel` between
  `panel-start` and `panel-bottom` on a `matchMedia` change keeps the open panel and its
  legend alive (Playwright "resizing across 768 px"). The two-panel fallback wasn't needed.
- **D2: narrow display mode (refined).** `float-all` leaves 9 px margins on phones (357 of
  375 px), short of "as wide as the window". Narrow screens use `display-mode="overlay"`,
  which gives a full-width bar at the bottom edge with the panel directly above. Wide screens
  keep `float-all`. Breakpoint widths measure 305/390/460 px with the panel set to 256/341/411
  px (Calcite's bar is 49 px).
- **Legend width.** Inside a panel, `arcgis-legend` didn't fill the panel's width (grey strip).
  Panel components are now `width: 100%`.
- **D5: accessibility (confirmed).** Each `calcite-action` renders a button named by its heading
  inside a `toolbar`, with `aria-expanded="true"`/`"false"` from the `aria.expanded` property and
  `ariaControlsElements` set to its panel.
  - **Escape:** a closable `calcite-panel` handles Escape itself and closes first, so the
    viewer's handler runs in the capture phase to know which icon to refocus.
  - **Test note:** chained role queries (`toolbar > button`) don't see slotted actions, so
    tests query each action's own button.

## Documentation checks (ArcGIS SDK and Calcite skills, Esri docs MCP)

| Question | Answer | Source |
|---|---|---|
| Corner UI clear of a floating panel | `--arcgis-layout-overlay-space-*` on `arcgis-map`, alongside `padding` (adopted, see D4) | SDK "Building your UI" guide, "Map padding" sample |
| Popup component | `popup-component-enabled`; default at 6.0. `default-popup-template-enabled` on `arcgis-popup` is the documented component-level switch. port-config-engine's explicit `createPopupTemplate()` per layer type is also documented API and keeps the spec's type limits | `arcgis-popup` reference |
| Components outside the map | `reference-element` binds them (as done for panel components) | SDK "Feature component in a side panel" sample |
| Sidebar layout | `content-behind` with a floating shell panel, action bar and panel in one shell panel, `dock`/`float` → `overlay` on small screens, `--calcite-shell-panel-*` sizing: all match | Calcite skill guidance |
| Action bar keyboard | Enter/Space press, Tab moves between actions, as tested | Calcite Action Bar reference |
| Focus after closing | "Return focus to the Action that opened them" and don't leave focus in a hidden element. The panel's close button now returns focus to its icon (new Playwright test) | Calcite skill guidance |
| Tooltips for icon-only actions | Calcite recommends a Tooltip when compact UI hides text. Not implemented: beyond the spec, raised as a recommendation | Calcite skill guidance |

## Test infrastructure

- **Shipped config in tests.** An automatic Playwright fixture serves the shipped config without
  its live sample layer and blocks the sample host, so the suite never depends on
  `sampleserver6`. A test opts in with `test.use({ liveSampleLayer: true })`. A test's own
  config route takes precedence.
- **Sidebar timing.** The sidebar is built after layers settle, which the spec allows to take up
  to 15 s. Under four parallel keyless workers, start-up passed Playwright's default 5 s
  assertion timeout. The sidebar spec uses a 20 s `expect` timeout, which matches the spec bound
  and returns as soon as checks pass. A keyless stress run (every sidebar test twice, 4 workers)
  passed 48/48.

## Manual check (task 8.2, 2026-11-06, keyed build, Chromium, shipped config with the live sample layer)

| Size | Result |
|---|---|
| 1280×800 | Sidebar collapsed at start. Legend opens with "USA (sample layer: replace with your own)": Cities, Highways, States, Counties. Open sidebar 460 px. Zoom and Home sit right of the panel, the attribution starts at its edge, and the map centers in the uncovered area. |
| 800×600 | Open sidebar 305 px. When collapsed, the icon strip is left of the zoom and Home buttons. |
| 375×667 | Icon bar along the bottom. The Legend opens above it, full width. Zoom, Home and attribution sit above the panel. |

At every size: Escape closed the panel and returned focus to its icon, Enter reopened it, the
close button closed it, there was no document scroll, no notice, and no console error.

## Deferred

- **Task 6.2, NVDA "Screen reader" manual check:** deferred at the user's request (2026-11-06).
  The automated "Name and state exposed" scenario covers the accessibility tree: each icon is
  named by its heading and reports `aria-expanded` true or false with its panel linked. What
  remains unverified is how NVDA actually announces it. The task stays unchecked, so archiving
  will warn about it.
