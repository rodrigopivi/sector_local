# Calle San Francisco • three blocks to the church and park

[Roadmap](ROADMAP.md) · [Existing Cathedral loop](evidence/REF_05/README.md) · [Plaza coordinates](evidence/REF_01/README.md)

## What the player should experience

Leave Plaza de Armas beside Flores. The open iron gate on the left still leads through Pasaje de la Catedral to Santa Catalina. Continuing straight now leads to the church. Keep the bell visible above the low roofs where the photos show it. Cross Zela, approach the church steps, then turn left into the shaded park. Walk back by either sidewalk, or turn into the passage. No loading screen, teleport or quest prerequisite.

| Outbound leg | What distinguishes it | Check on the way back |
|---|---|---|
| Existing plaza approach → passage | Cathedral arch, shop openings, broad pedestrian edges, iron leaves and lantern | Gate remains visible from the north. Keep the rear Cathedral door closed. |
| 1 • Passage → Moral | Low shop row, taller cream corner, pointed windows opposite, first red planters | Cathedral towers and passage turn remain legible. |
| 2 • Moral → Ugarte | Pale sillar, dark bases, tall timber doors, flags and ornate grilles, worn yellow curbs | One-way traffic crosses at Moral. Both sidewalk routes continue. |
| 3 • Ugarte → Zela | Modern gridded corner, balconies, lower walls, rooftop terrace, trees framing the church | Preserve the change of building scale at Ugarte. |
| Across Zela | Left bell tower, warm brick portal, steps and railings, park on the viewer’s left | Show the length of the street from the forecourt. |

These are working divisions for the game. Verify street names on each side of the intersections, bearings, slopes, park extent and block lengths in REF_06. The passage is a mid-block connection. Do not add three equal blocks beyond Moral or count the existing plaza approach twice.

## Reference ledger

The 18 user-supplied December 17 screenshots are indexed by attachment order and local PM filename time. Use these observations for review. Keep map overlays, business marks, temporary equipment and historical traffic out of runtime assets. No screenshot is a surveyed dimension.

| IDs | Times | What to compare |
|---|---|---|
| 01 | 8.47.39 | Map overview, route order and cross streets. Check distances independently. |
| 02–03 | 8.46.13, 8.46.04 | Park edge, monument, ironwork, steps, ramp and church from Zela. The door state varies. Model a closed exterior. |
| 04–06 | 8.45.51, 8.45.26, 8.45.19 | Last block, tower silhouette, barred windows, planters and low roof terrace. |
| 07–09 | 8.45.12, 8.45.03, 8.44.39 | Contrasting corners, transverse traffic, worn crossing, staggered timber boxes and open walking space. |
| 10–11 | 8.44.17, 8.43.30 | Compare the planter row with the older car view. Use 10 for the pedestrian layout. |
| 12 | 8.42.35 | Reverse view toward Cathedral towers, rounded curbs, crossing and planter gaps. |
| 13–16 | 8.39.42, 8.40.12, 8.40.24, 8.39.32 | Open passage gate and lantern, shop profiles, distant church, corner height and older street proportions. |
| 17–18 | 8.38.48, 8.37.10 | Plaza approach in both directions, passage-side shops, umbrellas, curb and paving scale. |

**Traffic rule.** Keep the full length of San Francisco free of parked and moving cars. Model red slatted planters with shrubs and small trees on the cobbles. Preserve crossing streets, with one-way movement across Moral only after confirming the direction. Vehicles seen on Zela or Ugarte inform street geometry. Additional traffic routes and drivable vehicles are outside this delivery.

## Delivery and ownership

1. [REF_06](done/REF_06_MAP_SAN_FRANCISCO.md) establishes evidence. [ENV_32](done/ENV_32_DEFINE_SAN_FRANCISCO_LAYOUT.md) publishes the layout and camera anchors. [ENV_33](done/ENV_33_OPEN_SAN_FRANCISCO.md) delivers a continuous playable route with simple building masses, church silhouette and park area before detailed work. [ENV_39](done/ENV_39_SHARE_PLAZA_COMPONENTS.md) shares the plaza façades and trees. See the [builder handoff and matched views](evidence/ENV_39/README.md#builder-handoff).
2. [ENV_34](done/ENV_34_BUILD_SAN_FRANCISCO_FRONTAGES.md) (buildings), [ENV_35](done/ENV_35_DRESS_SAN_FRANCISCO.md) (street furniture), [ENV_36](done/ENV_36_MODEL_SAN_FRANCISCO_CHURCH.md) (church) and [ENV_37](done/ENV_37_BUILD_SAN_FRANCISCO_PARK.md) (park) share the ENV_39 components. The park also depends on [ENV_40](done/ENV_40_GRADED_APPROACHES.md). Each supplies a local builder and tests. Use a temporary preview under the card’s ignored QA folder. Never edit another builder or the shared scene to preview it.
3. [ENV_38](done/ENV_38_INTEGRATE_SAN_FRANCISCO.md) owns the combined scene, removing placeholders, reconciling collision and lighting the route. [ART_18](done/ART_18_ROUTE_SAN_FRANCISCO_RESIDENTS.md) adds pedestrians. [ART_19](done/ART_19_ADD_MORAL_CROSS_TRAFFIC.md) adds the Moral crossing using those paths. [QA_20](done/QA_20_VERIFY_SAN_FRANCISCO.md) verifies the production round trip and feeds [QA_05](todo/QA_05_ACCEPT_PHASE_A.md). [CORE_10](in-progress/CORE_10_REDUCE_FIRST_VIEW_STALLS.md) addresses the first-view delays found in QA_20. Prioritize this expansion ahead of story, sound and cinematics.

[ENV_40 elevations](evidence/ENV_40/README.md#integration) set the playable grade and shared terrace paving. Use districtFloor for park paths and preserve both gaps in the side rail. [ENV_38 integration](evidence/ENV_38/README.md) connects the builders in the playable scene. Use districtPaths and districtNavigation() from src/sanFrancisco/route.ts for the resident handoff. Use walkingSurface for the raised church apron and park. Keep both side rail gaps clear. [ART_18 crossings](evidence/ART_18/README.md#art_19-crossing-interface) publish Moral occupancy, curb approaches and a pedestrian hold for ART_19.

Use metres in the plaza coordinate system. ENV_32 owns named station positions, left and right edges facing the church, slope, ground heights, buildable footprints, pedestrian paths, crossing zones and boundary IDs. [ENV_33](evidence/ENV_33/README.md#builder-contract) defines the builder inputs and outputs for render groups, solid footprints, camera blockers and optional seat or light anchors. Freeze these interfaces before parallel claims. Keep geometry and collision on the same coordinates. Only the coordinator assigns shared path changes.

For every visual card, record the reference IDs, camera position and target, field of view, viewport, seed, renderer and light state. Pair captures and critique mismatches at player height. Check slow lateral movement for flashing and verify ground contact. Report bytes, draws, frame times and device limits. Use the existing 30 MB initial transfer ceiling, 60 fps laptop and 30 fps phone targets. Distinguish headless and physical results.
