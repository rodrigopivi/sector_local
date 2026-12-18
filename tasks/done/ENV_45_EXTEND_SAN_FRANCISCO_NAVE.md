# ENV_45 — Ground the San Francisco nave and carry its platform along the garden

Milestone: A3
Depends on: ENV_44
Priority: required
Owner: iris
Writes: src/sanFrancisco/church.ts, src/sanFrancisco/contracts.ts, src/sanFrancisco/route.ts, src/terraces.ts, tests/sanFranciscoChurch.test.mjs, tests/sanFranciscoPark.test.mjs, tests/sanFranciscoRoute.test.mjs, tests/sanFranciscoIntegration.test.mjs, tests/elevations.test.mjs, tests/traversal.test.mjs, tasks/evidence/ENV_45
Blocked by: none

## Outcome

The user and clients reported a floating building beside the church on the garden side (18 December 2026, screenshots and Street View images in `~/Desktop/sanfrancisco_bug`, kept out of the repository). The church's west return is a plain wall at the garden edge (X 55.7), standing on the atrium level above the garden. The mapped nave wall stands at X 62.6, from the tower to Z −490.

Match the photographs:
- The church takes the whole east side of the garden.
- The fenced platform and its seven-course flight continue along that side to the north end of the park.
- The nave's west elevation shows buttresses, small high windows and the side chapel's carved portal with its own short stair.

Remove the false wall. Keep the main front, tower, Zela flight and park layout unchanged.

## Acceptance

- [x] No part of the church floats. Every wall stands on the platform or the ground, from both directions and at every grade.
- [x] Platform, flight, rail and nave wall agree between rendering, collision, the player floor and resident routes. Matched views against the user's images on both renderers in daylight and at night, with draws, bytes and `npm test`.

## Evidence and handoff

Done by Iris on 7513c1b: false wall removed; nave grounded on its mapped line with buttresses, high windows and side chapel portal and stair; flight, platform and rail run to the north wall. Draws unchanged on both renderers, day and night; bundle +3.3 KB; npm test 438/438 serial. Rain clearance over the new platform is left to CORE_11. See [evidence](../evidence/ENV_45/README.md).

Record the tested commit, checks, comparisons, remaining estimates and handoff in `tasks/evidence/ENV_45/README.md`.
