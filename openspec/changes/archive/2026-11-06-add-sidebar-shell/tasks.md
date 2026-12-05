# Tasks

## 1. Registry and validation (`map-components`, design D7)

- [x] 1.1 Make `placement` optional with default `panel` in `validateComponents`; verify the Vitest half of "Placement omitted" and that explicit placements are unchanged
- [x] 1.2 Validate a component entry's `panel` setting (`heading` non-empty string, `icon` string, ignored with one warning off-panel); verify the Vitest "Wrong type" and "Panel settings on a corner component" scenarios
- [x] 1.3 Add `panel` defaults to registry entries (`home`: "Home"/`home`), the `layer-info[]` option kind (validation of `layer` ids and `title`, resolution to `{ layer, title }`), and the `legend` type (`arcgis-legend`; `layerInfos`, `basemapLegendVisible`, `hideLayersNotInCurrentView`; "Legend"/`legend`); verify the Vitest "Unknown layer" scenario plus resolution and title-type tests

## 2. Panel components bind to the map (`map-components`, design D6)

- [x] 2.1 In `createComponents`, create `panel` components with `referenceElement` set to the map element, return them for the sidebar instead of warning, and register them in the app model with their element; update `createComponents.test.ts` and verify the panel and reference tests pass

## 3. Sidebar shell and open/close behaviour (`sidebar`, design D1, D3)

- [x] 3.1 Implement `SidebarState` (`toggle`, `close`, `onChange`); verify Vitest tests for open, switch, collapse by toggle, close, and change notifications
- [x] 3.2 Build the sidebar (shell `content-behind`, one `calcite-shell-panel` with the action bar, actions, and closable `calcite-panel`s; created only when panel components exist) and wire it in `main.ts` after components; confirm the D1 display mode, falling back to `float-content` if needed; verify the Playwright "Two panel components", "No panel components", "Initial state", "Open", "Switch", "Collapse by icon", and "Close" scenarios
- [x] 3.3 Verify the legend in a panel: the Playwright "All layers by default", "Chosen layers with titles", and the panel half of "Placement omitted" scenarios, using GeoJSON fixtures

## 4. Room for the sidebar: padding and clearance (`sidebar`, design D4)

- [x] 4.1 Measure the sidebar with a `ResizeObserver` and set the map's `padding` and the `--sidebar-inset-start`/`--sidebar-inset-bottom` properties; verify the Playwright "Home with a panel open" and "Map still fills the window" scenarios
- [x] 4.2 Keep corner UI and notices clear: confirm the D4 point about slotted UI and padding (adding the CSS inset fallback if needed), and inset `#notices`; verify the Playwright "Zoom buttons move with the sidebar" and "Notice beside an open panel" scenarios (the latter runs without a key, skipping when one is configured)

## 5. Responsive layout (`sidebar`, design D2)

- [x] 5.1 Set the breakpoint widths through `--calcite-shell-panel-width`/`-max-width`; verify the Playwright "Widths at each breakpoint" scenario
- [x] 5.2 Switch the shell panel between `panel-start`/vertical and `panel-bottom`/horizontal at 768 px, keeping the open panel; confirm the D2 runtime slot change (falling back to two shell panels if needed); cap the narrow panel height; verify the Playwright "Phone layout" and "Bottom controls stay clear on a phone" scenarios, plus a test that resizing across 768 px keeps the open panel open

## 6. Keyboard and screen-reader access (`sidebar`, design D5)

- [x] 6.1 Set action names and `aria` expanded/controls, and add Escape-to-close with focus return; confirm what Calcite renders (D5); verify the Playwright "Keyboard only" and "Name and state exposed" scenarios
- [ ] 6.2 Run the NVDA "Screen reader" manual check on Windows and record the result in the change notes

## 7. Shipped config and docs (design D8)

- [x] 7.1 Add the sample `map-image` layer and a `legend` component (placement omitted) to `public/config/viewer.json`; keep the e2e suite off the live sample service by having the shared config helpers and a default route serve the shipped config without that layer unless a test opts in; verify the shipped-config Vitest test and the full Playwright suite pass
- [x] 7.2 Document panels (`panel.heading`, `panel.icon`, defaults), the `legend` type and `layerInfos`, the `panel` default placement, the sidebar's behaviour, and the sample layer in `docs/configuration.md` and the README; add the new settings to the docs test; verify the docs test passes

## 8. Integration check

- [x] 8.1 Run `npm run check`, `npm run build`, and `npm run test:e2e` with and without `.env.local`; verify all pass, with key tests skipped in the keyless run
- [x] 8.2 Manually check the built app with the shipped config at 1280×800, 800×600, and 375×667: open, switch, and close panels by mouse and keyboard, with the legend showing the sample layer; record the result in the change notes
- [x] 8.3 Verify no `@arcgis/core/widgets` import, no `view.ui` call, and no "widget" outside SDK names in `src/` (`git grep` returns nothing unexpected)

## Workflow follow-up

- Archive the change after review. This creates the `sidebar` main spec and updates `map-components`.
- Propose `add-map-controls` next (Locate, BasemapToggle).
