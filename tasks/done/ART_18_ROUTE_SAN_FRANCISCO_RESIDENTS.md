# ART_18 — Connect residents to the church and park

Milestone: A3
Depends on: ENV_38, ART_17
Priority: required
Owner: iris
Writes: src/pedestrians.ts, src/sanFrancisco/walkers.ts, tests/pedestrians.test.mjs, tests/sanFranciscoWalkers.test.mjs, tasks/evidence/ART_18
Blocked by: none

## Outcome

Use existing residents and family groups on purposeful street and park paths. Publish crossing occupancy and approach points for ART_19.

Follow the [route plan, reference ledger and review protocol](../SAN_FRANCISCO.md).

## Acceptance

- [x] Demonstrate walks from the passage toward Moral, between shops across blocks, and from Zela to a park bench. Keep children with companions and strollers on step-free routes.
- [x] Check both directions and crossing waits against curbs, planters, gates and the player. Keep residents outside the church and avoid synchronized turns or abrupt appearances.
- [x] Verify existing plaza density, evacuation and return, reduced motion, repeatable tour views and performance at both ends.

## Evidence and handoff

18 December 2026 • 7ba862c. 31 residents (20 walkers including two strollers, two schoolchildren and a couple, 3 bench sitters, 5 standing) on 54 connected street, crossing, forecourt and park routes. The plaza crowd is frame-identical with the district off. Curb waits at every crossing. `crossings.state` and `crossings.hold` publish Moral occupancy and approaches for ART_19. Shoes take treads and kerbs, strollers stay on step-free routes and nobody passes the church landing. Draws +5 to +20 per daytime view and +50 on WebGPU at rainy night. Median frames held at 16.7 ms on both renderers. Entry bundle +9.9 KB. District tests 9/9, pedestrians 25/25, npm test 390/390. Headless only. Merged at the user's request while the coordinator was away, pending coordinator review. Retest on physical devices in QA_20. [Evidence and limits](../evidence/ART_18/README.md).
