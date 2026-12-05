# Spec Delta

## MODIFIED Requirements

### Requirement: Components are created from config
The viewer SHALL create one component for each entry of the `components` config array, using the
entry's `type`. Only registered component types SHALL be accepted. This version registers eleven:
`home`, `zoom`, `legend`, `locate`, `track`, `basemap-toggle`, `search`, `directions`,
`layer-list`, `basemap-gallery`, and the `hello-world` template.

#### Scenario: Home component returns to the initial view
- **GIVEN** the config has a `home` component placed `top-left`
- **WHEN** the user pans and zooms the map and then presses the Home button
- **THEN** the map returns to within 0.01° of the configured center and within 1% of the configured scale (Playwright)

#### Scenario: Unknown component type
- **WHEN** a component entry has `"type": "compass"`
- **THEN** validation fails with an error at `components[0].type` that lists the supported types (Vitest)

#### Scenario: Duplicate component ID
- **WHEN** two component entries have the `id` `home`
- **THEN** validation fails with an error at `components[1].id` saying IDs must be unique (Vitest)

### Requirement: Components are placed by their placement setting
A component entry's `placement` SHALL be a map corner (`top-left`, `top-right`, `bottom-left`,
`bottom-right`, `top-start`, `top-end`, `bottom-start`, `bottom-end`), `panel`, or `none`, and
SHALL default to `panel` when absent. Corner components SHALL appear in that corner of the map,
stacked vertically in config order, the first entry at the top, in top and bottom corners alike.

