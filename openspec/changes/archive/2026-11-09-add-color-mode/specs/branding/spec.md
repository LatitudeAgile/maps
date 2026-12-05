# Spec Delta

## ADDED Requirements

### Requirement: The viewer follows the system's light or dark mode by default
When `app.mode` is absent or `"auto"`, the viewer SHALL be shown in the system's light or dark
mode. This SHALL apply to the page background, the title box, the sidebar's icon bar and
panels, notices, and map components. When the system mode changes while the viewer is open,
the viewer SHALL switch to it without a reload. The basemap SHALL NOT change with the mode.

#### Scenario: Dark system
- **GIVEN** the system is set to dark mode and the config has no `app.mode` and no `app.theme`
- **WHEN** the app starts
- **THEN** the page background is `rgb(33, 33, 33)`, the title box's background is `rgb(43, 43, 43)` and its text is `rgb(255, 255, 255)`, and the zoom buttons and an open Legend panel are drawn in Calcite's dark colors

#### Scenario: Light system
- **GIVEN** the system is set to light mode and the config has no `app.mode` and no `app.theme`
- **WHEN** the app starts
- **THEN** the page background is `rgb(247, 247, 247)`, the title box's background is `rgb(255, 255, 255)` and its text is `rgb(20, 20, 20)`

#### Scenario: System switches while the viewer is open
- **GIVEN** the system is set to light mode, the app has started with no `app.mode`, and the Legend panel is open
- **WHEN** the system is switched to dark mode
- **THEN** without a reload, the title box, the icon bar, the open Legend panel and the zoom buttons are drawn in Calcite's dark colors, the panel stays open, and the basemap is unchanged

### Requirement: `app.mode` forces light or dark
`app.mode` SHALL be `"auto"`, `"light"` or `"dark"`, and SHALL default to `"auto"`. With
`"light"` or `"dark"`, the viewer SHALL be shown in that mode whatever the system mode is, and
SHALL NOT change when the system mode changes. Any other value SHALL fail validation with an
error at `app.mode` that lists the allowed values.

#### Scenario: Dark on a light system
- **GIVEN** the system is set to light mode
- **WHEN** the app starts with `app.mode` `"dark"`
- **THEN** the page background is `rgb(33, 33, 33)` and the title box's background is `rgb(43, 43, 43)`

#### Scenario: Light on a dark system
- **GIVEN** the system is set to dark mode
- **WHEN** the app starts with `app.mode` `"light"`, and then the system is switched to light and back to dark
- **THEN** the page background is `rgb(247, 247, 247)` throughout

#### Scenario: Each app has its own mode
- **GIVEN** the system is set to light mode, and the Apps panel lists an app whose config has `app.mode` `"dark"`
- **WHEN** the user opens that app from the Apps panel
- **THEN** the opened app is shown in dark mode

#### Scenario: Not an allowed value
- **WHEN** `app.mode` is `"night"`
- **THEN** validation fails with an error at `app.mode` saying it must be `"auto"`, `"light"` or `"dark"`

#### Scenario: Wrong type
- **WHEN** `app.mode` is `true`
- **THEN** validation fails with an error at `app.mode` saying it must be `"auto"`, `"light"` or `"dark"`

### Requirement: The page is in the system's mode before the config loads
Before the config has loaded, the page SHALL be shown in the system's light or dark mode,
including any notice shown because the config couldn't be loaded or is invalid. When `app.mode`
forces a mode, the viewer SHALL apply it before the title box, the icon bar and the map are
shown.

#### Scenario: Config error on a dark system
- **GIVEN** the system is set to dark mode
- **WHEN** the app starts with a config that fails validation
- **THEN** the page background is `rgb(33, 33, 33)` and the error notice is drawn in Calcite's dark colors

#### Scenario: Forced mode before the first frame
- **GIVEN** the system is set to light mode
- **WHEN** the app starts with `app.mode` `"dark"`
- **THEN** the title box and the icon bar are never shown in light colors

### Requirement: Theme colors are the same in both modes
When `app.theme` is set, the icon bar and the title box SHALL have the same background and text
colors in light and dark mode, and the open panel's icon SHALL be marked the same way. Open
panels SHALL use the current mode's panel colors.

#### Scenario: Themed in dark mode
- **GIVEN** a 1280×800 viewport, the system set to dark mode, and `app.theme` `{ "color": "#1f6f8b", "opacity": 0.85, "textColor": "#ffffff" }`
- **WHEN** the app starts, and then the user opens the Legend panel
- **THEN** before the panel opens, the icon bar's and the title box's computed backgrounds are `rgba(31, 111, 139, 0.85)`; with it open, the icon bar's is `rgb(31, 111, 139)`; the title text and icons are `rgb(255, 255, 255)`; and the open panel's background is Calcite's dark foreground, `rgb(43, 43, 43)`
