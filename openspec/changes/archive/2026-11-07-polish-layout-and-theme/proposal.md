# Proposal

## Why

The viewer works, but its default layout is a desktop layout:
- The map controls sit in the top-left corner, away from a phone user's thumb.
- The zoom buttons are hard-coded, so deployers can't move or remove them.
- The basemap toggle duplicates the Basemaps panel.

Deployers also have no way to brand the viewer: no visible app name and no colors. The target
look is a translucent, colored icon bar, and a title box in the same color beside it.

Some notices can't be dismissed and stay over the map until the page is reloaded.

## What Changes

- **Basemap toggle out of the default config.** The `basemap-toggle` type stays available. The
  Basemaps panel already covers switching basemaps.
- **`zoom` component type (new).** Zoom buttons come from a config entry like any other map
  control, instead of being added by the map itself.
  - **BREAKING:** a config with no `zoom` entry shows no zoom buttons. Pinch, scroll-wheel and
    keyboard zoom still work.
- **Mobile-first default layout.** The shipped config puts Home, Locate and Zoom in
  `bottom-right`, in that order, so Zoom is lowest and nearest the thumb. No controls stay in
  the top-left corner.
- **Corners stack vertically in config order.** On its own, the SDK lays out its `bottom-*`
  slots horizontally. The viewer now places one stack per used corner, so every corner reads
  top to bottom in config order.
- **Array order is display order.** The default config states `"placement": "panel"` on each
  panel entry. The docs gain a section explaining two rules:
  - The order of `components` sets the order of sidebar icons and of each corner's stack.
  - There is no separate order setting.
- **Title box (new).**
  - `app.title` shows in a floating box in the top-left corner at every screen width. It sits
    beside the sidebar and moves with it.
  - On phones it truncates to one line.
  - `app.titleVisible: false` hides it.
- **Theme (new).** `app.theme` sets `color`, `opacity` and an optional `textColor` for the
  sidebar's icon bar (including the phone bottom bar) and the title box.
  - `opacity` applies to the background only, so icons and text stay fully opaque.
  - Without `textColor`, the viewer picks black or white, whichever contrasts more.
  - A pair below 4.5:1 contrast gets a config warning.
  - Without `app.theme`, the Calcite defaults are unchanged.
  - The shipped config carries a sample theme.
- **Full-height sidebar.** From 768 px wide, the sidebar's icon bar and any open panel span
  the full height of the map, inside the floating margins, as in the screenshot. A panel with
  taller content scrolls inside the panel.
- **Every notice can be closed.** The config-error and map-error notices gain a close button,
  like the layer and location warnings. Notices stay clear of the title box.
- **Sublayer visibility (added in review).** `map-image` layer entries take `showSublayers`
  and `hideSublayers`, lists of sublayer ids applied once the layer loads. Only the listed
  sublayers change: a deployer can hide one the service shows, or show one it hides. Showing a
  sublayer also shows the groups above it.
- **Default config: sample layer off (added in review).** The `usa` sample layer starts hidden.
  Users turn it on in the Layers panel.
- **Fix: Directions listed the world geocoder twice (found in review).** Its stop search kept
  the portal's default geocoder next to the keyless one. Now only the keyless one is used, as
  the map-components spec already requires.
- **More search sources and Places (added in review).** A new top-level `geocoding` section
  is shared by the Search panel and the Directions stop search.
  - `geocoding.geocoders` adds geocoders after the keyless world one. With more than one
    source, a source menu appears, starting on "All".
  - `geocoding.places` adds ArcGIS Places search near the map's center, with a radius and
    optional categories. It needs a key with the Places privilege and is left out without one.
  - Places suggestions are rationed: a 3-character minimum, waiting for typing to pause, and
    caching repeated terms.
- **Docs.** `docs/configuration.md` covers the new settings, the `zoom` type,
  corner stacking and display order.

## Capabilities

### New Capabilities

- `branding`: the title box (`app.title`, `app.titleVisible`) and the theme (`app.theme`) for
  the sidebar's icon bar and the title box: validation, defaults, contrast, and layout at each
  screen width.
- `geocoding`: the shared `geocoding` section, which covers additional geocoders and the
  source menu, Places search near the map's center, rationing of Places requests, and leaving
  Places out without a key.
- `notices`: rules common to every in-page notice. Each can be closed, and none covers the
  title box.

### Modified Capabilities

- `map-components`:
  - The registered types gain `zoom`.
  - Corner placement stacks vertically in config order in every corner.
  - The "Default layout" scenario moves to bottom-right.
  - The basemap toggle's scenarios no longer rely on the shipped config.
  - The default sidebar requirement adds explicit `panel` placement.
  - The location marker gets a working "Remove" action.
  - Search and Directions offer the `geocoding` sources, and Directions never uses the
    portal's default geocoder.
- `map-display`:
  - The zoom buttons come from a `zoom` component; the shipped config places it at the
    bottom of the bottom-right corner.
  - The keyless-basemap scenario no longer mentions a toggle in the shipped config.
  - A keyed basemap the service refuses falls back to `map.fallbackBasemap`.
- `sidebar`:
  - On wide screens the icon bar and open panels span the map's full height, with the title
    box's rounded corners and no frame.
  - The scenario that controls clear the sidebar now checks the title box instead of the zoom
    buttons.
  - The phone bottom bar starts from the right, and its arrow keys follow the screen.
  - The keyboard requirement describes the bar as one Tab stop, with arrow keys inside it.
- `viewer-config`: the documented defaults gain `app.titleVisible`, and `geocoding` becomes a
  recognized top-level setting.
- `map-layers`: `map-image` entries gain `showSublayers` and `hideSublayers`, with validation.
- `service-credentials`: the key may also go to the ArcGIS Places service when Places is
  configured, and never to an additional geocoder.

## Impact

- **Code:**
  - `src/map/createMap.ts`: no hard-coded zoom.
  - `src/components/registry.ts`: a `zoom` type.
  - `src/components/createComponents.ts`: per-corner stacks instead of direct slotting.
  - `src/config/types.ts` and `src/config/validate.ts`: `app.titleVisible` and `app.theme`.
  - New `src/ui/titleBox.ts` and `src/ui/theme.ts`.
  - `src/ui/notices.ts`: all notices closable.
  - `src/style.css`: theme tokens, title box, stacks, notice offset.
  - `src/main.ts`.
  - `public/config/viewer.json`.
- **Tests:**
  - Vitest for theme and title validation, contrast, and the docs settings list.
  - Playwright for corner stacking, the default layout at 1280 and 375 px, the title box,
    theming, and closing each notice.
  - Existing tests that relied on the toggle or zoom in the shipped config change:
    `basemap-toggle`, `basemap`, `map`, `components` and `sidebar`.
- **Docs:** `docs/configuration.md`.
- **Dependencies:** none new. The theme uses Calcite 5.2 component tokens.
- **Deployment:** configs written for earlier versions lose their zoom buttons until they add
  a `zoom` entry. Their `top-left` components now sit under the title box.
