# Spec Delta

## ADDED Requirements

### Requirement: The sidebar is shown from startup
The viewer SHALL show the sidebar's icon bar, with every panel component's icon, as soon as the
map is created, without waiting for layers to settle or for panel components to be ready. From
then on, the title box, corner components, notices and the map's center SHALL be clear of the
sidebar as they are today, and SHALL NOT move when the panel components become ready.

#### Scenario: Icons before layers settle
- **GIVEN** a config with a Legend and a Search panel component and one layer from a host that doesn't answer, so layers take the full 15 s limit to settle
- **WHEN** the map appears
- **THEN** the icon bar shows two icons, Legend then Search, with their headings, and no panel is open (named manual check: dev server, slow-layer config)

#### Scenario: Nothing moves when loading finishes
- **GIVEN** the same config at 1280×800, with a `zoom` component placed `top-left`
- **WHEN** the layers settle and the panel components become ready
- **THEN** the title box, the zoom buttons and the map's center stay where they were when the map appeared (named manual check: dev server, slow-layer config, comparing element positions and the map before and after)

#### Scenario: Phone bottom bar from startup
- **GIVEN** the same config at 375×667, with a `home` component placed `bottom-right`
- **WHEN** the map appears, and later the panel components become ready
- **THEN** the bottom bar is shown from the start, and the Home button is above it and doesn't move (named manual check: dev server, slow-layer config)

#### Scenario: No panel components
- **WHEN** every configured component is placed in a map corner
- **THEN** no sidebar is shown at any point during startup (named manual check: dev server)

### Requirement: A panel opened before its component is ready shows that it is loading
Activating an icon before its component is ready SHALL open its panel, with its heading, its
close button and a loading indicator in place of the component. When the component is ready, it
SHALL replace the indicator, whether the panel is open or not. A component that arrives in an
open panel SHALL be told its panel is open. Switching, closing and Escape SHALL work as for a
ready panel.

#### Scenario: Open while loading
- **GIVEN** the slow-layer config, before the layers settle
- **WHEN** the user clicks the Legend icon
- **THEN** the Legend panel opens with its heading, its close button and a loading indicator, and the icon shows as open (named manual check: dev server, slow-layer config)

#### Scenario: Component arrives in an open panel
- **GIVEN** the slow-layer config with a Sketch panel component, and the Sketch panel opened before the layers settle
- **WHEN** the layers settle and the Sketch component becomes ready
- **THEN** the loading indicator is replaced by the Sketch panel's content, and drawing is on, as when the panel is opened after loading (named manual check: dev server, slow-layer config)

#### Scenario: Closed while loading
- **GIVEN** the Legend panel was opened while loading and then closed with its close button
- **WHEN** the legend becomes ready and the user opens the Legend panel again
- **THEN** the panel shows the legend with no loading indicator (named manual check: dev server, slow-layer config)

#### Scenario: Escape while loading
- **GIVEN** the Legend panel is open and still loading
- **WHEN** the user presses Escape
- **THEN** the panel closes and focus is on the Legend icon (named manual check: dev server, slow-layer config)

### Requirement: A panel whose component failed says so
When a panel component can't be loaded or set up, or startup stops before panel components are
created, its icon SHALL stay in the bar and its panel SHALL show a notice that the panel couldn't
be loaded, in place of the loading indicator. The failure SHALL still be reported on the error
channel. Other panels SHALL be unaffected.

#### Scenario: Component can't be loaded
- **GIVEN** the legend component's code is blocked from loading (named manual check: dev server, DevTools request blocking on the `arcgis-legend` module), with `debug` set to `true`
- **WHEN** the viewer has started and the user opens the Legend panel
- **THEN** the Legend icon is still in the bar, in its config position; the panel shows a notice that it couldn't be loaded; the console logs the error report; and the other panels open and work

#### Scenario: Fails while open
- **GIVEN** the legend component's code is blocked from loading and the layers are slow to settle, and the user opened the Legend panel while it was loading
- **WHEN** the component stage runs
- **THEN** the loading indicator is replaced by the notice, and the panel stays open (named manual check: dev server, slow-layer config with request blocking)

#### Scenario: Bar stays the same size
- **GIVEN** the legend component's code is blocked from loading, at 375×667 and at 1280×800
- **WHEN** the component stage finishes
- **THEN** the icon bar has as many icons as when the map appeared, and no icon moves (named manual check: dev server, DevTools request blocking)
