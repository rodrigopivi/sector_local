# REF_06 · From the Cathedral passage to San Francisco

[18 supplied views](../../SAN_FRANCISCO.md#reference-ledger) · [Four park photographs and licences](../../../references/san-francisco/README.md) · [Coordinates and source versions](layout.json)

![Route at two drawing units per metre](plan.svg)

## Reading the map

[Map extract](https://api.openstreetmap.org/api/0.6/map?bbox=-71.5375,-16.3984,-71.5344,-16.3945) retrieved 17 December 2026. Coordinates and plan © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright). For each listed way follow its nodes in order. Relative to the REF_01 fountain at (−16.398827, −71.536964), E = 106830 Δlongitude and N = 110660 Δlatitude in degrees. With c = cos 20° and s = sin 20°, X = Ec − Ns and Z = −Es − Nc. Round once to 0.1 m. Rounding precision conveys no survey accuracy.

| Leg facing −Z | Straight distance | Evidence and limits |
|---|---:|---|
| Passage to Moral | 64.6 m | REF_05 junction 127637373 matches. Follow 532762161 and 557992128. The game gate at (58, −120.75) is at the wall, while the mapped junction sits in the road. Preserve the gate. |
| Moral to Ugarte | 122.5 m | 1186024101 to 23798530. Both arms at this crossing are Calle Ugarte. Do not extend the offset farther west into this block. Corner radii and changes in grade remain unknown. |
| Ugarte to Zela | 123.9 m | 391465236 to 110829876, Calle Francisco de Zela on both sides. The axis drifts 1.7 m right. No lane count or legal access inferred from road classification. |
| Zela to portal | ≈22 m | Midpoint of the first edge of building 402179849. The worship pin is inside. Fence opening estimated from 328276997 and views 02–03. Step depths, ramp and gate positions need field checks. |

[Both arms of Moral](https://www.openstreetmap.org/way/23994451) share one ordered way with oneway=yes. X falls through 71.4 → 66 → 60.5, right to left facing the church. Use this single transverse movement, no turns. Keep San Francisco pedestrian throughout, including where older views show cars.

The mapped garden 97799651 is roughly 27 × 42 m left of the church. Footways 568365755 and 110817424 bound the walks. Keep the memorial at (48.6, −446.6) in the apron east of the garden. The low basin seen in square.jpg belongs separately in the paved court. The orange link marks desired connectivity. Verify the actual stair and accessible paths before detailing. No surveyed grades, path widths or precise basin position are available.

## Width decision

![Three profiles at three viewpoints](profiles.svg)

Compare the same unobstructed cross section in each column. The 355 × 158 panels use approximate vanishing points from the curb lines (225,60), (195,55) and (158,73) in panel pixels. The assumed eye, lens and station are illustrative. No calibrated camera or source depth is available.

- **13** shows the open gate and shop side on the left with a broad right walk. A leaves the least space at the left turn. B and C add 60 cm without moving the gate line.
- **16** puts the gate farther away with the near right grille prominent. B narrows the cobbles to 8.8 m. C retains 9.4 m for timber boxes and a clear axial view while keeping the right walk at 3.8 m.
- **18** looks up the street from the Cathedral pier. Differences converge rapidly in the distance. Keep the existing approach and check tower visibility with actual masses in ENV_33. The diagrams omit setbacks, furniture and occlusion.

Use **C** as a tunable target beyond the rail. Begin at the existing A section from passageLayout (curb midpoint X 64.8). Blend smoothly north of Z −127 to C, then follow the mapped centre through Moral, Ugarte and Zela. Section coordinates describe the gate frame, not constant world X. Preserve Santa Catalina, the gate, existing grades and both curb joins. Reserve clear walking strips after placing furniture. Treat new grades as provisional and derive collisions from the same layout.

## Reproduction

Run `python3 tasks/evidence/REF_06/plan.py` from the root to check continuity, direction, portal, memorial and widths and rebuild the SVGs. Inspect the plates in a browser. The [completed card](../../done/REF_06_MAP_SAN_FRANCISCO.md) records the tested revision. Reference files only, zero runtime bytes or new draws. No gameplay or device measurements.
