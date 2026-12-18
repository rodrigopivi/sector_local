# ENV_32 • San Francisco layout in plaza coordinates

Base 594f373. First published at f2ed5bb; the review corrections are described [below](#review-corrections). [`src/sanFrancisco/layout.ts`](../../../src/sanFrancisco/layout.ts) holds a pure, typed layout factory for Calle San Francisco, from the Cathedral passage to Zela, the church forecourt and the park. It renders nothing, creates no colliders and touches no scene state. Nothing imports it yet, so the production build is byte-identical to the base: all 31 files of `dist` hash the same.

Map data: © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright), from the REF_06 frozen extract retrieved 2026-12-17 ([layout.json](../REF_06/layout.json)). The factory reads that file directly and repeats the attribution in its `attribution` field.

![Whole route](plan.svg)

The drawing shows the following.

| Element | How it's drawn |
| --- | --- |
| Walks and cobbles | Beige bands |
| Buildable frontages | Pale blocks, 12 m deep |
| Planter zones | Red |
| Clear centre, forecourt and park link | Teal dashes |
| Route polyline | Thin teal line |
| Stations | Teal dots, labelled with the distance from the gate |
| Review cameras | Orange dots |
| End closures | Orange bars |
| Gate-to-tower sightline | Dotted line |
| Park | Green |
| Church | Brick |
| Church enclosure | Grey dashes |

[`crossing.svg`](crossing.svg) shows the Moral crossing at 12 px/m. Each 0.5 m cell is shaded by its ground height above the cobbles. It shows the rounded corners, kerb ramps, the corner clearances and the one-way arrow.

## Frame and units

- Metres, REF_01 plaza frame, Y up. The route runs toward decreasing Z. Facing the church, left is −X and right is +X. So the passage gate (X 58) is on the left, the park lies left of the church, and Moral traffic flows right to left.
- Section edges are `[leftWall, leftCurb, rightCurb, rightWall]` X positions at a given Z. Heights are absolute Y in metres.

## The section

From Z −72 to the rail at Z −127 the section is exactly the existing east approach:
- `[58, 60.1, 69.5, 73.3]`, built from `lane.east` and `approaches[1]` in passageLayout;
- it does not move in X;
- the test compares every 25 cm.

Beyond the rail it eases with a smoothstep over 30 m to REF_06 profile C, `[58, 60.7, 70.1, 73.9]`: left walk 2.7 m, cobbles 9.4 m, right walk 3.8 m. At the same time the section shifts with the mapped OSM centreline relative to its value at the rail. So it follows the map through Moral (+2.15 m), Ugarte (+3.25 m) and Zela (+4.95 m), and the gate line stays fixed.

Curb and wall lines drift at most 9.2 cm per metre of travel, about 5°. That happens inside the blend, where the C widening and the map drift add up. A 20 m blend reached 10.5 cm per metre, so the default is 30 m.

## Exports and consumers

