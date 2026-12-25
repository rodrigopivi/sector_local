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

- [x] A list of all materials with the time each costs.
- [x] The same pictures on both renderers.
- [x] Start-up before and after, ten starts each.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `c0045c6`: 1465 pass, 7 skipped, 0 failed. [Evidence](../evidence/CORE_48/README.md). The player can walk 1.1 s sooner on a laptop: 5.2 to 4.1 s on WebGPU, about 5.4 to 4.3 s on WebGL 2. 176 shader texts instead of 488. Pictures are equal but for rounding at edges on WebGPU. It also repairs a fault of the game: the fountain's basin and other instanced things kept the light of an earlier time of day. Phones and a first visit were not measured.
