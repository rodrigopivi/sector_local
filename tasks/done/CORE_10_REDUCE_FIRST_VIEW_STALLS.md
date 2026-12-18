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

- [x] Profile cold and repeat visits on WebGL 2 and WebGPU, High and Low, with no competing browser runs. Locate the frame and camera position during the reverse walk.
- [x] Remove the multi-second freezes without moving the delay into startup. Compare time to control, worst frame, sustained p95, transfer and draws against QA_20 and the pre-extension build.
- [x] Rerun both San Francisco routes and the Cathedral loop. Verify rain, the closed rear gate, residents and traffic still render correctly. Record physical device coverage separately.

## Evidence and handoff

18 December 2026 • b4a91a8 • [Profiles, routes and matched views](../evidence/CORE_10/README.md). WebGL 2 first Ingreso fell from 5.43 to 0.43 s High and 5.40 to 0.80 s Low. The reverse approach fell from 5.83 to 0.71 s at camera Z −54.025. All three routes passed. Maximum initial transfer 24.83 MB. Allow 6.92 MB extra WebGL matrix storage. A rainy WebGPU rear gate switch took 1.3 s. Headless only. 433/433 tests on rerun.
