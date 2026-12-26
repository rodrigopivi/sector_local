# ART_31 — Schedule daily street activity

Milestone: A3
Depends on: CORE_20, QA_23, QA_24
Priority: optional
Owner: unassigned
Writes: src/world/schedules.ts, src/pedestrians.ts, src/life/visits.ts, src/life/service.ts, src/interiors/doors.ts, src/ambience.ts, tests/art_31.test.mjs, tasks/evidence/ART_31
Blocked by: none

## Outcome

Use simulated hours to vary business openings, café service, shoppers, performers and crowd density. Expose schedules as adjustable fictional scenarios.

[City Immersion](../CITY_IMMERSION.md) · Dynamic World · Suggested for Codex. Use QA_23 and QA_24 as the starting point.

## Acceptance

- [ ] Compare the same route at three times with a fixed seed. Close a shop around a visitor and guarantee exit, then reopen without duplicating shoppers.
- [ ] Prevent visible spawning, abandonment of companions and story vendor loss. Test evacuation precedence and restore after override.
- [ ] Run the [checks for one card](../../AGENTS.md#tests). Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/ART_31/README.md`.
