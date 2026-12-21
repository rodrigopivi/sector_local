# ENV_62 — Open a Mercaderes shop

Milestone: A3
Depends on: ENV_61, ENV_58
Priority: optional
Owner: unassigned
Writes: src/interiors/shop.ts, src/mercaderes/frontages.ts, src/mercaderes/build.ts, src/traversal.ts, src/rainVisibility.ts, tests/env_62.test.mjs, tasks/evidence/ENV_62
Blocked by: none

## Outcome

Extend one documented shop bay into a walkable sales floor while preserving the display work and adjoining shutters.

[City Immersion](../CITY_IMMERSION.md) · Interactive Architecture · Suggested for Codex. Use REF_10 shop sheet and ENV_58 comparisons as the starting point.

## Acceptance

- [ ] Show stock continuity through the glass, a clear aisle, counter and return to the same street. Check both faces of the threshold at two lighting states.
- [ ] Test shelf collision, blocked door recovery and closed neighbors. Keep the shop exterior legible when the room is culled.
- [ ] Run focused checks and npm test. Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/ENV_62/README.md`.
