# ENV_04 — Build portales

Milestone: A2
Depends on: QA_02
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Build distinct Flores, Municipalidad and San Agustín runs with shops, upper galleries, balconies and lamps. Parameterize bay counts.

## Acceptance

- [x] Match 10.jpg, 20.jpg, 21.jpg and 37.jpg from street and gallery views.
- [x] Changing bay count preserves endpoints and aligns columns with openings.

## Evidence and handoff

2026-12-14 • [Reference comparisons and settings](../evidence/ENV_04/README.md)

npm test passed 6/6, including 18 bay configurations and the WebGL 2 fallback. QA_DIR=tasks/evidence/ENV_04 npm run qa produced 42 matching frame pairs with clean logs. REF_03 still owns the field count. Generic storefronts and a simplified municipal flag remain visual approximations. ART_03 should evaluate the cost of the new geometry and cobblestone maps on hardware.
