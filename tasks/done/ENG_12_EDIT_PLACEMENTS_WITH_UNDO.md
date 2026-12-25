# ENG_12 — Edit placements with undo

Milestone: A3
Depends on: ENG_10, ENG_11
Priority: optional
Owner: warden
Writes: src/debug, tools/generative/editor, tests/eng_12.test.mjs, tasks/evidence/ENG_12
Blocked by: none

## Outcome

Extend the existing editor with selection, transform handles, property editing, collision overlays and undo/redo. GEN_24 builds on this result.

Part of the [engine roadmap](../ENGINE_IMPROVEMENTS.md).

## Acceptance

- [x] Export a validated definition patch and reload it in a clean session.
- [x] Preserve stable IDs.
- [x] Do not write into production content automatically.
- [x] Compare against a control under the [benchmark protocol](../ENGINE_IMPROVEMENTS.md#benchmark-protocol), and conclude adopt, hold or reject.
- [x] Leave no losing trial or replaced version in the code.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `6bbaa14`. [Evidence](../evidence/ENG_12/README.md). Adopted, for development only: the debug menu selects, moves, turns and changes the 13 parked bicycles, with undo, redo and a patch that refuses outdated or forbidden changes. The production build is the same byte for byte. Other things in the city cannot be edited yet, because they have no IDs or a measured place. An edited bicycle is still ridden from its old place until the patch is accepted. npm test: 1431 pass, 7 skipped, one failed: `ride a parked bicycle with the keyboard on WebGL 2`, which passed 8 of 8 when repeated here and on main. The probable cause is the test asking for a phase of 0.8 s too late; CORE_51 repairs the test. Phones were not measured.
