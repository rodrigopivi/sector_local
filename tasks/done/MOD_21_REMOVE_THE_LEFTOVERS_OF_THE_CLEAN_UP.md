# MOD_21 — Remove the leftovers of the clean-up

Milestone: A3
Depends on: MOD_20
Priority: optional
Owner: keeper
Writes: src/northPilot/doorway.json, src/northPilot/houses.ts, tasks/evidence/DCC_08/README.md, assets-source/blender/architecture/kit/doorway.py, assets-source/blender/architecture/sanFrancisco/portal.py, tools/blender/kit, tools/startup-budget.mjs, tests/startup-budget.test.mjs, src/style.css, tests/dcc_15.test.mjs, tasks/evidence/MOD_21
Blocked by: none

## Outcome

MOD_20 found small things outside its paths: three doorway parts nobody uses with their recipe, the recipe of the removed portal, a step of `tools/startup-budget.mjs` for a removed link, and styles for buttons in `nav`.

## Acceptance

- [x] The Blender check of the kit passes.
- [x] The start page looks the same.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `b767857`; after it only a comment and a link changed (`3ca9e1e`: types and the doorway tests pass). [Evidence](../evidence/MOD_21/README.md). npm test: 1388 pass, 7 skipped, one failed: `plaza` waited 10 s in vain for its first picture. Alone it passed 4 of 4 on this build and 4 of 4 before the change, so a slow start under load is likely, but not proven. Phones were not measured.
