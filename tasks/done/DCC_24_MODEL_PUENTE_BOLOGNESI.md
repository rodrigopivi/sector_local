# DCC_24 — Survey and model Puente Bolognesi in Blender

Milestone: A3
Depends on: DCC_18
Priority: optional
Owner: iris-2
Writes: references/puente-bolognesi, assets-source/blender/architecture/puenteBolognesi, tools/blender/puenteBolognesi, src/puenteBolognesi, tests/dcc_24.test.mjs, tasks/evidence/DCC_24
Blocked by: none

## Outcome

Rodrigo asked on 23 December 2026 to extend the streets to Puente Bolognesi, with the bridge, as was done with Puente Grau. Find what is published about the bridge, write its dimensions and levels to references/puente-bolognesi/bridge.json with source and confidence, then build one model with a script. ENV_87 places it in the game.

## Acceptance

- [x] Every dimension and level has a source, or is marked as an estimate. Only openly licensed pictures are in the repository, with author and licence.
- [x] The script rebuilds the same file with the pinned Blender. Invent no ornament and leave unknown parts plain.
- [x] Compare the model with open photographs where there are any. Report bytes, triangles and memory on both renderers.

## Evidence and handoff

Tested revision `a7af61d`. Dimensions, sources, comparison, size and limits are in [the evidence](../evidence/DCC_24/README.md) and [the survey](../../references/puente-bolognesi/README.md). ENV_87 places the bridge.
