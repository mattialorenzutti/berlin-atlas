# Berlin Atlas — v0.1 research prototype

A public urban-history study of Berlin and the unbuilt Germania planning scheme as a hypothetical contemporary civilian city. The project is about spatial comparison, not political advocacy. No Nazi symbols, military objects or propaganda are included.

## Run locally

Requires Node.js 20.19+ or 22.12+ (Node 24 tested for the build). The GitHub repository and delivered archive already contain the processed city data, so no GIS tools are required to run it.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Use **Berlin**, **Compare**, or **Germania** to switch scenarios without moving the camera. Drag to orbit, right-drag to pan, and scroll/pinch to zoom. Whole city and project-area presets are available.

```sh
npm test
npm run build
npm run preview
```

For a static preview without Node, serve the included `dist/` separately if supplied, e.g. `cd dist && python3 -m http.server 8000`.

## Data and reproducibility

- Original city data: [official Berlin LoD1 CityGML download](https://gdi.berlin.de/data/a_lod1/atom/), specifically [LoD1.zip](https://gdi.berlin.de/data/a_lod1/atom/LoD1.zip). Data licence: [Datenlizenz Deutschland – Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). Source: Senatsverwaltung für Stadtentwicklung, Bauen und Wohnen Berlin. The extracted source files indicate **2019** dates; this is not a verified 2026 building inventory.
- 1,006 CityGML XML tiles processed into 633,130 bounding volumes. Some are building parts or small structures, so this is a volume count, not necessarily a count of unique buildings.
- Each volume is represented by an axis-aligned rectangular bounding box, with the measured geometric height and an intentionally flat ground plane. Exact footprints, roof forms and elevations are not retained. This trades fidelity for a small and fast city-wide dataset.
- Coordinates use local metres derived from EPSG:25833; easting origin 391000, northing origin 5820000; scene Z is inverted northing. `public/data/berlin-000.bin` through `berlin-021.bin` (or the regenerated `berlin.bin`) store little-endian float32 rows of x, z, width, depth, height.
- Proposed geometry is an approximate massing interpretation of the [Berlin city historical Schwarzpläne](https://www.berlin.de/sen/stadt/stadtdaten/stadtwissen/digitale-innenstadt/schwarzplaene/) and [German Historical Institute](https://germanhistorydocs.org/en/nazi-germany-1933-1945/model-of-the-world-capital-germania-following-plans-by-albert-speer-1939). The Great Hall, arch, southern station and a central avenue are simple geometric volumes. Coordinates and footprint masks are provisional, manually estimated and not survey-grade. Compare is illustrative; intersections do not establish actual historical demolition decisions. No 76-year urban evolution has been simulated yet.

To regenerate the city data on macOS/Linux, use Python 3, Info-ZIP `unzip` with Deflate64 support, and NumPy + lxml:

```sh
python3 -m pip install numpy lxml
mkdir -p raw
curl -fL https://gdi.berlin.de/data/a_lod1/atom/LoD1.zip -o raw/LoD1.zip
python3 scripts/prepare_data.py raw/LoD1.zip
```

The source ZIP is about 284 MiB and expands to over 7 GB if extracted; the script streams it without extracting the entire archive. The generated binary is about 12 MiB. The raw dataset and node_modules are excluded from the project archive.

## Development roadmap

- v0.1: vanilla Three.js/Vite, unlit flat-color geometry, city-scale camera, and scenario visibility. A small spike rather than the proposed long-term Next.js/R3F architecture. 
- Next: true polygon footprints and LoD2 rooftops, refreshed official datasets, georeferenced original plan with documented control-point uncertainty, street/water/parks overlays, additional individually attributed reconstructed buildings, physical building picking and metadata.
- Later: modern civic adaptive reuse, trees and mobility, historical scenarios, and first-person navigation. Separate historical evidence from hypothetical 2026 additions.

The source-code license is intentionally not selected yet; the repository owner should choose one before advertising it as open source. The city data has its own open data license above.
