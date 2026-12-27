# Germania and Berlin integration plan

**Goal** — Keep Berlin visible for scale and orientation. Finish one continuous route from the Große Halle through Tiergarten to Potsdamer Platz before extending the treatment around the basin and along the boulevard.

**Architecture** — Keep one city dataset, the existing proposal masks and the two era variants. Concentrate new detail in adjoining blocks. Use the existing tiled overview for the distant city. Treat visibility, data loading and walkability as separate decisions.

**Stack** — Three.js r188, WebGPU and WebGL, Vite, Node’s test runner, local LoD2 building records, municipal trees and OpenStreetMap landscape layers.

**Design basis** — [Geography](../../geography.md), [registration and uncertainty](../../alignment.md), [south approach](../../south-approach.md), [basin](../../bacino-11.md) and [Nordbahnhof and Moabit](../../nordbahnhof-moabit-11.md). The corridor and colour trials below are design studies. No runtime changes have shipped as part of this plan.

## Decision and scope

| Area | Treatment | Where the work stops |
| --- | --- | --- |
| Proposal | Preserve the documented geometry and era differences. Give entrances, paving, planting and light the most detail. | Exterior surfaces and walkable public space. |
| First adjoining blocks | Start with roughly 300–500 m beyond the **edge of the proposal**. Follow whole parcels, crossings, tree lines and both banks where necessary. | End at a coherent street, park edge or waterway. The distance is a planning guide, never a clipping plane. |
| Outer city | Retain the skyline, major roads, parks and rivers. Try quieter, lower-contrast building colours in the 1942 study. | Reuse the normal city overview. Defer detailed façade work outside the pilot. |

In fixed WebGPU views, hiding the base barely changed the central Tiergarten walk but removed water and most foreground trees at the western bank. Cropping municipal buildings to a 2.5 km wide, 8.71 km long strip left a straight edge across neighbourhoods. That trial selected 17,654 of 641,813 overview records by centre before scenario exclusions. These are data counts, with no measured FPS gain. The preferred trial preserved the skyline and softened distant buildings.

## Constraints and review checks

- **1942** — Mark present-day surroundings as context. Document historical replacements by source, date and confidence. Leave uncertain frontages neutral. Keep the 1942 proposal distinct from what was built.
- **2026** — Preserve compatible modern buildings, the Potsdamer tower group and surveyed planting. Mark new pedestrian connections as hypothetical. Keep the camera fixed across year changes.
- **Berlin and Compare** — Preserve the original geography, the reference conflict mask, comparison colours and counts. A change in presentation must never reclassify a building.
- **Walking** — Test both directions at entrances, tile seams, water edges and year-specific crossings. A visible wall blocks movement and a visible opening remains usable. Tree visibility must agree with trunk collisions.
- **Map and performance** — Check the first map, detailed tiles, returns to overview and mobile loading. Keep existing fallbacks for missing data. No extra full-city mesh per era.

## 1. Finish the southern pilot

**Files** — `src/tiergarten-plan.js`, `src/south-approach.js`, `src/trees.js`, `src/walking.js`, `src/scenario.js`. Record evidence in [the approach notes](../../south-approach.md).

- [ ] Capture `?view=tiergarten`, `?view=tiergarten-walk`, `?view=junction`, `?view=potsdamer` and `?view=park-plan`. Repeat with `&year=1942` and `&year=2026`. Mark the west-bank path ending, possible overlapping trees, lamp positions, broken kerbs and open street ends. Establish which are actual defects before moving geometry.
- [ ] For each confirmed defect add a failing case to `tests/tiergarten.test.js` or `tests/potsdamer.test.js`. Use `pointOnAxis(along, across)` to convert local metres. Sample each new path at one-metre intervals, including its ends. Check the visible surface against `floorAt(x,z,true,modern)` within 0.001 m and check `walkerCollision({germania:true,modern,trees:true,rows,cityBlocked})` along the route.
- [ ] Run `node --test tests/tiergarten.test.js tests/potsdamer.test.js tests/trees.test.js tests/scenario.test.js`. Confirm the failing sample identifies the intended break.
- [ ] Repair shared and era-specific surfaces in `surfaces` and `surfaces2026`. Use `surfaceHeight(x,z,modern)` for the corresponding ground. Keep the western path on dry land unless a crossing is evidenced. Preserve the existing five-metre path-edge exclusion for generated park trees. Remove duplicate planting locally, preserving the original inventory in Berlin. Use the existing `setRows`, `setYear` and light controls.
- [ ] Rerun the same tests. Check the six approaches to Runder Platz and walk the pilot in daylight and at night with trees on and off. Keep a before/after pair and record any unresolved link. Review this route as one change.

