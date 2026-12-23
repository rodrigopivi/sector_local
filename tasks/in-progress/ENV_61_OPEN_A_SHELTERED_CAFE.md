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

- [ ] Walk from bright street to seating and back at night in rain. Check exposure, cutaway leaks, reflections, rain audio and dry covered floors.
- [ ] Inspect stool clearance, camera, door transitions and room visibility from the street. Compare geometry and frame cost inside and outside.
- [ ] Run focused checks and npm test. Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/ENV_61/README.md`.
