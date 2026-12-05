# Spec Delta

## RENAMED Requirements

- FROM: ### Requirement: `app.mode` forces light or dark
- TO: ### Requirement: `app.mode` sets the starting mode

- FROM: `### Requirement: The page is in the system's mode before the config loads`
- TO: `### Requirement: The page is in the chosen or system mode before the config loads`

## MODIFIED Requirements

### Requirement: The viewer follows the system's light or dark mode by default
When no choice is stored and `app.mode` is absent or `"auto"`, or the user's stored choice is
System, the viewer SHALL be shown in the system's light or dark mode. This SHALL apply to the
page background, the title box, the sidebar's icon bar and panels, notices, and map components.
When the system mode changes while the viewer is open, it SHALL switch to it without a reload.
The basemap SHALL NOT change with the mode.

#### Scenario: Dark system
- **GIVEN** the system is set to dark mode, no choice is stored, and the config has no `app.mode` and no `app.theme`
- **WHEN** the app starts
- **THEN** the page background is `rgb(33, 33, 33)`, the title box's background is `rgb(43, 43, 43)` and its text is `rgb(255, 255, 255)`, and the zoom buttons and an open Legend panel are drawn in Calcite's dark colors

#### Scenario: Light system
- **GIVEN** the system is set to light mode, no choice is stored, and the config has no `app.mode` and no `app.theme`
- **WHEN** the app starts
- **THEN** the page background is `rgb(247, 247, 247)`, the title box's background is `rgb(255, 255, 255)` and its text is `rgb(20, 20, 20)`

#### Scenario: System switches while the viewer is open
- **GIVEN** the system is set to light mode, no choice is stored, the app has started with no `app.mode`, and the Legend panel is open
- **WHEN** the system is switched to dark mode
- **THEN** without a reload, the title box, the icon bar, the open Legend panel and the zoom buttons are drawn in Calcite's dark colors, the panel stays open, and the basemap is unchanged

#### Scenario: Stored System choice overrides a forced app
- **GIVEN** the system is set to light mode, and the user's stored choice is System
- **WHEN** an app with `app.mode` `"dark"` starts
- **THEN** it is shown in light mode

### Requirement: `app.mode` sets the starting mode
`app.mode` SHALL be `"auto"`, `"light"` or `"dark"`, and SHALL default to `"auto"`. When no
choice is stored, `"light"` or `"dark"` SHALL show the viewer in that mode whatever the system
mode is, and it SHALL NOT change when the system mode changes. A stored choice SHALL take
precedence over `app.mode`. Any other value SHALL fail validation with an error at `app.mode`
that lists the allowed values.

#### Scenario: Dark on a light system
- **GIVEN** the system is set to light mode and no choice is stored
- **WHEN** the app starts with `app.mode` `"dark"`
- **THEN** the page background is `rgb(33, 33, 33)` and the title box's background is `rgb(43, 43, 43)`

#### Scenario: Light on a dark system
- **GIVEN** the system is set to dark mode and no choice is stored
- **WHEN** the app starts with `app.mode` `"light"`, and then the system is switched to light and back to dark
- **THEN** the page background is `rgb(247, 247, 247)` throughout

#### Scenario: Stored choice beats app.mode
- **GIVEN** the user's stored choice is Light
- **WHEN** an app with `app.mode` `"dark"` starts
- **THEN** it is shown in light mode

#### Scenario: Each app has its own mode
- **GIVEN** the system is set to light mode, no choice is stored, and the Apps panel lists an app whose config has `app.mode` `"dark"`
- **WHEN** the user opens that app from the Apps panel
- **THEN** the opened app is shown in dark mode

#### Scenario: Not an allowed value
- **WHEN** `app.mode` is `"night"`
- **THEN** validation fails with an error at `app.mode` saying it must be `"auto"`, `"light"` or `"dark"`

#### Scenario: Wrong type
- **WHEN** `app.mode` is `true`
- **THEN** validation fails with an error at `app.mode` saying it must be `"auto"`, `"light"` or `"dark"`

### Requirement: The page is in the chosen or system mode before the config loads
Before the config has loaded, the page SHALL be shown in the user's stored choice, or in the
system's mode when none is stored, including any notice shown because the config couldn't be
loaded or is invalid. When no choice is stored and `app.mode` forces a mode, the viewer SHALL
apply it before the title box, the icon bar and the map are shown.

#### Scenario: Config error on a dark system
- **GIVEN** the system is set to dark mode and no choice is stored
- **WHEN** the app starts with a config that fails validation
- **THEN** the page background is `rgb(33, 33, 33)` and the error notice is drawn in Calcite's dark colors

#### Scenario: Stored choice before the config loads
- **GIVEN** the system is set to light mode, the user's stored choice is Dark, and the config loads slowly
- **WHEN** the page loads
- **THEN** the page is never shown in light colors

#### Scenario: Forced mode before the first frame
- **GIVEN** the system is set to light mode and no choice is stored
- **WHEN** the app starts with `app.mode` `"dark"`
- **THEN** the title box and the icon bar are never shown in light colors

## ADDED Requirements

### Requirement: The user's choice is remembered for the whole viewer site
The user's Appearance choice SHALL be stored in the browser for the viewer site: every app the
site serves SHALL be shown in it, after reloads and in new tabs, until the user changes or
forgets it. Two viewer deployments at different paths on one host SHALL keep separate choices.
A stored value the viewer doesn't recognize SHALL be ignored.

#### Scenario: Across apps and reloads
- **GIVEN** the catalog lists `default` and `parks`, neither sets `app.mode`, and the system is set to light mode
- **WHEN** the user selects Dark in the `default` app, opens `parks`, then reloads the page
- **THEN** `parks` is shown in dark mode, before and after the reload

#### Scenario: Unrecognized stored value
- **GIVEN** the stored choice has been edited by hand to `"sepia"`
- **WHEN** the page loads
- **THEN** the viewer is shown in the app's default mode, and the Appearance control shows that default
