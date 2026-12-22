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

- [ ] The failure is reproduced on purpose, for rain and for the start of play, before the fix.
- [ ] With preparation slowed down on purpose, rain, the start and quick camera turns finish without an error on WebGPU. Nothing stays missing, including shadows.
- [ ] After an error in one frame, the city goes on drawing with the right colours. If errors persist, the player gets a message with a way to reload.
- [ ] The finished picture is unchanged on both renderers, and frame times are no worse.

## Evidence and handoff

Pending. Record date, revision, commands, results and limits in `tasks/evidence/CORE_26/README.md`.
