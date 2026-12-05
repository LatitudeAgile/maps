# Spec Delta

## ADDED Requirements

### Requirement: The page shows a grid behind the map
The whole page SHALL show a grid wherever nothing covers it: thin lines every 16 px and
stronger lines every 80 px, both 1 px wide, starting at the page's top-left corner. The
grid SHALL be drawn over the page background color, which is unchanged. It SHALL stay still
while the map pans. It SHALL show in the map area wherever the map draws nothing, and on the
page before the map appears.

#### Scenario: Grid on the config-error screen
- **GIVEN** the system is set to light mode and no choice is stored
- **WHEN** the app starts with a config that fails validation
- **THEN** away from the notice, the page has 1 px lines at every 16 px across and down from its top-left corner, and the lines at every 80 px are stronger than the others

#### Scenario: Grid behind the map before tiles load
- **GIVEN** basemap tile requests are blocked
- **WHEN** the app starts with the shipped config
- **THEN** the map area shows the grid, and the title box, the icon bar and the map components are drawn over it as usual

#### Scenario: Grid stays still while the map pans
- **GIVEN** basemap tile requests are blocked and the app has started
- **WHEN** the user drags the map
- **THEN** the grid lines stay where they were on the page

#### Scenario: Page background color is unchanged
- **GIVEN** the system is set to dark mode and no choice is stored
- **WHEN** the app starts with the shipped config
- **THEN** the page background color is `rgb(33, 33, 33)`, and between grid lines the page is drawn in that color

### Requirement: The grid follows the light or dark mode
In light mode the grid lines SHALL be darker than the page background, and in dark mode
lighter. The grid SHALL follow the mode the viewer is shown in, whether that comes from the
system, `app.mode` or the user's stored choice, and SHALL switch with it without a reload.
In both modes the lines SHALL stay faint: the 16 px lines differ from the background by less
than the 80 px lines do.

#### Scenario: Light mode grid
- **GIVEN** the system is set to light mode and no choice is stored
- **WHEN** the app starts with a config that fails validation
- **THEN** a point between grid lines is `rgb(247, 247, 247)`, a point on a 16 px line is darker, and a point on an 80 px line is darker still

#### Scenario: Dark mode grid
- **GIVEN** the system is set to dark mode and no choice is stored
- **WHEN** the app starts with a config that fails validation
- **THEN** a point between grid lines is `rgb(33, 33, 33)`, a point on a 16 px line is lighter, and a point on an 80 px line is lighter still

#### Scenario: Grid switches with the system
- **GIVEN** the system is set to light mode, no choice is stored, and basemap tile requests are blocked
- **WHEN** the app has started with no `app.mode` and the system is switched to dark mode
- **THEN** without a reload, the grid lines in the map area are lighter than the page background instead of darker

#### Scenario: Grid follows the Appearance setting
- **GIVEN** the system is set to light mode and basemap tile requests are blocked
- **WHEN** the user chooses Dark under Appearance in Settings
- **THEN** without a reload, the page background is `rgb(33, 33, 33)` and the grid lines are lighter than it
