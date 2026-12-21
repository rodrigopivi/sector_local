# ENV_59 — Define interior thresholds

Milestone: A3
Depends on: REF_10, ENV_40
Priority: optional
Owner: unassigned
Writes: src/interiors/layout.ts, tests/env_59.test.mjs, tasks/evidence/ENV_59
Blocked by: none

## Outcome

Define reusable room, floor, door swing, shelter and occupancy data. Resolve the pilot doorway against the existing graded street in metres.

[City Immersion](../CITY_IMMERSION.md) · Interactive Architecture · Suggested for Iris. Use REF_10 pilot plan as the starting point.

## Acceptance

- [ ] Test both approach directions, slope, headroom, door sweep and exit clearance with player and camera dimensions. Reject overlapping rooms and inaccessible exits.
- [ ] Keep geometry, collision and rain derived from one plan. Test a mirrored entrance and a courtyard open to the sky. No runtime wiring yet.
- [ ] Run deterministic fixtures, the production build and tests. Confirm the unused module changes no shipped assets.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/ENV_59/README.md`.
