# Design

## Context

- **Zoom:** `createMap` (`src/map/createMap.ts`) appends an `arcgis-zoom` with
  `slot = "top-left"` to every map. Zoom is not a config component.
- **Corner placement:** `createComponents` sets `element.slot = entry.placement` and appends each
  corner component directly to `arcgis-map`.
- **How SDK slots stack** (Esri "Building your UI" guide, read 2026-11-07 for SDK 5.x; the
  project runs 5.2):
  - `top-*` slots stack vertically.
  - `bottom-*` slots stack horizontally.
  - The fix the guide gives is to "place the elements manually".
- **Sidebar insets:** `trackSidebarInsets` (`src/sidebar/insets.ts`) keeps three things equal
  to the area the sidebar covers:
  - the view's `padding`;
  - `--arcgis-layout-overlay-space-left` and `--arcgis-layout-overlay-space-bottom` on the
    map;
  - `--sidebar-inset-*` on the shell.

  Anything in a map slot therefore already clears the sidebar.
- **Sidebar layout:** a `calcite-shell-panel` with a `calcite-action-bar`. It uses
  `float-all` from 768 px, and `overlay` with a horizontal bar at the bottom below that.
- **Theming tokens (confirmed in the installed Calcite 5.2.1 typings):**
  - `calcite-action-bar`: `--calcite-action-bar-background-color`, `-corner-radius`,
    `-shadow`.
  - `calcite-action`: `--calcite-action-background-color`, `-text-color`, and their `-hover`,
    `-press` and `-pressed` variants.
  - `calcite-shell-panel`: `--calcite-shell-panel-background-color` and `-corner-radius`.
- **Notices:** `src/ui/notices.ts` renders `calcite-notice`s in the `#notices` region, centered
  at the top of the map area right of the sidebar. The config and map errors pass
  `closable: false`.
- **App section:** `app` holds only `title`. `validate.ts` checks it, and `main.ts` sets
  `document.title` from it.

## Goals / Non-Goals

**Goals:**
- One way to put anything in a corner: the viewer's own corner stack. The title box is that
  stack's first item rather than a special overlay.
- Theme through Calcite's documented component tokens, with no shadow-DOM styling.
- The title box appears as soon as the map exists. It doesn't wait for layers to settle.

**Non-Goals:**
- Theming open panels, notices, or map components. The theme covers only the icon bar and the
  title box.
- Logos or images in the title box.
- Changing the phone layout's panel height. It stays at most 60% of the viewport.
- An `order` setting. Array order is display order.

## Decisions

### D1. One stack element per used corner

The component stage creates one `div.corner-stack` per used slot name and gives it
`slot = <placement>`. Each corner component is appended inside its corner's stack, in config
order. The stack is a flex column with a Calcite spacing-token gap, and it aligns to its
corner's edge:
- right-aligned in `*-right` and `*-end` corners;
- left-aligned in `*-left` and `*-start` corners.

A small helper, `cornerStack(mapEl, slot)`, finds or creates a slot's stack. The title box and
the component stage both use it.

- **Why:** the SDK keeps each slot in one place and leaves layout inside it to us. A single
  slotted element per corner keeps the overlay-space variables, the attribution clearance and
  the popup positioning as they are. All corners behave alike, so the docs need only one rule:
  top to bottom, in config order.
- **Alternatives:**
  - *CSS on the SDK's slot containers.* They live in shadow DOM, and no documented part or
    token exposes their direction.
  - *Position components absolutely ourselves.* That loses the overlay-space handling and the
    sidebar insets.
  - *Use `column-reverse` in bottom corners, so the first entry sits closest to the corner.*
    The user rejected this in favor of a single top-to-bottom rule.

### D2. `zoom` is an ordinary registry entry

`zoom` is added to `COMPONENT_TYPES`:
- tag `arcgis-zoom`;
- no options;
- panel default "Zoom" with the `magnifying-glass-plus` icon.

`createMap` stops adding a zoom control.

- **Why:** a config-driven viewer shouldn't have one control that config can't place. A
  missing entry means no buttons. Gesture, wheel and keyboard zoom are view behavior and
  don't depend on the component.
- **Alternative:** keep zoom built in, with a `map.zoomPlacement` setting. That adds a second
  placement mechanism for one control.

### D3. Title box: an `h1` in the top-left stack, created with the map

Right after `createMap`, `main.ts` calls `createTitleBox(mapEl, config.app)` when
`app.titleVisible` is true. This puts a `<h1 class="title-box">` holding the title (as
`textContent`) first in the `top-left` stack. Components created later append after it.

