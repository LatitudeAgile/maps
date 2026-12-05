# Notes

## Implementation findings

- **`calcite-panel` `loading` covers the close button (task 2.1, design Risks).** In Calcite
  5.2.1, `loading` renders a `calcite-scrim` as a sibling of the whole panel inside its
  interactive container. The scrim's host style is `position: absolute; inset: 0` with the
  overlay z-index, so it covers the header and close button too. The spec needs those usable
  while loading, so the design's fallback is used: a pending panel's content is a
  `calcite-loader` (`.panel-loader`, labelled "Loading <heading>"), and `loading` stays off.
  Found by reading `dist/components/calcite-panel/customElement.js` and `calcite-scrim`'s
  styles. D3 in design.md still describes `loading` as the first choice.
- **Map padding before the view is ready (task 1.5, D6).** It works: `trackSidebarInsets`
  sets `padding` before the view's first ready frame (left 58 px at 1280×800), and the
  configured center is drawn at the middle of the area beside the sidebar from then on. No
  re-centering was needed.
- **Sketch and an early `PANEL_OPEN` (D4).** Safe: `viewer-sketch` creates its inner
  `arcgis-sketch` in its constructor, and `#start` reads `#open` when it configures it.
- **Corner components arrive with the component stage.** The `zoom` and `home` buttons in the
  "Nothing moves" and "Phone bottom bar" scenarios don't exist when the map first appears.
  They're created after layers settle, as before this change. The checks therefore confirm
  that they appear clear of the sidebar (beside it on wide screens, above it on phones) and
  don't move after they appear. The title box and the map's center are compared against the
  first paint.
- **Typecheck.** `npx tsc --noEmit` reports one error, in `e2e/sketch-helpers.ts:154`
  (implicit `any` on an untyped `findLayerById(...) as any`). That file isn't touched by this
  change, and the error predates it.

## Browser checks (2026-11-09, Chromium via a throwaway Playwright script, dev server)

Run against `npm run dev` with and without `VITE_ARCGIS_API_KEY`. Nothing was added to the
repo: the check configs were served by the script for `?config=check`, and the slow layer's
URL (`https://slow.test/...`) was held open by the script, so layers took the full settle limit
(components filled about 18 s after the sidebar appeared). 85 of 85 checks passed.

| Spec scenario | Result |
| --- | --- |
| Icons before layers settle | Pass. Bar, Legend then Search, with headings and icons, created in the same frame as the map element and title box; no panel open. |
| Nothing moves when loading finishes (1280×800) | Pass. Title box, bar and icons identical before and after; zoom buttons appear clear of the bar, below and lined up with the title; map center unchanged (x 669). |
| Phone bottom bar from startup (375×667) | Pass. Bottom bar from first paint; bar and title box unchanged after fill; Home above the bar and stable; no document scroll. |
| No panel components | Pass. No `calcite-shell-panel` created at any point; title box at the map's edge. |
| Open while loading | Pass, at both widths. Heading, close button and loader visible; icon shows as open. Phone: loader panel 150+ px tall, above the bar. |
| Component arrives in an open panel | Pass. Sketch opened while loading; after fill, its content replaced the loader and `arcgis-sketch` was in its open state (`updateOnGraphicClickDisabled` false); closing turned it off again. |
| Closed while loading | Pass. Closed by the close button while loading; reopened after fill, it showed the legend and no loader. |
| Escape while loading | Pass. Panel closed, focus on the Legend icon. |
| Component can't be loaded | Pass, at both widths. `arcgis-legend` module blocked: icon stays in its config position; panel shows "Legend couldn't be loaded / Reload the page to try again"; the debug console logs the `component-type:legend` report; Layers still opens and works. |
| Fails while open | Pass. Loader replaced by the notice; panel stayed open. |
| Bar stays the same size | Pass, at both widths. Same icons in the same places before and after fill. |
| Task 1.1: headings and icons unchanged | Pass. Shipped config, keyed and keyless, in config order. |
| Task 4.1: integration | Pass, keyed and keyless. Open, switch and collapse; Tab lands on the first icon; Down arrow; Enter; Escape returns focus; Tab leaves the bar; solid themed bar with a panel open; phone right-to-left order with the first icon at the right edge; mirrored Left/Right arrows; panel above the bar; Home above the bar; no page errors. |

Screenshots were checked by eye: wide and phone loading panels, the failure notice at both
widths, and the startup frame with the bar and title box already in place.
