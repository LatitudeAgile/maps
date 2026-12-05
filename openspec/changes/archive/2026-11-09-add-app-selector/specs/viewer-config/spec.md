# Spec Delta

## MODIFIED Requirements

### Requirement: Config is loaded at startup from a deployable file
The viewer SHALL read its configuration at startup from `apps/default.json`, resolved against
the app's base URL, before creating the map. Changing that file in a deployed build SHALL
change the viewer's behavior without a rebuild.

#### Scenario: Default config file is used
- **WHEN** the app starts and `apps/default.json` contains a valid configuration
- **THEN** the map is created with the basemap, center, and scale from that file

#### Scenario: Deployed config is edited without rebuilding
- **GIVEN** a production build is being served
- **WHEN** `map.scale` in the served `apps/default.json` is changed and the page is reloaded
- **THEN** the map opens at the new scale

### Requirement: Unreadable config is reported
When the config file cannot be fetched or is not valid JSON, the viewer SHALL show an error
message in the page that includes the config URL and the failure reason. It SHALL NOT create
the map.

#### Scenario: Config file missing
- **WHEN** `apps/default.json` returns HTTP 404
- **THEN** the page shows an error that includes the config URL and the 404 status

#### Scenario: Malformed JSON
- **WHEN** the config file contains a trailing comma
- **THEN** the page shows an error saying the config is not valid JSON

### Requirement: An alternate config can be chosen by URL
When the page URL has an `app` query parameter, the viewer SHALL load `apps/<name>.json`,
resolved against the app's base URL, instead of `apps/default.json`. The name SHALL be
1 to 64 letters, digits, hyphens, or underscores. For any other value, the viewer SHALL show an
error naming the parameter, SHALL NOT request any config, and SHALL NOT create the map. The
viewer SHALL ignore a `config` query parameter.

#### Scenario: Named config
- **WHEN** the page is opened with `?app=county`
- **THEN** the viewer requests `apps/county.json` and opens the map it describes

#### Scenario: Default app by name
- **WHEN** the page is opened with `?app=default`
- **THEN** the viewer requests `apps/default.json` and opens the same map as with no parameter

#### Scenario: Path or URL rejected
- **WHEN** the page is opened with `?app=../secrets` or `?app=https://example.com/default.json`
- **THEN** the page shows an error naming the `app` parameter, no config request is made, and no map is created

#### Scenario: Named config missing
- **WHEN** the page is opened with `?app=nothere` and that file returns HTTP 404
- **THEN** the page shows an error that includes the `apps/nothere.json` URL and the 404 status

#### Scenario: Old parameter ignored
- **WHEN** the page is opened with `?config=county`
- **THEN** the viewer requests `apps/default.json`, not `config/county.json` or `apps/county.json`, and opens the default app
