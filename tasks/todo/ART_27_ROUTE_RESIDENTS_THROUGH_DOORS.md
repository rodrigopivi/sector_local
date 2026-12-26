# ART_27 — Route residents through doors

Milestone: A3
Depends on: ART_23, ENV_62, ENV_63
Priority: optional
Owner: unassigned
Writes: src/life/visits.ts, src/pedestrians.ts, src/interiors/doors.ts, tests/art_27.test.mjs, tasks/evidence/ART_27
Blocked by: none

## Outcome

Allow shoppers and guests to reserve a doorway, step through, dwell and exit without disappearing in view.

[City Immersion](../CITY_IMMERSION.md) · Interactive Architecture · Suggested for Codex. Use ART_23 and ENV_61–63 threshold plans as the starting point.

## Acceptance

- [ ] Track an actor by ID across both sides of a doorway. Test two-way contention, a player blocking the door and cancellation.
- [ ] Check foot placement, off-camera return, evacuation and restoration. Keep an exit available for all occupants.
- [ ] Run the [checks for one card](../../AGENTS.md#tests). Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/ART_27/README.md`.