- The heading uses Calcite font tokens.
- It is a single line: `white-space: nowrap; overflow: hidden; text-overflow: ellipsis`.
- `max-width` is the map width minus the sidebar inset and the gutters.
- The text node always holds the full title, so its accessible name is the full title even
  when it's cut off.
- It uses physical `top-left`, not `top-start`. In left-to-right layouts, mixing
  `top-left` and `top-start` would give two stacks in one corner.
- **Why:** sitting in the slot, it moves with the sidebar through the existing overlay-space
  variable, with no new inset code. Creating it before the layer stage meets "shown
  before layers settle".
- **Alternative:** a fixed-position element outside the map. It would need its own copy of the
  inset tracking, and top-left components would overlap it.

### D4. Theme: CSS custom properties on the shell, mapped to Calcite tokens

`applyTheme(shell, theme)` in `src/ui/theme.ts` adds a `themed` class to the shell and sets
three custom properties:
- `--viewer-theme-background`: `rgb(r g b / opacity)`;
- `--viewer-theme-text`;
- `--viewer-theme-pressed`: `color-mix(in srgb, <color> 75%, black)`, opaque.

Rules in `style.css` map them onto Calcite's tokens, under `.themed`:

| Element | Calcite tokens set |
|---|---|
| `calcite-action-bar` | `--calcite-action-bar-background-color` |
| `calcite-action` | `--calcite-action-background-color: transparent`; `--calcite-action-text-color`; hover set to a translucent text-color wash; `-pressed` set to `--viewer-theme-pressed` |
| `.title-box` | `background-color`; `color` |

- **Opacity:** it lives in the background color's alpha. CSS `opacity` would fade the icons and
  the text too.
- **Corner radius:** one `--viewer-chrome-radius` value is applied to the action bar, the
  shell panel and the title box, with or without a theme, so they always match.
- **Unthemed look:** without `.themed`, the title box uses `--calcite-color-foreground-1` and
  `--calcite-color-text-1`, and the bar keeps Calcite's defaults.
- **Why:** these tokens are Calcite's supported theming surface, and the custom properties keep
  every color decision in `theme.ts`, where Vitest can test it.
- **Alternative:** set the Calcite tokens inline on each element from TypeScript. That scatters
  the styling and is harder to keep consistent between the wide and phone layouts.

### D5. Contrast is computed once, in validation

`src/ui/theme.ts` also exports pure helpers, which validation calls:
- `parseHex`;
- `contrastRatio`, the WCAG 2.x relative-luminance formula;
- `resolveTextColor`, which picks white or black by the higher ratio.

The validated config carries the resolved `textColor`. A ratio below 4.5 adds one warning at
`app.theme.textColor`, with the ratio to one decimal place.

Reference values (computed 2026-11-07):

| Color | Against white | Against black | Text color picked |
|---|---|---|---|
| `#3a9fc0` | 3.04 | 6.90 | black |
| `#1f6f8b` | 5.67 | 3.70 | white |
| `#f5f5f5` | 1.09 | 19.26 | black |

The shipped config uses `#1f6f8b` at 0.85 opacity. That is close to the screenshot's teal, and
it passes with white text.

### D6. Notices: always closable, offset below the title box

The `closable` option in `notices.ts` goes away: every notice is closable and removes itself
on close.

A `ResizeObserver` on the title box keeps `--title-inset-top` on the shell equal to the box's
bottom edge plus the gutter. `.notices` uses `top: var(--title-inset-top, 0px)` at every width.
- **Why every width:** applying it on wide screens too is simpler than proving that a centered
  notice never reaches a long title, and it costs only a few pixels.
- **Phone padding:** the old phone rule that padded notices away from the top-left zoom buttons
  is removed.

### D7. Config shape

```ts
app: {
  title: string;
  titleVisible: boolean;                 // default true
  theme?: { color: string; opacity: number; textColor: string }; // resolved
}
```

- `app.theme` is validated with the same error and warning lists as the other sections.
- The docs test's `SETTINGS` list gains `app.titleVisible`, `app.theme`, `app.theme.color`,
  `app.theme.opacity` and `app.theme.textColor`.

### D8. Full-height sidebar on wide screens

From 768 px, the whole shell panel, both the icon bar and the open `calcite-panel`, fills the
map's height inside the `float-all` margins. This holds however many icons there are and
however short the panel's content is. Taller content scrolls inside the `calcite-panel`, which
already scrolls its default slot.

