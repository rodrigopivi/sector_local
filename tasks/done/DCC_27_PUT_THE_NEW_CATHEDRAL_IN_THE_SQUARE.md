# DCC_27 — Put the new Cathedral in the square

Milestone: A3
Depends on: DCC_09, CORE_39
Priority: optional
Owner: iris
Writes: src/cathedral.ts, src/cathedralModel, src/plaza.ts, src/blocks.ts, src/nave.ts, tests/dcc_27.test.mjs, tasks/evidence/DCC_27
Blocked by: none

## Outcome

Replace the outside built by code with the model of DCC_09. Keep `?cathedral=old` for comparison.

## Acceptance

- [x] Rodrigo has seen the comparison pictures of DCC_09 and agrees.
- [x] The nave, doors, platform, stairs, collision, camera, lamps, rain and pigeons work as before.
- [x] It holds less memory than the old outside on the same views. Run npm test.

## Evidence and handoff

Tested revision 14abcfa. See [the evidence](../evidence/DCC_27/README.md). One timed browser test fails in the full run; its cause is older and goes to CORE_42.
