# Germania placement and historical evidence

This scenario combines several stages of an unbuilt Nazi-era proposal. No single map supports every building shown. The locations below are working estimates in metres relative to ETRS89 / UTM 33N (391000 E, 5820000 N). X increases east, Z increases south. The values describe model choices, not survey precision.

| Feature | Previous X, Z | Revised X, Z | Main constraint |
| --- | --- | --- | --- |
| Great Hall | −1445, −235 | −1435.86, −434.79 | 1942 northern footprint, estimated centre |
| East–west crossing | near −1424, 329 | −1471, 333 | Straße des 17. Juni, west of Brandenburg Gate |
| Runder Platz | missing | −1515, 1293 | Old Potsdamer Straße, 210 m diameter |
| Arch | −1761, 3599 | −1635, 3920 | South of Kolonnenbrücke, estimated from avenue alignment and foundation drawing |
| South station | −1884, 4831 | −1678, 4869 | Derived from an 800 m forecourt and assumed building depths |

## Map registration

On page 1 of the [Berlin historical figure-ground maps](https://www.berlin.de/sen/stadt/_assets/stadtdaten/stadtwissen/digitale-innenstadt/schwarzplaene/schwarzplaene_1940-2022.pdf#page=1), the overlay shows the 1942 proposal against Berlin around 1940. For reproducibility, render the upper-left-origin PDF rectangle (290, 167, 480, 460) at four pixels per point. The Reichstag centre (375, 290) and Mehringplatz (714, 999) approximately correspond to (−1183, 40) and (−173, 2252) in the local model. These two points give the similarity transform below.

    X = −1183 + 3.09374 (u − 375) − 0.05469 (v − 290)
    Z =    40 + 0.05469 (u − 375) + 3.09374 (v − 290)

The gate at about (410, 374) projects within 3 m of the modeled gate. That single check does not establish accuracy elsewhere. The crossing reads around (283, 387), the northern axis near (289, 202), and the Potsdamer Straße intersection around (275, 697). Each pixel represents about 3 m. Reading the edges and centres of broad zones can introduce errors of tens of metres. The southern sites lie beyond this sheet. Their uncertainty is greater.

## Decisions by source

- The [1938 engineering report, Der Umbau der Reichshauptstadt, figure 4](https://sbc.org.pl/Content/1034499/PDF/B%C5%9A-So52-1938-12-0001.pdf?handler=pdf#page=16) describes the 210 m circle and grade separation at the east–west crossing. The model leaves a 46 m surface opening along the modern road, derived from the gate and OpenStreetMap carriageways. This clearance is a display choice. No tunnels are reconstructed.
- The [1939 metropolitan plan](https://www.berlin.de/sen/stadtentwicklung/_assets/planung/flaechennutzungsplanung/berichte-plaene/speer_plan_1939.pdf) shows the wider network. Its citywide scale is unsuitable for placing individual façades. The [1940](https://www.berliner-stadtplansammlung.de/index.php/karten/1940-grosser-silva-stadtplan-von-berlin) and [1942 Silva catalogue entries](https://www.berliner-stadtplansammlung.de/index.php/karten/1942-silva-stadtplan-berlin) describe contemporary map coverage. Neither catalogue entry was used as survey control.
- The [Berlin Kulturforum study, figures 23–24](https://www.berlin.de/sen/kultur/_assets/foerderung/kunst-im-stadtraum-am-bau/auslobung_t4.pdf#page=42) places the development around Runder Platz in the eastern Tiergarten district. The smaller western plaza in the supplied image remains a separate, unidentified feature.
- [Geschichtsparcours Papestraße, printed pages 54–57](https://www.nachhaltige-erneuerung.berlin.de/fileadmin/_migrated/content_uploads/geschichtsparcours_papestrasse.pdf#page=29) reproduces the 17 March 1941 foundation drawing and contrasts the 1939 and 1941 models. The foundations are south of the bridge. The drawing does not provide the model centre directly. The revised centre follows the northern alignment extrapolated to roughly 160 m south of the bridge. The [Berlin monument inventory](https://denkmaldatenbank.berlin.de/daobj.php?obj_dok_nr=09055087) places the test cylinder near the intended site. It is not the arch centre.
- The 1941 version gives an 800 m plaza between the arch and station. The model adds half the arch depth (59.5 m) and half the assumed station depth (90 m) to get centre spacing. The [railway history collection](https://www.stadtschnellbahn-berlin.de/geschichte/germania/verkehr/index.php) places the station between Südkreuz and Tempelhof. Its exact footprint remains unresolved.

## Remaining uncertainty

The supplied 736 × 462 sketch is undated. Pixel columns 139, 294 and 675 are interpreted as the station, arch and Runder Platz. The old uniform 8 m/pixel assumption has been replaced with piecewise interpolation between these three points and an estimated 7 m/pixel across the avenue. Only the station district beyond the arch still uses this sketch for its plots. The [February 1942 study](boulevard-realignment.md) places 34 volumes between the Runder Platz approaches and the arch. Heights and façade details remain illustrative. The modern ground layers remain beneath the proposals. The northern district covers the existing Spreebogen in the two proposal views. Intersection counts are not records of historical demolition or forced displacement.

The [Bundesarchiv overview of R 4606, pp. 52–58](https://www.bundesarchiv.de/assets/bundesarchiv/de/Publikationen/BArch/Publikation_Mitteilungen_2010-1.pdf#page=54) describes thousands of files and additional maps and plans. This review covers accessible published material, not a complete inspection of that collection. A dimensioned site plan tied to cadastral points would be the strongest next control for the southern alignment.

## Northern district

The new district is an interpretation of several published proposals. Select **Germania → Landmarks → Großes Becken** for the overall layout. **Basin promenade** looks back toward the hall. **Spree diversion** turns on the cyan trace of the underground section. **Berlin** restores present-day geography.

| Element | Historical evidence | Model decision |
| --- | --- | --- |
| Großes Becken | [Harald Bodenschatz, figure 3 and p. 10](https://cdn-assetservice.ecom-api.beck-shop.de/productattachment/readingsample/15632287/38004667_leseprobe%20zig%20achsenmacht.pdf#page=11) describes a westward turn at the hall and a 1,200 × 400 m basin. | The water surface covers 48 hectares. Other accounts give [1,100 × 350 m](https://fr.wikipedia.org/wiki/Welthauptstadt_Germania#Le_grand_bassin_et_ses_b%C3%A2timents). This version uses the larger dimensions throughout. |
| Alignment | The northern corridor in the [Berlin 1942 overlay](https://www.berlin.de/sen/stadt/_assets/stadtdaten/stadtwissen/digitale-innenstadt/schwarzplaene/schwarzplaene_1940-2022.pdf#page=1) angles northwest. The sheet cuts off the northern end. | The centre of the south bank is approximately (−1385, −636). A 0.51 radian turn west of grid north places the opposite end at (−1971, −1683). These are visual estimates. |
| West bank | [TU Dresden, Berlin architectural history](https://tu-dresden.de/bu/architektur-landschaft/ibad/bg/ressourcen/dateien/lehre/lehrmaterialien/vorlesungen-archiv/VO-Berlin_WS1415_Zusammenfassung_web.pdf?lang=de#page=26) identifies the Rathaus, police headquarters and naval headquarters. [The French summary](https://fr.wikipedia.org/wiki/Welthauptstadt_Germania#Le_grand_bassin_et_ses_b%C3%A2timents) describes the tower pair and frontages. | Three envelopes of 320, 450 and 280 m face the basin. Their order around the central Rathaus, depth, internal courts, heights and façades are interpretive. |
| East bank | The same summary places academy buildings opposite the Rathaus. | Three courtyard groups represent that frontage. The number of buildings, small landings, stairways and tree rows are schematic. |
| Nordbahnhof | The terminal closes the basin axis in Bodenschatz's figure 3. | Approximate centre (−2045, −1815). The entrance block, end pavilions, seven vaulted train sheds and service drives are illustrative. No historical track layout is claimed. |
| Spree | [Grenzfriedenshefte 1/2003, PDF p. 38](https://www.dein-ads.de/fileadmin/download/pdf_grenzfriedenshefte/2003/grenzfriedenshefte-1-2003.pdf#page=38) describes an underground route south of the hall beneath the assembly square. | The model joins two points on the modern OpenStreetMap river and covers its old bend. Portals, width and depth are estimates. The basin is separate. The surrounding shipping canal network and river hydraulics have not been reconstructed. |

The conflict mask covers the full site including public space, the connection to the hall and the two exposed approaches. Buildings over the buried section are only removed where above-ground proposals overlap them. Modern aerial imagery outside the reconstructed surfaces is unchanged. The count of 90 represents modeled groups, including seven additional northern complexes. It is not an archival building count.

## Großer Platz

The [Berlin 1942 overlay, first sheet](https://www.berlin.de/sen/stadt/_assets/stadtdaten/stadtwissen/digitale-innenstadt/schwarzplaene/schwarzplaene_1940-2022.pdf#page=1) shows a broad central opening south of the hall, bounded on three sides and narrowing into the avenue. The [1938–40 palace plan and elevation catalogue entry, CHT212487](https://www.bridgemanimages.com/de/german-school-20th-century-6164/plan-and-proposed-elevation-of-the-fuehrer-s-palace-in-the-great-square-berlin-1938-40-lithograph/lithograph/asset/212487) identifies a surviving drawing. The entry gives no survey controls. The [TU Dresden outline](https://tu-dresden.de/bu/architektur-landschaft/ibad/bg/ressourcen/dateien/lehre/lehrmaterialien/vorlesungen-archiv/VO-Berlin_WS1415_Zusammenfassung_web.pdf?lang=de#page=26) identifies the domed hall and palace as elements of this square.

The [palace description](https://de.wikipedia.org/wiki/F%C3%BChrerpalast#Architektur) and [account of the four frontages](https://fr.wikipedia.org/wiki/Welthauptstadt_Germania#Les_b%C3%A2timents_de_la_place_Adolf_Hitler) inform the interpretation of the supplied model photograph. The palace has three wings around a west-facing garden, paired columns and a largely blind façade. The south side has a Chancellery wing on the west and an OKW block on the east. Their raised end bays frame the avenue. The existing Reichstag remains on the east, with the proposed parliamentary building to its north. The [gallery study](hall-exterior.md) documents the approximate siting and the revision of the earlier double court. Its modern glass dome belongs to the contemporary scenario.

The 452 × 247 m paving, 88 m opening, garden layout, rooflines, side links and tower heights are estimates in the local hall frame. The southern boundary leaves the Brandenburg Gate axis open. The model omits interiors. In the 1942 scenario, a removable bronze eagle and globe above the 289 m lantern interpret the 1939 design described by [Jost Dülffer](https://www.dijtokyo.org/wp-content/uploads/2016/09/DIJ-Mono_8_Krebs_Martin_OCR_Scan.pdf#page=82). The silhouette, scale and finish are illustrative. [Mythos Germania](https://www.berlin.de/museum/3109903-2926344-berliner-unterweltenmuseum.html) provides context on forced labour, displacement and deportation. The optional Print treatment simulates a photographic process on a digital reconstruction.

### West frontage registration

The previous plaza edge was at local X = −210 m. In the first sheet, at 4 pixels per PDF point in the crop defined above, the west planning boundary reads around u = 207.6 at v = 246–330. Inverting the hall frame gives offsets around −247 to −240 m. The working façade plane is now −242 m, 32 m farther west. The western garden limit stays at −604 m. Columns and the balcony project beyond the wall. The southern entrance edges around (270, 333) and (298, 334) give roughly −46 and +41 m. The model keeps the existing ±44 m opening. These readings represent the limits of a planning zone. They do not establish an exact façade line. The north garden wing and the east extension still require a dimensioned plan.

For a local comparison sheet, save the Berlin PDF as `raw/schwarzplan.pdf` and run `PYTHON=raw/env/bin/python node scripts/check_square.mjs > raw/square.html` with PyMuPDF installed. The overlay uses the model geometry and the same two-point registration. Keep the sheet local.

## Spree diversion · 1938

The [12 April 1938 announcement, p. 4](https://img.sub.uni-hamburg.de/kitodo/PPN1699277745_19380412MO/PDF/00000004.pdf) describes a straight covered reach in front of the hall and almost three times the water area on either side. It supplies no surveyed bank coordinates. In the model, a straight line joins (−1075, −42) and (−1905, −111) in city coordinates. The 3D mesh, cyan trace and comparison sheet share these endpoints. The portal façades, water depth and width are illustrative. The model does not simulate navigation, structural clearance or flow.

The east and west reaches use bank sections in src/north-plan.js. To compare surface areas, intersect the union of the OpenStreetMap triangles in public/data/water.bin (little-endian signed 16-bit X,Z pairs) with the X interval of each reach and Z from −310 to +40 m. Measured modern water areas are 10,176 m² east and 11,675 m² west. The model polygons cover 29,412 and 33,240 m² respectively before edge trim. This calibrates the visual scale against modern water, not measured 1938 conditions. The separate basin to the north is excluded.

### Großer Platz and Reichstag in the 1942 design view

The paving is an interpretation of the open expanse in the supplied scale model. The slab dimensions, perimeter courses, lamp spacing and gallery details are estimates. The date identifies a proposal, not a record of built Berlin.

The [Bundestag photograph of Wallot’s building](https://www.bundestag.de/dokumente/textarchiv/1894-12-05-125-jahre-reichstag-670328) informs the roof profile. The [historical account, p. 189](https://www.btg-bestellservice.de/pdf/20313500.pdf#page=189) gives a height just under 75 m. The model approximates the crown, ribs and tower ornaments. The [1933 fire](https://www.bundestag.de/dokumente/textarchiv/1933-02-27-reichstagsbrand-934664) damaged the glazing. The model does not establish the exact repairs visible in 1942. The surrounding city remains the contemporary atlas. The [modern dome](https://www.bundestag.de/besuche/architektur/reichstag/kuppel/kuppel-199186) uses 24 principal ribs and 17 rings.

**Registration update.** The point near (289, 202) establishes the axis only. The [Reichstag comparison](parliament.md) suggests the dome centre lies approximately 200 m farther north. The avenue datum stays at (−1445, −235). HALL_Z is −200 m along that axis. Use hallPoint for building details and pointOnAxis for the fixed urban network.
