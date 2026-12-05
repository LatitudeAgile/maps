# Tasks

No automated tests are written, updated or run in this change (user decision, 2026-11-09).
Each group is verified with a typecheck (`npx tsc --noEmit`) and the named manual checks from
the spec on the dev server. Results go in `notes.md` in this change.

## 1. Sidebar from config at startup (`sidebar`: "The sidebar is shown from startup"; design D1, D2, D6)

- [x] 1.1 Add one helper that resolves a panel entry's heading and icon (`entry.panel?.x ?? type.panel.x`), and use it in `createComponents`. Verify: `tsc` passes, and with the shipped config the panel headings and icons are unchanged on the dev server.
- [x] 1.2 Change `createSidebar` to take `{ shell, slots }`. It builds every action and an empty `calcite-panel` per slot with `loading = true`, and returns `undefined` for no slots. Add `fill(panels)`: in one pass it appends each matching element to its panel, adds it to the components map and clears `loading`. It acts only on its first call. Verify: `tsc` passes.
- [x] 1.3 In `src/main.ts`, after `applyKeyless`:
  - Build the slots from the kept `panel` entries.
  - Call `createSidebar` before `createMap`, and `trackSidebarInsets` right after `createMap`, before the title box.
  - Call `fill(panels)` after `createComponents`.

  Verify: `tsc` passes. With the shipped config, the bar appears with the map, and every panel opens and works once loaded.
- [x] 1.4 Make a temporary local config, not committed, with a Legend and a Search panel, a `zoom` component in `top-left`, a `home` component in `bottom-right`, and one layer at a URL that doesn't answer. Verify the manual checks "Icons before layers settle", "Nothing moves when loading finishes" (1280×800) and "Phone bottom bar from startup" (375×667). Then, with every component in a corner, verify "No panel components".
- [x] 1.5 Check D6's unverified point: with the slow-layer config, is the configured center drawn in the middle of the map area beside the sidebar from the first frame, with no pan when components become ready? If not, reapply the configured center once after `viewOnReady`, without animation, and check again. Record which case held in `notes.md`.

## 2. Panels opened while loading (`sidebar`: "A panel opened before its component is ready shows that it is loading"; design D3, D4)

- [x] 2.1 Check that `calcite-panel` `loading` keeps the heading and close button visible over empty content. If it doesn't, use a `calcite-loader` in the panel content instead (design Risks). On phones, give a loading panel a minimum height in `style.css`. Verify on the dev server at 1280×800 and 375×667 with the slow-layer config.
- [x] 2.2 In `fill`, dispatch `PANEL_OPEN` on an element whose panel is open when it's attached. Add the matching sentence to the panel-events section of `docs/custom-components.md`, using the event name from `panelEvents.ts`. Verify the manual check "Component arrives in an open panel" with a Sketch panel added to the slow-layer config.
- [x] 2.3 Verify the manual checks "Open while loading", "Closed while loading" and "Escape while loading" with the slow-layer config.

## 3. Failed panels (`sidebar`: "A panel whose component failed says so"; design D5)

- [x] 3.1 In `fill`, give each slot with no matching panel an open `calcite-notice` (`kind="danger"`, an icon, title "<heading> couldn't be loaded", message "Reload the page to try again"), and clear `loading`. On the `!map` early exit in `main.ts`, call `fill([])`. Verify: `tsc` passes.
- [x] 3.2 With `debug: true` and DevTools request blocking on the `arcgis-legend` module, verify these manual checks:
  - "Component can't be loaded".
  - "Bar stays the same size", at 1280×800 and 375×667.
  - "Fails while open", with the slow-layer config.

## 4. Integration check

- [x] 4.1 Run the shipped default config on the dev server, keyed and keyless, at 1280×800 and 375×667. Confirm the following still work:
  - opening, switching and closing panels;
  - keyboard access: one Tab stop, the arrow keys (including the phone's mirrored arrows) and Escape;
  - the right-to-left phone bar order;
  - the themed bar when a panel is open and when none is.

  Record the results in `notes.md`.

## Workflow follow-up

- Archive the change once the manual checks are recorded.
- The project's `openspec/config.yaml` still requires tests for every scenario and every task group. Update it if tests are being dropped for good.
