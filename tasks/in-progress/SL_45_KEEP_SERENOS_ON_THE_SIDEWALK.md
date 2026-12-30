# SL_45 — Keep the serenos on the sidewalk

Milestone: B1
Depends on: SL_44
Priority: required
Owner: claude
Writes: src/cities/arequipa/express, src/sanFrancisco/traffic.ts, tests/sl_40.test.mjs, tests/sanFranciscoTraffic.test.mjs, tasks/evidence/SL_45
Blocked by: none

## Outcome

The owner saw a sereno of mission 4 walk in the road, trembling, while a car drove over them. They walk on the sidewalk, smoothly, and the car brakes for them.

## Acceptance

- [x] On every street with a sidewalk the whole beat lies on it, clear of walls, posts and the lane of the car.
- [x] A sereno on the beat moves the same distance in every step, at any frame rate, and nobody stops and starts while they chase or go back.
- [x] The car brakes for a sereno who chases somebody across the road.
- [x] The mission can still be won on every difficulty, on foot and by bicycle. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

[Evidence](../evidence/SL_45/README.md). Changed tests: 169 passed, 1 skipped. Smoke test: 3 passed.
