# DCC_18 — Model Puente Grau in Blender

Milestone: A3
Depends on: REF_17
Priority: optional
Owner: iris
Writes: assets-source/blender/architecture/puenteGrau, tools/blender/puenteGrau, src/bridge, README.md, tests, tasks/evidence/DCC_18
Blocked by: none

## Outcome

The bridge as one Blender model built by a script: arches, piers, spandrels, parapets and deck, from the REF_17 dimensions. Repeated parts share geometry.

## Acceptance

- [x] The script rebuilds the same file with the pinned Blender. Invent no ornament and leave unknown parts plain.
- [x] Compare the model with photographs from matching viewpoints.
- [x] Report bytes, triangles and memory on both renderers.

## Evidence and handoff

23 December 2026. [Report](../evidence/DCC_18/README.md). 66,356 triangles, 477 KB (111 KB with gzip), 7.96 MB of vertex data on both renderers. Matches the open photographs closely. The north side mirrors the south, because no open photograph shows it. ENV_77 places it in the game.
