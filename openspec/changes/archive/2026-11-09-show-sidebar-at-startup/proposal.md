# Proposal

## Why

The sidebar is built only after the layers settle and every panel component has loaded, which
can take seconds (up to the 15 s layer limit). Until then the map is shown full width with the
title box at the map's edge. When the sidebar finally appears, the title box, the left-corner
controls, and notices all shift right, and the map's view padding changes, so the map pans. The
title box is already shown as soon as the map is created; the sidebar should be too.

## What Changes

- **The sidebar appears with the map.** The icon bar is built at startup from config, before
  the map is created. It has one icon per panel component (after the API-key check leaves out
  the ones that need a key), with each one's configured or default heading and icon, in config
  order. From the first paint the title box, corner controls, notices and the map's padding are
  laid out for the sidebar, and they don't move when loading finishes.
- **Icons work right away.** An icon can be activated before its component is ready. Its panel
  opens with its heading, its close button, and a loading indicator in place of the component.
  When the component is ready, it replaces the indicator in the panel, open or not. A component
  whose panel is already open when it arrives is told that its panel is open.
- **A failed panel says so, and keeps its icon.** When a panel component can't be loaded or set
  up, or startup stops before components are created (the map couldn't be created), its icon
  stays in the bar and its panel shows a notice that it couldn't be loaded, instead of the
  loading indicator. The failure is still reported on the error channel. Previously a failed
  panel component was left out of the sidebar.
- **Unchanged:** components are still created after layers settle, so a panel can show its
  loading indicator for that long. A config with no panel components still shows no sidebar.
  Keyboard, screen-reader, layout, width and theme behavior is the same.
- **Docs.** `docs/custom-components.md` notes that a panel component may be attached to a panel
  that is already open, and then gets the open event when it is attached.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sidebar` (new requirements only; existing ones are unchanged):
  - The sidebar is shown from startup, and the title box, corner controls, notices and map
    don't move when loading finishes.
  - A panel opened before its component is ready shows that it is loading, and its component
    is told the panel is open when it arrives.
  - A panel whose component failed keeps its icon and says it couldn't be loaded.

## Impact

- **Code:**
  - `src/sidebar/createSidebar.ts`: build the bar and empty panels from config slots, then
    attach components (or mark them failed) later.
  - `src/main.ts`: create the sidebar and start inset tracking before the map; fill it after
    the component stage; mark every pending panel failed on early exit.
  - `src/components/createComponents.ts` and `src/components/registry.ts`: one shared helper
    for a panel entry's heading and icon.
  - `src/style.css`: the failed-panel notice's spacing, if Calcite's defaults need it.
- **Docs:** `docs/custom-components.md`.
- **Tests:** no new or updated tests. Checks are named manual checks in the dev server.
- **Dependencies:** none. Uses `calcite-panel`'s `loading` and `calcite-notice`, both in
  Calcite 5.2.
