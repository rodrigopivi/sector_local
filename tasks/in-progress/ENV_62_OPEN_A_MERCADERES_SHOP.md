# ENV_62 — Open a Mercaderes shop

Milestone: A3
Depends on: ENV_61, ENV_58
Priority: optional
Owner: iris-4
Writes: src/interiors, src/follow.ts, src/rideControl.ts, src/streetFacade.ts, src/ambience.ts, src/mercaderes/frontages.ts, src/mercaderes/build.ts, src/traversal.ts, src/rainVisibility.ts, tests/env_62.test.mjs, tasks/evidence/ENV_62
Blocked by: none

## Outcome

Extend one documented shop bay into a walkable sales floor while preserving the display work and adjoining shutters.

[City Immersion](../CITY_IMMERSION.md) · Interactive Architecture · Suggested for Codex. Use REF_10 shop sheet and ENV_58 comparisons as the starting point.

Build behind `?shop`, fictional and without real business names. ENV_60 and ENV_61 support one door only, so first let several places share the same code. Also spare distant streets while the camera is indoors: the sun redraws all its shadow maps when the camera moves, about 8 million triangles. Nothing may pop in the view through the door.

CORE_33 holds `src/plaza.ts`, `src/walk.ts` and `src/rain.ts` for a short time. Changes there join after it lands.

## Acceptance

- [ ] Show stock continuity through the glass, a clear aisle, counter and return to the same street. Check both faces of the threshold at two lighting states.
- [ ] Test shelf collision, blocked door recovery and closed neighbors. Keep the shop exterior legible when the room is culled.
- [ ] Run focused checks and npm test. Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/ENV_62/README.md`.
