# South entrance and Tiergarten

The 1942 scene combines designs from different years. It depicts an unbuilt proposal. Its south entrance uses the two courtyard blocks already in Berlin Atlas. The 2026 scene inherits that footprint as a counterfactual reuse study.

## East walk through the Tiergarten

The pilot covers 421 m along local X = 40, from Z = 477 at the south gate to Z = 898. Both scenes use the same six-metre field of walking slabs, smaller setts at the margins, and unmarked drops on the curved returns. The additional striped crossing of the oblique road lies at X = 54 in 2026. Follow the curve east to reach it. The paths into the park at Z = 772 and 898 meet the pavement in both eras. Only the 2026 scene continues the crossing at 898 across the avenue.

The paving pattern, ramps, coloured inserts and shading at lamp bases are illustrative design choices. The historical sources establish the broad alignment. They provide no measured specification for these details.

`src/tiergarten-plan.js` supplies the polygons and elevations for both walking and rendering. `src/tiergarten-paving.js` subdivides seven of those polygons into stone courses, reuses the existing paving textures and adds one shared batch for the five modern tactile fields. The 3–8 mm relief on those inserts is visual. The camera follows the slab beneath. The original asphalt outline stays under the ramp at the gate while the exposed kerb follows the pavement.

Run `node --test tests/tiergarten-route.test.js tests/park-links.test.js` to check both directions, the path entrances and the marked and unmarked transitions. The 1 mm tolerance compares two representations of the same model. It describes numerical agreement only.

## Evidence

