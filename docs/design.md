# Prototype design — 2026-12-23

## Intent
Compare existing Berlin with an architectural counterfactual: the Germania scheme inherited by a contemporary civilian city. No political iconography, military display or invented political history. The model remains clearly labeled as research, not a factual 2026 reconstruction.

## Prototype scope
City-wide real building volumes and simplified proposed volumes on a common spatial grid; three scenarios (existing, overlay/conflicts, alternative); camera navigation and presets with camera preserved during switches. Flat, unlit shapes, no textures, shadows or character simulation. The proposed structures are only the Great Hall, an arch, southern station and central avenue. No claims of a full historical model.

## Approaches
CesiumJS offers native geographic streaming, while Three.js offers more control over future immersive rendering. We selected Three.js as discussed, with local metric coordinates. A one-screen Vite/vanilla-JS spike minimizes scaffolding and keeps the rendering code distinct; future production architecture may use React Three Fiber/Next.js and 3D Tiles. Official CityGML is processed offline into compact volume instances grouped spatially, rather than bundling raw GIS files or generating fictional city blocks. 

## Constraints and next milestone
Data snapshot 2019, simplified bounding boxes, provisional historical positioning and collision masks. Validate the model visually in a WebGL2 browser, verify mode switching and camera invariance. Later georeference the original drawings and update the real city dataset; add accurate footprints, picking, metadata and a fully substantiated urban-evolution model. A code license is to be selected by the owner separately from open data rights.
