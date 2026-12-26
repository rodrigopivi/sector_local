# GEN_58 — Fit world-builder to real streets

Milestone: A3
Depends on: MOD_15, GEN_57
Priority: optional
Owner: claude
Writes: packages/world-builder, tests/gen_58.test.mjs, tasks/evidence/GEN_58
Blocked by: none

## Outcome

[GEN_57](../evidence/GEN_57/README.md) put a street of world-builder in the game and found four weak points. Repair them in the package. Everything new is asked for in the data, so files of today give the same bytes. The game is not touched. The first consumer is the new street of GEN_55.

## Acceptance

- [x] A street can change its widths along its line, without a gap, also at crossings, bends and stairs.
- [x] A row along an open street can reach the corners of its street.
- [x] A piece of front that gets no lot is reported with its place and reason.
- [x] A row can keep equal houses apart. One decision of an author still changes one house and no neighbour.
- [x] The old examples of the packages give the same results (`node tools/modules/check.mjs`).
- [x] Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

2026-12-26 • [Evidence](../evidence/GEN_58/README.md) • ece7c7ed • All four are repaired in the package and asked for in the data. Older files give the same bytes. Next consumer: the new street from data.
