# ENV_78 — Draw the Río Chili and its banks

Milestone: A3
Depends on: REF_17
Priority: optional
Owner: iris-b
Writes: src/chili/water.ts, src/chili/banks.ts, tests/env_78.test.mjs, tasks/evidence/ENV_78
Blocked by: none

## Outcome

The river, its bed, boulders, river wall and bank plants under Puente Grau, as one module that ENV_77 adds to the game. Shape and levels come from `src/chili/layout.ts`.

## Acceptance

- [x] Green moving water with white water at the rocks, on both renderers, by day and at night. It stands still with reduced motion.
- [x] Banks, boulders, bushes and the river wall of La Marina meet the layout without gaps, and leave the bridge arches and every walkable place clear.
- [x] Compare with the open photographs in `references/puente-grau`. Invent no real detail as fact.
- [x] Report triangles, draws and memory, and say what was not measured.

## Evidence and handoff

23 December 2026. [Report](../evidence/ENV_78/README.md). River, stones, bushes and river wall in 12 draws and 137,300 triangles. Checked in the game with ENV_77.