- **Unverified:** how `float-all` sizes its action bar and its content area by default. The
  task 1.1 spike settles it.
- **Mechanism:** in the order tried, as the spike shows each is needed:
  1. On `calcite-shell-panel.sidebar`, set the documented tokens
     `--calcite-shell-panel-height` and `--calcite-shell-panel-max-height` to `100%`. Give the
     slotted `calcite-action-bar` and `calcite-panel` `block-size: 100%`.
  2. If either still sizes to its content inside the shell panel's shadow layout, stretch its
     host from the light DOM with `align-self: stretch`. No shadow-DOM selectors.
- **Phone layout:** the rules are scoped with the `WIDE_QUERY` media query. The bottom bar keeps
  its row height, and the panel keeps its 60vh cap.
- **Insets:** `computeInsets` measures the bar's and the open panel's boxes. On wide screens it
  uses their right edge, so a taller sidebar doesn't change the start inset.
- **Short content:** panels such as Search show empty space below their content. This is the
  look in the screenshot, and it keeps the sidebar the same size when switching panels.
- **Alternative:** a full-height bar with panels sized to their content. This was the earlier
  plan; the user chose full-height panels.

### D9. Fall back at runtime when the keyed basemap fails (added after review)

`chooseBasemap` only covers the case where no key is configured. When a key is configured but
the basemap styles service rejects it, for example with a 401 or a missing privilege, the
basemap's `loadStatus` becomes `failed`. Until now that went straight to the map-error notice
and left the map empty.

`createMap` now takes the configured `fallbackBasemap`. On the first basemap failure, if the
basemap is a `provider/style` ID and the fallback differs from it, `createMap`:
- sets `mapEl.basemap` to the resolved fallback;
- writes one console warning;
- doesn't call `onFailure`.

View-level failures that arrive while the fallback is loading are held back, and so is the
ready timeout. If the fallback fails as well, `onFailure` is called as before.

- **Why no notice:** this matches the keyless fallback, which also shows none. The console
  warning tells the deployer the key needs fixing.
- **Alternative:** pre-checking the key with a request to the basemap styles service before
  creating the map. That costs a request on every start, and it still misses failures caused
  by privileges or referrer restrictions that only appear on style requests.

### D10. The title box keeps the floating bar's spacing (added after review)

The SDK places corner slots `--calcite-spacing-lg` (16 px) from the map's edge, measured from
the overlay space, which is the sidebar's right edge on wide screens. Calcite floats the
`float-all` icon bar `--calcite-spacing-sm` (8 px) from the map's edges. When the top-left stack
holds the title box (`:has(> .title-box)`), the stack gets
`margin: calc(sm - lg) 0 0 calc(sm - lg)`, -8 px on the top and the start side, at every width.
- **Wide screens:** the title's top is level with the bar's, and the title sits 8 px right of
  the sidebar, the same gap the bar keeps from the map's edge. It still moves with the sidebar
  when a panel opens.
- **Phones:** the title sits 8 px from the map's top and left edges, the bar's distance on
  wide screens.

Moving the whole stack, rather than only the title, keeps top-left components lined up under
the title. Without a title box, the top-left corner keeps the SDK's 16 px. Playwright checks
compare the measured gaps, so a Calcite or SDK spacing change shows up as a failing test.

### D11. Round the bar and the panel themselves (added after review)

Calcite 5.2 applies `--calcite-action-bar-corner-radius` only to a `[floating]` action bar,
and `--calcite-panel-corner-radius` defaults to square. In `float-all`, the only rounding is
the shell panel's own clip, 1 px outside the bar, so its corners look square next to the title
box. The viewer's CSS sets `border-radius` on the hosts themselves, as light-DOM author styles,
which take precedence over Calcite's `:host` rules. Both hosts already have
`overflow: hidden`, so their content is clipped to the corners.
- The bar always has its start-side corners rounded, and its end-side corners too while the
  sidebar is collapsed.
- The open panel has its end-side corners rounded.

Where the bar meets the panel, the edges stay square, so no notches show between them. This
applies only from 768 px; the phone bar stays flush.

Calcite also draws a 1 px light-gray edge around the bar: three sides on the bar host, and one
on the shell panel's container. It reads as a white frame that the title box doesn't have. The
viewer draws it in the bar's own background color instead: the theme color, or Calcite's
`--calcite-color-foreground-1` without a theme. The shell panel's side uses the documented
`--calcite-shell-panel-border-color` token, and the bar's sides use `border-color` on its host.

### D12. The phone bar starts from the right (added after review)

