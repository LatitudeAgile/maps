# Proposal

## Why

The viewer can show, search and route, but users can't mark up the map or take a copy of it
away. This change adds a sketch tool for marking up a map before printing (colors, area
fill, notes, and sketches that survive a reload) as a sidebar panel, and adds Esri's print component
as a second panel. With both, a user can draw on the map and print the result.

## What Changes

- **`print` component type (new).** A Print panel with `arcgis-print` as it ships:
  - Title, layout or map-only, format, and Esri's own export flow and file list.
  - One option, `printServiceUrl` (an https URL). When config leaves it out, the viewer sets
    nothing and the component uses its own default, the ArcGIS Online print service.
  - That service works without an API key, so there's no keyless rule. With a key, the
    component handles any token it needs itself.
- **`sketch` component type (new).** A Sketch panel:
  - The SDK's `arcgis-sketch`, docked in the panel. Tools: point, line, polygon, rectangle,
    circle, text, freehand and curved segments, select and lasso, undo and redo, delete,
    duplicate, and snapping and tooltip settings.
  - Measurements in the tooltips, in feet and miles by default (`unit` option).
  - A color strip from config (`colors`, five by default), plus up to six colors the user
    adds and can remove.
  - Area fill opacity: a slider with presets, starting at `fillPercent` (0 by default). It
    shows and changes the fill of the selected areas.
  - Notes: the text tool places a note, and a dialog asks for its text. Edit note changes it.
  - Clear selection, and Clear all with a confirm.
  - Opening the panel turns drawing on. Closing it, or switching to another panel, cancels any
    drawing and ends the selection. Sketches can only be selected while the panel is open.
  - Sketch popups while the panel is closed: what the sketch is ("Blue area, 25% fill", a
    note's text), and an Edit sketch action that opens the panel with the sketch selected.
  - While a drawing tool is active, clicks draw and don't open popups.
  - Sketches are saved in the browser for each config (`?config=` name), as soon as they
    change, and come back on reload. A failed save is reported in the panel.
  - The Layers panel lists Sketches with a checkbox. Hidden sketches don't print.
  - The sketch type can only be placed in `panel`. Any other placement fails validation.
- **Kept simple.** There's no sign-in or per-account storage, and the toolbar stays docked in
  the panel with no injected actions. Lines are plain `simple-line` symbols rather than CIM, so the print service can render
  them.
- **Sketches print.** Shown sketches inside the printed extent print with the map. Printing
  sends them, including note text, to the print service as part of the web map. That is the
  only time sketch data leaves the browser.
- **Panels can follow their panel (modifies sidebar).** A panel component is told when its
  panel opens and closes, and it can ask the sidebar to open its panel. Sketch uses both. The
  custom-components guide documents them for developers. Escape inside a panel's dialog or
  popover closes that first, not the whole panel.
- **Solid icon bar while a panel is open (modifies branding).** A theme's `opacity` now applies
  to the icon bar only while the sidebar is collapsed. With a panel open, the bar is the theme
  color, solid, so it reads as one block with the panel. The title box keeps the opacity.
- **Placement limits (modifies map-components).** A component type can name the placements it
  supports. Validation rejects any other placement and lists the allowed ones.
- **Default config.** The sidebar gains Sketch and then Print after Basemaps: Search,
  Directions, Layers, Legend, Basemaps, Sketch, Print.
- **Docs.** `docs/configuration.md` covers both types. `docs/custom-components.md`
  covers the panel open and close events.

## Capabilities

### New Capabilities

- `map-sketches`: drawing and writing on the map in the Sketch panel: tools, colors, area
  fill, notes, selection rules, sketch popups, saving in the browser, the Layers toggle, and
  printing sketches.

### Modified Capabilities

- `branding`: the theme's opacity applies to the icon bar only while no panel is open; with a
  panel open, the bar is solid.
- `map-components`:
  - The registered types grow to thirteen, with `print` and `sketch`.
  - A new requirement covers the Print panel and its `printServiceUrl`.
  - A new requirement lets a type limit its placements.
  - The default-sidebar requirement adds Sketch and Print.
- `sidebar`:
  - A new requirement covers telling a panel component when its panel opens and closes, and
    letting it ask for its panel to be opened.
  - A new requirement makes Escape close a panel's dialog or popover before the panel.
  - A new requirement opens map popups undocked at every width, and docks one the user docks
    at the top on phones, clear of the bottom bar.
  - The phone bottom bar's default-order scenarios add Sketch and Print.

## Impact

- **Code:**
  - `src/components/registry.ts`: the `print` and `sketch` types, a `placements` field on
    types, and a `color[]` option kind.
  - `src/config/components.ts`: placement limits and the `color[]` kind.
  - `src/sidebar/createSidebar.ts`: panel open and close events, and the open request.
  - `src/components/sketch/` (new): the `viewer-sketch` element, symbols, storage, and popups.
  - `public/config/viewer.json`.
- **Tests:**
  - Vitest for validation, symbols, descriptions, and storage.
  - Playwright for both panels. Print uses request fixtures for the print service, plus one
    `@live` test against the default service without a key.
  - Sketch tests draw by pointer on the map and read the sketch layer in debug mode.
- **Docs:** `docs/configuration.md`, `docs/custom-components.md` and the README's panel list.
- **Dependencies:** none new. `arcgis-print` and `arcgis-sketch` ship in
  `@arcgis/map-components` 5.2.
- **Privacy:** printing sends sketches to the print service. Drawing, saving and restoring
  send nothing.
