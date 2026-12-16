# ENV_24 — Open Cathedral loop

Milestone: A3
Depends on: REF_05, CORE_09, ART_10
Priority: required
Owner: unassigned
Writes: src/passageLayout.ts, src/passage.ts, src/barriers.ts, src/streets.ts, src/plaza.ts, src/traversal.ts, src/walk.ts, src/follow.ts, tests/passage.test.mjs, tests/barriers.test.mjs, tests/traversal.test.mjs, tests/streets.test.mjs, tests/follow.test.mjs, tasks/evidence/ENV_24
Blocked by: none

## Outcome

Walk from the plaza along Santa Catalina, cross Pasaje de la Catedral and return along San Francisco in either direction. Model both street returns, the rear block, closed rear door, continuous paving and essential wall depth. Keep the old closures until their replacements, corner walls and collisions work together. Share metres, X/Z paths, indoor bounds and shell openings through passageLayout.ts for ENV_25 and ENV_26.

Use the [REF_05 map and review views](../evidence/REF_05/README.md) and [photo study](../../references/pasaje/README.md).

## Acceptance

- [ ] Move only the two indicated Z rails beyond the turns. Check visible ends against capsule and camera limits. Retain six other exits. Remove false end walls and close corner gaps.
- [ ] Walk, auto-run, sprint and jump both ways including on touch. Test both junctions and expand the 10 cm perimeter flood grid beyond the rails. Reject shortcuts through walls, furniture zones, roof voids or map edges.
- [ ] Keep ground height continuous. E and Explorar identify the passage outside and the nave inside. Check the three original Cathedral doors, existing routes, all portal stairs and front views. Record matched approach views and frame cost.

## Evidence and handoff

Pending