Below 768 px, `createSidebar` sets `dir="rtl"` on the action bar, and removes it on wide
screens, in the same `applyLayout` step that switches the bar's layout. In a right-to-left
flex row:
- the first icon sits at the right edge, nearest a right thumb, and the rest follow leftward;
- Calcite's "More" overflow action moves to the left end;
- the bar stays a single Tab stop: Calcite moves between icons with the arrow keys (see D13).

Calcite's own arrow handling follows DOM order (Right means next, Left means previous) whatever
the direction, so on the flipped bar Right would move focus to the left on screen. On phones, a
capture-phase `keydown` listener on the bar stops a Left or Right press and sends the opposite
key from the same element, so Calcite's handler still does the focusing and keeps its Tab-stop
bookkeeping. This works because Calcite reads `event.key` and doesn't check `isTrusted`; the
"Arrow keys follow the screen" test confirms it. Up and Down keep Calcite's meaning, and so do
Home and End.

Only the bar's own direction changes. The page, the panels and the icons' labels keep
left-to-right text.

- **Alternative:** reverse the actions in the DOM. That would put the last config entry first
  for keyboard and screen-reader users, against the order the user asked for. It would also
  have to be undone when switching back to the wide layout.

### D13. The icon bar is one Tab stop (corrects the sidebar spec)

Checking focus for D12 showed that Calcite 5.2's action bar is a single Tab stop. From an
icon, Tab leaves the bar, and the arrow keys move between icons. That is true on wide screens
too, and it was already the behavior before this change. The sidebar spec said "each icon SHALL
be reachable with Tab"; its test passed only because the icon it tabbed to was the first one.
The requirement now describes the real model: Tab moves into and out of the bar, arrow keys
move within it, and Enter or Space activates. This is the standard pattern for a toolbar.
- **Alternative:** give every icon its own Tab stop. That fights Calcite's built-in focus
  handling, and it makes the map's controls more Tab presses away.

### D14. Our own "Remove" action on the location marker (added after review)

`arcgis-locate` and `arcgis-track` add their marker graphic to `view.graphics`. Its popup
template carries the SDK's built-in `remove-selected-feature` action. In SDK 5.2, the popup
component (`popupComponentEnabled`, beta) handles that action by calling `.remove()` on the
graphic's owner. For a `view.graphics` graphic, the owner is `graphic.layer`, which is the
MapView, and the MapView has no `remove`. So it throws `s.remove is not a function`, before
the popup's `arcgisTriggerAction` event fires. The action's title, `{messages.remove}`, also
never resolves, so the trash button has no accessible name. (Observed 2026-11-07 against the dev
server.)

For locate and track components, the component stage swaps that action on the component's
`graphic` for an `ActionButton` with id `viewer-remove-location`, the title "Remove" and the
`trash` icon. It re-applies the swap whenever the graphic's popup template changes. A listener
on the map's popup element (`mapEl.popupElement`) handles `arcgisTriggerAction` for that id:
it removes the selected graphic from `view.graphics` and closes the popup. This follows
Esri's documented custom-action pattern ("Custom popup actions per feature attribute" sample),
and only core modules are imported (`support/actions/ActionButton`).
- **Alternative:** move the marker into a `GraphicsLayer` so the built-in action finds a
  `remove`. That needs control over where the components add their graphic, which they don't
  offer.

### D15. Sublayer visibility as two lists of ids (added after review)

`showSublayers` and `hideSublayers` are their own layer-entry settings. They are not part of
`options`, so they are validated. `applySublayerVisibility` (`src/layers/sublayers.ts`) runs in
the layer stage after each load, before the `onLoad` hook. It uses
`MapImageLayer.findSublayerById` and `Sublayer.parent`, both confirmed in the SDK 5.2 typings.
- Showing a sublayer walks `parent` up to the layer, turning groups on: a sublayer inside a
  hidden group draws nothing.
- Hiding changes only the one sublayer.
- Missing ids are skipped with a console warning. The service decides which ids exist, so
  validation can't know them.
- **Alternatives:**
  - The SDK's `options.sublayers`: listing any sublayer there drops every unlisted one,
    including from the layer list.
  - One map, `{ "3": false }`: JSON keys are strings, so ids would need parsing and the errors
    would read worse.

### D16. Shared search sources, and Places as a custom source (added after review)

