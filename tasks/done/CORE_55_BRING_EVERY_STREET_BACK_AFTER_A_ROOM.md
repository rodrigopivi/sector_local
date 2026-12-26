# CORE_55 — Bring every street back after a room

Milestone: A3
Depends on: ENV_62
Priority: optional
Owner: iris
Writes: src/interiors/distant.ts, tests/core_55.test.mjs, tasks/evidence/CORE_55
Blocked by: none

## Outcome

The owner rode through the west of the city and whole blocks near La Marina were gone, with their ground still there. When the camera is well inside the café or the shop, `hideDistant` hides every street group and expects their own rules to bring them back. Four groups have no rule of their own: Calle Simón Bolívar with its side streets, both parts of Calle Puente Grau, and Calle General Morán. They stayed hidden until the page was loaded again. Bring back exactly what was hidden.

## Acceptance

- [x] The missing blocks are reproduced, with pictures before and after.
- [x] After a visit to the café and to the shop every group is as it was, and rules still hide what they should.
- [x] Inside a room the same things are left out as before.
- [x] A test fails with the old code.
- [x] Run npm test.

## Evidence and handoff

26 December 2026, tested at `be7939e5`. [Evidence](../evidence/CORE_55/README.md): cause, pictures and checks. 1,386 tests pass, 7 skipped, 0 failed. Laptop only.
