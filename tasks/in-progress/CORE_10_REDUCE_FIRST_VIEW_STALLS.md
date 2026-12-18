# CORE_10 — Reduce first-view stalls around the Cathedral and San Francisco

Milestone: A3
Depends on: QA_20
Priority: required
Owner: codex
Writes: src/renderer.ts, src/main.ts, src/lighting.ts, tools/firstView.mjs, tests/firstView.test.mjs, tasks/evidence/CORE_10
Blocked by: none

## Outcome

Keep walking, camera changes and the first Ingreso view responsive. Preserve the 30 MB initial transfer ceiling and both renderers.

Reproduce with the [QA_20 production comparison and repeat probe](../evidence/QA_20/README.md#repeat). Start from fresh Chrome contexts and compare with a second visit to Ingreso. The first WebGL 2 render took up to 6.72 s, with another 5.82 s gap during the first leg group of the reverse walk. Isolate these cases separately. The cause is unverified.

## Acceptance

- [ ] Profile cold and repeat visits on WebGL 2 and WebGPU, High and Low, with no competing browser runs. Locate the frame and camera position during the reverse walk.
- [ ] Remove the multi-second freezes without moving the delay into startup. Compare time to control, worst frame, sustained p95, transfer and draws against QA_20 and the pre-extension build.
- [ ] Rerun both San Francisco routes and the Cathedral loop. Verify rain, the closed rear gate, residents and traffic still render correctly. Record physical device coverage separately.

## Evidence and handoff

Pending
