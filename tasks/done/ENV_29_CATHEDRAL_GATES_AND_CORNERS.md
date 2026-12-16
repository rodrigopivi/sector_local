# ENV_29 — Cathedral gates and corners

Milestone: A3
Depends on: ENV_28
Priority: required
Owner: codex
Writes: src/passageLayout.ts, src/passageDining.ts, src/cathedral.ts, src/traversal.ts, tests/passage.test.mjs, tests/architecture.test.mjs, tasks/evidence/ENV_29
Blocked by: none

## Outcome

Match the two supplied reference views and continue the Cathedral sidewalks around both front corners.

## Acceptance

- [x] Inward open passage leaves and fixed ironwork at both ends. Keep the through route clear.
- [x] Closed iron gates under both Cathedral side arches. Keep all three front approaches accessible.
- [x] Walkable front corners, matched views, renderer costs and regression checks.

## Evidence and handoff

16 December 2026 • afdc1d8 integrated at cda974e • [Matched images and crossings](../evidence/ENV_29/README.md) at 0bc4f15. Open inward folds and fixed grilles, low closed side gates and continuous corner paving. Fold geometry inferred. 44 focused checks passed. npm test passed 274/276 with two parallel Chrome canvas timeouts. Serial rerun of plaza and traversal passed 16/16 unchanged after one intermittent empty Plaza de Armas notice. Board and scope checks passed. Headless WebGPU, WebGL 2 and simulated touch crossings had no browser errors. The arch is dimmer than the night photo. Recheck QA_19 against the new gates.
