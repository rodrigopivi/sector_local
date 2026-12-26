# ART_23 — Yield to walkers and bicycles

Milestone: A3
Depends on: ART_22, VEH_04
Priority: optional
Owner: unassigned
Writes: src/pedestrians.ts, src/life/yielding.ts, src/main.ts, tests/art_23.test.mjs, tasks/evidence/ART_23
Blocked by: none

## Outcome

Feed player position and velocity into pedestrian avoidance. Predict short conflicts on foot and while mounted, with gentle slowing and passing where space allows.

[City Immersion](../CITY_IMMERSION.md) · Living City · Suggested for Codex. Use QA_21 rides and QA_22 paths as the starting point.

## Acceptance

- [ ] Replay overtaking, head-on, reverse, dismount and stationary encounters on a narrow link and on Mercaderes. Measure minimum separation and recovery time.
- [ ] Keep groups together, honor Moral traffic and prevent oscillation, curb climbing and detours through walls. Test evacuation priority.
- [ ] Run the [checks for one card](../../AGENTS.md#tests). Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/ART_23/README.md`.
