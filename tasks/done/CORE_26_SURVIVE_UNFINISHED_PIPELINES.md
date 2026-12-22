# CORE_26 — Survive unfinished pipelines

Milestone: A3
Depends on: CORE_24
Priority: optional
Owner: iris
Writes: src/renderer.ts, src/lighting.ts, src/rain.ts, src/cities/arequipa/start.ts, tests/core_26.test.mjs, tasks/evidence/CORE_26
Blocked by: none

## Outcome

On 2026-12-22 the owner turned rain on while cycling and the picture stopped on dark gray with "parameter 1 is not of type 'GPURenderPipeline'". Turning the camera as play begins gives the same error. Three.js r180 marks a WebGPU pipeline as usable while it is still being prepared in the background, and stops when something draws with it. The frame loop asks for its next frame last, so one error ends the game.

## Acceptance

- [x] The failure is reproduced on purpose, for rain and for the start of play, before the fix.
- [x] With preparation slowed down on purpose, rain, the start and quick camera turns finish without an error on WebGPU. Nothing stays missing, including shadows.
- [x] After an error in one frame, the city goes on drawing with the right colours. If errors persist, the player gets a message with a way to reload.
- [x] The finished picture is unchanged on both renderers, and frame times are no worse.

## Evidence and handoff

2026-12-22 • 8444883, integrated at d2acc3f. [Evidence](../evidence/CORE_26/README.md). A draw that meets an unfinished pipeline now finishes it at once, and a failed frame no longer ends the game. Turning the camera as play begins stopped 29 of 36 starts before, and none of 28 after, or of 16 on the combined build. On the combined build, 813 of 819 non-browser tests pass with 6 skipped, and 61 of 61 browser tests. The owner tried it and accepted it. Frame times on WebGPU are unchanged on the low tier. The high tier, a real 120 Hz screen and phones were not measured.
