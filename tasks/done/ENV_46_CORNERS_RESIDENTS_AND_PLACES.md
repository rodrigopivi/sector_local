# ENV_46 — Ground the Cathedral corner plinths, stop residents facing blank walls, and add debug place jumps

Milestone: A3
Depends on: ENV_45
Priority: required
Owner: iris
Writes: src/cathedral.ts, src/elevations.ts, src/traversal.ts, tests/traversal.test.mjs, tests/elevations.test.mjs, tests/architecture.test.mjs, tests/facades.test.mjs, src/debug/index.ts, src/debug/README.md, tests/debug.test.mjs, src/sanFrancisco/frontages.ts, src/sanFrancisco/contracts.ts, src/sanFrancisco/route.ts, src/sanFrancisco/walkers.ts, tests/sanFranciscoWalkers.test.mjs, tests/sanFranciscoFrontages.test.mjs, tests/cathedralLoop.test.mjs, tests/streetJoins.test.mjs, tasks/evidence/ENV_46
Blocked by: none

## Outcome

The user reported three problems on 18 December 2026. Screenshots are in `~/Desktop/more_bugs`, kept out of the repository.

1. Two Cathedral corner plinths look as if they float above the side steps.
2. On Calle San Francisco, residents stop facing closed doors and blank walls.
3. The Depuración menu should also move the player to the Pasaje de la Catedral, Calle San Francisco and Plaza San Francisco.

## Acceptance

- [x] No Cathedral plinth or base overhangs a lower tread or the plaza. Checked from both front corners.
- [x] Residents on the San Francisco sidewalks pause only in front of an open shop window. They never stop facing a closed door or a blank wall.
- [x] The Depuración menu has three place buttons. Each one passes the same placement check as the Parte buttons and puts the player on the walkable floor. They are also exposed through the debug API.
- [x] Matched views on both renderers, draws, and `npm test`.

## Evidence and handoff

Done by Iris on 090c6e3. Corner pedestals now reach the plaza; the two lowest front treads wrap them and keep the corner walk. Sidewalk residents pause only at the 31 open shop windows. Depuración gains a Lugares group and `go()`. Draws are unchanged on both renderers, day and night. npm test: 440/441 serial; the failure is the known Caminar startup timeout, which also failed on main before the change. See [evidence](../evidence/ENV_46/README.md).

Record the tested commit, checks, comparisons, remaining estimates and handoff in `tasks/evidence/ENV_46/README.md`.
