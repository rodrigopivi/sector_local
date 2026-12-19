# Mercaderes kickoff review • 19 December 2026

Reviewed the [plan](../../MERCADERES.md) at 9db47de with ART_20 active. No game changes. These are baseline observations for ENV_53 and ENV_54.

## Source and junctions

Compared the nine nodes of way 110815337, their connected highway IDs, names, types, segment directions, one-way flags, neighbour coordinates and 76 building rings against the retained [OpenStreetMap extract](https://api.openstreetmap.org/api/0.6/map?bbox=-71.5371,-16.4030,-71.5280,-16.3970). © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright).

At station 198.71 the adjacent Z rises from −64.2 to −14.5. Corrected the plan to south. Added the layer tag for way 435870176 and widths for 1171478798 and 1171478799. The two cycle segments meet at one crossing. These tags give no surveyed depth or riding permission.

Run `python3 tasks/evidence/REF_08/check.py`. Four isolated negative checks changed the corridor side, road direction, cycle width and layer tag individually. All four failed as expected.

## Physical boundary

Load groundSampler from src/traversal.ts with the default plaza dimensions in Vite SSR. Sample the returned function with {x,z}. These metres describe the closed baseline, including the unreachable east side.

| Z | X 73.99 | X 74 | X 74.01 |
|---:|---:|---:|---:|
| −71 | 0.085 | 0.085 | −0.010 |
| −70.32 | 0.085 | 0.085 | −0.010 |
| −70.21 | 0.0375 | 0.0375 | −0.010 |
| −70.10 | −0.010 | −0.010 | −0.010 |
| −65.10 | −0.010 | −0.010 | −0.010 |
| −57 | −0.010 | −0.010 | −0.010 |

The north sidewalk ends at the rail. Removing just the barrier would expose a 95 mm step. The collision radius is 0.32 m. The north and south X 74 rails occupy separate Z intervals. The bounding box of cobbles() ends at X 150. That is station 88.6, inside block one. Check visual and physical continuity there independently of X 74.

## Baseline

31/31 passed with localhost enabled, including keyboard and touch traversal. Reproduce with `node --test tests/barriers.test.mjs tests/streetJoins.test.mjs tests/streets.test.mjs tests/traversal.test.mjs tests/rain.test.mjs`. This covers the existing world only. The combined route, visual fit, frame cost and device checks remain future acceptance work.

After ART_20 merged, repeated the height probes at 1ac4a71 and checked the 13 parked bicycle footprints in src/vehicles/parking.ts. No overlap with the northeast opening. The same command with tests/bicycleModel.test.mjs and tests/bicycle.test.mjs added passed 55/55. Live riding controls remain a separate integration check.
