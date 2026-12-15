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

- [ ] Pin the claim and commit the analysis plan before campaign data. Predeclare a primary control versus two-level comparison at launch level, with base-only as a secondary benchmark. Fix the sample size, decision rule, overlap sensitivity and interpretation of sparse or absent control events. Keep both poses separate.
- [ ] Compare unchanged trilinear, trilinear limited to levels 0–1, and linear base-only with GPU generation retained. Use the same GPU chain in all three. Prefer a diagnostic-only WebGL 2 TEXTURE_MAX_LOD of 1 on the veil alone after generation, with identical instrumentation in controls. Check actual sampler overrides, effective state at draw time, identical level bytes and a pixel-identical instrumented control against normal dist. Verify only the intended texture changes. If ineffective or impossible, report the blocker before the long campaign. Do not silently substitute a CPU chain.
- [ ] Rotate all three arms on rainy Catedral for 18 batches × 3 fresh launches × 48 captures per arm. Avoid shared GPU work. Retain full schedules, overlap checks, failures, build and instrumentation identities, per-frame hashes, deltas, water classification and reference and alternative frames. Report by batch, launch and capture. No retries to green, masking, early stopping or post hoc pooling for a decision.
- [ ] For both rainy Catedral and Pileta, quantify water signal, pixels lost or changed, off-water differences and channel maxima against control. Use a no-veil frame for attribution only. Save matched crops for coordinator review. Check a promising two-level result against a fresh interleaved control on rainy Pileta for six batches of the same size. Report uncertainty separately.
- [ ] Supply offline tests for target selection, effective limits, identical chains and event accounting. Include reproducible commands, limitations and a bounded recommendation. No photographic approval, runtime change or merge.

## Evidence and handoff

Pending
