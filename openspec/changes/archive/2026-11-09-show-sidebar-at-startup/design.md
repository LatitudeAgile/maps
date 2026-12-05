# Design

## Context

- **Startup order today** (`src/main.ts`): config → theme → `createMap` → title box and its
  inset → `componentOnReady` → `addLayers` (settles within 15 s) → `createComponents` →
  `createSidebar` → `trackSidebarInsets`. The sidebar, its insets, and the map's `padding` are
  all set only at the end.
- **`createSidebar`** builds the shell panel, action bar, one action and one closable
  `calcite-panel` per `PanelComponent`, the `SidebarState` wiring, the wide and narrow layout,
  the phone arrow-key mirroring, and Escape handling, all in one call. It returns `undefined`
  when there are no panels.
- **`createComponents`** returns only the panel components that loaded and were set up. A
  failed type load, a failed `configure`, or a missing map drops the entry, with a report on
  the error channel. It resolves each panel's heading and icon as
  `entry.panel?.x ?? type.panel.x`.
- **`trackSidebarInsets`** observes the action bar and every `calcite-panel` that exists when
  it starts, and re-measures on state changes, transitions, resize and layout switches. It
  sets the map's `padding`, `--arcgis-layout-overlay-space-*`, and `--sidebar-inset-*`.
- **Panel events** (`src/sidebar/panelEvents.ts`): `notifyPanels` looks components up in a
  map by id and skips ids it doesn't have.
- **Calcite 5.2.1** has `calcite-loader`, `calcite-notice`, and `loading` on `calcite-panel` (which D3 doesn't use).
  `arcgis-map` 5.2 has a `padding` property. Whether `padding` set before the view is ready
  is used for the view's first frame and initial center is **unverified** (see D6).

## Goals / Non-Goals

**Goals:**
- The bar, its actions and empty panels exist before the map element is created, so the first
  layout already includes them.
- The component stage and its result type stay as they are. The sidebar learns which panels
  failed by which ones are missing from that result.
- The keyboard, Escape, layout, theme and inset code keep working unchanged on panels that
  exist from the start.

**Non-Goals:**
- Making panel components ready sooner. The stage still runs after layers settle. Doing so per
  panel would have to keep Sketch's graphics layer above the configured layers
  (add-print-and-sketch-panels D6), so it's left for a later change.
- Retrying a failed panel.
- Automated tests (see Migration Plan).

## Decisions

### D1. Panel slots come from config, before the map
- After `applyKeyless`, `main.ts` takes the kept entries placed in `panel`, in config order,
  and turns each into a slot: `{ id, heading, icon }`.
- One helper resolves heading and icon (`entry.panel?.x ?? type.panel.x`). `createComponents`
  uses it too, so the icon at startup and the panel's later state can't disagree.
- An entry whose type isn't registered can't reach this point, because validation rejects
  unknown types. The helper can therefore read `COMPONENT_TYPES[entry.type]` directly.
- **Alternative:** build the bar from `createComponents`' result, as today. Rejected: that's
  the late bar this change removes.

### D2. Two-step sidebar: build now, fill later
- `createSidebar({ shell, slots })` does everything it does today, except append components.
  It creates each action and each `calcite-panel`, holding only a loader (D3), and returns
  `undefined` for zero slots.
- The returned `Sidebar` gains `fill(panels: PanelComponent[])`. For each slot, in one pass:
  - **Matching panel** (same `entry.id`): replace the loader with its element and add it to
    the components map. If that panel is the open one, dispatch `PANEL_OPEN` on the element
    (D4).
  - **No match:** replace the loader with the failed notice (D5).
- `fill` acts once. A later call does nothing, so the early-exit path and the normal path
  can't both apply.
- `main.ts` calls it in two places:
  - `fill(panels)` after `createComponents`.
  - `fill([])` on the `!map` early exit. Every pending panel then reports its failure instead
    of loading forever.
- **Alternatives:**
  - A per-panel `attach(id, element)` called from inside the component stage. Rejected: it
    gains nothing while the stage finishes all components together, and it would thread
    sidebar knowledge into `createComponents`.
  - Skeleton placeholders swapped for real actions. Rejected in exploration in favor of
    icons that work right away.

### D3. The loading state is a loader in the panel's content
- A pending panel's content is a `calcite-loader` labelled "Loading <heading>", so the heading
  and close button stay usable.
- Not `calcite-panel` `loading`, the first plan: in Calcite 5.2.1 its scrim covers the whole
  panel, close button included (see notes.md).
- The action shows its real icon, not `calcite-action` `loading`, which would swap the icon
  for a spinner and hide what the icon is for.
- On phones, an empty panel would be only a header tall. While loading, a pending panel gets
  a minimum height in `style.css` (about the height of a short component such as Search), so
  the indicator has room.

### D4. A component arriving in an open panel is told it is open
- `fill` dispatches `PANEL_OPEN` on an element whose panel is open when it is attached, after
  appending it.
- Components such as Sketch turn their behavior on with that event, so they behave as if the
  panel had been opened after loading.
- No `PANEL_CLOSE` is sent for a close that happened while the component didn't exist yet:
  the component was never told it was open.
- `docs/custom-components.md` gains one sentence: a component may be attached to a panel
  that's already open, and then gets `viewer-panel-open` right after it's attached.

### D5. A failed panel shows a notice in its panel
- The panel's content is an open `calcite-notice` with `kind="danger"` and `icon`:
  - Title: "<heading> couldn't be loaded".
  - Message: "Reload the page to try again."
- The details stay on the error channel, which logs to the console in debug mode, as today.
- The notice is in the light DOM inside the panel, with the panel content's padding.
- The action stays, unchanged and enabled, so the bar never changes after first paint. That
  includes the phone's right-to-left bar.
- The components map has no entry for a failed panel, so `notifyPanels` and the Escape popup
  check skip it as they do today.

### D6. Insets start right after the map element is created
- New order: `createSidebar(slots)` → `createMap` → `trackSidebarInsets` → title box →
  layers → components → `fill`.
- `trackSidebarInsets` needs the map element, so it can't come before `createMap`. It
  measures on the next animation frame, which is before the view's first draw in practice,
  since the view waits on network requests.
- All panels exist from the start, so its one-time `observeAll` already covers them. Nothing
  changes in `insets.ts`.
- **Unverified:** whether `padding` set on `arcgis-map` before `viewOnReady` is applied to the
  initial `center`. Check it on the dev server (task 3.2). If it isn't, reapply the configured
  center once after `viewOnReady`, before the first frame the user would notice, without
  animation, and note this in the change notes.

## Risks / Trade-offs

- **[Visible wait]** A user can open a panel and wait up to 15 s while layers settle. → The
  panel says it's loading. Making panels ready sooner is the follow-up named in Non-Goals.
- **[Calcite `loading` look]** Resolved: `calcite-panel` `loading` covers the close button, so
  a `calcite-loader` in the panel content is used instead (D3, notes.md).
- **[Custom components]** A custom component may assume it's connected before its panel can
  be open. → D4 sends `PANEL_OPEN` on arrival, and the guide documents it.
- **[Existing e2e suite]** Tests that click an icon and expect content right away could now
  click while the panel is still loading. → Out of scope by decision: no test work in this
  change, and the suite may be removed.

## Migration Plan

- Each task group ends with a named manual check on the dev server, using a temporary local
  config with a slow layer. It isn't committed. Its one layer points at a URL that doesn't
  answer, such as an unroutable address, so layers take the full 15 s limit to settle.
- The failure scenarios use DevTools request blocking on the `arcgis-legend` module.
- Rollback: revert the change. No config, storage or data format changes.
