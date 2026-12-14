# QA_09 — Stabilize visual captures

Milestone: A2P
Depends on: QA_08
Priority: required
Owner: iris
Writes: tools/capture.mjs, tests/capture.test.mjs, tasks/evidence/QA_09
Blocked by: none

## Outcome

Investigate the intermittent ART_02 differences before replacing the photographic baseline. Keep the old images and exact comparison guard. If the cause requires a renderer change, request an expanded reservation before editing src. Hand the repeatable route and failure diagnostics to ART_03.

## Acceptance

- [x] Replay Municipalidad, Pileta, Vista alta and the preceding camera changes. Save pixel differences, frame timing, browser and backend. Isolate simulation time, GPU presentation and render history.
- [x] Run the full desktop and compact matrix twice consecutively without mismatches. Verify the intentional QA_INJECT error still fails. Document the cause and regression check.

## Evidence and handoff

14 December 2026 · Iris aef33aa integrated with f2683ca. [Diagnosis and coordinator review](../evidence/QA_09/README.md) · [Integration results](../evidence/QA_09/runs/integration.json).

Integration 4ef4b77 passed 32 tests, two consecutive full npm run qa matrices (144/144 each) and 64 lighting pairs. QA_INJECT=1 failed with QA sentinel. The harness preserves exact cross-page comparisons and records transient frames separately. ART_03 should review those counts. Live WebGPU shimmer and the underlying renderer cause remain open.
