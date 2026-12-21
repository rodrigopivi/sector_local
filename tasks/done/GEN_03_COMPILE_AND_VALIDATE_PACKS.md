# GEN_03 — Compile and validate packs

Milestone: A3
Depends on: GEN_01
Priority: required
Owner: codex
Writes: tools/generative/compile.mjs, tools/generative/check.mjs, src/generative/validate.ts, content/fixtures/gen03, tests/gen_03.test.mjs, tasks/evidence/GEN_03
Blocked by: none

## Outcome

Build a local JSON to normalized pack compiler with a check-only command and a manifest of required local resources. Keep generated test output in scratch.

[Generative Framework](../GENERATIVE.md) · Definition format and validation · Suggested for Codex. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [x] Resolve city-local assets, factions, anchors, climate and reward IDs. Reject cross-city references, unsupported objective handlers and missing capabilities before activation.
- [x] Reject unknown types and keys, duplicate IDs, missing anchors, unsafe paths, invalid units, invalid assets and excessive counts before scene creation. Include file, object and field in each diagnostic.
- [x] Run every GEN_01 fixture and a valid pack twice in clean processes. Require stable ordering and output bytes, no partial publication on error and a nonzero exit for invalid input. Document how runtime validates version and shape.
- [x] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

8020c5e • [Compiler evidence](../evidence/GEN_03/README.md). Both city packs reproducible, all 39 negatives rejected. Focused tests 48/48, full suite 592/593 with the WebGPU debug timeout passing alone. All 31 build files unchanged. GEN_12 owns production binding.
