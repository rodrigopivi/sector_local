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

- [x] Pin the claim revision. Match control to dist byte for byte and guard in-memory changes with exact single matches. Compare five arms on the same WebGL 2 build. Use unchanged GPU generation with trilinear filtering, a CPU-built chain with the same trilinear filtering, GPU generation with LinearMipmapNearestFilter, GPU generation with LinearFilter, and the QA_15 no-generation LinearFilter variant. Keep level zero identical. Verify actual generation, uploads and filter state in a separate diagnostic check. Report collapsed or ineffective arms.
- [x] Document CPU downsampling and rounding, test the 64 × 256 through 1 × 1 chain including one-pixel widths and compare mip contents with GPU levels where available. Record any content differences as a confound. Compare base-only sampling with and without generation directly.
- [x] On rainy Catedral WebGL 2 rotate all five arms for six batches of three fresh launches × 48 captures per arm. Predeclare comparisons, log ordering and GPU overlap, retain all runs including nonzero exits, errors and first/last events. Preserve build identities, full hashes, bounds, channel maxima, references and alternatives. Report by batch, launch and capture, including sensitivity to overlap. Missing control events mean inconclusive.
- [x] Confirm promising arms on rainy Pileta with fresh interleaved controls. Use a no-veil reference only for attribution. Quantify water changed or lost and off-water differences in both views. Separate bronze, water and unclassified events. Never mask comparisons or retry to green. Zero events alone cannot establish a fix.
- [x] Include rerunnable commands, offline tests for chain construction, build guards and accounting, and a bounded recommendation with trade-offs. Keep scratch in qa-output/QA_16. Return the tested SHA and evidence for coordinator review. No production changes or merge.

## Evidence and handoff

15 December 2026. Integrated 8ca5944 from 475418d as 8368d60. The primary plan was committed in c2bde6d before the campaigns. [Report and evidence](../evidence/QA_16/README.md). Reviewed 60 reports (54 scheduled and six detail), checked build hashes, matched 7,824 capture records to 15 archived images and reproduced the water measurements. There were 14 campaign deviations plus one detail deviation, all water-class, 13 strict failed runs, no page errors and no recorded overlap.

Catedral control, CPU chain, nearest level, GPU linear and no generation yielded 3, 5, 4, 0 and 0 changes respectively per 864 captures. GPU linear against control pooled across the three campaigns gave 0 versus 5 affected launches in 54 each (two-sided Fisher p = 0.0567). Planned comparisons remain inconclusive. The exploratory grouping does not establish a cause. Base-only sampling changed 2,005/2,021 veil pixels on Catedral and 17,107/17,263 on Pileta. Falling streams appear more fragmented in the Pileta still. No runtime change or QA_03 relaxation.

Combined npm test passed 114/114 including 15 focused tests. Repeated node tools/fountain-mipmaps.mjs inspect on WebGL 2. All five effective states passed, GPU level bytes and chain comparisons matched the archive. Reviewed the archived campaigns without repeating them. One headless machine, no WebGPU. QA_17 will compare a limited mip range using the same GPU-generated levels.
