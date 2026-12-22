# DCC_01 — Pin the Blender toolchain

Milestone: A3
Depends on: none
Priority: optional
Owner: codex
Writes: tools/blender/bootstrap, tests/dcc_01.test.mjs, tasks/evidence/DCC_01
Blocked by: none

## Outcome

Make a clean offline authoring run reproducible for DCC_03. Keep the ordinary game setup independent of Blender.

Follow the [Blender workflow](../BLENDER.md). Reserve any additional integration files before editing shared consumers.

## Acceptance

- [x] Select and document a tested Blender build, platform, executable override, bundled Python and exporter versions. Record the official source, integrity check and required notices. Identify unsupported platforms explicitly.
- [x] Run a trusted script in background mode with factory settings and automatic script execution disabled. Build a metre-scale asymmetric fixture twice in clean directories. Compare dimensions and normalized reports.
- [x] Fail clearly on an absent or mismatched executable and a failing script. Verify ordinary npm build and tests still work with Blender unavailable.

## Evidence and handoff

2026-12-22 • ff54ea1, integrated at 5984ce9. [Evidence](../evidence/DCC_01/README.md). Blender 4.5.18 macOS arm64, Python 3.11.15 and glTF 4.5.51. Two matching door reports, 5/5 focused checks and 46 byte-identical production files. Parallel npm test had 842 passes, four skips and three failures, all passing on separate reruns. DCC_03 awaits DCC_02.
