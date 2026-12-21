# DCC_05 — Validate detail levels and collision proxies

Milestone: A3
Depends on: DCC_03, ENV_42
Priority: optional
Owner: unassigned
Writes: tools/blender/detail, content/fixtures/dcc05, tests/dcc_05.test.mjs, tasks/evidence/DCC_05
Blocked by: none

## Outcome

Create a portal detail ladder and separate clearance diagnostics for DCC_08. Existing collision remains authoritative.

Follow the [Blender workflow](../BLENDER.md). Reserve any additional integration files before editing shared consumers.

## Acceptance

- [ ] Generate near, middle and distant meshes with common origins, openings and sockets. Define projected-size transitions with hysteresis and measure silhouette error on approach and retreat.
- [ ] Compare a simple proxy to the current portal, step elevations and clear walking widths. Reject extra blockers, inverted faces and a displaced threshold. Exclude proxy geometry from draws.
- [ ] Report triangles, material groups, bytes and transition cost. Verify visual swaps leave physics, stairs, camera clearance and interaction anchors unchanged.

## Evidence and handoff

Pending. Record revision, exact inputs, permissions, commands, results, limits and next consumer in `tasks/evidence/DCC_05/README.md`. Run focused, scope and board checks. Run npm test for runtime changes and include matched evidence for visible changes.
