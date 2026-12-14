# ART_05 — Refine sillar and paving

Milestone: A2P
Depends on: QA_08
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Use the Cathedral portal and Flores street as the first material samples. Map physical grain, mortar recesses, worn edges, localized staining and varied paving roughness across the plaza.

## Acceptance

- [x] Before editing the scene, record the current ART_02 build identity, transfer size, draw calls and frame timing on a repeatable route for ART_03. Keep the original captures untouched.
- [x] Compare 00, 10, 30 and 48 to Pórtico, Calle Flores, Bóvedas and Jardines in direct and shaded light. Check meter scale at the threshold and oblique viewing angles.
- [x] Break visible texture grids and repeated stains across adjacent bays. Keep the cut blocks legible in shade. Check near and distant shimmer on both renderers.
- [x] Record material provenance, texture dimensions, transferable bytes and frame cost against ART_02. Reuse licensed assets and keep source photos out of the shipped bundle.

## Evidence and handoff

14 December 2026 · [Before and after viewer](../evidence/ART_05/index.html) · [Photo review and measurements](../evidence/ART_05/README.md)

Implemented in src/stone.ts, cathedral.ts, portales.ts, gardens.ts and plaza.ts. tools/material-route.mjs recorded both builds. npm run build and node --test tests/*.test.mjs passed 14 tests. node tools/check-material-viewer.mjs verified the viewer at two widths. The original asset checksums passed.

Transfer grew by 1,295 bytes. Review fine mortar aliasing, GPU memory and higher sampled WebGL 2 callback cost in ART_03. ENV_10 can now refine stonework silhouettes. QA_09 remains independent.
