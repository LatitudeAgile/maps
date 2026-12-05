# Spec Delta

## MODIFIED Requirements

### Requirement: Sketches are kept in the browser for each config
Sketches SHALL be saved in the browser as soon as each is made, changed or deleted, and SHALL
come back on reload with the same geometry, colors, fill and text. Sketches made under one
app name (`?app=`, or `default` with no parameter) SHALL NOT show under another.

#### Scenario: Reload
- **WHEN** the user draws two polygons and a note and reloads the page
- **THEN** the two polygons and the note are on the map, in their colors, with the note's text

#### Scenario: Curved line after a reload
- **WHEN** the user draws a line with a curved segment and reloads
- **THEN** the line comes back with the same curve

#### Scenario: Another config
- **WHEN** the user draws a polygon under the default app and then opens the viewer with `?app=` naming another app that has a `sketch` component
- **THEN** that map shows no sketches, and the polygon is back when the default app is opened again

#### Scenario: Unreadable saved sketch
- **WHEN** the saved sketches hold one entry that can't be read and two that can
- **THEN** the two readable sketches are restored and no error stops the viewer
