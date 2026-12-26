# Mercaderes • east from the plaza

[14 local photographs with credits](../references/mercaderes/README.md) · [Station data and building outlines](evidence/REF_08/route.json) · [Check the study](evidence/REF_08/check.py)

![Route from San Francisco to Colón](evidence/REF_08/plan.svg)

## Scope and control points

Build the four pedestrian blocks as one reversible walk. Start beside San Francisco, look back through the existing arch toward the Cathedral and finish at the near edge of Colón / Pizarro. Keep a convincing view into Octavio Muñoz Najar. Defer playable side districts, shop interiors and moving traffic. Preserve access to the plaza, both Cathedral approaches and the existing bicycle network.

[OpenStreetMap way 110815337](https://www.openstreetmap.org/way/110815337) · [Source extract](https://api.openstreetmap.org/api/0.6/map?bbox=-71.5371,-16.4030,-71.5280,-16.3970) · © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright), retrieved 19 December 2026. Map derivatives here share that licence. The mapped way is pedestrian, lit and paved in stone, with motorcars excluded. The [Colliers Arequipa report](https://www.colliers.com/-/media/Files/LATAM/Peru/AQP18.ashx#page=9) also describes four blocks.

| Station m | X, Z m | North / south or feature | Design consequence |
|---:|---|---|---|
| 0 | 61.4, −65.2 | San Francisco | Existing junction, inside the rail |
| 12.6 | 74, −65.1 | Current rail, interpolated | Transfer floor ownership here |
| 123.7 | 185.1, −64.5 | Jerusalén / San Juan de Dios | One-way toward −Z |
| 125.4 | 186.8, −64.5 | Cycle crossing | 1.5 m mapped width, centre 1.7 m east of the road axis |
| 177.2, 198.7 | 238.6, −64.6 and 260.1, −64.2 | Two south corridors | First tagged layer −1. Verify entrances and access |
| 247.0 | 308.4, −63.3 | Rivero / Nicolás de Piérola | One-way toward −Z, iron balcony reference |
| 370.6 | 432.0, −63.1 | Peral / Perú | One-way toward +Z |
| 419.7 | 481.1, −62.9 | South corridor | Keep visibility without a walkable void |
| 492.9 | 554.3, −62.3 | Colón / Pizarro | Mapped endpoint, outgoing east branch |

Use REF_07 coordinates. E = (longitude + 71.536964) × 106830, N = (latitude + 16.398827) × 110660. X = E cos20° − N sin20°, Z = −E sin20° − N cos20°. Round each point to 0.1 m before accumulating segment lengths. The JSON preserves all nine nodes, adjacent way directions and 76 closed building ways with a vertex inside X 50–566, Z −84 to −44. These polygons omit some buildings and include rear wings. Treat their edges as guides. One-way directions describe mapped roads only.

## Geometry contract for ENV_53

Use metres along the complete mapped polyline, increasing toward Colón. Positive Z is the south side. Keep the nine source nodes immutable. Compute the rail and closure stations separately. The opening is offset from the centreline, so track the two edges independently. Express road, cycle and corridor branches relative to the crossing, regardless of the order of the source nodes. All three corridors extend toward +Z. Treat layer −1 as relative ordering only. Leave the pavement continuous and access closed until entrance evidence exists.

Use one junction envelope at Jerusalén containing both the road and the cycle stripe. Do not create a 1.7 m building lot between them. Both cycle segments carry a 1.5 m width tag. Keep that band free of furniture and closures through the junction. Do not infer permitted riding on Mercaderes from a crossing.

Define two playable end limits from the **near edge** of the relevant junction envelope, first Jerusalén and finally Colón. Keep the road centre stations for survey and sightlines. Derive the last reachable player centre from the physical closure face and the live collision radius. Include the closure depth once. Test jumps, diagonal approaches and camera sweeps around both ends. Keep the existing plaza playable behind station 0.

## First build and ownership

1. **ENV_53 • layout only.** Codex can start while ART_20 is active. Export a typed station sampler, local tangent, north/south wall and paving offsets, height, clear strips, junction envelopes, lots, closures and review poses. Keep the study JSON out of the bundle. Use one adjustable profile per block. Test round trips, both travel directions, all branch joins and width edits. No shared runtime edits.
2. **ENV_54 • prove one block.** After ART_20 merges, check the latest main and live claims, then agree who owns traversal and cycle crossings. In src/barriers.ts target only the X 74 rail from Z −72 to −56.2, including its barrier limit and feet. Preserve the southern X 74 exit. Check src/streets.ts for the 45 m corner return beginning at (71.6, −72), the Flores arcade depth and src/traversal.ts solids. Reuse or trim overlaps. Match the rail span and raised return before tapering. Join visible paving, collision, rain, lighting, camera and names in the same change. Close provisionally before Jerusalén. Require the westward arch composition and a seamless round trip before extending.
3. **ENV_55 • remaining walk.** Extend to the terminal crossing, remove the temporary closure, give each cross street visible returns and credible limits. Retain the separate cycle line as a spatial constraint. Coordinate routing with the bicycle owner before enabling any new riding or parking. Use shared heights for collision, feet, camera, shadows and wetness. Audit finite plaza ground, camera far plane, fog, rain coverage, minimap or debug bounds, NPC and tour logic for X beyond 550.
4. **ENV_56 • architecture.** Use existing coursed stone, arcade trim, recessed doors, glazing, ironwork and fixture materials. Work in block batches with near detail and smaller silhouettes at distance. Match the first block to the axis and arch views. Use stucco and timber as design studies until their positions are verified. Model the bank's gridded screen, carved reveal and local steps from bank and portal once located. Use pierola for the corner wrap. Vary bay depth, parapets, shutters and shop lighting. Check doors against a standing character, with 1.1 m single and 1.8 m double clear openings as starting targets. Keep unverified motifs movable.
5. **ENV_57 • street life.** Use the existing trees, fixtures, resident rigs and seating transition. Place small groups, queues, planter clusters, grilles and lamps against the photos. Preserve negative space in the centre and keep returns, storefronts and the cycle crossing clear. Test seated and walking feet on sloped surfaces. Keep Spanish signs legible and original.
6. **QA_22 • combined acceptance.** Revisit every junction in both directions and all three potential corridor locations. Check keyboard, touch, camera sweeps, riding boundaries, wet/dry transitions and the San Francisco, passage and Santa Catalina loops. Compare against the same baseline before accepting.

## Integration checks before opening the rail

[REF_09 baseline and probes](evidence/REF_09/README.md) · Check these against the combined branch before editing.

- **X 74 seam.** The rail spans 15.8 m. Its midpoint is Z −64.1, about 1 m south of the mapped axis. Keep the existing floor through X 74. Sample the complete profile from the plaza side, including the 1.9 m raised north return and its 22 cm curb slope. Blend the 9.5 cm rise out longitudinally over a configurable run, initially 3 m. Continue the rounded sidewalk mesh from passageDining and the profile from passageLayout together. No second surface over the plaza. Preserve the existing narrow return, then reach the new clear widths before placing furniture.
- **Ground extent.** The plaza cobbles stop at X 150, about 35 m short of Jerusalén. Resolve overlap from X 74 to 150 in terraces.ts and provide continuous visible ground through the active closure and its backdrop. Check grazing views for holes, coplanar flicker and stretched stone UVs at both joins. Match per-block collision and visible lots, including the Flores return.
- **Movement and weather.** In traversal.ts cover districtFloor, groundSampler, player support, stairClearance, exit solids and the follow camera. The existing Z below −127 shortcut misses this eastward route. Use an explicit Mercaderes footprint with an undefined result outside it. In rain.ts cover passageClearance, drop distribution, contact heights, wet material registration and shader exposure. Keep the nave dry. Verify independent fixtures, names, visibility and bounds at the first block before extending.
- **Regression gates.** In tests/barriers.test.mjs replace the fixed count with an inventory of expected closures, preserving the southern X 74 rail and every unrelated limit. Check both barrierLimit and collisionLayout. Sweep X 74 and 150 in both directions at the centre, curb, and both walk strips. Compare the actual visible surface and foot height within 1 cm on continuous paving. Require no discontinuity at X 74 and no escape through a corner. Test the inherited curb separately from the longitudinal slope.

## Width, slope and visual decisions

The 8 m map tag has no confirmed wall datum. Beyond the existing corner transition, begin with an 8 m flush pedestrian field, two 2.2 m unobstructed side strips and a 3.6 m centre. Put furniture in extra recesses where needed. A screening pass through building edges at 1 m intervals, excluding 12 m at each end, found gaps as small as 7.2 m in block three. Inspect those lots individually and adjust provisional walls before shrinking the walk. Keep cross-street road space separate. Use the latest ENV_52 clearances as the comparison at returns.

Preserve existing height and slope at the seam. Until elevations are measured, allow adjustable station heights and test a nonzero synthetic grade. Keep stone courses, door heads and thresholds level by stepping plinths. Put stairs inside setbacks and preserve a continuous accessible line. Avoid a full-width step. Use the dawn images for shadow and silhouette only. Night needs distinct shop pools and dark upper floors. Do not duplicate the plaza arch or copy the San Francisco planter cadence.

**Missing evidence.** Before locking distant façades collect paired east/west views at each intersection, especially Peral and Colón, both sides of block four, and close views of drains, ramps and thresholds with a scale cue. Confirm bank and clock stations, current vehicle restrictions, tree species, actual widths and grade. Capture from public paths, record heading, date, rights and approximate position. Treat older traffic or scaffolding as transient. Leave uncertain sides provisional.

## Review contract

Capture at stations 15, 65, 115, 135, 235, 259, 359, 383 and 480 m, facing both ways at 1.6 m eye height. Use only reachable poses at each milestone. If a pose intersects a closure, step back along the route and record the revised station. Retain identical poses for subsequent comparisons. Include a reverse walk back through the rail position. Match lens, viewport, lighting and renderer before/after. Check clear day, dusk and wet night on WebGPU and WebGL 2. Save critique, screenshots, cold/warm frame traces, p50/p95/worst frame, draw calls, triangles, download bytes and memory by block. Run three cold and three warm passes per renderer on the same device. Flag any frame over 100 ms during first entry, reversal or rain toggle for investigation. Treat this as a proposed review threshold. Record the cause and rerun before acceptance. Check for sudden material changes. Prewarm reused materials and spread expensive creation across frames if needed. Separate headless and device findings. Require the [checks for one card](../AGENTS.md#tests), a production build and board checks for runtime changes.

Run `python3 tasks/evidence/REF_08/check.py` to verify this offline package. Future cards reserve exact integration paths at claim time against the live board.
