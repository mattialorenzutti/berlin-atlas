# Berlin Atlas — v0.1 research prototype

A public urban-history study of Berlin and the unbuilt Germania planning scheme as a hypothetical contemporary civilian city. The project is about spatial comparison, not political advocacy. The 1942 design study includes an optional interpretation of the proposed eagle and globe on the hall lantern. The historical note explains the Nazi project and its human cost. The 2026 scenario omits the emblem.

## Run locally

Requires Node.js 20.19+ or 22.12+ (Node 24 tested for the build). This local version needs the generated files in `public/data`. See [geographic layers](docs/geography.md) to rebuild them if missing.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Use **Berlin**, **Compare**, or **Germania** to switch scenarios without moving the camera. Drag to orbit, right-drag to pan, and scroll/pinch to zoom. Whole city and project-area presets are available. **Stylized** and **Aerial** change the ground independently of the scenario. Zoom in to load nearby LoD2 geometry.

```sh
npm test
npm run build
npm run preview
```

For a static preview without Node, serve the included `dist/` separately if supplied, e.g. `cd dist && python3 -m http.server 8000`.

## Data and reproducibility

- The [Berlin LoD2 feed](https://gdi.berlin.de/data/a_lod2/atom/) provides cadastral geometry with generalized roofs. The overview uses boxes derived from those same surfaces.
- [Summer 2025 TrueDOP imagery](https://daten.berlin.de/datensaetze/digitale-farbige-trueorthophotos-sommer-2025-truedop20rgbi-wms-d714b73c) and LoD2 are published under [Datenlizenz Deutschland – Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). The optional aerial view retains the real city in every scenario.
- Stylized land and roads use © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. See [data preparation](docs/geography.md) for file formats, origins and limitations.
- Germania uses an approximate reading of a supplied plan and scale-model photograph. The [Berlin Schwarzpläne](https://www.berlin.de/sen/stadt/stadtdaten/stadtwissen/digitale-innenstadt/schwarzplaene/) provide context for the 1942 proposal. See also the [German Historical Institute model](https://germanhistorydocs.org/en/nazi-germany-1933-1945/model-of-the-world-capital-germania-following-plans-by-albert-speer-1939). The [alignment notes](docs/alignment.md) explain the map controls, differences between planning years, and preserved east–west crossing. The 72 approximate plots, four western plaza corners and four government complexes at [Großer Platz](docs/alignment.md#großer-platz) are interpretive groupings. Wings, heights, ornament and paving are inferred. The three original monuments are counted separately. The intersection estimate includes courtyards and plazas and does not establish historical demolition decisions. The [northern district](docs/alignment.md#northern-district) includes six waterfront complexes and the planned Nordbahnhof. Select Germania → Landmarks → Großes Becken to explore. Spree tunnel toggles a cyan route beneath the forecourt. Berlin restores the modern Spreebogen. No 76-year urban evolution has been simulated yet.

## Development roadmap

[Detailed plan in Italian](docs/roadmap.md) · Großer Platz, pedestrian surfaces, lighting, street furniture and historical scenarios.

- v0.1: vanilla Three.js/Vite, unlit flat-color geometry, city-scale camera, and scenario visibility. A small spike rather than the proposed long-term Next.js/R3F architecture.
- Next: georeferenced original plan with documented control-point uncertainty, additional individually attributed reconstructed buildings, physical building picking and metadata.
- Later: modern civic adaptive reuse, trees and mobility, historical scenarios, and first-person navigation. Separate historical evidence from hypothetical 2026 additions.

The source-code license is intentionally not selected yet; the repository owner should choose one before advertising it as open source. The city data has its own open data license above.
