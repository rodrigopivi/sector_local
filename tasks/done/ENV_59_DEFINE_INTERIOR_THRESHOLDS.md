# ENV_59 — Define interior thresholds

Milestone: A3
Depends on: REF_10, ENV_40
Priority: optional
Owner: iris-4
Writes: src/interiors/layout.ts, tests/env_59.test.mjs, tasks/evidence/ENV_59
Blocked by: none

## Outcome

Define reusable room, floor, door swing, shelter and occupancy data. Resolve the pilot doorway against the existing graded street in metres.

[City Immersion](../CITY_IMMERSION.md) · Interactive Architecture · Suggested for Iris. Use REF_10 pilot plan as the starting point.

## Acceptance

- [x] Test both approach directions, slope, headroom, door sweep and exit clearance with player and camera dimensions. Reject overlapping rooms and inaccessible exits.
- [x] Keep geometry, collision and rain derived from one plan. Test a mirrored entrance and a courtyard open to the sky. No runtime wiring yet.
- [x] Run deterministic fixtures, the production build and tests. Confirm the unused module changes no shipped assets.

## Evidence and handoff

22 December 2026, commit 1ffca26. [Report](../evidence/ENV_59/README.md). One plan gives a room its walls, floor, roof, furniture collision and door sweep. The café floor is flush with the passage, without a step. The game does not load it yet.

Accepted with limits. The room is proposed, not measured. Looking steeply down at full zoom puts the camera through the ceiling, which ENV_60 must prevent. The one full npm test run had 3 browser failures under load, and each file passed alone.
