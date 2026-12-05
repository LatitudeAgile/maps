# Tasks

## 1. Print panel (`map-components`, design D1, D11)

- [x] 1.1 Register `print` (`arcgis-print`; option `printServiceUrl` of kind `url`, no default; panel "Print", `print`); verify the Vitest "Invalid print service URL" scenario, that an entry without `printServiceUrl` validates with no `printServiceUrl` in its options, and the updated "Unknown component type" list
- [x] 1.2 Capture the default print service's task metadata and an `execute` response as fixtures, add a small fixture image and a `servePrint(page, url)` helper that records each request's `Web_Map_as_JSON`; verify the Playwright "Export through a configured service" scenario in both suites
- [x] 1.3 Verify the Playwright "Default service" scenario (the fixture on the component's default URL gets the export request, and the element's `printServiceUrl` was never set by the viewer) and the `@live` "Default service without a key" scenario in the keyless suite
- [x] 1.4 Document the `print` type, its option and the default service in `docs/configuration.md`, including that printing sends the map's graphics to the print service; verify `src/config/docs.test.ts` passes

## 2. Placement limits and the `color[]` option kind (`map-components`, design D2, D5)

- [x] 2.1 Add `placements` to `ComponentTypeSchema` and check it in `validateComponents` after defaulting; verify Vitest tests that a limited type rejects a corner placement with the allowed list, that the default `panel` placement passes, and that unlimited types are unaffected
- [x] 2.2 Add the `color[]` option kind (1 to 12 `{ name, color }` entries, `#rrggbb` normalized to lowercase, unique colors, errors at `…[i].name` and `…[i].color`); verify Vitest cases for a valid list, an empty list, a bad color, a missing name, and a duplicate color

## 3. Sidebar panel contract (`sidebar`, design D3, D4)

- [x] 3.1 Add `src/sidebar/panelEvents.ts` with the three event names, dispatch `viewer-panel-close` then `viewer-panel-open` on each component element from `state.onChange`, and open a panel on `viewer-panel-request-open` from inside it; verify a Vitest test of the event order on a switch, and the Playwright "Told on open and close", "Asking to open" and "Corner components aren't told" scenarios using `hello-world` elements
- [x] 3.2 Make the capture-phase Escape handler skip key events whose composed path includes an open `calcite-dialog` or `calcite-popover`; verify the existing sidebar keyboard Playwright tests still pass, plus a Playwright test with a popover opened inside the `hello-world` panel by the test (Escape closes the popover first, then the panel)
- [x] 3.3 Document the panel events in `docs/custom-components.md` with a short example; verify the example's event names match `panelEvents.ts` (Vitest reading the doc, as `docs.test.ts` does for config)

## 4. Sketch building blocks (`map-sketches`, design D5, D8, D9)

- [x] 4.1 Add `src/components/sketch/palette.ts` (default five colors, `normalizeHex`, the add/remove rules for custom colors with a limit of six); verify Vitest tests for normalizing, refusing duplicates and a seventh color, and removing
- [x] 4.2 Add `symbols.ts` (`sketchSymbol`, `styleSketch`, `sketchKind`, `areaFillOpacity`, `describeSketch`) with the D8 symbols; verify the Vitest "Symbols", "Descriptions" and "Recolor keeps the fill" (symbol) scenarios
- [x] 4.3 Add `storage.ts` (sketches per config key, preferences per browser, versioned JSON, per-entry restore, empty-note drop, errors caught) against a `Storage`-like interface; verify the Vitest "Unreadable saved sketch" scenario, a round trip that keeps a curved geometry and a note's text, and that a throwing store reports a failed save
- [x] 4.4 Add `popup.ts` (the popup template using `describeSketch`, and the `viewer-edit-sketch` action); verify a Vitest test that the template's title and text come from the graphic

## 5. Sketch panel: toolbar, open and close, tools, notes (`map-sketches`, design D6, D7, D10)

- [x] 5.1 Add `SketchPanel.ts` and `index.ts`, and register `sketch` (`viewer-sketch`; options `colors`, `fillPercent`, `unit` with D5 defaults; `placements: ["panel"]`; panel "Sketch", `pencil`); create the sketch layer on first connect and the docked `arcgis-sketch` per D6; verify the Vitest "Invalid unit", "Invalid fill" and "Sketch in a corner" scenarios, and the Playwright "Open the panel" and "Sketch with placement omitted" scenarios
- [x] 5.2 Probe whether `cancel()` during an update reverts the edit and whether `complete()` ends the selection without changing geometry (D7 Unverified), then handle `viewer-panel-open` and `viewer-panel-close` per D7; record the probe result in the change notes; verify the Playwright "Close while drawing", "Switch panels with a sketch selected", "Click a sketch with the panel closed" and "Select again after reopening" scenarios
- [x] 5.3 Add a pointer-drawing helper for Playwright (click points and drag on the map, read the sketch layer through `window.app` in debug mode); verify the Playwright "Draw a line by hand", "Undo while drawing", "Undo an edit", "Delete a finished sketch" and "Click after a polygon" scenarios
- [x] 5.4 Add the note dialog (Add needs text, Cancel removes a new note, Edit note for one selected note) and Clear selection; verify the Playwright "Write a note", "Cancel a note", "Edit a note", "Deselect a sketch" and sidebar "Escape in a dialog" scenarios
- [x] 5.5 Probe whether `valueOptions.displayUnits` set on the component takes effect (D10 Unverified; use the view-model fallback if not, and record which in the change notes), and apply `unit`; verify the Playwright "Imperial by default" and "Metric" scenarios

