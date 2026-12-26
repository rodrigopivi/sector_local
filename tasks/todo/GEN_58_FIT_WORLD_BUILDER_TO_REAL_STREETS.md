# GEN_58 — Fit world-builder to real streets

Milestone: A3
Depends on: MOD_15, GEN_57
Priority: optional
Owner: unassigned
Writes: packages/world-builder, tests/gen_58.test.mjs, tasks/evidence/GEN_58
Blocked by: none

## Outcome

[GEN_57](../evidence/GEN_57/README.md) put a street of world-builder in the game and found four weak points. Repair them in the package. Everything new is asked for in the data, so files of today give the same bytes. The game is not touched. The first consumer is the new street of GEN_55.

## Acceptance

- [ ] A street can change its widths along its line, without a gap, also at crossings, bends and stairs.
- [ ] A row along an open street can reach the corners of its street.
- [ ] A piece of front that gets no lot is reported with its place and reason.
- [ ] A row can keep equal houses apart. One decision of an author still changes one house and no neighbour.
- [ ] The old examples of the packages give the same results (`node tools/modules/check.mjs`).
- [ ] Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Pending
