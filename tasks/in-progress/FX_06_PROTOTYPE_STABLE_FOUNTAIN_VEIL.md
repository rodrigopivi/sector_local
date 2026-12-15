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

- [ ] Pin the claim as control. Use supported Three.js material or texture APIs to cap only the veil at levels 0–1 with interpolation. Document the effective sampling, wrap, alpha and level generation. Prove the cap and isolate any differences from QA_17, including mip contents. If infeasible, report the specific constraint and best tested alternative before broadening scope. No silent base-only substitution.
- [ ] Build both revisions normally. Compare uninstrumented production frames on WebGL 2 and WebGPU, rainy Catedral and Pileta, plus a dry control. Record backend, camera, viewport, quality, exact hashes, water and off-water deltas, bytes, draws and frame costs. Separate state probes from production measurements. Preserve the WebGPU appearance or flag deviations for review.
- [ ] Save synchronized short sequences for coordinator review of lower streams and distant highlights at fixed time steps and during camera movement. Include a reduced-motion check. Quantify temporal change against control and report possible aliasing without granting photographic approval.
- [ ] Before a long run, commit the candidate and a fixed analysis plan. Compare clean production builds without hooks on rainy WebGL 2 Catedral, interleaving at least 18 batches of 3 fresh launches × 48 captures per arm. Run Pileta separately for at least 6 batches per arm. Use launch-level two-sided Fisher tests, report sparse controls as inconclusive, retain schedules, all failures, hashes and alternatives. Avoid GPU overlap. No retries to green, pooling, masks for acceptance or baseline updates.
- [ ] Add focused regression tests, run npm test, and hand off the tested commit, reproduction commands and remaining risks. Keep changes on the worker branch for coordinator review. A negative result is useful evidence. Never merge an unverified runtime change.

## Evidence and handoff

Pending
