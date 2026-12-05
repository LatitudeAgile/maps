# Notes

Checked on 2026-11-09 on the dev server (`npm run dev`, `localhost:5173`) and the build
(`npm run preview`, `localhost:4173`), with Playwright driving Chromium at 1280×800 and
color-scheme emulation for the system mode. Temporary configs came from route overrides. The
invalid config was `{ "app": { "mode": "night" } }`, and `app.mode` `"dark"` was added to the
shipped config in flight. "Tiles blocked" means every request to a host other than
`localhost` and `js.arcgis.com` was aborted. That covers the basemap, the OpenStreetMap
fallback basemap and the layers, and keeps Calcite's icons. Nothing was committed for the
checks.

Pixels were sampled from screenshots around a point (x0, y0) that is a multiple of 80: between
lines at (x0+8, y0+8), on a 16 px line at (x0+16, y0+8), on an 80 px line at (x0, y0+8). The
horizontal lines were sampled the same way.

## Found while applying

`calcite-shell` paints its host in `--calcite-color-foreground-1` and fills the window. The
first run (task 1.1, before D4) read `rgb(255, 255, 255)` light and `rgb(43, 43, 43)` dark
everywhere, with no grid, although `html` computed to `rgb(247, 247, 247)` / `rgb(33, 33, 33)`.
So before this change the visible page color was the shell's, not the background color the
`branding` scenarios name: those were read from computed style. A probe with
`calcite-shell { background-color: transparent }` injected showed the grid in the map area,
so the map canvas itself is transparent. The user chose to make the shell transparent
(design D4).

## Results

| Check | Result |
|---|---|
| Grid on the config-error screen | Pass. Light: between 247, 16 px line 237, 80 px line 214, at (640, 640) and (160, 480), both directions. |
| Page background color is unchanged | Pass. Dark system, shipped config: `html` `rgb(33, 33, 33)`, between lines 33. `body` is transparent. |
| Grid behind the map before tiles load | Pass. Light, tiles blocked: the map area at (640, 400) gives 247 / 237 / 214. The title box, icon bar, notice and map controls are drawn over it. |
| Grid stays still while the map pans | Pass. After dragging the map 150 × 100 px, the same values at the same page points. |
| Light mode grid | Pass. 247 / 237 / 214: lines darker than the background, 80 px lines darkest. |
| Dark mode grid | Pass. 33 / 42 / 63: lines lighter, 80 px lines lightest. |
| Grid switches with the system | Pass. Light to dark with the app open: `html` `rgb(33, 33, 33)`, map area 33 / 42 / 63, no reload. |
| Grid follows the Appearance setting | Pass. Dark on a light system: class `calcite-mode-dark`, 33 / 42 / 63. Light on a dark system: `calcite-mode-light`, 247 / 237 / 214. No reload. |
| Existing page-background scenarios (2.3) | Pass. Dark system 33 and light system 247, on screen as well as computed. `app.mode` dark on a light system: 33, grid 42 / 63. Config error on a dark system: 33, with the notice in dark colors. |
| Panels and controls against the new page color (1.2) | Pass, by screenshot. The Legend and Apps and settings panels, notices, title box and map controls paint their own backgrounds in both modes. No grid shows through them. |
| Build, first frame (3.2) | Pass. `npm run check` and `npm run build` pass. Preview, dark system, config held back 3 s: the loading page already shows 33 / 42 / 64, and so does the error screen after it. |

The 80 px line reads 64 in the build and 63 on the dev server: rounding, the same CSS.
