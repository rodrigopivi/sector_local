# FX_06 — Prototype a stable fountain veil

Milestone: A2P
Depends on: QA_17
Priority: optional
Owner: iris
Writes: src/fountainSpray.ts, src/veilSampling.ts, tools/veil-candidate.mjs, tests/veil-candidate.test.mjs, tasks/evidence/FX_06
Blocked by: none

## Outcome

Give the coordinator a reversible production candidate and matched motion evidence for the falling sheet. [QA_17](../evidence/QA_17/README.md) found fewer changed launches on instrumented WebGL 2 at rainy Catedral. Pileta remains inconclusive. The limited sheet looks more granular at the lower lip. Keep the existing fountain API, animation, other effects and QA_03 criteria intact. No shared renderer edits, dependency changes, GL interception or global patches.

## Acceptance

- [x] Pin the claim as control. Use supported Three.js material or texture APIs to cap only the veil at levels 0–1 with interpolation. Document the effective sampling, wrap, alpha and level generation. Prove the cap and isolate any differences from QA_17, including mip contents. If infeasible, report the specific constraint and best tested alternative before broadening scope. No silent base-only substitution.
- [x] Build both revisions normally. Compare uninstrumented production frames on WebGL 2 and WebGPU, rainy Catedral and Pileta, plus a dry control. Record backend, camera, viewport, quality, exact hashes, water and off-water deltas, bytes, draws and frame costs. Separate state probes from production measurements. Preserve the WebGPU appearance or flag deviations for review.
- [x] Save synchronized short sequences for coordinator review of lower streams and distant highlights at fixed time steps and during camera movement. Include a reduced-motion check. Quantify temporal change against control and report possible aliasing without granting photographic approval.
- [x] Before a long run, commit the candidate and a fixed analysis plan. Compare clean production builds without hooks on rainy WebGL 2 Catedral, interleaving at least 18 batches of 3 fresh launches × 48 captures per arm. Run Pileta separately for at least 6 batches per arm. Use launch-level two-sided Fisher tests, report sparse controls as inconclusive, retain schedules, all failures, hashes and alternatives. Avoid GPU overlap. No retries to green, pooling, masks for acceptance or baseline updates.
- [x] Add focused regression tests, run npm test, and hand off the tested commit, reproduction commands and remaining risks. Keep changes on the worker branch for coordinator review. A negative result is useful evidence. Never merge an unverified runtime change.

## Evidence and handoff

15 December 2026 • Prototype accepted. Runtime adoption declined. Preserve agent/fx_06-iris at [1da1947](https://github.com/rodrigopivi/sector_local/tree/1da1947f3ec9bd856dd0674f5c779577240473cb/tasks/evidence/FX_06) for evidence and reproduction. The candidate and analysis plan from 77b01ac remain unchanged. Later tooling edits corrected the timing clock and added recropping. No production code or baseline changed on main.

### Coordinator review

- Verified the remote tip and 99 reserved paths against d007e1e with python3 tasks/dispatch.py scope FX_06 1da1947. In a scratch copy combining 8df3364 and the candidate, node --test tests/veil-candidate.test.mjs passed 16/16 and npm test passed 165/165.
- Recounted 6,912 archived captures, grouped by launch against each arm’s most frequent hash. Rainy WebGL 2 Catedral had 13/54 affected control launches and 0/54 candidate launches (two-sided Fisher p = 0.000108). Pileta had 2/18 and 0/18 (p = 0.486, inconclusive). This reanalysis used Iris’s single-Mac headless campaign. Replay counters ran in both arms. State probes were separate.
- Inspected frames 1, 2, 3 and 24 from each of the six [motion strips](https://github.com/rodrigopivi/sector_local/tree/1da1947f3ec9bd856dd0674f5c779577240473cb/tasks/evidence/FX_06/motion). Adjacent lower streams break into bright fragments between frames on both backends. Distant highlights also jump. Across all 24 frames, summing absolute RGB differences between adjacent frames over each full crop gave candidate/control ratios of 1.48 and 1.35 for lower streams, 1.55 and 1.36 for distant views, and 1.02 and 1.01 for approach (WebGL 2 then WebGPU). These include background, unlike the worker’s water-only metrics. Approach crops mostly show paving and reflections. No physical display review.
- Retain the smoother production sheet. The original WebGL 2 variation remains open. If revisited, compare a softer level 1 and a third level in motion first, keeping the whole moving fountain in frame. See [Ideas](../IDEAS.md).
