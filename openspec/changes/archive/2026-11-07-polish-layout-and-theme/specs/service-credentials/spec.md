# Spec Delta

## MODIFIED Requirements

### Requirement: API key is sent only to the basemap styles service
The viewer SHALL attach the API key only to requests for ArcGIS location services that need it:
the basemap styles service; for a `directions` component, ArcGIS routing services and the
geocoding requests Directions makes; and, when `geocoding.places` is set, the ArcGIS Places
service. It SHALL NOT attach the key to portal, feature, map, or any other service requests,
including a route service or geocoder on any other host, and every geocoder listed in
`geocoding.geocoders`.

#### Scenario: Requests to other hosts carry no key
- **GIVEN** the app was built with an API key
- **WHEN** the map has loaded with the shipped default config, and the user has searched for an address
- **THEN** the key appears as a token only on requests to the basemap styles service and ArcGIS routing and geocoding hosts, and on no request to any other URL (Playwright, network log; skipped when no key is configured)

#### Scenario: Places requests carry the key
- **GIVEN** the app was built with an API key, and `geocoding.places` is set
- **WHEN** the user types a place name in the Search panel
- **THEN** the requests to `places-api.arcgis.com` carry the key, and no request to any other host gains it (Playwright, request fixture and network log; skipped when no key is configured)
