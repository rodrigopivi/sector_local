# CORE_17 — Immediate walking and startup

Milestone: A3
Depends on: CORE_16
Priority: required
Owner: codex
Writes: src/main.ts, src/lighting.ts, src/renderer.ts, src/walk.ts, tasks/evidence/CORE_17
Blocked by: none

## Outcome

Reduce the first-frame walking hitch while keeping direct play, settled tour entry and return responsive.

## Acceptance

- [x] Compare early, settled and direct starts against CORE_16 on WebGPU and WebGL 2, including navigation to first walk render.
- [x] Verify actor visibility, controls, camera, shadows and return. Check for unresolved pipelines and page errors.
- [x] Record tradeoffs and remaining spikes, build, test and review scope.

## Evidence and handoff

2026-12-20 • 82702cb • [Report](../evidence/CORE_17/README.md). First-frame switch to draw 300 → 41 ms on WebGPU and 684 → 267 ms on WebGL 2. Direct play reached its first walking draw sooner. Early WebGL still peaked at a 354 ms gap. Headless only. Build passed. Parallel debug stalled and cycling timing failed, isolated reruns passed 12/12 and 3/3.
