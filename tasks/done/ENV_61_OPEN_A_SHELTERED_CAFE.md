# ENV_61 — Open a sheltered café

Milestone: A3
Depends on: ENV_60
Priority: optional
Owner: iris-4
Writes: src/interiors/cafe.ts, src/interiors/doors.ts, src/interiors/shelter.ts, src/plaza.ts, src/passage.ts, src/traversal.ts, src/lighting.ts, src/rain.ts, src/rainVisibility.ts, src/ambience.ts, src/streets.ts, tests/env_61.test.mjs, tasks/evidence/ENV_61
Blocked by: none

## Outcome

Fit the pilot café behind its existing frontage. Connect service, lighting, acoustics and roof coverage to its doorway.

[City Immersion](../CITY_IMMERSION.md) · Interactive Architecture · Suggested for Codex. Use REF_10 café sheet and ART_24 service route as the starting point.

The waiter of ART_24 is no longer a dependency. Leave a clear service route and a named service point for that card.

From ENV_60: light the player inside at night, let light fall from the open door onto dry paving, give the door a sound, and check that the chairs can be pulled out. Keep `?interiors` until Rodrigo has seen the room.

## Acceptance

- [x] Walk from bright street to seating and back at night in rain. Check exposure, cutaway leaks, reflections, rain audio and dry covered floors.
- [x] Inspect stool clearance, camera, door transitions and room visibility from the street. Compare geometry and frame cost inside and outside.
- [x] Run focused checks and npm test. Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

22 December 2026, commit e6d0c81. [Report](../evidence/ENV_61/README.md). `?play&interiors` opens a furnished café with warm light, a dry floor, muffled rain and a door sound. The ordinary map is unchanged.

Checked again on top of ART_30 and CORE_31: residents with the new clothing take the room's light on both renderers. npm test: 1,040 passed, 1 failed, 7 skipped. The failure was the bicycle CPU comparison of CORE_32. It failed again when that file was run alone (9.45 ms riding, 5.23 walking), so load does not explain it. CORE_32 looks for the cause. This card does not change riding in the ordinary map.

Accepted with limits. Rodrigo saw the room and heard the door on 22 December 2026 and approved both. Frame times and a physical phone are pending, so the switch stays for now. The room is invented. Residents cannot enter until ART_24. A picture looking steeply down inside showed 8 million triangles instead of about 2. ENV_62 traced that to the sun redrawing its shadow maps whenever the camera moves, at any height, and not to the camera's height as first noted here.
