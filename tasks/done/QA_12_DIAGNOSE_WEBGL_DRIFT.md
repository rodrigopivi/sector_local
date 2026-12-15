# QA_12 — Diagnose WebGL 2 capture drift

Milestone: A2P
Depends on: QA_09, FX_05, QA_10
Priority: required
Owner: iris
Writes: tools/webgl-drift.mjs, tests/webgl-drift.test.mjs, tasks/evidence/QA_12
Blocked by: none

## Outcome

Give QA_03 a repeatable engineering check for the WebGL 2 differences recorded in [FX_05](../evidence/FX_05/README.md). Keep the enhanced game fixed at the claimed revision while ART_03 proceeds separately. No photographic review or runtime changes.

## Acceptance

- [x] Verify the archived WebGL 2 comparisons against the PNGs and JSON. Distinguish byte differences from decoded pixel differences. Keep all 33 pairs and the initial unseeded report intact.
- [x] Replay dry and rainy Catedral, wet Pileta, a Cathedral doorway looking out and an indoor control on forced WebGL 2. Compare at least three fresh browser launches on one production build and repeat within a page. Record actual renderer, browser, build hash, viewport, DPR, seed, time, order and per-frame hashes. Include a WebGPU control where available.
- [x] Test one plausible cause by changing one factor at a time. Report exact mismatch counts, maximum channel change and bounds, including transient frames. Separate observations from hypotheses. If drift does not recur, report the limits of reproduction.
- [x] Provide a rerunnable command with an output directory, small automated checks for equal and deliberately changed pixels and a concise recommendation for QA_03. Preserve strict equality and surface page errors. Keep heavy GPU experiments out of npm test.

## Evidence and handoff

14 December 2026 · Iris’s 96e9a16 merged as 0bea662. [Investigation](../evidence/QA_12/README.md) · [Integrated replays](../evidence/QA_12/integration/README.md)

Scope and diff checks passed. npm run build, the eight focused tests, node tools/webgl-drift.mjs archive and npm test (50/50) passed. The strict default replay detected a single transient WebGPU fountain pixel. The focused WebGL 2 replay reproduced the two foliage patterns under FX_05 timing. Both diagnostics exited 1 as designed on variation. ENV_21 owns the deterministic foliage correction. QA_03 must recheck the independent WebGPU difference. No visual approval is implied.