The [Hamburger Fremdenblatt, 12 April 1938, morning edition, p. 4](https://img.sub.uni-hamburg.de/kitodo/PPN1699277745_19380412MO/PDF/00000004.pdf) reproduces two different Generalbauinspektor drawings.

* The district plan at lower left shows the south opening, oblique intersection (5), Brandenburg Gate (4) and avenue through the park (6). The plan at lower right concerns the separate Großer Stern.
* The junction diagram at upper right documents a four-level traffic concept. Its key distinguishes road tunnels at 6–8 m and 8–14 m and a four-track underground railway. The numbered arrows describe routes. They do not establish portal elevations or usable surface lane widths. [Berliner Unterwelten](https://www.berliner-unterwelten.de/verein/forschungsthema-untergrund/verkehrsbauwerke/achsenkreuz-tiergarten.html) discusses the fragments actually built.

The supplied [Ullstein Bild plan reproduced by The Guardian](https://www.theguardian.com/cities/2016/apr/14/story-of-cities-hitler-germania-berlin-nazis) shows long parallel strips south of the crossing and planted margins. The relative widths and landscaped edges guide the surface study. Its publication date does not date the original drawing.

## Figure register

[Marie Sommer, Exerzierfeld der Macht, Vienna, 2010](https://doi.org/10.25365/thesis.9873), printed pp. 124–125. The [indexed text](https://fileserver-az.core.ac.uk/download/pdf/11590600.pdf#page=136) provides captions and image credits. The plates themselves could not be retrieved for measurement.

| Figure | Subject | Credit in Sommer |
| --- | --- | --- |
| 74 | Hall and square model, 1937 | Larsson 2008, fig. 42, p. 148 |
| 75 | Last plan stage, 1940 | Krier 1985, pp. 66–67 with fig. 76 |
| 76 | South view of the model, 1939–40 | Krier 1985, pp. 66–67 |
| 77 | Southwest view toward the gate, 1939–40 | Krier 1985, p. 70 |
| 78 | Entrance elevation between Chancellery and OKW, 1939–40 | Krier 1985, p. 89 |

Sommer, p. 49, note 203, distinguishes a closed plan from a contemporary model retaining the courtyards. The discrepancy remains unresolved. Recheck the opening, tower heights, window rhythm and roof profiles against figures 75–78 before changing those dimensions.

## Registration and assumptions

The existing [alignment](alignment.md) puts the entrance between local X ±44 m, with the south façade at Z 477 m. The street centre crosses the axis at Z 568.78 m, leaving about 92 m between the façade and the street centre. The kerbs follow crossingAt(x), preserving the two existing carriageways. No change was made to the position of the Brandenburg Gate.

Paving, the 11 m ramp widths, lamp spacing, the treatment of the median and tree species are estimates. The surface study does not reconstruct the tunnel network or propose exact portal locations. A continuous surface now covers the base map within the junction. Four quadratic curves meet the oblique road and avenue tangentially. The east–west divider ends 65 m to either side of the avenue axis. The pale stone threshold and the pedestrian crossings across the median at Z 898 and 1069 m belong to the 2026 proposal.

Both versions share 34 lamp positions on the avenue and 32 on the cross street. The historic lanterns and modern cantilevered fixtures are illustrative. Night views use emissive glass and a simulated pool of light. The three additional footpaths and eleven planting groups are design choices. The western stream crossing, permanent fences and street banners remain unresolved.

Use `?view=junction`, `?view=tiergarten` and `?view=tiergarten-walk`. Append `&year=1942` or `&year=2026` and `&sun=night` for the lighting comparison.

## South frontage check

[Berliner Unterwelten](https://www.berliner-unterwelten.de/verein/projekte/mythos-germania-20082009.html) identifies the film model from *Der Untergang* in the Berlin exhibition, later shown in Nuremberg. KaterBegemot’s [view 03](https://commons.wikimedia.org/wiki/File:Welthauptstadt_germania_03.jpg) notes that the stretch from the arch to the hall was shortened. Use the photos for visual relationships only.

* [View 10](https://commons.wikimedia.org/wiki/File:Welthauptstadt_germania_10.jpg) and [view 01](https://commons.wikimedia.org/wiki/File:Welthauptstadt_germania_01.jpg) show trees extending along the south façades on either side of the entrance.
* [View 11](https://commons.wikimedia.org/wiki/File:Welthauptstadt_germania_11.jpg) places the planting between the east block and the street towards Brandenburg Gate. [View 06](https://commons.wikimedia.org/wiki/File:Welthauptstadt_germania_06.jpg) shows two courtyards in that block. This documents the film model only.

Measured along local Z from each inner corner to the street centre, `crossingAt(x) - 477` gives 97.4 m west (X = −44) and 86.1 m east (X = +44). The 11.3 m difference follows from the street angle. These are model distances, including the approach to the street centre, and overstate the space available for planting.

The first sketch tested 16 extra trees. The updated scene extends two rows at Z = 502 and 515 m from |X| = 63 m, stopping short of the oblique street. Spacing and tree count are illustrative.

## Ullstein overlay

The supplied 1404 × 1178 screenshot includes the page margins. Read pixels from the upper left, with no cropping before registration. The raster cuts off the Große Halle itself. The three control points are independent of the proposed buildings. The local OpenStreetMap extract used for the atlas supplies the centres of the Siegessäule (way 718035022) and Leipziger Platz (way 572778954). The third point is the model’s Brandenburg Gate. All residuals are Euclidean distances in plan.

| Point | Pixel (u, v) | Role | Residual |
| --- | --- | --- | ---: |
| Großer Stern | 107, 234.5 | fit | 1.4 m |
| Brandenburg Gate | 850, 131 | fit | 3.8 m |
| Leipziger Platz | 882, 422 | fit | 3.6 m |
| Konzerthaus | 1239, 236 | independent city check | 4.7 m |
| East–west crossing | 697, 150 | proposal check | 3.8 m |
| Runder Platz | 697, 540 | proposal check | 18.0 m |
| Mehringplatz | 1265, 890 | distant city check | 24.2 m |

A least-squares similarity gives 2.50845 m per pixel. Using just the first two controls gives 2.50982 m per pixel. An edge reading uncertain by two pixels moves that edge by roughly 5 m. The distant checks include possible drawing distortion, changes between schemes and errors in the model. The registration fixes neither individual building dimensions nor the date of this plan.

### Changes in the local scene

* **Entrance.** The inner dark edges around u = 685 and 710 at v = 98 give about 63 m. The 1942 overlay independently supports the existing 88 m opening. The dark marks may be projections or represent another design stage. Keep the 88 m entrance, steps and two courtyards. The south line at v = 112 reads around Z = 469–470 m, 7–8 m north of the model. The eastern return now steps back by 18 m. The west range continues towards X = −634 m. These changes preserve the existing square-facing arcades.
* **Park.** The light corridor at v = 251 spans approximately u = 679–715, or 90 m. The previous 120 m road plane included areas covered by paving and planting. The new section has two 26 m bands flanking a 14 m central strip and a 12 m walk on either side. These subdivisions are estimates. Dark lateral strokes are ambiguous. The interrupted median, diagonal walks and planted edges are a surface interpretation. The western path ends before the modern watercourse.
* **South junction.** Pixel (697, 367) projects to about (−6, 1109) m. The crossing stays centred on the model axis at Z = 1109 m. Two arms join the present streets at either end, with an approximate bend on the west. A diagonal connects the round plaza to the Potsdamer Platz side. The two western ranges flank the garden. The forecourt opposite the stepped northeast range opens to the avenue.
* **Runder Platz.** Pixel (697, 540) projects to (−12.2, 1543.3) m. The model retains (0, 1530) m and the 105 m radius from the axis study. No local warp was applied to the overlay. The design adapts the four diagonal mouths and both axial approaches to this centre. The road ring at radii 59–86 m, the 51 m inner paving, the 110 m radius on the two curved fronts and the 66–120 m transition south of the square are estimates. The marks across the middle do not establish a surface road. The southwest approach meets the existing bridge access on the north bank. The southeast leg bends to meet the atlas streets. No historical reconstruction of the canal or tunnels is implied.
* **Building outlines.** The eight dark groups around the square in [runder-plan.js](../src/runder-plan.js) replace two rectangular groups and the short eastern return and fill the vacant corners. Their 15 courts are through-openings in the roofs. The two lower, grey blocks between the eastern streets approximate the surrounding fabric in aggregate, with six additional courts. They appear separately in Germania and are excluded from the proposal count. The heights of 26–36 m for the dark groups and 20–21 m for the grey blocks, the bays, cornices and details of the small courts are illustrative. The diagram gives no elevations. The older axial sketch resumes south of the junction.
* **Southeast courts.** The long block on the supplied plan extends from about (763, 599) to (826, 614) px along its street front. Its open court runs from (785, 612) and (801, 616) to (789, 658) and (774, 650). Use the same global fit here. The narrow closing wing across the street turns to follow the line from (768, 586) to (830, 600). Two additional dark groups have a central court each. Four lower grey groups approximate the side buildings and rear frontage. Heights of 28–29 m and 18–19 m respectively are estimates. The two 2.8 m median strips, the curve along the canal and the ties to the modern grid are interpretations. Use **Runder Platz · southeast courts** for a closer look.
* **Scenario limits.** The two Germania years share the main axis and round plaza. The 2026 variant modifies the northeast approach as described below. Local ground patches cover conflicting current roads. Masking removes present-day volumes from the proposed walks, streets and planted areas. The Berlin scenario retains its original data. Inspect **Landmarks → Tiergarten · approaches**, **Tiergarten · avenue and blocks**, **Runder Platz · streets and blocks** and **Runder Platz · street level**.

### Potsdamer Platz in the 2026 study

Open **Potsdamer Platz · 2026** or **Potsdamer Promenade · 2026** under Landmarks. The first is also available at `?view=potsdamer`. The year switch keeps the viewpoint. The historical sheet and Compare still refer to the 1942 study.

In 2026 the northeast range and its return are replaced by one short corner building. The two grey envelopes in the gap give way to municipal LoD2 volumes from the local tiles 389/5818 and 389/5819. The selection uses the bounds centres of records flagged for removal, so several records can represent one structure. This restores the roof and tower cluster between the park and the round plaza while retaining space for the axis. Some contemporary buildings in the path of the boulevard or ring remain excluded.

The diagonal becomes a pedestrian route between the towers. Potsdamer Straße meets the avenue at Z ≈ 1308 m. The side streets, planting, crossing, copper-coloured paving line, benches, lights and façade modules are design proposals. The existing municipal data supplies the envelopes. The model tests a connection at ground level and makes no claim to represent underground access, current traffic permissions or a surveyed street design.

Follow the diagonal in either direction with `?view=promenade` or `?view=runder-return`. Use `?view=park-walk` to start between the western rows of trees and `?view=park-plan` for the junctions from above. Walk mode keeps the street viewpoints at pedestrian height. The 2026 garden follows the municipal tree positions, with illustrative crowns, a continuous stone perimeter, five raised crossings and a turning head for the service street. The paving extends under the façades. Its outer edge fades into the atlas ground beneath the neighbouring streets in the map view.

### Contemporary ground floors

Use `?view=shops` for the promenade and `?view=cafe` for a view from under the canopy. In the 2026 study, twelve street-facing segments in tile 389/5818 receive storefronts. Each segment is matched by both endpoints in the decimetre mesh. The first row of generic windows is omitted there. The doors, signs, displays, commercial uses, porticos, furniture and planting are illustrative. Walk mode models exterior circulation only. The wall list and tests must be checked again if the CityGML revision changes.

For the municipal envelopes alone, run `uv run --with numpy --with mapbox-earcut --with lxml --with trimesh scripts/export_potsdamer.py` from the project root using the cached archives in `raw/`. The output `raw/potsdamer-lod2.glb` has one node per restored CityGML record, including ground surfaces and retaining the original IDs. Several records may form one building. The origin in metres is E 389700, N 5818900 (EPSG:25833), elevation 34 (DHHN2016). Local X is east, Y up and Z south. The file preserves relative site elevations. The atlas separately flattens the ground under each building. Source [Berlin LoD2](https://daten.berlin.de/datensaetze/3d-gebaudemodelle-im-level-of-detail-2-lod-2-3c7c49af), dl-de/zero-2-0.

### Photographic tower study

Open `?view=towers` or `?view=tower-walk`. In the 2026 scenario the viewer swaps three plain envelopes and their generic upper windows for [a self-contained GLB](../public/data/potsdamer-towers.glb). The walk barriers stay on the same LoD2 footprints. The 2026 porticos are a separate layer. The model retains the XZ origin of the envelope export and places each building on the atlas ground at Y = 0.

The [source notes](../public/licenses/potsdamer-towers.txt) identify the two CC0 photographs. The brick and terracotta come from a 2026 photograph. The glass and entrance samples come from a 2016 panorama. Repeating those samples along hidden elevations is an approximation. Reflections are fixed. The GLB does not establish the current tenancy or the exact condition of every elevation.

Rebuild after the municipal envelope export from the repository root.

```sh
mkdir -p raw/pots-photos
curl -fL 'https://upload.wikimedia.org/wikipedia/commons/5/5f/Kollhoff-Tower_and_1_Alte_Potsdamer_Stra%C3%9Fe_skyscrapers.jpg' -o raw/pots-photos/towers.jpg
curl -fL 'https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/potsdamer_platz.jpg' -o raw/pots-photos/pano.jpg
npm install --prefix raw/pots-photos --no-save --no-package-lock sharp@0.33.5 @gltf-transform/core@4.2.1
node scripts/bake_potsdamer.mjs
```

### Reproduce locally

Save the supplied PNG in `raw/ullstein/plan.png`. Run `node scripts/check_ullstein.mjs > raw/ullstein/index.html` from the repository root. The page embeds the local image and vector layers. The Prima button uses the local `raw/ullstein/runder.json` snapshot taken before the southeast courts revision. It falls back to `park.json` and then `before.json` in the same directory. A snapshot can be recorded before a change with `node --input-type=module -e "import {layers} from './scripts/ullstein-layers.mjs'; console.log(JSON.stringify(layers()))" > raw/ullstein/before.json`. Keep the screenshot and generated sheet local. Neither enters the production build.

## Sony Center

Open `?view=sony` for the aerial view or `?view=sony-forum` for the walking
view. Both select the 2026 study. The Sony Center occupies two adjacent
municipal tiles. Only the eight wall and core records are solid for walking.
The building identifiers and roof sector list are embedded in the GLB.
See [sources and accuracy](../public/licenses/sony-center.txt).

After exporting the municipal cluster and baking the towers, run the following
from the repository root. This also regenerates the lookup in
`src/sony-records.js` used to replace the original LoD2 surfaces.

```sh
mkdir -p raw/sony
curl -fL https://upload.wikimedia.org/wikipedia/commons/7/7e/Sony_Berlin_Cupola_2015.jpg -o raw/sony/cupola.jpg
node scripts/bake_sony.mjs
```
