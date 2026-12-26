# GEN_57 — Compare Calle Zela built by world-builder

Milestone: A3
Depends on: MOD_15, QA_36
Priority: optional
Owner: claude
Writes: content/trials, src/trials, src/bolivar/build.ts, src/plaza.ts, src/fixtureLight.ts, src/debug, tests/gen_57.test.mjs, tasks/evidence/GEN_57
Blocked by: none

## Outcome

world-builder has only built an invented town. Rodrigo wants to see it in the game before deciding whether it stays. Build the houses of Calle Zela between Simón Bolívar and Villalba from a data file with world-builder, draw them with the game's own houses, and switch between both versions with one key in the development build. Walking, collisions, rain, people and paving stay those of today, so this does not prove that world-builder can replace them. The trial stays on its branch until Rodrigo decides, and is removed afterwards.

## Acceptance

- [x] One key switches the street in place. Both versions keep the wall lines and the sidewalks.
- [x] One changed line in the data file changes that house and no other.
- [x] Matched pictures by day, at night and in rain, and the cost of both versions.
- [x] The difference between the plan of world-builder and the street of the game is measured.
- [x] Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

2026-12-26 • [Evidence](../evidence/GEN_57/README.md) • cfff3b67 • Rodrigo compared both versions in the game and approved the look. Four weak points of world-builder go to GEN_58. Collisions, rain and people were not tried and go to GEN_55. The switch is removed.
