# Spec Delta

## MODIFIED Requirements

### Requirement: Map controls and notices stay clear of the sidebar
Components in map corners on the sidebar's side, the zoom buttons, the attribution, and
in-page notices SHALL NOT be covered by the sidebar, whether it is open or collapsed.

#### Scenario: Zoom buttons move with the sidebar
- **WHEN** the Legend panel is opened and then closed at 1280×800
- **THEN** in both states the zoom buttons' left edge is to the right of the sidebar's right edge (Playwright)

#### Scenario: Notice beside an open panel
- **GIVEN** the viewer shows the layer-error notice, because a configured layer could not be loaded
- **WHEN** the Legend panel is open at 1280×800
- **THEN** the notice does not overlap the sidebar (Playwright, comparing bounding boxes; runs with or without an API key)
