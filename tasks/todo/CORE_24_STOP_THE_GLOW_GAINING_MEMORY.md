# CORE_24 — Stop the glow gaining memory

Milestone: A3
Depends on: GEN_50
Priority: required
Owner: unassigned
Writes: src/bloom.ts, src/lighting.ts, tests/core_24.test.mjs, tasks/evidence/CORE_24
Blocked by: none

## Outcome

The city gains memory for as long as it is open, about 0.6 MB every ten seconds on WebGPU and 0.3 MB on WebGL 2. Heap snapshots trace it to the glow pass. Three.js r180 adds a listener whenever a sampler changes texture and never removes it, and the glow changes textures at every blur step of every frame. Three.js fixed this in r181. Changing the Three.js version would touch all rendering, so stop the texture changes in our own glow pass instead.

## Acceptance

- [ ] Listeners on the glow's textures stay constant while the city runs, on WebGPU and WebGL 2, and still after resizing the window. Heap growth is measured before and after over the same time.
- [ ] The picture is unchanged on both renderers. Frame times are no worse.

## Evidence and handoff

Pending. Record date, revision, commands, results and limits in `tasks/evidence/CORE_24/README.md`.