A top-level `geocoding` section, validated in `src/config/geocoding.ts`, is shared by the
Search panel and the Directions stop search, so the two can't drift apart.
`buildSearchSources` (`src/components/searchSources.ts`) returns one list for both:
1. the keyless world geocoder (Search's `geocoderUrl`);
2. each additional geocoder, as a plain locator source with no key;
3. Places, when it is configured and a key is available.

`ComponentContext` gains the validated `geocoding` setting, so the `search` and `directions`
`configure` hooks can read it. With more than one source, Calcite shows the source menu. The
SDK starts on "All" (`activeSourceIndex` -1), which was checked against the dev server, and
`searchAllEnabled` is set to `true` explicitly.

**Places** has no built-in search source. It is a `SearchSource` with our own `getSuggestions`
and `getResults`, which call `queryPlacesNearPoint` from `@arcgis/core/rest/places`:
- the point is the searching view's center, which the SDK passes to the source;
- the radius and categories come from config;
- the key goes in on each request through `PlacesQueryParameters.apiKey`, so it is never
  scoped globally;
- choosing a suggestion uses the place already returned with it, so no extra fetch is billed;
- pressing Enter runs one query and goes to the first match.

**Exception to the `widgets/` rule.** `SearchSource` is only available as
`@arcgis/core/widgets/Search/SearchSource.js`, which is also what Esri's "Search component
with custom source" sample imports. The project context in `openspec/config.yaml` now allows
non-UI classes and objects under `widgets/` that components need as data, when no
non-widgets equivalent exists. Each import must stay in one module, be noted in the design,
and be replaced when the SDK moves it. This is the only such import. It lives in
`src/components/placesSource.ts` and is loaded dynamically, only when Places is configured.

**Rationing.** The SDK's search already waits 350 ms after typing stops (`suggestionDelay`)
before asking any source. Because Places requests are billed, the Places source adds its own
guards:
- no request under 3 characters, the Places API minimum;
- its own pause of 300 ms, after which only the latest call sends a request and superseded
  calls resolve empty;
- a cache keyed by term and map center, rounded to about 100 m.

The timing and query function are injected, so Vitest can check this with fake timers.

**Without a key**, `main.ts` drops `places` before the component stage and warns once.
Directions' stop search gets the same sources, through `searchProperties` with
`includeDefaultSources: false`.

## Risks / Trade-offs

- **[Risk]** SDK controls may look different inside a plain `div` than when slotted directly:
  margins, shadow, and the gap between Home and Locate. → Mitigation: the first task is a
  spike that compares screenshots at 1280 and 375 px. The stack's gap and padding are tuned to
  match the SDK's own spacing between stacked top-slot items.
- **[Risk]** On a translucent bar, the real contrast depends on the map beneath it, so the
  4.5:1 check is only as good as the opacity. → Mitigation: the docs recommend an opacity of
  0.8 or more, and the shipped theme uses 0.85.
- **[Risk]** Configs from earlier versions lose their zoom buttons. → Mitigation: the docs call
  this out. Wheel, pinch and keyboard zoom still work, so nothing becomes
  unusable.
- **[Trade-off]** `top-left` components now sit below the title box, so a config that had
  controls there moves them down by the box's height.
- **[Trade-off]** A closed config-error notice leaves a blank page. Reloading brings it back,
  and the console still has the details.
- **[Risk]** The free fallback basemaps (`osm`, `hybrid`, `satellite`, `light`, `dark`) have
  no metadata to load. If only their tile servers are unreachable, they never report a load
  failure, so the map stays empty with no notice. This was already true for keyless
  deployments before this change. → Mitigation: none in this change. Detecting failed tiles
  would need its own design.
- **[Risk]** Places searches only around the map's center, at most 10 km away, so searching
  for a place far from the current view finds nothing. → Mitigation: the docs say so. The
  world geocoder still finds well-known places anywhere.
- **[Risk]** Places costs money per request that returns results. → Mitigation: the rationing
  in D16. The SDK's own 350 ms delay applies as well.
- **[Risk]** `SearchSource` comes from `widgets/`, which Esri is deprecating. → Mitigation:
  this is the one such import, isolated in `placesSource.ts`. Replace it when the SDK offers a
  non-widget equivalent.
- **[Risk]** `color-mix()` needs a current browser (Chrome 111, Firefox 113, Safari 16.2).
  → Mitigation: this is acceptable for an SDK 5.x app, which already needs evergreen
  browsers.

## Migration Plan

1. Deployers with custom configs add `{ "id": "zoom", "type": "zoom", "placement": "<corner>" }`
   to keep zoom buttons.
2. `app.title` now shows on the map. Set `"titleVisible": false` to keep the old look.
3. Rollback: revert the change. No stored state or service is involved.
