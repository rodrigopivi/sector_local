# ENV_33 — Open a playable route from Flores to Zela

Milestone: A3
Depends on: ENV_32
Priority: required
Owner: codex
Writes: src/sanFrancisco/route.ts, src/sanFrancisco/contracts.ts, src/barriers.ts, src/passageLayout.ts, src/passageDining.ts, src/plaza.ts, src/streets.ts, src/traversal.ts, src/walk.ts, src/rain.ts, src/lighting.ts, src/follow.ts, tests/streets.test.mjs, tests/rain.test.mjs, tests/follow.test.mjs, tests/lighting.test.mjs, tools/cathedralLoop.mjs, tests/cathedralLoop.test.mjs, tests/barriers.test.mjs, tests/passage.test.mjs, tests/traversal.test.mjs, tests/sanFranciscoRoute.test.mjs, tasks/evidence/ENV_33
Blocked by: none

## Outcome

Deliver the first playable round trip. Extend paving, sidewalks, ramps and rounded corners past Moral and Ugarte to Zela. Use temporary solid blocks, a church silhouette and a walkable park footprint. Define the builder contract for ENV_34–37.

Follow the [route plan, reference ledger and review protocol](../SAN_FRANCISCO.md).

## Integration checks from [ENV_32](../evidence/ENV_32/README.md)

Use the route polyline through Zela to the fence. Branch toward the park at the opening. Sample the drifting curb at each Z for paving and collision. Replace the old east wall expectation in the street tests. Keep the current protagonist pose interface compatible with ANIM_06.

## Acceptance

- [x] Check rain along the extension and dry Cathedral interiors. Compare the gate view at noon and sunset with the original plaza. Check the 228 m fog and 185 m shadow limits against the 333 m approach and the estimated 0.11 m tower clearance. Verify the follow camera on the narrow walk before changing it.

- [x] Remove only the east rail at Z −127 and its collision. Move closures to unfinished cross-street exits. Keep the Santa Catalina stop, both passage entrances, closed Cathedral rear door and plaza entrances functional.
- [x] Replace the hard-coded two-rail assumptions in QA_19 with east continuation and west containment checks. Test sprint jumps at every new boundary and preserve the original loop in both directions.
- [x] Walk and sprint on both sides and down the centre. Check third-person turns, heights, no exposed voids, correct Spanish location names and a visible church from the approach. Record camera range and first-view cost.

## Evidence and handoff

17 December 2026 • a863e55 integrated at fcaf41c. [Route, builder contract, comparisons and cost](../evidence/ENV_33/README.md). The church and park are reachable on foot. A keyboard sprint reached Z −451 and returned to −124. Temporary masses, level forecourt and garden, limited distant tower visibility and dark street sections remain for ENV_34–38. Tarde substitutes for noon because the game has no noon preset. Headless WebGPU and WebGL 2 only. Entry grew by 7,964 gzip bytes.

The production build matched the reviewed worktree byte for byte. Browser timing varied across runs, including movement, canvas startup and the temporary location notice. The worktree serial run passed 337/339, then the two affected files passed 16/16 together. On main, npm test passed the build and 338/339 tests. Caminar timed out awaiting the canvas at 30 seconds. An isolated rerun of tests/traversal.test.mjs passed all 15 checks. Full production route QA remains with QA_20.