## 2. Give the surrounding city a quieter role

**Files** — `src/main.js`, `src/geography.js`, `src/city-overview.js`, `src/webgpu.js`, `src/lighting.js`. Proposed helper in `src/city-context.js`, tests in `tests/city-context.test.js`.

- [ ] Test the proposed `contextWeight(mode,year,distanceToProposal)` with distance in metres from the nearest pilot boundary. Expect zero outside Germania 1942, zero at 300 m, 0.5 at 400 m and one at 500 m and beyond. These are initial tuning values. Run `node --test tests/city-context.test.js` and verify the missing helper is the failure.
- [ ] Implement a smooth transition and compute weights once per building when preparing the tile. Use local boundary segments for the pilot. Blend the existing city colour toward a less prominent neutral tone in the lit view. Keep geometry, the original colours and `overviewDisposition(x,z,w,d)` intact. Apply the same weight to detailed and overview representations and reset it on mode or year change.
- [ ] Run `node --test tests/city-context.test.js tests/geography.test.js tests/overview-stream.test.js tests/startup-map.test.js`. Compare a cold start with the loaded view, then zoom out to the flat plan and back. Switch 1942 → 2026 → Berlin → Compare → 1942. Reject a visible ring, a colour jump between tiles, a stale tint or a changed conflict count.
- [ ] Review the effect from the default view and `?view=boulevard-survey`. Keep the adjustment only if the district is easier to read and the streets remain legible. Preserve the unmodified view as the baseline.

## 3. Extend north, then south

**Files** — `src/north-plan.js`, `src/north.js`, `src/basin-paths.js`, `src/moabit.js`, `src/nordbahnhof.js`, `src/walking.js`. The basin, station and Moabit models already exist.

- [ ] Inspect `?view=basin-axis`, `?view=basin-walk`, `?view=moabit-gate`, `?view=nord-front` and `?view=nord-entry` in both years. Identify actual gaps where quays, steps, ramps and underpasses meet the neighbouring blocks. Maintain the adopted basin dimensions pending a second registration.
- [ ] For a confirmed gap, extend `tests/basin-quays.test.js` and `tests/north-walk.test.js` using `northPoint(x,z)`. Assert that water and walls block, each open route clears and the station ramps remain accessible in 2026. Run `node --test tests/basin-quays.test.js tests/north-walk.test.js tests/north.test.js` before and after the repair.
- [ ] Adjust only the affected walk surface, barrier and local mask. Keep `northConflict` consistent with the visible banks. Confirm the modern Spreebogen returns in Berlin. Walk both ways and check night illumination before accepting the northern extension.
- [ ] Audit the [twelve boulevard connections](../../boulevard-fase-9.md) one at a time against mapped streets. Record each as connected, deliberately terminated or unresolved. Extend the working area south only where the next junction can be checked.

## Release and optional work

- [ ] Run `npm test` and `npm run build`. Follow the [renderer checks](../../webgpu.md) on both engines, a laptop and a physical phone. Compare the same camera path, resolution and lighting. Record first usable map, bytes transferred, peak memory, full-resolution frame share and p95/p99 frame intervals after warm-up and after several minutes. Compare against the unchanged build on the same hardware.
- [ ] If startup or memory is a problem, separately trial the existing regional loaders on desktop while retaining its detail budget. Hiding meshes after loading leaves the initial transfer and much of the allocation intact. Keep all regions reachable when panning.
- [ ] Consider a **model-only inspection view** for authoring. Restrict it to orbit inspection until hidden obstacles and counts are handled consistently. Restore the prior camera, layers and year on exit. Keep the integrated city as the normal view.

Keep material, lighting and post-processing experiments separate from these spatial changes. Compare one variable at a time against the same route.
