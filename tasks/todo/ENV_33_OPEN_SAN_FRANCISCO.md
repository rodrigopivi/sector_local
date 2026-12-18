# ENV_33 — Open a playable route from Flores to Zela

Milestone: A3
Depends on: ENV_32
Priority: required
Owner: unassigned
Writes: src/sanFrancisco/route.ts, src/sanFrancisco/contracts.ts, src/barriers.ts, src/passageLayout.ts, src/passageDining.ts, src/plaza.ts, src/streets.ts, src/traversal.ts, src/walk.ts, tools/cathedralLoop.mjs, tests/cathedralLoop.test.mjs, tests/barriers.test.mjs, tests/passage.test.mjs, tests/traversal.test.mjs, tests/sanFranciscoRoute.test.mjs, tasks/evidence/ENV_33
Blocked by: none

## Outcome

Deliver the first playable round trip. Extend paving, sidewalks, ramps and rounded corners past Moral and Ugarte to Zela. Use temporary solid blocks, a church silhouette and a walkable park footprint. Define the builder contract for ENV_34–37.

Follow the [route plan, reference ledger and review protocol](../SAN_FRANCISCO.md).

## Acceptance

- [ ] Remove only the east rail at Z −127 and its collision. Move closures to unfinished cross-street exits. Keep the Santa Catalina stop, both passage entrances, closed Cathedral rear door and plaza entrances functional.
- [ ] Replace the hard-coded two-rail assumptions in QA_19 with east continuation and west containment checks. Test sprint jumps at every new boundary and preserve the original loop in both directions.
- [ ] Walk and sprint on both sides and down the centre. Check third-person turns, heights, no exposed voids, correct Spanish location names and a visible church from the approach. Record camera range and first-view cost.

## Evidence and handoff

Pending

Record the tested commit, checks, comparisons, remaining estimates and handoff in `tasks/evidence/ENV_33/README.md`.
