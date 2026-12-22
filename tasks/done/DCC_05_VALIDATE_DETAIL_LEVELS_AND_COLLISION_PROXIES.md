# DCC_05 — Validate detail levels and collision proxies

Milestone: A3
Depends on: DCC_03, ENV_42
Priority: optional
Owner: codex
Writes: tools/blender/detail, content/fixtures/dcc05, tests/dcc_05.test.mjs, tasks/evidence/DCC_05
Blocked by: none

## Outcome

Create a portal detail ladder and separate clearance diagnostics for DCC_08. Existing collision remains authoritative.

Follow the [Blender workflow](../BLENDER.md). Reserve any additional integration files before editing shared consumers.

## Acceptance

- [x] Generate near, middle and distant meshes with common origins, openings and sockets. Define projected-size transitions with hysteresis and measure silhouette error on approach and retreat.
- [x] Compare a simple proxy to the current portal, step elevations and clear walking widths. Reject extra blockers, inverted faces and a displaced threshold. Exclude proxy geometry from draws.
- [x] Report triangles, material groups, bytes and transition cost. Verify visual swaps leave physics, stairs, camera clearance and interaction anchors unchanged.

## Evidence and handoff

2026-12-22 • 6cb8fb9 integrated at a7e803a. [Evidence](../evidence/DCC_05/README.md). Three repeatable GLBs, four swaps within one stone silhouette pixel on standalone headless WebGL 2. Twelve diagnostic blockers and 1,440 camera probes agree with the portal slice. 100/100 combined focused checks passed. DCC_08 retains responsibility for live visuals and frame cost.
