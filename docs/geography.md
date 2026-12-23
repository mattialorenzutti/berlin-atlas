# Geographic layers

All layers use EPSG 25833 relative to (391000, 5820000), with north pointing toward negative Z. The flat plane and all scenario changes remain estimates.

## Citywide buildings and overview

Use Python 3.12 with numpy, lxml and mapbox-earcut, plus curl, unzip and Node. From the project root run the following in order.

```sh
python scripts/prepare_detail.py
python scripts/prepare_aerial.py
node scripts/index_city.mjs
npm test
```

Use a fresh output directory for a different dataset revision. The scripts reuse existing files. The [Berlin LoD2 feed](https://gdi.berlin.de/data/a_lod2/atom/0.atom) and aerial service use dl-de/zero-2-0. Sources are cached in raw/ and public/data/aerial/. An empty official tile has no buildings to draw.

Each detail record starts with a little-endian uint32 vertex count, then XYZ int16 triangle vertices in decimetres relative to the tile's southwest corner and the building's minimum elevation. Roof shapes are generalized. The viewer streams up to 30 nearby one-kilometre tiles, disposing of geometry outside the working set. The remaining buildings use the bounds of the same LoD2 data. Overview records are signed int16 minimum XZ, maximum XZ and height in decimetres, grouped in city.json order. Candidate conflicts use the same bounding boxes at all zoom levels. The old LoD1 data files are retained for reference and are no longer fetched.

## Photography

[Berlin TrueDOP summer 2025](https://daten.berlin.de/datensaetze/digitale-farbige-trueorthophotos-sommer-2025-truedop20rgbi-wms-d714b73c) is sampled as JPEGs by the city's WMS in the same projection. The coarse layer uses 1024 pixels per 8 km. Detail uses 2048 pixels per 2 km, approximately 0.98 m per pixel. The native imagery has finer resolution. Tiles beyond the source mosaic may be empty. The browser reads local files only and keeps up to nine high-resolution images active. Photography covers the flat ground plane. Existing roofs and shadows in the photography can show through where buildings are removed.

## Landscape

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The independent derived data files are green.bin, water.bin, roads.bin and bridges.bin in public/data. Each contains unindexed triangles as little-endian signed int16 XZ metre pairs. Green includes parks, woods and other vegetated areas. Road widths are illustrative. Both scenarios retain today's landscape.

Download the [Berlin extract](https://download.geofabrik.de/europe/germany/berlin.html) to raw/berlin.osm.pbf. Install osmium, pyproj, shapely >= 2.1, numpy and mapbox-earcut, then run `python scripts/prepare_land.py`. The latest upstream data changes over time.

Run `npm test` after rebuilding. If a detail tile fails to load, its LoD2 overview boxes remain visible.

## Trees

Run `python scripts/prepare_trees.py` for the [Berlin tree inventory](https://daten.berlin.de/datensaetze/baumbestand-berlin-wfs-48ad3a23) (dl-de/zero-2-0). The WFS snapshot covers 434,765 street trees and 527,780 park records. Refresh page totals and use a fresh cache for future revisions. Missing or implausible heights default to 10 m, crown diameters to 60% of height capped at 10 m. Positions in 250 m squares use decimetres and dimensions use quarter metres. No trees are invented to fill gaps. Scenario conflict checks use estimated crown extents.

## Landmark additions

Illustrative geometry supplements the city model. The [Brandenburg Gate](https://www.visitberlin.de/en/brandenburg-gate) replaces the central solid only. The [Reichstag](https://www.berlin.de/en/attractions-and-sights/3560965-3104052-reichstag.en.html) replaces four cadastral volumes with an approximate exterior aligned to the LoD2 footprint. Its two courtyards, four towers, 40 m dome and [west entrance with six columns and 46 steps](https://bildhauerei-in-berlin.de/bildwerk/reichstag-10905/) form a single mesh. Window spacing, ornaments and the interior circulation are schematic. The [TV tower](https://www.berlin.de/ost-west-ost-kulturbahnhoefe/history-walk/artikel.1558558.php) replaces the cadastral cylinder with a tapered shaft, 32 m sphere and striped antenna. Selection uses local footprint signatures. Revalidate after refreshing LoD2.

## Rendering

Run the development site with `?benchmark` to sample 60 orbit frames after warmup. Results are browser frame intervals and Three.js render statistics, not a GPU profiler. Far overhead views batch roof footprints. Navigation prioritizes eight nearby detailed tiles and restores the full working set at rest. Repeated slow frames temporarily reduce rendering resolution.
