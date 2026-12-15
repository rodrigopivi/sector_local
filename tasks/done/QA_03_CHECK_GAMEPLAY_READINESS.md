# QA_03 — Check gameplay readiness

Milestone: A2P
Depends on: QA_01, ART_03, QA_11, QA_12, ENV_21, QA_13
Priority: required
Owner: codex
Writes: tasks/evidence/QA_03
Blocked by: none

## Outcome

Decide whether the environment can support traversal development. QA_18 owns final photographic approval.

## Acceptance

- [x] Review player-height evidence for a continuous route through the plaza, gallery and Cathedral. List collision work required in CORE_03 and any blocking geometry gaps.
- [x] Check WebGL 2 and WebGPU route results on Low and High, dry and wet, startup margin and browser regression tests. Record unresolved risks separately from failures that prevent play.
- [x] Keep timing, photographic and survey follow-ups visible. Do not approve hardware performance, physical traversal or puzzle calibration here.

## Evidence and handoff

15 December 2026. [Review and limitations](../evidence/QA_03/README.md). Verified the ART_03 route, startup audit, source geometry and prior npm test on unchanged runtime e14acfb. Gameplay development may start. QA_18 remains required.