## 6. Sketch colors and area fill (`map-sketches`, design D5, D6, D9)

- [x] 6.1 Add the color strip from `colors`, choosing a color for new and selected sketches, and remembering the chosen color with its fallback; verify the Playwright "Draw in another color", "Recolor a selected sketch", "Colors from config" and "The chosen color is remembered" (Reload) scenarios
- [x] 6.2 Add Add a color (popover color picker, duplicate warning, limit of six) and the remove button on added colors; verify the Playwright "Add a color", "A color that's already there", "Six added colors" and "Remove an added color" scenarios
- [x] 6.3 Add Area fill (`calcite-slider` 0 to 100 in steps of 5, presets, the label following the selection with "mixed", remembered fill over `fillPercent`); verify the Playwright "Outlines at first", "Draw a half-filled area", "Fill from config", "One area selected", "Areas with different fills", "Recolor keeps the fill" (panel) and sidebar "Escape in a popover" scenarios

## 7. Sketch popups and Edit sketch (`map-sketches`, design D7)

- [x] 7.1 Apply the popup template to every graphic added to the sketch layer, and port the guards: popups disabled while a create tool is active, and the popup closed for one second after a sketch is selected; verify the Playwright "Click an area with the panel closed", "Click a note with the panel closed", "Draw over a feature" and "Select a sketch over a feature" scenarios, with the sketch's popup first over a configured layer
- [x] 7.2 Handle the Edit sketch action on the map element: close the popup, request the panel, then `triggerUpdate` on open; verify the Playwright "Edit from the popup" scenario

## 8. Saving, clearing, and the Layers toggle (`map-sketches`, design D9)

- [x] 8.1 Wire storage into the panel: restore on start, save after every create, update, delete, duplicate, undo, redo, recolor, fill and note change, and flush on `pagehide`; verify the Playwright "Reload", "Curved line after a reload" and "Another config" scenarios (the last with a second fixture config that has a sketch panel)
- [x] 8.2 Show the "not saved" notice while saves fail; verify the Playwright "Storage full" scenario with `localStorage.setItem` made to throw
- [x] 8.3 Add Clear all with its confirm dialog, unavailable with no sketches; verify the Playwright "Clear and confirm" and "Clear and cancel" scenarios
- [x] 8.4 Show the sketch layer on every start and again on panel open; verify the Playwright "Hide and show" scenario with a `layer-list` panel

## 9. Printing sketches and privacy (`map-sketches`, design D11)

- [x] 9.1 Verify the Playwright "Print a marked-up map", "Print while a sketch was selected" and "Hidden sketches don't print" scenarios against the print fixture, reading `Web_Map_as_JSON`
- [x] 9.2 Verify the Playwright "Network while sketching" scenario: the network log has no request carrying sketch geometry or note text while drawing, reloading and clearing
- [x] 9.3 Document the `sketch` type in `docs/configuration.md` (options, panel-only placement, saved per config in the browser, what printing sends); verify `src/config/docs.test.ts` passes

## 10. Default config and README (`map-components`, `sidebar`, design D12)

- [x] 10.1 Add the Sketch and Print panels to `public/config/viewer.json` after Basemaps; update the shipped-config Vitest test and the default-panel, phone-bar and sidebar Playwright tests; verify the "Default panels with a key", "Default panels without a key", "Placement stated in the shipped config", "Icons start from the right on a phone" and "Arrow keys follow the screen on a phone" scenarios
- [x] 10.2 Update the README's panel list; verify the README matches `viewer.json`
- [x] 10.3 Draw a themed icon bar solid while a panel is open (`branding`, design D13): `--viewer-theme-solid` from `applyTheme`, a `panel-open` class from the sidebar, and the bar and its edge in `style.css`; the title box keeps the opacity; update the Theme section of `docs/configuration.md`; verify the Playwright "Themed on a wide screen", "Themed bottom bar on a phone" and "Translucent again when the sidebar closes" scenarios
- [x] 10.4 Open popups undocked at every width, and dock them at the top below 768 px when the user docks one (`sidebar`, design D14): `src/map/popupDock.ts` sets `dockOptions` (`breakpoint: false`, the position) and `dockEnabled` false, and follows the breakpoint, wired in `main.ts`; note it in the Sidebar section of `docs/configuration.md`; verify the Vitest docking tests and the Playwright "Undocked on a phone", "Undocked on a wide screen", "Docked by the user on a phone" and "Docked by the user on a wide screen" scenarios

## 11. Integration check

- [ ] 11.1 Run typecheck, unit tests and the production build; verify all pass
- [ ] 11.2 Run the full Playwright suite with a key and without one, with `@live` tests included; verify every test passes or skips for a stated reason, and record the counts in the change notes
- [ ] 11.3 Manual checks, recorded in the change notes: the "Note over imagery" and "Printed output" scenarios through the default print service (filled area, line, note, an area at 0% fill); the Sketch panel at 375×667 (drawing in the uncovered map area, the bar's seven icons); and the keyed default config printing an `arcgis/streets` basemap

## Workflow follow-up

- Archive the change after review, then sync the delta specs into `openspec/specs/`.
