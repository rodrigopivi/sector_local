# ENV_68 — Open Álvarez Thomas

Milestone: A3
Depends on: REF_14, QA_24
Priority: optional
Owner: unassigned
Writes: src/alvarezThomas, src/streets.ts, src/barriers.ts, src/plaza.ts, src/traversal.ts, src/rainVisibility.ts, src/pedestrians.ts, tests/env_68.test.mjs, tasks/evidence/ENV_68
Blocked by: none

## Outcome

Build the first connected Álvarez Thomas segment from the approved study. Reuse shared street parts, measured grades, existing routes and provisional dimensions. Keep unsupported ends bounded.

[City Immersion](../CITY_IMMERSION.md) · Geographic Expansion · Suggested for Codex. Use REF_14 catalogue and QA_22 route protocol as the starting point.

## Acceptance

- [ ] Test data and collision against the approved overlay before opening the rail. Walk both sidewalks and ride the allowed route in both directions. Check corner widths, ramps, door clearance and boundaries.
- [ ] Compare both street faces and the terminating sightline by day and night. Test rain, residents, signage, lighting, return and disconnected edges. Add a follow-up card for any unmapped block.
- [ ] Run the [checks for one card](../../AGENTS.md#tests). Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/ENV_68/README.md`.
