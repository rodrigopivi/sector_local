# CORE_30 — Fix the greeter's first WebGL 2 draw

Milestone: A3
Depends on: GEN_52
Priority: optional
Owner: unassigned
Writes: src/cities/arequipa/visitor.ts, src/residents/pilot.ts, tests/core_30.test.mjs, tasks/evidence/CORE_30
Blocked by: none

## Outcome

Remove an occasional WebGL 2 error in the first frame of the plaza greeter (`plaza.visitor`). Chrome reports "It is undefined behaviour to use a uniform buffer that is too small". The shader block `NodeBuffer` expects 896 bytes and the buffer bound at that moment has 688. Found during GEO_09 on 22 December 2026. It happens with street streaming off too, in 1 of 8 starts with phone settings. Whether a wrong frame is visible is unknown.

## Acceptance

- [ ] Reproduce it in repeated WebGL 2 starts and name the cause.
- [ ] Show no error in at least 40 starts after the fix, and the same greeter on both renderers.
- [ ] Keep the greeter present from the start without waiting. Run npm test.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/CORE_30/README.md`.
