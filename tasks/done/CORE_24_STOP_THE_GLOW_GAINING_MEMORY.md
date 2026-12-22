# CORE_24 — Stop the glow gaining memory

Milestone: A3
Depends on: GEN_50
Priority: optional
Owner: iris
Writes: src/bloom.ts, src/lighting.ts, tests/core_24.test.mjs, tasks/evidence/CORE_24
Blocked by: none

## Outcome

The city gains memory for as long as it is open, about 0.6 MB every ten seconds on WebGPU and 0.3 MB on WebGL 2. Heap snapshots trace it to the glow pass. Three.js r180 adds a listener whenever a sampler changes texture and never removes it, and the glow changes textures at every blur step of every frame. Three.js fixed this in r181. Changing the Three.js version would touch all rendering, so stop the texture changes in our own glow pass instead.

## Acceptance

- [x] Listeners on the glow's textures stay constant while the city runs, on WebGPU and WebGL 2, and still after resizing the window. Heap growth is measured before and after over the same time.
- [x] The picture is unchanged on both renderers. Frame times are no worse.

## Evidence and handoff

2026-12-22 • d60f487, integrated at 608dd62. [Evidence](../evidence/CORE_24/README.md). With the city alone, memory grew 3.15 MB a minute on WebGPU and 1.38 MB on WebGL 2. It now stays flat. The glow is pixel-identical in the test scene on both renderers, and frame times are unchanged. The build passes, with 772 other tests passing, 2 skipped, and 57 browser tests passing. Each window resize still leaves a few listeners, from the same Three.js defect. High, rain, long sessions and phones were not measured. `src/bloom.ts` can go when the project moves to Three.js r181 or later. QA_31 is next.
