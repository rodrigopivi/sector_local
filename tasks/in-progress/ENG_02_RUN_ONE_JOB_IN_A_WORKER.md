# ENG_02 — Run one job in a worker

Milestone: A3
Depends on: ENG_01, MOD_02
Priority: optional
Owner: iris
Writes: src/engine/jobs, src/bolivar/build.ts, src/bolivar/ground.ts, src/bolivar/ground.worker.ts, src/bolivar/cutting.ts, src/paving/quads.ts, src/jerusalen/street.ts, src/marina/climbs.ts, src/marina/plan.ts, src/plaza.ts, tests/eng_02.test.mjs, tests/eng_02.worker.mjs, tasks/evidence/ENG_02
Blocked by: none

## Outcome

Implement a small worker queue around one real, cancellable job.

Part of the [engine roadmap](../ENGINE_IMPROVEMENTS.md).

## Acceptance

- [ ] Compare main-thread JS and worker JS with identical inputs.
- [ ] Stress rapid sector changes, worker termination, duplicate messages and resource disposal.
- [ ] Compare against a control under the [benchmark protocol](../ENGINE_IMPROVEMENTS.md#benchmark-protocol), and conclude adopt, hold or reject.
- [ ] Leave no losing trial or replaced version in the code.
- [ ] Run npm test.

## Evidence and handoff

Pending.