| Export | Contents | Expected consumers |
| --- | --- | --- |
| `sanFranciscoLayout(overrides?)` | Builds the whole layout from `defaultProfile` with any overrides. Pure, and the same input gives the same output. | ENV_33 route and builder contract, ENV_34–38, ART_18, ART_19, QA_20 |
| `defaultProfile`, `Profile`, `CrossProfile` | The single configurable profile. Every provisional value lives here. | ENV_33 tuning, tests |
| `mappedAxis(z)` | OSM centreline X at Z, from the frozen ways 532762161, 557992128, 1186024101 and 391465236. | Debug overlays |
| `.stations` | Ordered ids with X, Z, Spanish name, kind and signed distance from the gate (negative toward the plaza): `plaza-approach`, `passage`, `rail`, `blend-end`, `moral`, `ugarte`, `zela`, `fence`, `portal`. Every station is a vertex of `.route`, and its distance is read from it. | ENV_33 route, QA_20, captures |
| `.route` | One polyline with cumulative distance. It runs from the plaza approach along the cobble axis to the centre of Zela, then through the fence opening to the portal. Z decreases at every vertex, so walking back is the same list reversed. | ENV_33 route, ART_18, QA_20 |
| `.section(z)`, `.sections` | Edges, cobble axis, widths and cobble height at any Z. `.sections` has samples every 5 m plus every station. | ENV_33 paving and walls, ENV_35 furniture |
| `.height(x, z)` | Ground Y on the corridor, or `undefined` outside it. Covers cobbles, sidewalks with the 22 cm curb run, kerb ramps, rounded corners and cross-street stubs. | ENV_33 traversal, ART_18 residents |
| `.crossings` | Per cross street: name, Z, crossing zone, carriageway, four rounded corners with clearance, two end closures, and `traffic`. Moral's traffic is `{oneway, direction: −X}`; the others have none. | ENV_33 closures, ART_19 traffic, ENV_35 crossings |
| `.closures` | `moral-west`, `moral-east`, `ugarte-west`, `ugarte-east`, `zela-west`, `zela-east`. The Zela west closure sits past the park footway, so the park stays reachable. | ENV_33 barriers, QA_19 replacement |
| `.frontages` | Six blocks (`<leg>-<side>`) with the wall line every 5 m, a buildable footprint ring and a provisional roof height. | ENV_34 buildings, ENV_33 placeholder masses and camera blockers |
| `.planters` | Zones on the cobbles 0.45–1.65 m from each curb. They stop 4 m short of the rail and of each crossing. | ENV_35 planters and timber boxes |
| `.paths` | Clear strips with width samples: `left-walk`, `right-walk`, `centre` (between planter zones), `forecourt`, `park-link`. The forecourt leaves the centre path at the Zela station and follows the route to the portal. The park link starts on the forecourt at the fence opening, passes north of the memorial and ends at the park access. | ART_18 residents, QA_20 walking routes |
| `.church` | OSM footprint 402179849 and enclosure 328276997. Portal (69, −453.65) facing +Z, fence opening (69, −436), left bell tower at (59.2, −459.6) from the west annex. | ENV_36 church, ENV_33 silhouette |
| `.park` | Garden 97799651, access (37.8, −440), memorial (48.6, −446.6), footways 568365755 and 110817424. | ENV_37 park |
| `.cameras` | Five review cameras at 1.65 m eye height, 65° field of view: `gate-portal`, `moral-corner`, `ugarte-corner`, `forecourt-back`, `park-entry`. | Visual cards, QA_20 |
| `.sightline(from, to)` | 2D-sampled geometric check of a ray against provisional roofs where the ground is built up. | Visual cards, before in-game checks |
| `.legAt(z)`, `.distance(z)`, `.attribution` | Leg lookup; distance along `.route` from the gate at depth Z; the licence string. | Tooling |

## Provisional dimensions

None of these is a survey. All are in `defaultProfile` and covered by tests that vary them.

| Parameter | Value | Basis |
| --- | --- | --- |
| Blend length beyond the rail | 30 m | Keeps the curve smooth and ends 24 m before Moral |
| Curb rise and run | 9.5 cm over 22 cm | Same as the existing passage sidewalks |
| Kerb ramp length | 1.25 m | Same as the existing corner ramps |
| Grades per leg | 0 | Unknown. Adjustable per leg, continuous at the joins (tested at +1.2%, −0.8%, +2%) |
| Moral and Ugarte, wall to wall | 9 m: 1.5 m walks and a 6 m carriageway | Estimate from views 07–09 |
| Zela, wall to wall | 8.6 m: 1.6 m walks | The far wall is the church fence line at Z −436, 4.3 m from the mapped axis. A wider Zela throws a `RangeError`. |
| Corner curb radius | 2.5 m at Moral and Ugarte, 3 m at Zela | Rounded curbs in view 12 |
| Closure reach | 14 m beyond the San Francisco walls. Zela west 6 m past the park footway | Keeps cross-street stubs short |
| Planter zone | 0.45 m from the curb, 1.2 m wide, 4 m gaps | Views 10 and 12 |
| Building depth | 12 m | Placeholder massing only |
| Roofs, passage–Moral | Left 5.5 m, right 7 m | Low shop row, taller corner |
| Roofs, Moral–Ugarte | 8 m each side | Pale sillar block |
| Roofs, Ugarte–Zela | Left 7 m, right 10 m | Lower walls, modern corner |
| Tower top | 24 m | Unknown. Visible above the roofs in views 04–06 |
| Portal lintel | 4.5 m | Unknown |
| Fence opening | 4 m | Unknown |

## Results

Numbers come from [summary.json](summary.json). Rebuild them with `node tasks/evidence/ENV_32/plan.mjs`.

**Distances along the axis from the gate:**

| Leg | Layout | REF_06 |
| --- | --- | --- |
| Gate to Moral | 64.6 m | 64.6 m |
| Moral to Ugarte | 122.5 m | 122.5 m |
| Ugarte to Zela | 123.9 m | 123.9 m |
| Zela to the fence opening | 4.5 m | |
| Fence opening to the portal | 17.65 m | |
| Zela to the portal | 22.2 m | about 22 m |

**Narrowest clear strips:**
- **Existing left walk up to the rail:** 2.1 m. This is unchanged from the current game.
- **Left walk beyond the blend:** 2.7 m.
- **Right walk:** 3.8 m.
- **Centre between the planter zones:** 6.1 m.
- **Around the rounded corners:** the narrowest new strip is 1.51 m, at the left corners of Moral and Ugarte. The building corner is 1.51 m from the curb arc there. The right corners give 1.98 m, and Zela gives 1.57 and 1.79 m.

