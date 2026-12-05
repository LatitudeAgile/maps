# Proposal

## Why

A faint graph-paper grid behind the map makes the parts of the window without map tiles read
as "map canvas" rather than as an empty page. The viewer shows a flat page color in those parts instead: while tiles load, past the poles
when zoomed far out, in apps with no basemap, and on the config-error screen. The viewer
also has a dark mode, which the old image never covered.

## What Changes

- The page behind the map shows a two-level grid: thin lines every 16 px and stronger lines
  every 80 px. It is drawn in CSS, so no image is shipped.
- The grid follows the color mode: dark lines on Calcite's light background, light lines on
  Calcite's dark background. It switches with the system, with `app.mode`, and with the
  user's Appearance setting, without a reload.
- The page background colors don't change (`rgb(247, 247, 247)` light, `rgb(33, 33, 33)`
  dark). The grid is drawn over them.
- The grid covers the whole page, so it also shows before the map
  appears and on the config-error screen. It stays still while the map pans over it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `branding`: adds a requirement that the page shows a mode-aware grid behind the map,
  alongside the existing light and dark mode requirements.

## Impact

- `src/style.css`: the page background rule (`html`, `body`) gains the grid.
- No config, TypeScript or dependency changes. A web map that sets its own background color
  covers the grid for that app, which is expected.
