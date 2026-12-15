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

- [ ] Pin the claim revision. Reuse QA_13 replay and QA_14 helpers read-only. Match an unchanged control to dist byte for byte. Test each veil setting separately in memory with exact single matches. Compare front faces only, linear minification without mip sampling, two passes and depth writing. Verify effective changes and flag no-ops. Preserve every other layer.
- [ ] Rotate control and variants within six interleaved batches of three fresh launches × 48 captures per arm on rainy Catedral WebGL 2. Record actual order, build hashes, per-frame hashes, exact differences, bounds, maxima, failures and page errors. Report per batch and launch as well as per capture. Distinguish water from bronze. If control events do not recur, report inconclusive.
- [ ] Confirm any promising result against a fresh paired control on rainy Pileta. Quantify lost or changed water pixels against the unchanged reference, including on Catedral. Do not count hidden water as a solution. Keep separate evidence for WebGPU bronze if seen. No masking, retries to green, or conclusions from zero events alone.
- [ ] Provide offline tests for substitution guards, matched builds, event accounting and retained strict failures. Document rerun commands, limits and a bounded recommendation. No photographic judgment, runtime change or merge.

## Evidence and handoff

Pending
