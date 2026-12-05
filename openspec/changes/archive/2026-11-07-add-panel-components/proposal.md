# Proposal

## Why

The sidebar has only a Legend. It also needs Search and Directions. Deployers also need a layer list with visibility checkboxes and a basemap
gallery. Developers extending the viewer need a worked example of their own component type.
This change adds all of them in one pass, so the panel set and the developer pattern are
settled together. The viewer must keep working without an API key.

## What Changes

- **`search` component type.** A Search panel that finds addresses and places and
  zooms to the result.
  - It uses Esri's public geocoder, `geocode.arcgis.com`, which answered anonymous
    searches and suggestions in a probe on 2026-11-06.
  - So Search works with or without an API key. The key is never sent to the geocoder.
  - Options: `geocoderUrl`, `maxSuggestions`, `popupDisabled`.
- **`directions` component type.** A Directions panel that routes between stops, in
  miles by default, with a clear button.
  - The route service URL comes from config (`routeServiceUrl`). It defaults to Esri's world route service, which requires a key: it
    answered "Token Required" to the anonymous probe.
  - With a key, Directions sends it only to ArcGIS routing and geocoding hosts.
  - Without a key, a Directions entry whose route service needs one is left out, with one
    console warning, in the same way as a basemap toggle that needs a key. A keyless public
    route service in config, such as Esri's San Diego sample, works without a key.
  - Options: `routeServiceUrl`, `unit`.
- **`layer-list` component type (new).** A panel listing the operational layers, each with a
  visibility checkbox. Options: `visibilityAppearance` (default `checkbox`) and `showFilter`.
- **`basemap-gallery` component type (new).** A panel of basemap thumbnails to choose from.
  - Its `basemaps` option lists basemap IDs.
  - The default lists the free basemaps (`osm`, `hybrid`, `satellite`, `light`, `dark`) and,
    with a key, five ArcGIS styles.
  - Without a key, IDs that need one are dropped from the gallery, so no request goes to the
    basemap styles service.
- **More built-in free basemaps (modifies map-display).** `satellite`, `light`, and `dark`
  join `hybrid` as basemaps from Esri's public tile services that need no key.
  - `satellite` is no longer a legacy ID: it now means the free imagery, which is what it
    meant in 3.x.
- **Custom component types and a `hello-world` template (new).** Developers can add their own
  component type by copying `src/components/custom/hello-world/` and adding one registry line.
  - The template is a plain custom element that uses Calcite.
  - It shows an option from config, finds the map in a corner or in a panel, follows the
    view live, and cleans up when removed.
  - A short guide explains how to copy it. It isn't in the default config.
- **Default config.** The sidebar gains these panels, in this order: Search, Directions,
  Layers, Legend, Basemaps.
  Without a key, the Directions panel is left out of the default.
- **API key scope widens (modifies service-credentials).** The key may now also go to ArcGIS
  routing and geocoding hosts, for Directions. It still goes to no other host.
- **Docs.** The README key steps add the Routing privilege. `docs/configuration.md`
  covers the five new types. A developer guide covers custom components.

## Capabilities

### New Capabilities

- `custom-components`: how a developer adds their own component type, what the registry
  needs from it, and the `hello-world` template's behavior.

### Modified Capabilities

- `map-components`:
  - The registered-types list grows to nine (ten with `hello-world`).
  - New requirements cover Search, Directions, the layer list and the basemap gallery, and
    leaving out a Directions panel that needs a key.
  - The basemap toggle's legacy-ID scenario changes, because `satellite` is no longer
    legacy.
- `map-display`: the built-in free basemap requirement covers `hybrid`, `satellite`, `light`,
  and `dark`.
- `service-credentials`: the key may go to ArcGIS routing and geocoding services for
  Directions, as well as the basemap styles service.

## Impact

- **Code:**
  - `src/components/registry.ts`: five types, and new option kinds `url`, `basemap[]`, and
    `length-unit`.
  - `src/config/components.ts`: validation for the new kinds.
  - `src/components/createComponents.ts`: values for the new kinds, and passing the key to
    the types that declare they use it.
  - `src/map/freeBasemaps.ts`: three more basemaps.
  - `src/map/basemapIds.ts`: `satellite` is no longer a legacy ID.
  - `src/map/chooseBasemap.ts`: the keyless guard is generalized.
  - `src/main.ts`.
  - `src/components/custom/hello-world/` (new).
  - `public/config/viewer.json`.
- **Tests:** Vitest for validation, value resolution, and the keyless guard. Playwright for
  each panel. The route and geocoder tests use request fixtures, so they need no live
  network or key. One keyed Directions smoke test is skipped without a key.
- **Docs:** README, `docs/configuration.md` and `docs/custom-components.md` (new).
- **Dependencies:** none new. All four SDK components ship in `@arcgis/map-components` 5.2.
- **Deployment:**
  - Directions with Esri's world route service needs a key with the Routing privilege.
  - The README's key steps change.
  - Existing keys with only the Basemaps privilege keep working for basemaps, but Directions
    fails with them.
