# ENV_03 — Model cathedral

Milestone: A2
Depends on: QA_02
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Reconstruct the long sillar façade, portals, cornices, openings and paired bell towers.

## Acceptance

- [x] Compare silhouette and tower spacing with 00.jpg, 12.jpg and 14.jpg.
- [x] Near views show relief and believable door scale. Distant detail simplifies without popping.

## Evidence and handoff

2026-12-14 • [Photo comparisons, dimensions and handoff](../evidence/ENV_03/README.md)

Integrated the exterior into the default plaza. Corrected the plinth crossing the doors and reframed the eastern tower. npm test passed all three suites including the WebGL 2 fallback after reducing instance batch size. QA_DIR=tasks/evidence/ENV_03 node tools/capture.mjs recorded 34 matching frame pairs. Dimensions beyond the surveyed footprint are estimates. ENV_08 must replace the door backing with an accessible interior.
