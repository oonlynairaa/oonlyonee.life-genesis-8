# OonlyOneLife --- Tessellated Anatomy Model Specification

## Purpose

The anatomy model is **not** generated procedurally inside the
application.

Instead, it is created once as a reusable asset and imported into the
Body module. The application is responsible only for rendering,
interaction, highlighting, zooming, and navigation.

This keeps the rendering pipeline simple, improves performance, and
allows the anatomy to evolve independently from the application code.

------------------------------------------------------------------------

## Architecture

``` text
Claude / 3D Modelling Workflow
            │
            ▼
Generate Tessellated Anatomy
            │
            ▼
SVG / GLB / OBJ / FBX
            │
            ▼
Store in /assets/body/
            │
            ▼
Application imports asset
            │
            ▼
Render + Interactions
```

## Responsibilities

### Model

-   Front-facing muscular anatomy
-   Optional rear anatomy
-   Transparent wireframe appearance
-   Straight-line tessellated geometry
-   Separate muscle regions
-   Layer hierarchy
-   Clean identifiers for interaction

The model contains **no application logic**.

### Application

-   Rendering
-   Zoom
-   Pan
-   Reset View
-   Hover interactions
-   Muscle highlighting
-   Labels
-   Animation
-   Future search/filter functionality

The application should never generate anatomical geometry at runtime.

## Preferred Formats

Primary: - SVG

Secondary: - GLB - OBJ - FBX

SVG is preferred because it is lightweight, infinitely scalable, easy to
interact with, and allows each muscle to remain individually selectable.

## Asset Structure

``` text
assets/

body/
    front.svg
    rear.svg
    skeleton.svg
    nervous.svg
    vascular.svg
    organs.svg
    lymphatic.svg

    muscle-map.json
    highlight-regions.json
    labels.json
```

## SVG Requirements

Every muscle should exist as an independent path.

Example:

``` xml
<path id="pectoralis-major"/>
<path id="anterior-deltoid"/>
<path id="biceps-brachii"/>
```

Do not merge muscle groups.

## Rendering Style

-   Monochrome
-   Transparent
-   Hollow
-   Technical
-   Diagrammatic
-   Straight lines only
-   Triangles and polygons only
-   No gradients
-   No textures
-   No skin
-   No realistic shading

Front geometry should be brighter than rear geometry.

Rear geometry should render at approximately 20--35% opacity.

## Interaction Layers

1.  rearDepthLines
2.  mainMuscleOutlines
3.  internalTessellationLines
4.  highlightableMuscleGroups

## Behaviour

``` text
Hover Pectoralis
        ↓
Highlight Muscle
        ↓
Fade Remaining Muscles
        ↓
Display Information Panel
```

The model remains static. The application controls all interactions.

## Long-Term Expansion

Future anatomical systems:

-   Muscular
-   Skeletal
-   Nervous
-   Vascular
-   Organs
-   Lymphatic

Each system should be a separate reusable asset.

## Design Philosophy

The anatomy model is reusable project infrastructure rather than
generated application code.

``` text
Project

├── Code
├── Assets
│      ├── Anatomy
│      ├── Icons
│      ├── Music
│      ├── Maps
│      └── Animations
├── Governance
├── Context Archive
└── Documentation
```

Assets contain reusable content. Code renders and interacts with assets.
This keeps OonlyOneLife modular, maintainable, and easy to expand.
