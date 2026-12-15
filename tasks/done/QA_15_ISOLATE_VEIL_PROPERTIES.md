# QA_15 — Isolate veil properties

Milestone: A2P
Depends on: QA_14
Priority: optional
Owner: iris
Writes: tools/fountain-veil.mjs, tests/fountain-veil.test.mjs, tasks/evidence/QA_15
Blocked by: none

## Outcome

Identify which falling-water rendering choices affect the WebGL 2 water transient in [QA_14](../evidence/QA_14/README.md). Keep the water visible. Diagnostic builds only. No changes to production, earlier tools, baselines or QA_03 rules.

## Acceptance

- [x] Pin the claim revision. Reuse QA_13 replay and QA_14 helpers read-only. Match an unchanged control to dist byte for byte. Test each veil setting separately in memory with exact single matches. Compare front faces only, linear minification without mip sampling, two passes and depth writing. Verify effective changes and flag no-ops. Preserve every other layer.
- [x] Rotate control and variants within six interleaved batches of three fresh launches × 48 captures per arm on rainy Catedral WebGL 2. Record actual order, build hashes, per-frame hashes, exact differences, bounds, maxima, failures and page errors. Report per batch and launch as well as per capture. Distinguish water from bronze. If control events do not recur, report inconclusive.
- [x] Confirm any promising result against a fresh paired control on rainy Pileta. Quantify lost or changed water pixels against the unchanged reference, including on Catedral. Do not count hidden water as a solution. Keep separate evidence for WebGPU bronze if seen. No masking, retries to green, or conclusions from zero events alone.
- [x] Provide offline tests for substitution guards, matched builds, event accounting and retained strict failures. Document rerun commands, limits and a bounded recommendation. No photographic judgment, runtime change or merge.

## Evidence and handoff

15 December 2026. Integrated 1f751cc from e91a526 as 6295158. [Report and evidence](../evidence/QA_15/README.md). Coordinator checked all 60 reports (54 scheduled and six detail), 18 archived PNG pixel hashes, build hashes, schedules and water measurements. The 7,824 captures include 104 water-class deviations, 25 retained strict failures and zero page errors. Three runs recorded shared GPU overlap.

On rainy Catedral WebGL 2 the control varied in 5/864, front-side and two-pass each in 8/864, depth writing in 78/864 and no mipmaps in 0/864. The control varied in 3/864 on replication and 2/864 at rainy Pileta. Disabling generation and changing filtering together yielded 0/2,592 against 10/2,592 pooled, but altered 2,005 of 2,021 Catedral water pixels. Pileta alone remains inconclusive. One headless machine, no WebGPU. Keep shipping behavior and QA_03 unchanged.

Combined node --test tests/fountain-veil.test.mjs passed 11/11, npm test 99/99, node tools/fountain-veil.mjs build verified the control against dist and rebuilt all variants. Reviewed archived runs without repeating the campaigns. QA_16 will separate generation and sampling.