**Continuity:**
- Around each of the 12 rounded corners, on a 5 mm grid in both directions, the largest change between neighbours is 2.159–2.165 mm. That's the curb slope. The allowed bound is 2.54 mm, which is the curb plus the kerb ramp. `cornerContinuity` in [summary.json](summary.json) has the figure for each corner.
- On a 5 cm grid from the rail to Zela, the largest height change between neighbouring points is 2.16 cm. That equals the curb slope, so the ground has no steps.
- The passage join and every crossing sit at cobble level.
- Both directions of travel give identical heights.

**Sightlines.** These are geometric checks against provisional roof heights only. They ignore trees, eaves, balconies, furniture and the church's own massing.

| From | To | Result |
| --- | --- | --- |
| Gate camera (61, 1.65, −120.75) | Portal | Clear |
| Gate camera | Tower top at 24 m | Clear by **0.11 m**, over the left roofs of block 2 around Z −219 |
| Same, with those roofs raised to 11 m | Tower top | Hidden. A test checks this. |
| Forecourt | Gate | Clear: the street length is visible |
| Moral corner | Ugarte | Clear |
| Ugarte corner | Portal | Clear |
| Park entry | Park centre | Clear, 1.6 m margin at the park edge |

The tower result is the main design risk. ENV_33 and ENV_34 should keep the left roofs between Moral and Ugarte at or below about 8 m. Otherwise the gate view must move right, or the tower must be taller. This needs checking in game with real masses.

**Width change.** Moving the target left wall out by 0.5 m:
- shifts the left wall, the left frontages and the left corner building points by exactly −0.5 m beyond the blend;
- eases that change in inside the blend, and moves nothing at the rail;
- widens the left walk to 3.2 m and raises the left corner clearances;
- leaves the curbs, planters, the right side and the east closures where they were.

## Tests

- **Layout tests:** [`tests/sanFranciscoLayout.test.mjs`](../../../tests/sanFranciscoLayout.test.mjs) passes 13/13 ([layout-test.txt](layout-test.txt)). It covers:
  - station order and the mapped legs;
  - the untouched approach and how the section follows the map;
  - ground continuity in both directions, flat and graded;
  - rounded corners and closures;
  - one-way Moral;
  - frontages, planters and clear widths;
  - church and park anchors;
  - sightlines, including the taller-roof case;
  - the width change;
  - purity;
  - one continuous route: station distances, the forecourt joining the centre path, the park link joining the forecourt, and Zela rejected past the fence;
  - all 12 corners scanned at 5 mm, plus the pair reported in review, plus the arc-to-curb join along each arc.
- **Mutation checks:** each change below was made temporarily and the file restored afterwards.

  | Change | Tests failed |
  | --- | --- |
  | Remove the corner arcs | 1 |
  | Reverse Moral's direction | 1 |
  | Start the blend 3 m early | 3 |
  | Restore the f2ed5bb corner arc, centred on the curb at the cross wall | 1 (moral-left-far jumps 6.75 mm) |

  An earlier mutation that removed only the arc's road test was equivalent to the original, because the arc distance clamps to road anyway.
- **Full suite:** `npm test` passes 329/329 ([npm-test.txt](npm-test.txt)). The `# failed 1 WebGL 2` line in it is a scenario label from the renderer fallback test, not a failure.

## Review corrections

The review of f2ed5bb found two problems. Both are fixed in the follow-up commit on this branch.

1. **The forecourt doubled back.** Zela was 10 m wide, so its far wall sat at Z −436.7, past the fence at −436. The forecourt path started at −436.7, went back to the fence and then on to the portal. The station distances also used a separate straight-line rule, and the park link started at a point that wasn't on the forecourt.
   - Zela is now 8.6 m wide, so its far wall is the fence line, and a wider Zela is rejected.
   - A single `.route` polyline now gives every station distance and `.distance(z)`.
   - The forecourt follows that route from the Zela station to the portal.
   - The park link starts at the fence opening on the forecourt.
2. **The ground jumped at the corners.** Each arc took its curb X from the section at the cross wall. A point a metre or so along the street has drifted with the mapped axis, so a strip up to about 2 cm wide sat between the two curb lines. The ground jumped there: 7.02 mm at the reported point (Z −425.3, X 74.9532). Seven of the 12 corners had jumps of 2.9–7.0 mm.
   - Each arc now stays tangent to the curb line at the point's own Z.
   - All 12 corners are continuous, and the regression test scans every one of them.

## ENV_33 inventory

These are places in the current code that assume the street ends at the rail. ENV_33 must change them. Its reserved files are marked ✓ and the rest are flagged for the coordinator.

