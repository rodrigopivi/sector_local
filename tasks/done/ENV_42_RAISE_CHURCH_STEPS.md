# ENV_42 — Raise the Cathedral and San Francisco steps

Milestone: A3
Depends on: ENV_41
Priority: required
Owner: iris
Writes: src/elevations.ts, src/terraces.ts, src/traversal.ts, src/progression/config.ts, src/sanFrancisco/contracts.ts, src/sanFrancisco/church.ts, src/sanFrancisco/park.ts, src/sanFrancisco/walkers.ts, src/pedestrians.ts, src/progression/README.md, tests/sanFranciscoRoute.test.mjs, tests/elevations.test.mjs, tests/traversal.test.mjs, tests/pedestrians.test.mjs, tests/progression.test.mjs, tests/footPlant.test.mjs, tests/streets.test.mjs, tests/passage.test.mjs, tests/streetJoins.test.mjs, tests/sanFranciscoWalkers.test.mjs, tests/sanFranciscoChurch.test.mjs, tests/sanFranciscoPark.test.mjs, tests/sanFranciscoIntegration.test.mjs, tests/nave.test.mjs, tests/facades.test.mjs, tests/architecture.test.mjs, tasks/evidence/ENV_42
Blocked by: none

## Outcome

Match the user's reference photographs of 18 December 2026 (Plaza San Francisco from the garden):

- The Cathedral front steps on Plaza de Armas rise higher than the current six 12 cm treads.
- The San Francisco atrium sits on a taller flight of about seven steps that wraps every exposed side, including the long garden side, with the fence on top.
- At the user's direction, there is no ramp onto the San Francisco atrium. Strollers no longer reach the church landing.
- The user's second report (screenshots 9 and 10 in `~/Desktop/more_issues`, with the garden-side photographs) adds two details. The side steps must run the whole garden side instead of ending part way. The sidewalk at the foot of the steps must follow the flight.

Update the dependent terrain, collision, follow camera, rain, park paths, resident routes and nave or pew heights together. The write scope was planned at claim time.

## Acceptance

- [x] Compare both flights against the reference photographs at player height. Keep every tread and riser consistent between rendering, the player floor and the shoes.
- [x] Keep the closed church doors, the nave interior, the arcade connections and the resident and stroller routes valid. Remove step-free claims that no longer hold.
- [x] Matched before and after views on both renderers, frame and byte cost, and `npm test`.

## Evidence and handoff

18 December 2026 • 2dc3364, merged with ART_19 as 5c67c36. The Cathedral has six 17 cm risers, lifting the platform, nave and spawns to 1.02 m. San Francisco has seven 15 cm courses inside Zela's old fence line, leaving the sidewalk at their foot, and along the whole garden side with no ramp. The fence stands at the top of the flight and the east wall still meets Zela. Resident routes, spawns and tests follow the new heights; resident glances respect reduced motion. npm test 398/398 serial before the merge and 404/404 combined with ART_19. One intermittent Caminar browser check failed in the parallel run, as recorded in ENV_38. Entry bundle −87 B. Heights are photo estimates. Headless only. Merged at the user's request while the coordinator was away. [Evidence and limits](../evidence/ENV_42/README.md).
