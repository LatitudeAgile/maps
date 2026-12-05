# Tasks

No automated tests are written, updated or run in this change. Each task is verified on the
dev server (`npm run dev`) against the named checks from the `branding` spec delta. Set the
system mode with the browser's color-scheme emulation. Block basemap tiles by blocking their
request URLs in the browser. Use a temporary local config that fails validation (not
committed) for the config-error checks. Sample pixel colors from a screenshot: lines fall at
multiples of 16 px from the page's top-left corner, and points between lines at 8 px past them.

## 1. Grid on the page (`branding`: "The page shows a grid behind the map"; design D2, D3)

- [x] 1.1 In `src/style.css`, add the grid to `html` (`background-image` with four 1 px `linear-gradient` layers, `background-size: 16px 16px, 16px 16px, 80px 80px, 80px 80px`), keep its `background-color: var(--calcite-color-background)`, and remove `body`'s `background-color`. Use the D1 `light-dark()` colors. Make `calcite-shell`'s background transparent (design D4). Verify: "Grid on the config-error screen" and "Page background color is unchanged".
- [x] 1.2 With basemap tiles blocked, verify "Grid behind the map before tiles load" and "Grid stays still while the map pans". If the empty map area shows a flat color instead of the grid, stop and raise it (design Risks) before working around it. In both modes, open a sidebar panel and look at it, the icon bar and the map controls against the new page color (design Risks).

## 2. Light and dark (`branding`: "The grid follows the light or dark mode"; design D1)

- [x] 2.1 Verify "Light mode grid" and "Dark mode grid" by sampling a point between lines, a point on a 16 px line and a point on an 80 px line in each mode.
- [x] 2.2 With basemap tiles blocked, verify "Grid switches with the system" and "Grid follows the Appearance setting". Then choose Light under Appearance on a dark system and check the grid lines turn darker than the background, without a reload.
- [x] 2.3 Re-check the existing `branding` scenarios that read the page background ("Dark system", "Light system", "Dark on a light system", "Config error on a dark system") still give `rgb(33, 33, 33)` and `rgb(247, 247, 247)` now that only `html` paints it.
- [x] 2.4 In `docs/configuration.md`, under "Light and dark mode", add one line saying the page behind the map shows a faint grid that follows the mode. Verify the section reads correctly in the Markdown preview.

## 3. Integration

- [x] 3.1 Verify `npm run check` and `npm run build` pass, then run `npm run preview` and check "Grid on the config-error screen" in the built app on a dark system, so the grid is in the first frame there too.

## Workflow follow-up

- Archive the change after review.