| Area | Where | Now | Change needed |
| --- | --- | --- | --- |
| East rail | `src/barriers.ts:11` ✓ | `{axis:'z', at:-127, lo:58, hi:73.3}` and its collision block in `traversal.ts` | Remove. Add the six `layout.closures` instead. Keep the west rail and Santa Catalina. |
| Street walls | `src/traversal.ts:135`, `:140` ✓ | Shop row and east buildings end at Z −130 | Replace beyond the rail with `layout.frontages` footprints. Close the cross-street stubs. |
| Ground height | `src/traversal.ts` `height()` and `passageFloor()` ✓ | Everything outside the plaza falls back to `streetLevel` −0.01 | Use `layout.height(x, z)` beyond Z −127. |
| East sidewalk at the passage mouth | `src/passageLayout.ts` `sidewalkHeight` ✓ | Ramps to street level at `lane.rear` −116.5 and never rises again | Rise from Z −127. The layout already starts at street level there. |
| Location names | `src/passageLayout.ts:21` `passageName` ✓ | Every Z below −116.5 reads 'Pasaje de la Catedral' | Use the San Francisco, Moral, Ugarte, Zela, Templo de San Francisco and park names from the stations and crossings. |
| Ground plane | `src/plaza.ts:61` ✓ | One 300 × 300 m road plane at the origin, ending at Z −150 | Extend or add paving to Z ≈ −500. Without it the route shows a void. |
| Paving and facades | `src/streets.ts:14`, `:417–441` ✓ | Corner and front builders stop at the passage | Extend past the rail. Placeholder masses come from `frontages`. |
| QA_19 loop | `tools/cathedralLoop.mjs:33–37`, `tests/cathedralLoop.test.mjs:44` ✓ | `RAIL_Z −127`, `RAIL_STOP`, east `rails()` checks and a −124 → −130 push | Replace the east rail checks with continuation through `rail` and `blend-end`, plus `moral-*` closure pushes. Keep the west containment. |
| Traversal and street tests | `tests/traversal.test.mjs:275` ✓, `tests/streets.test.mjs:123` ⚠ | Street band `z >= -127`, wall hit at Z −130.4 | `tests/streets.test.mjs` is **not reserved** by ENV_33. |
| Rain | `src/rain.ts:30`, `:89` ⚠ | `passageClearance` returns −1 below Z −127; drops spawn only in Z −127…−67 | Extend coverage and eaves along the route. **Not reserved**: `src/rain.ts`, `tests/rain.test.mjs`. |
| Distance fog | `src/lighting.ts:16–24` ⚠ | Fog far 228 m at sunset, 290–408 m otherwise | The portal is 333 m from the gate, so the church is fogged out from the approach at sunset and dusk. Needs a per-region or extended fog. **Not reserved**. |
| Shadows | `src/lighting.ts:59–63` ⚠ | CSM `maxFar 185`, 1536 px maps | Fine near the player. Distant facades along the 330 m street get no cascade. Review with the visible-church check. **Not reserved**. |
| Camera | `src/plaza.ts:30` ✓, `src/follow.ts` ⚠ | Far plane 42 km is fine. The follow camera collides with `blocks`. | Frontage blocks must reach the follow camera, as they do now. Check that the 5.5 m boom doesn't clip the narrow 2.7 m left walk against the walls. `src/follow.ts` is **not reserved**. |
| Distant scenery | `src/skyline.ts` ⚠ | Panorama ridge around the plaza | Check from the forecourt looking back and toward the park. It may need no change. **Not reserved**. |
| Night lighting pools | `src/fixtureLight.ts` `passagePools` ⚠ | Lantern pools stop at the passage | The route has no light at night. Likely ENV_38. **Not reserved**. |
| Residents | `src/pedestrians.ts`, `src/crowdSimulation` | Paths end at the passage | ART_18 owns this. Use `layout.paths`. |

**For the coordinator:**
- **Missing ENV_33 reservations:** `tests/streets.test.mjs`, `src/rain.ts`, `tests/rain.test.mjs`, `src/lighting.ts` (fog and shadow range), `src/follow.ts` (if the boom needs a narrow-walk rule).
- **Night lighting:** decide whether `src/fixtureLight.ts` belongs to ENV_33 or ENV_38.

## Limits

- **Map, not survey:** every width, radius, grade and height above is an estimate. The map axis is OSM data, not a survey.
- **Rounded corners:** each corner gives a single radius to the curb only. Building corners stay square.
- **Kerb ramps:** they span the full sidewalk width with a flare back to the wall. Real curb cuts may be narrower.
- **Unknown grades:** grades default to flat, because REF_06 found no surveyed slopes.
- **Sightlines:** these are 2D sampled rays against flat roof heights per block, with no eaves, trees or balconies. They don't replace the in-game view checks ENV_33 and QA_20 must make.
- **Not checked yet:** no browser, renderer or device was involved, and no gameplay was checked.
