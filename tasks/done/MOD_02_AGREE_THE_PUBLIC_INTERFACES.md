# MOD_02 — Agree the public interfaces

Milestone: A3
Depends on: MOD_01
Priority: optional
Owner: iris
Writes: tasks/MODULARIZATION.md, tools/modules/sketch, tests/mod_02.test.mjs, tasks/evidence/MOD_02
Blocked by: none

## Outcome

Draft API examples, dependency rules, units, coordinate axes, ownership, error paths and compatibility policy. Decide here the data format that GEN_54 and GEN_55 will use for houses and streets, so that it is designed once.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] Prove the design fits one existing pack and one fictional street.
- [x] Record unresolved decisions before moving files.
- [x] Run the new tests. No game file changed, so the full suite of CORE_43 still stands.

## Evidence and handoff

24 December 2026. [Design, proof and open questions](../evidence/MOD_02/README.md). 9 new tests pass. The sketch in `tools/modules/sketch/` goes when MOD_15 is done. Next: MOD_03, after MOD_20.
