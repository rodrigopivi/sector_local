# QA_16 — Separate mipmap generation and sampling

Milestone: A2P
Depends on: QA_15
Priority: optional
Owner: iris
Writes: tools/fountain-mipmaps.mjs, tests/fountain-mipmaps.test.mjs, tasks/evidence/QA_16
Blocked by: none

## Outcome

Determine which changes to generation, level selection or blending track the transient in [QA_15](../evidence/QA_15/README.md). Use isolated build-only diagnostics for the falling-water texture. Keep production, previous tools, other layers, baselines and QA_03 exact comparisons untouched. No photographic judgment.

## Acceptance

- [ ] Pin the claim revision. Match control to dist byte for byte and guard in-memory changes with exact single matches. Compare five arms on the same WebGL 2 build. Use unchanged GPU generation with trilinear filtering, a CPU-built chain with the same trilinear filtering, GPU generation with LinearMipmapNearestFilter, GPU generation with LinearFilter, and the QA_15 no-generation LinearFilter variant. Keep level zero identical. Verify actual generation, uploads and filter state in a separate diagnostic check. Report collapsed or ineffective arms.
- [ ] Document CPU downsampling and rounding, test the 64 × 256 through 1 × 1 chain including one-pixel widths and compare mip contents with GPU levels where available. Record any content differences as a confound. Compare base-only sampling with and without generation directly.
- [ ] On rainy Catedral WebGL 2 rotate all five arms for six batches of three fresh launches × 48 captures per arm. Predeclare comparisons, log ordering and GPU overlap, retain all runs including nonzero exits, errors and first/last events. Preserve build identities, full hashes, bounds, channel maxima, references and alternatives. Report by batch, launch and capture, including sensitivity to overlap. Missing control events mean inconclusive.
- [ ] Confirm promising arms on rainy Pileta with fresh interleaved controls. Use a no-veil reference only for attribution. Quantify water changed or lost and off-water differences in both views. Separate bronze, water and unclassified events. Never mask comparisons or retry to green. Zero events alone cannot establish a fix.
- [ ] Include rerunnable commands, offline tests for chain construction, build guards and accounting, and a bounded recommendation with trade-offs. Keep scratch in qa-output/QA_16. Return the tested SHA and evidence for coordinator review. No production changes or merge.

## Evidence and handoff

Pending
