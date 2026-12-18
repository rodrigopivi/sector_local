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

- [ ] Compare both flights against the reference photographs at player height. Keep every tread and riser consistent between rendering, the player floor and the shoes.
- [ ] Keep the closed church doors, the nave interior, the arcade connections and the resident and stroller routes valid. Remove step-free claims that no longer hold.
- [ ] Matched before and after views on both renderers, frame and byte cost, and `npm test`.

## Evidence and handoff

Pending

Record the tested commit, checks, comparisons, remaining estimates and handoff in `tasks/evidence/ENV_42/README.md`.
