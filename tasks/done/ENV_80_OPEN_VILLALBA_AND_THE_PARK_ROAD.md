# ENV_80 — Open Villalba and the road around the park

Milestone: A3
Depends on: ENV_77, ENV_78, ENV_79
Priority: optional
Owner: iris
Writes: src/villalba, src/chili, src/grau, src/places.ts, src/blocks.ts, src/barriers.ts, src/streets.ts, src/rain.ts, src/plaza.ts, src/traversal.ts, src/footPlant.ts, src/walk.ts, src/rideControl.ts, src/pedestrians.ts, src/residents, src/mercaderes, src/debug, src/fixtureLight.ts, README.md, tests/env_80.test.mjs, tests/env_77.test.mjs, tests/env_78.test.mjs, tests/env_79.test.mjs, tests/art_22.test.mjs, tests/art_30.test.mjs, tests/barriers.test.mjs, tests/cathedralLoop.test.mjs, tests/debug.test.mjs, tests/traversal.test.mjs, tests/rain.test.mjs, tasks/evidence/ENV_80
Blocked by: none

## Outcome

Rodrigo marked the road south of Parque Héroes Navales that joins La Marina with Puente Grau, and asked for Calle Villalba on the map. The corner of Villalba and Puente Grau becomes the wide open junction it is, the park road can be walked and ridden between La Marina and the junction, and Villalba opens south beside its row of stone arches.

## Acceptance

- [x] Walk and ride La Marina, the park road and the junction both ways without a step or a stop, and Villalba to its rail.
- [x] Street lines come from the open map data. Rodrigo's screenshots are looked at, never copied into the repository. Heights are marked as estimates and slopes listed.
- [x] The junction, the double row of arches, the white corner house and the curved park wall are recognisable against the screenshots.
- [x] `?villalba=off` gives the previous map, with the same hash.
- [x] Report memory, triangles and draws, and say what was not measured.

## Evidence and handoff

23 December 2026. [Report](../evidence/ENV_80/README.md). Park road, open corner and Calle Villalba to a rail before Zela, in the ordinary game. `?villalba=off` has the hash of the previous map. Steepest slope 8.6 %, estimated. Not measured: frame time, phones. The park road has no lamps.
