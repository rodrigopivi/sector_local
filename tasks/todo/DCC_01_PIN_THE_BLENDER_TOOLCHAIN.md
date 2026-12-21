# DCC_01 — Pin the Blender toolchain

Milestone: A3
Depends on: none
Priority: optional
Owner: unassigned
Writes: tools/blender/bootstrap, tests/dcc_01.test.mjs, tasks/evidence/DCC_01
Blocked by: none

## Outcome

Make a clean offline authoring run reproducible for DCC_03. Keep the ordinary game setup independent of Blender.

Follow the [Blender workflow](../BLENDER.md). Reserve any additional integration files before editing shared consumers.

## Acceptance

- [ ] Select and document a tested Blender build, platform, executable override, bundled Python and exporter versions. Record the official source, integrity check and required notices. Identify unsupported platforms explicitly.
- [ ] Run a trusted script in background mode with factory settings and automatic script execution disabled. Build a metre-scale asymmetric fixture twice in clean directories. Compare dimensions and normalized reports.
- [ ] Fail clearly on an absent or mismatched executable and a failing script. Verify ordinary npm build and tests still work with Blender unavailable.

## Evidence and handoff

Pending. Record revision, exact inputs, permissions, commands, results, limits and next consumer in `tasks/evidence/DCC_01/README.md`. Run focused, scope and board checks. Run npm test for runtime changes and include matched evidence for visible changes.
