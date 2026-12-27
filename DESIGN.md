---
name: Berlin Atlas
description: A three-dimensional city comparison framed like a Berlin record sleeve.
colors:
  ink: "#0b0b0b"
  paper: "#f4f4ed"
  signal: "#edff00"
  line: "#424240"
  concrete: "#98989a"
  conflict: "#ff644d"
typography:
  display:
    fontFamily: "Anton, sans-serif"
    fontSize: "clamp(32px, 3.6vw, 58px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.025em"
  scenario:
    fontFamily: "Anton, sans-serif"
    fontSize: "clamp(18px, 1.6vw, 27px)"
    fontWeight: 400
    letterSpacing: "0.015em"
  body:
    fontFamily: "Archivo Variable, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.45
  label:
    fontFamily: "Archivo Variable, sans-serif"
    fontSize: "13px"
    fontWeight: 500
spacing:
  gutter: "clamp(14px, 2vw, 34px)"
components:
  scenario-switch:
    typography: "{typography.scenario}"
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    padding: "0 clamp(18px, 3vw, 60px)"
  scenario-selected:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.ink}"
  camera-button:
    size: "46px"
    backgroundColor: "{colors.ink}"
  info-button:
    textColor: "{colors.paper}"
    backgroundColor: "{colors.ink}"
  legend:
    typography: "{typography.label}"
    backgroundColor: "{colors.ink}"
    padding: "14px 16px"
  compass:
    size: "46px"
    backgroundColor: "{colors.ink}"
    textColor: "{colors.signal}"
---

# Design System: Berlin Atlas

## Overview

**Creative North Star: "Berlin record sleeve"**

The city is the cover image. A dense field of grey rooftops makes the fluorescent avenue legible from across the room.

A narrow masthead and a line of small print frame the view. The controls sit along the edges, leaving the centre free for comparing buildings.

**Key Characteristics:**
- Condensed capitals and a folded map mark
- Square switches separated by fine rules
- Flat colours on untextured volumes

## Colors

### Primary

Signal yellow picks out the plan, selected scenario, map mark, north arrow and volume count. The avenue uses a darker yellow (#d5e600).

### Secondary

**The Conflict Rule.** Coral marks existing volumes that intersect the estimated plan. Show it only in Compare, alongside the matching legend entry.

### Neutral

Paper lettering sits on ink with charcoal dividers. Concrete grey sets the roof tone for the 2019 city. Its legend swatch is slightly lighter (#999a9c).

## Typography

Anton gives the uppercase wordmark and dialog title a tight silhouette. Scenario names use slightly wider tracking so adjacent choices stay distinct. Archivo Variable carries explanations, small labels and tabular counts. Both families fall back to sans-serif.

## Layout

The canvas fills the space between header and footer in a 100dvh grid. Align the camera rail, compass and legend with the outer gutter. At 800px and below, hide the gesture hint and show Info as an icon. At 620px and below, use a 30px wordmark, a separate 44px scenario row and a stacked key. At heights up to 480px, arrange camera controls in two columns and hide the footer and compass.

## Elevation & Depth

Face shading and distance fog give the city depth. Opaque ink panels sit directly over the map without shadows. The dialog dims the view with #000a and opens from the top in 240ms. Reduced motion skips the reveal.

## Shapes

Use square corners, 1px dividers and 12px square swatches. The circular compass rotates with the camera.

## Components

- **Scenario switch.** Fill the entire pressed segment with yellow. Change layers in place and update the key, count and dialog together.
- **Camera rail.** Centre 22px line icons in square buttons. Reveal the action name to the left on hover or keyboard focus.
- **Info.** Open a scrollable dialog up to 460px wide with 26px padding, scenario notes, gestures and source links.
- **Button states.** Hover uses yellow on #30302d. The selected scenario keeps its fill. Keyboard focus draws a 3px current-colour outline at a −5px offset.
- **Map key and status.** Keep visible layers at lower left and loading or retry text at upper left. After loading, keep scenario announcements available to screen readers.

## Do's and Don'ts

### Do:
- **Do** keep the camera fixed when switching scenarios.
- **Do** pair each visible swatch with a text label.

### Don't:
- **Don't** carry coral into general controls or error messages.
- **Don't** add façade textures to the simplified volumes.
