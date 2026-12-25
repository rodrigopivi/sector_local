# CORE_48 — Write less shader text at the start

Milestone: A3
Depends on: ENG_01, MOD_20
Priority: optional
Owner: iris
Writes: src/shaderText.ts, src/renderer.ts, tests/gen_34.test.mjs, src/cities/arequipa/start.ts, tools/firstView.mjs, tests/firstView.test.mjs, tests/core_48.test.mjs, tasks/evidence/CORE_48
Blocked by: none

## Outcome

[ENG_01](../evidence/ENG_01/README.md): writing the text of shaders takes 1.65 s before the player can walk, a quarter of the start. Find which materials are nearly the same and join them, or make their graphs simpler. Widen `Writes` once the materials are named.

## Acceptance

- [ ] A list of all materials with the time each costs.
- [ ] The same pictures on both renderers.
- [ ] Start-up before and after, ten starts each.
- [ ] Run npm test.

## Evidence and handoff

Pending.
