# Change notes

## Archived with group 11 open (2026-11-08)

Archived at the user's request before the integration checks. Tasks 11.1 (typecheck, unit tests,
build), 11.2 (Playwright, keyed and keyless) and 11.3 (manual checks) were **not run**. The new and
changed tests are written but have never been executed: `e2e/sketch.spec.ts`, `e2e/print.spec.ts`,
`e2e/panel-events.spec.ts`, `e2e/popup-dock.spec.ts`, the branding and sidebar updates, and the
Vitest files under `src/components/sketch/`, `src/sidebar/panelEvents.test.ts` and
`src/map/popupDock.test.ts`. Expect selector and timing fixes in `e2e/sketch.spec.ts` on its first run.

## Probes (2026-11-07, SDK 5.2.0, against `vite` dev server)

### Default print service (task 1.2, design D1, D11)

- Without a key, `arcgis-print` with no `printServiceUrl` requested, in order: the
  `utility.arcgisonline.com/.../PrintingTools/GPServer` description, the Export Web Map and Get
  Layout Templates Info task descriptions, then the same from `print.arcgis.com`, then
  `Get Layout Templates Info Task/execute`.
- Export is a synchronous GET `Export Web Map Task/execute` with `Web_Map_as_JSON`, `Format` and
  `Layout_Template` in the query. It returned a PDF link, and the panel listed `untitled.pdf`.
  No sign-in dialog, no key.
- Fixtures in `e2e/fixtures/print-*.json` were captured from these responses. The export
  response's file URL is rewritten to `print-output.fixture.test`, answered with a 1x1 PNG.

### `arcgis-sketch` edits on close (task 5.2, design D7)

- With a square selected for `move` and dragged by 80 px, `cancel()` **kept** the moved
  geometry and ended the update (`state` `ready`, nothing selected). `complete()` also kept it.
- So neither call reverts an edit. The panel's close keeps using `cancel()` while drawing
  (which discards the unfinished sketch) and `complete()` while editing.
- Switching from the Sketch panel to Legend with a sketch selected left the sketch tool `ready`,
  nothing selected, and `updateOnGraphicClickDisabled` true.

### Measurement units (task 5.5, design D10)

- Assigning `valueOptions = { displayUnits: { length, area, verticalLength } }` on the
  component **works**: `valueOptions.displayUnits.length` read back `metric`, and the drawing
  tooltip showed "759.53 km" with `unit: "metric"` (miles with the default).
- `JSON.stringify(valueOptions.displayUnits)` prints `{}`, because it's an accessor object, which
  at first looked like the setting had failed. The design's view-model fallback isn't needed.
