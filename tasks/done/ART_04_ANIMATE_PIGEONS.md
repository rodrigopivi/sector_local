# ART_04 — Animate pigeons

Milestone: A3
Depends on: QA_03
Priority: required
Owner: iris
Writes: src/pigeons.ts, src/main.ts, src/walk.ts, tests/pigeons.test.mjs, tasks/evidence/ART_04
Blocked by: none

## Outcome

Add small instanced pigeon flocks on the paving around the fountain and gardens. They peck, hop and turn, scatter when the player approaches or sprints through, and return to land later. Expose a scatter call for tremors so STORY_01 and FX_02 can trigger one bird reaction. This is the first slice of city life, split from the original city card into ART_10 pedestrians, ART_11 vegetation sway and ART_12 ambient audio. Keep birds out of the nave, respect reduced motion and keep the dry path unchanged.

## Acceptance

- [x] Birds scatter on approach, on a sprint and on a scripted tremor, then resettle on walkable paving.
- [x] Record bytes, draw calls and frame cost on Low and High with both renderers. Check reduced motion and the closed debug tools.

## Evidence and handoff

16 December 2026 • Iris 8ec6793 integrated and reviewed on 3d7112d. A returning player now interrupts a landing before touchdown. Pigeon tests 10/10, npm test 242/242, dispatch checks 4/4. Headless Chrome with the debug panel closed passed the sprint, pause, tremor and landing sequence on WebGPU and on WebGL 2 with reduced motion. No page errors. Production excludes the pigeon debug global.

[Matched captures and performance](../evidence/ART_04/README.md) show distinct silhouettes against the sky and grounded flocks on paving. Iris measured three extra draws and a 16.7 ms median frame on both renderers at Low and High. Final main JS grew by 6,898 bytes from eff1bbc. Close-up detail and palm clipping remain limitations. STORY_01 and FX_02 still need to send the tremor event.
