# CORE_30 — Fix the greeter's first WebGL 2 draw

Milestone: A3
Depends on: GEN_52
Priority: optional
Owner: iris-3
Writes: src/cities/arequipa/visitor.ts, src/residents/pilot.ts, tests/core_30.test.mjs, tasks/evidence/CORE_30
Blocked by: none

## Outcome

Remove an occasional WebGL 2 error in the first frame of the plaza greeter (`plaza.visitor`). Chrome reports "It is undefined behaviour to use a uniform buffer that is too small". The shader block `NodeBuffer` expects 896 bytes and the buffer bound at that moment has 688. Found during GEO_09 on 22 December 2026. It happens with street streaming off too, in 1 of 8 starts with phone settings. Whether a wrong frame is visible is unknown.

## Acceptance

- [x] Reproduce it in repeated WebGL 2 starts and name the cause.
- [x] Show no error in at least 40 starts after the fix, and the same greeter on both renderers.
- [x] Keep the greeter present from the start without waiting. Run npm test.

## Evidence and handoff

22 December 2026, commit 546d66d. [Report](../evidence/CORE_30/README.md). The greeter was drawn while WebGL 2 still prepared the shaders he shares with the crowd, and the browser dropped those draws. His picture now waits for them, while he already stands and walks. No error in 64 starts after the fix, against 16 in 39 before. npm test: 998 passed, 0 failed, 7 skipped.

No physical phone was used. `prepareDraws` in `src/renderer.ts` still reports shared shaders as ready too early. CORE_31 covers that.
