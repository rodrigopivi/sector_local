# QA_17 — Test veil LOD limit

Milestone: A2P
Depends on: QA_16
Priority: optional
Owner: iris
Writes: tools/fountain-lod.mjs, tests/fountain-lod.test.mjs, tasks/evidence/QA_17
Blocked by: none

## Outcome

Test whether limiting the rainy fountain veil to levels 0–1 preserves more detail than base-only sampling while reducing transient frames. [QA_16](../evidence/QA_16/README.md) found a sampling association in an exploratory grouping. The planned comparisons were inconclusive. Restrict this work to diagnostics on WebGL 2. Keep production, previous tools and evidence, QA_03 rules and baselines untouched.

## Acceptance

- [x] Pin the claim and commit the analysis plan before campaign data. Predeclare a primary control versus two-level comparison at launch level, with base-only as a secondary benchmark. Fix the sample size, decision rule, overlap sensitivity and interpretation of sparse or absent control events. Keep both poses separate.
- [x] Compare unchanged trilinear, trilinear limited to levels 0–1, and linear base-only with GPU generation retained. Use the same GPU chain in all three. Prefer a diagnostic-only WebGL 2 TEXTURE_MAX_LOD of 1 on the veil alone after generation, with identical instrumentation in controls. Check actual sampler overrides, effective state at draw time, identical level bytes and a pixel-identical instrumented control against normal dist. Verify only the intended texture changes. If ineffective or impossible, report the blocker before the long campaign. Do not silently substitute a CPU chain.
- [x] Rotate all three arms on rainy Catedral for 18 batches × 3 fresh launches × 48 captures per arm. Avoid shared GPU work. Retain full schedules, overlap checks, failures, build and instrumentation identities, per-frame hashes, deltas, water classification and reference and alternative frames. Report by batch, launch and capture. No retries to green, masking, early stopping or post hoc pooling for a decision.
- [x] For both rainy Catedral and Pileta, quantify water signal, pixels lost or changed, off-water differences and channel maxima against control. Use a no-veil frame for attribution only. Save matched crops for coordinator review. Check a promising two-level result against a fresh interleaved control on rainy Pileta for six batches of the same size. Report uncertainty separately.
- [x] Supply offline tests for target selection, effective limits, identical chains and event accounting. Include reproducible commands, limitations and a bounded recommendation. No photographic approval, runtime change or merge.

## Evidence and handoff

15 December 2026 • Iris f0296c1 → f67ed02, merged as a6ab25a. [Plan](../evidence/QA_17/plan.json) committed in 507cf21 before collection. [Report and commands](../evidence/QA_17/README.md) and [frames](../evidence/QA_17/frames/). Coordinator verified scope, diff, 17 focused tests, npm test (133 passed), board and an independent recount of 9,504 captures in 198 launches. No overlap reported. The instrumented WebGL 2 control matched production pixels. GPU probes confirmed the limit and identical level contents.

Rainy Catedral had events in 16/54 control launches versus 0/54 for each limit (two-level comparison p = 0.00000829). Pileta was inconclusive at 3/18 versus 0/18 (p = 0.229). One headless Mac. Hook effects on event rates remain unknown. Two levels retained about 92% of veil signal, with zero off-water differences. At Pileta the lower sheet breaks into brighter specks, especially near the basin. Check shimmer in motion in FX_06. No production change, photographic sign-off or QA_03 baseline change.
