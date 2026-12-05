# Proposal

## Why

The viewer opens a map from config, but its config can't add operational layers, place
components, turn on debugging, or route requests through a proxy. A full configuration engine
is what makes the viewer reusable across organizations without code changes. The sidebar, map controls, and location services changes all build on
it, so it comes next.

## What Changes

- **Layers from config.** The `layers` section creates operational
  layers by type: `feature`, `map-image`, `vector-tile`, `tile`, `geojson`, and `imagery`.
  - Each layer comes from a service URL or, as an alternative, a portal item ID, so ArcGIS Online and Enterprise content can be
    referenced directly.
  - The first layer listed draws on top.
  - A layer that fails to load is reported and doesn't block the rest of the viewer.
  - Clicking a feature opens the built-in popup.
  - Per-layer `preLoad` and `onLoad` hooks are named in config and implemented as TypeScript
    modules compiled into the app. JSON can't hold functions.
- **Components from config.** The `components` section places supported map components
  by type into a map corner slot or headless (`none`).
  - `panel` placement is accepted and validated but rendered only by `add-sidebar-shell`.
  - Component options can refer to configured layers by ID, and the viewer resolves those IDs to
    layers.
  - Components are created after the layers settle.
  - This change registers one component type, `home` (`arcgis-home`), to prove the engine end to
    end. `add-map-controls` registers the rest.
- **App model.** A single app model exposes:
  - the map view, with its current extent, center, zoom, and scale;
  - lookups for configured layers and components by ID;
  - an error channel.

  With `debug: true`, the model is available as `window.app` and every error-channel message
  is logged to the console.
- **Config selection by URL.** `?config=<name>` loads `config/<name>.json` from the
  same site. Only plain names are accepted: no paths, no URLs.
- **Request proxy.** The `request` section sets the SDK's proxy URL and per-prefix
  proxy rules.
- **Config schema.** `debug` and `request` become recognized top-level settings. `layers` and
  `components` stop being reserved and are validated. The validator reports every problem with
  its path, as it does today.

## Capabilities

### New Capabilities

- `map-layers`: operational layers from config: types and sources, draw order, load hooks,
  failure handling, and popups.
- `map-components`: components from config: the supported-component registry, placement, option
  handling including layer references, and creation order.
- `app-model`: the runtime model shared by the viewer and later components: view state, layer
  and component lookups, the error channel, and debug mode.

### Modified Capabilities

- `viewer-config`:
  - The "Sections reserved for later capabilities are tolerated" requirement is replaced:
    `layers` and `components` are now validated, and `debug` and `request` are recognized.
  - Adds config selection by `?config=` and the request proxy settings.

## Impact

- **Code:**
  - New modules under `src/layers/`, `src/components/`, `src/app/`, and `src/extensions/` (the
    hook registry).
  - `src/config/` grows validators for the new sections.
  - `src/main.ts` adds two startup steps: layers, then components.
  - `src/config/load.ts` learns `?config=`.
- **Config:** existing configs stay valid. `layers: []` and `components: []` still mean none.
- **Docs:** `docs/configuration.md` gains the new sections. A new `docs/extensions.md`
  explains how to write a hook.
- **Dependencies:** none added.
- **Later changes:**
  - `add-sidebar-shell` renders `panel` components.
  - `add-map-controls` registers Locate, BasemapToggle, and Legend. Legend uses layer
    references.
  - `add-location-services-auth` adds sign-in for private portal items.