#### Scenario: Corner placement
- **WHEN** a `home` component has `"placement": "bottom-right"`
- **THEN** its button appears in the bottom-right corner of the map (Playwright, comparing its bounding box with the map's)

#### Scenario: Order within a corner
- **WHEN** two `home` components, `first` and `second`, are both placed `top-right`
- **THEN** `first` appears above `second` (Playwright)

#### Scenario: Order within a bottom corner
- **WHEN** two `home` components, `first` and `second`, are both placed `bottom-right`
- **THEN** `first` appears above `second`, and their right edges are within 2 px of each other (Playwright, comparing bounding boxes)

#### Scenario: Invalid placement
- **WHEN** a component entry has `"placement": "sidebar"`
- **THEN** validation fails with an error at `components[0].placement` that lists the valid placements (Vitest)

#### Scenario: Placement omitted
- **WHEN** a `legend` component entry has no `placement`
- **THEN** validation passes, and the legend is shown as a sidebar panel (Vitest for the default, Playwright for the panel)

### Requirement: The locate button zooms to the device's location
A `locate` component SHALL, when pressed, get the device's position from the browser, center
the map on it, and mark it on the map. Its `scale` option, a number greater than 0, SHALL
set the scale the map zooms to. Its `icon` option SHALL set the button's icon. Its
`popupDisabled` option SHALL stop the location's popup from opening.

#### Scenario: Locate
- **GIVEN** the browser reports the position longitude -105.0, latitude 40.0, and a `locate` component has `"options": { "scale": 18000 }`
- **WHEN** the user presses the Locate button
- **THEN** the map settles within 0.01° of that position at a scale within 1% of 1:18,000, with a location graphic at that position (Playwright, fake geolocation)

#### Scenario: Default layout
- **WHEN** the app starts with the shipped default config, at 1280×800 and at 375×667
- **THEN** the bottom-right corner shows, from top to bottom, the Home button, the Locate button, and the zoom buttons, with their right edges within 2 px of each other, and the top-left corner holds only the title box (Playwright, comparing bounding boxes)

#### Scenario: Invalid scale
- **WHEN** a `locate` component has `"options": { "scale": 0 }`
- **THEN** validation fails with an error at `components[0].options.scale` saying a number greater than 0 is expected (Vitest)

### Requirement: The basemap toggle switches between two basemaps
A `basemap-toggle` component SHALL switch the map between its current basemap and the one
named by its `nextBasemap` option. Pressing it again SHALL switch back. `nextBasemap` SHALL
default to `hybrid`, the built-in basemap that needs no key. A legacy basemap ID SHALL
be accepted with the same warning as in `map.basemap`. Its `showTitle` option (true or false)
SHALL show the next basemap's name. The shipped default config SHALL NOT include one.

#### Scenario: Toggle and back
- **GIVEN** the shipped default config with a `basemap-toggle` component added, placed `top-right`, with no options
- **WHEN** the user presses the basemap toggle, and then presses it again
- **THEN** the map shows the `hybrid` basemap after the first press, and after the second the basemap it started with: ArcGIS Streets with an API key, OpenStreetMap without one (Playwright, run in both the keyed and keyless suites)

#### Scenario: Default next basemap
- **WHEN** a `basemap-toggle` component has no `nextBasemap` option
- **THEN** validation passes, and the component's `nextBasemap` is `hybrid` (Vitest)

#### Scenario: Legacy next basemap
- **WHEN** a `basemap-toggle` component has `"options": { "nextBasemap": "streets-vector" }`
- **THEN** validation passes with one warning at `components[0].options.nextBasemap` suggesting `arcgis/streets` (Vitest)

#### Scenario: Empty next basemap
- **WHEN** a `basemap-toggle` component has `"options": { "nextBasemap": "" }`
- **THEN** validation fails with an error at `components[0].options.nextBasemap` (Vitest)

#### Scenario: Default placement, with or without a key
- **WHEN** the app starts with the shipped default config, whether or not it was built with an API key
- **THEN** no basemap toggle is shown (Playwright, run in both the keyed and keyless suites)

### Requirement: The default sidebar panels
The shipped default config SHALL have these sidebar panels, in this order: Search, Directions,
Layers, Legend, Basemaps. Each of these entries SHALL state `"placement": "panel"` explicitly, so the
shipped config shows where every component goes.

#### Scenario: Default panels with a key
- **GIVEN** the app was built with an API key
- **WHEN** the app starts with the shipped default config
- **THEN** the sidebar icons are, from top to bottom, Search, Directions, Layers, Legend, Basemaps (Playwright; skipped when no key is configured)

#### Scenario: Default panels without a key
- **GIVEN** the app was built without an API key
- **WHEN** the app starts with the shipped default config
- **THEN** the sidebar icons are Search, Layers, Legend, Basemaps (Playwright; skipped when a key is configured)

#### Scenario: Placement stated in the shipped config
- **WHEN** the shipped default config is read
- **THEN** every entry in `components` has a `placement` setting, and the five panel entries have `"placement": "panel"` (Vitest, reading `public/config/viewer.json`)

### Requirement: Search finds addresses and places without a key
A `search` component SHALL find addresses and places as the user types, offer suggestions, and
zoom the map to the chosen result. It SHALL use the geocoding service at its
`geocoderUrl` option, which SHALL default to Esri's public World Geocoding Service at
`geocode.arcgis.com`, and SHALL work with or without an API key. The API key SHALL NOT be sent
to its geocoder. `maxSuggestions` (a whole number from 1 to 10) and `popupDisabled` (true or
false) SHALL be applied.

#### Scenario: Search and zoom
- **GIVEN** the geocoder answers suggestions and a candidate for "Denver" at longitude -104.98, latitude 39.74 (request fixture)
- **WHEN** the user types "Denv" in the Search panel and chooses the "Denver" suggestion
- **THEN** the map settles within 0.05° of that location, and every geocoder request went to the configured geocoder URL with no `token` parameter (Playwright, run in both suites)

#### Scenario: Live geocoder without a key
- **GIVEN** the app was built without an API key
- **WHEN** the user searches for "Denver, CO"
- **THEN** the map moves to Denver (Playwright, live network; tagged so it can be skipped offline)

#### Scenario: Invalid geocoder URL
- **WHEN** a `search` component has `"options": { "geocoderUrl": "geocode" }`
- **THEN** validation fails with an error at `components[0].options.geocoderUrl` saying an `https` URL is expected (Vitest)

### Requirement: Directions routes between stops
A `directions` component SHALL let the user add stops, solve a route, and read turn-by-turn
directions, with a button that clears the route. The route service SHALL come from its
`routeServiceUrl` option, which SHALL default to Esri's world route service. Distances SHALL be
shown in miles unless its `unit` option names another length unit. Stops SHALL be found with the
same sources as Search, never with the portal's default geocoder.

#### Scenario: Route between two stops
- **GIVEN** a `directions` component whose `routeServiceUrl` is answered by request fixtures captured from Esri's San Diego sample service, with a two-stop route of 1.82 miles
- **WHEN** the user enters two stops and the route solves
- **THEN** the route is drawn on the map and the directions list shows the total distance in miles (Playwright, run in both suites)

#### Scenario: World route service with a key
- **GIVEN** the app was built with an API key that has the Routing privilege, and the shipped default config
- **WHEN** the user routes between two addresses in Denver
- **THEN** a route is drawn and its directions are listed (Playwright, live network; skipped when no key is configured)

#### Scenario: Invalid unit
- **WHEN** a `directions` component has `"options": { "unit": "furlongs" }`
- **THEN** validation fails with an error at `components[0].options.unit` that lists the supported units (Vitest)

#### Scenario: One world geocoder for stops
- **WHEN** there is no `geocoding` setting
- **THEN** Directions' stop search has exactly one source, the keyless world geocoder, and the portal's default geocoder is turned off (Vitest)

## ADDED Requirements

### Requirement: The location marker can be removed from its popup
The marker that a `locate` or `track` component puts on the map SHALL open a popup with a
"Remove" action. Pressing it SHALL remove the marker from the map and close the popup, without
errors. Pressing the Locate button again SHALL put a new marker on the map.

#### Scenario: Remove the location marker
- **GIVEN** the browser reports longitude -105.0, latitude 40.0, the user has pressed the Locate button, and the location marker is on the map
- **WHEN** the user clicks the marker and presses the popup's "Remove" action
- **THEN** the marker is no longer on the map, the popup is closed, and no error is logged to the console (Playwright, fake geolocation)

#### Scenario: Locate again after removing
- **GIVEN** the location marker was removed from its popup
- **WHEN** the user presses the Locate button again
- **THEN** the location marker is on the map again (Playwright, fake geolocation)

